import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { CATEGORIES } from '@looktop/config';
import { FEATURED_PRODUCTS, type LookTopProduct, type ProductVariant } from '@/data/products';
import { recordAdminAuditEvent } from '@/lib/admin-auth';
import { resolveConfiguredDataPath } from '@/lib/security-utils';

export type ProductPublishStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface ProductImageMeta {
  url: string;
  alt: string;
  isPrimary: boolean;
}

export interface CmsProductRecord extends LookTopProduct {
  subtitle: string;
  shortDescription: string;
  fullDescription: string;
  subcategory: string;
  brand: string;
  sku: string;
  tags: string[];
  status: ProductPublishStatus;
  costPriceInr: number | null;
  gstRatePercent: number;
  lowStockThreshold: number;
  imagesMeta: ProductImageMeta[];
  seo: {
    metaTitle: string;
    metaDescription: string;
  };
  scheduledPublishAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryMovementRecord {
  id: string;
  productId: string;
  productTitle: string;
  variantId: string;
  sku: string;
  previousQuantity: number;
  newQuantity: number;
  delta: number;
  reason: string;
  actorStaffId: string;
  actorEmail: string;
  occurredAt: string;
}

export interface ProductReviewRecord {
  id: string;
  productId: string;
  productTitle: string;
  authorName: string;
  city: string;
  rating: number;
  quote: string;
  status: 'PENDING' | 'APPROVED' | 'HIDDEN';
  verifiedPurchase: boolean;
  createdAt: string;
}

interface CatalogStoreData {
  products: CmsProductRecord[];
  inventoryMovements: InventoryMovementRecord[];
  reviews: ProductReviewRecord[];
}

export const CATEGORY_SPEC_TEMPLATES: Record<string, string[]> = {
  watches: ['Movement', 'Dial Colour', 'Strap Material', 'Case Material', 'Display Type', 'Water Resistance'],
  sunglasses: ['Frame Material', 'Lens Type', 'Lens Colour', 'UV Protection'],
  'bags-purses': ['Material', 'Dimensions', 'Compartments', 'Closure'],
  hoodies: ['Size', 'Fabric', 'Fit', 'Colour'],
  belts: ['Material', 'Width', 'Size', 'Buckle Type'],
  bottles: ['Capacity', 'Material', 'Lid Type', 'Insulation'],
};

const CATALOG_STORE_FILE = path.join(os.tmpdir(), 'looktop-catalog-store.json');
const PAYMENTS_STORE_FILE = path.join(os.tmpdir(), 'looktop-payments-store.json');

function hydrateSeedProduct(p: LookTopProduct, idx: number): CmsProductRecord {
  const cat = CATEGORIES.find((c) => c.handle === p.categoryHandle);
  const firstSku = p.variants[0]?.sku || `LT-SKU-${idx + 1}`;
  const imgs: ProductImageMeta[] = (p.gallery?.length ? p.gallery : [p.image]).map((url, i) => ({
    url,
    alt: `${p.title} view ${i + 1}`,
    isPrimary: i === 0,
  }));

  const nowIso = '2026-12-01T09:00:00.000Z';
  const gstNum = Number(p.legalMetrology?.gstRate?.replace(/[^0-9.]/g, '')) || cat?.defaultGSTRate || 18;

  return {
    ...p,
    subtitle: `${p.category} • Owned Curated Collection`,
    shortDescription:
      p.specs?.slice(0, 3).map((s) => `${s.label}: ${s.value}`).join(' • ') ||
      `${p.title} crafted for everyday Indian luxury.`,
    fullDescription:
      p.specs?.map((s) => `${s.label}: ${s.value}`).join('\n') ||
      `Curated ${p.category} piece from LookTop with quality inspection before dispatch.`,
    subcategory: p.category,
    brand: 'LookTop',
    sku: firstSku,
    tags: [p.category.toLowerCase(), 'looktop', 'owned-inventory'],
    status: 'PUBLISHED',
    costPriceInr: Math.round(p.price * 0.55),
    gstRatePercent: gstNum,
    lowStockThreshold: 5,
    imagesMeta: imgs,
    seo: {
      metaTitle: `${p.title} | LookTop`,
      metaDescription: `Shop ${p.title} (${p.category}) at ₹${p.price.toLocaleString('en-IN')} with fast India-wide delivery.`,
    },
    scheduledPublishAt: null,
    archivedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function createInitialCatalogStore(): CatalogStoreData {
  return {
    products: FEATURED_PRODUCTS.map((p, idx) => hydrateSeedProduct(p, idx)),
    inventoryMovements: [],
    reviews: [],
  };
}

function readCatalogStoreSync(): CatalogStoreData {
  try {
    const file = resolveConfiguredDataPath('looktop-catalog-store.json', CATALOG_STORE_FILE);
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw) as CatalogStoreData;
    if (Array.isArray(parsed.products) && parsed.products.length > 0) {
      return {
        products: parsed.products,
        inventoryMovements: Array.isArray(parsed.inventoryMovements) ? parsed.inventoryMovements : [],
        reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      };
    }
  } catch {
    // Seed from FEATURED_PRODUCTS if store not initialized yet
  }
  return createInitialCatalogStore();
}

let catalogQueue: Promise<unknown> = Promise.resolve();

async function withCatalogLock<T>(
  fn: (store: CatalogStoreData) => Promise<T> | T
): Promise<T> {
  const next = catalogQueue.then(async () => {
    const file = resolveConfiguredDataPath('looktop-catalog-store.json', CATALOG_STORE_FILE);
    const store = readCatalogStoreSync();
    const res = await fn(store);
    const tmpFile = `${file}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    await fsp.writeFile(tmpFile, JSON.stringify(store, null, 2), 'utf8');
    await fsp.rename(tmpFile, file);
    return res;
  });
  catalogQueue = next.catch(() => undefined);
  return next;
}

function normalizeProductFields(prod: CmsProductRecord): CmsProductRecord {
  const variants = prod.variants.length > 0 ? prod.variants : [];
  const totalStock = variants.reduce((acc, v) => acc + Math.max(0, Number(v.inventoryQuantity) || 0), 0);
  const primaryVariant = variants[0];
  const imagesMeta = prod.imagesMeta.length > 0
    ? prod.imagesMeta
    : [{ url: prod.image || '/images/hero/hero-watches.webp', alt: prod.title, isPrimary: true }];
  const primaryImg = imagesMeta.find((img) => img.isPrimary)?.url || imagesMeta[0].url;
  const gallery = imagesMeta.map((img) => img.url);

  const scheduledReady =
    prod.status === 'PUBLISHED' &&
    (!prod.scheduledPublishAt || Date.parse(prod.scheduledPublishAt) <= Date.now());

  return {
    ...prod,
    image: primaryImg,
    gallery,
    imagesMeta,
    variantId: primaryVariant?.id || prod.variantId,
    variantTitle: primaryVariant?.title || prod.variantTitle,
    sku: primaryVariant?.sku || prod.sku,
    stockCount: totalStock,
    inStock: totalStock > 0 && scheduledReady,
  };
}

/**
 * Synchronous reader used across Next.js server components & catalog validation.
 */
export function getAllCatalogProductsSync(options?: { includeUnpublished?: boolean }): CmsProductRecord[] {
  const store = readCatalogStoreSync();
  const list = store.products.map(normalizeProductFields);
  if (options?.includeUnpublished) {
    return list;
  }
  const now = Date.now();
  return list.filter(
    (p) =>
      p.status === 'PUBLISHED' &&
      (!p.scheduledPublishAt || Date.parse(p.scheduledPublishAt) <= now)
  );
}

export async function listCatalogProductsAdmin(filters?: {
  search?: string;
  category?: string;
  status?: string;
  stockFilter?: string;
  minPrice?: number;
  maxPrice?: number;
}) {
  return await withCatalogLock((store) => {
    let items = store.products.map(normalizeProductFields);
    const q = filters?.search?.trim().toLowerCase();
    if (q) {
      items = items.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.handle.toLowerCase().includes(q) ||
          p.variants.some((v) => v.sku.toLowerCase().includes(q))
      );
    }
    if (filters?.category && filters.category !== 'ALL') {
      items = items.filter((p) => p.categoryHandle === filters.category);
    }
    if (filters?.status && filters.status !== 'ALL') {
      items = items.filter((p) => p.status === filters.status);
    }
    if (filters?.stockFilter === 'IN_STOCK') {
      items = items.filter((p) => p.stockCount > p.lowStockThreshold);
    } else if (filters?.stockFilter === 'LOW_STOCK') {
      items = items.filter((p) => p.stockCount > 0 && p.stockCount <= p.lowStockThreshold);
    } else if (filters?.stockFilter === 'OUT_OF_STOCK') {
      items = items.filter((p) => p.stockCount <= 0);
    }
    if (typeof filters?.minPrice === 'number' && !Number.isNaN(filters.minPrice)) {
      items = items.filter((p) => p.price >= filters.minPrice!);
    }
    if (typeof filters?.maxPrice === 'number' && !Number.isNaN(filters.maxPrice)) {
      items = items.filter((p) => p.price <= filters.maxPrice!);
    }

    return {
      products: items,
      inventoryMovements: store.inventoryMovements.slice(0, 200),
      reviews: store.reviews,
    };
  });
}

export function slugifyHandle(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export interface UpsertProductPayload {
  title: string;
  subtitle?: string;
  shortDescription?: string;
  fullDescription?: string;
  categoryHandle: string;
  subcategory?: string;
  brand?: string;
  sku: string;
  handle?: string;
  tags?: string[];
  status?: ProductPublishStatus;
  price: number;
  originalPrice: number;
  costPriceInr?: number | null;
  gstRatePercent?: number;
  lowStockThreshold?: number;
  badge?: string;
  imagesMeta: ProductImageMeta[];
  variants: Array<{
    id?: string;
    title: string;
    sku: string;
    price: number;
    originalPrice?: number;
    inventoryQuantity: number;
    attributes: Record<string, string>;
  }>;
  specs: Array<{ label: string; value: string }>;
  seo?: { metaTitle?: string; metaDescription?: string };
  scheduledPublishAt?: string | null;
}

function buildVariantsAndStock(
  payload: UpsertProductPayload,
  existingProduct?: CmsProductRecord
): ProductVariant[] {
  const incoming = Array.isArray(payload.variants) ? payload.variants : [];
  if (incoming.length === 0) {
    return [
      {
        id: existingProduct?.variantId || `var_${crypto.randomBytes(4).toString('hex')}`,
        title: 'Standard',
        sku: payload.sku.trim(),
        price: payload.price,
        originalPrice: payload.originalPrice,
        inventoryQuantity: 10,
        attributes: {},
      },
    ];
  }
  return incoming.map((v, idx) => ({
    id: v.id?.trim() || `var_${crypto.randomBytes(4).toString('hex')}_${idx}`,
    title: v.title.trim() || `Option ${idx + 1}`,
    sku: v.sku.trim() || `${payload.sku.trim()}-${idx + 1}`,
    price: Number(v.price) >= 0 ? Number(v.price) : payload.price,
    originalPrice:
      Number(v.originalPrice) >= 0 ? Number(v.originalPrice) : payload.originalPrice,
    inventoryQuantity: Math.max(0, Math.floor(Number(v.inventoryQuantity) || 0)),
    attributes: v.attributes || {},
  }));
}

export async function createCmsProduct(
  payload: UpsertProductPayload,
  actor: { staffId: string; email: string; activeRole: string; ipAddress: string }
): Promise<
  | { ok: true; product: CmsProductRecord }
  | { ok: false; status: number; code: string; message: string }
> {
  if (!payload.title?.trim() || !payload.categoryHandle) {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Product title and category are required.',
    };
  }
  const cat = CATEGORIES.find((c) => c.handle === payload.categoryHandle);
  if (!cat) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_CATEGORY',
      message: 'Category must be one of the 6 official LookTop categories.',
    };
  }
  if (Number(payload.price) < 0 || Number(payload.originalPrice) < 0) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_PRICE',
      message: 'Selling price and original price must be non-negative.',
    };
  }

  return await withCatalogLock(async (store) => {
    const baseHandle = slugifyHandle(payload.handle?.trim() || payload.title);
    let handle = baseHandle || `product-${Date.now()}`;
    if (store.products.some((p) => p.handle.toLowerCase() === handle.toLowerCase())) {
      handle = `${handle}-${crypto.randomBytes(2).toString('hex')}`;
    }

    const skuTrimmed =
      payload.sku?.trim() || `LT-${cat.handle.slice(0, 3).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const id = `prod_${crypto.randomBytes(5).toString('hex')}`;
    const variants = buildVariantsAndStock({ ...payload, sku: skuTrimmed });
    const nowIso = new Date().toISOString();
    const imagesMeta: ProductImageMeta[] =
      payload.imagesMeta?.length > 0
        ? payload.imagesMeta
        : [{ url: '/images/hero/hero-watches.webp', alt: payload.title.trim(), isPrimary: true }];
    const primaryUrl = imagesMeta.find((i) => i.isPrimary)?.url || imagesMeta[0].url;
    const gstRate = Number(payload.gstRatePercent ?? cat.defaultGSTRate);

    const record = normalizeProductFields({
      id,
      variantId: variants[0].id,
      title: payload.title.trim(),
      subtitle: payload.subtitle?.trim() || `${cat.name} • LookTop Curated`,
      shortDescription: payload.shortDescription?.trim() || '',
      fullDescription: payload.fullDescription?.trim() || '',
      handle,
      category: cat.name,
      categoryHandle: cat.handle,
      subcategory: payload.subcategory?.trim() || cat.name,
      brand: payload.brand?.trim() || 'LookTop',
      sku: skuTrimmed,
      tags: Array.isArray(payload.tags) ? payload.tags : [],
      status: payload.status || 'DRAFT',
      price: Number(payload.price),
      originalPrice: Math.max(Number(payload.price), Number(payload.originalPrice)),
      costPriceInr:
        typeof payload.costPriceInr === 'number' && payload.costPriceInr >= 0
          ? payload.costPriceInr
          : null,
      gstRatePercent: gstRate,
      lowStockThreshold: Math.max(1, Math.floor(Number(payload.lowStockThreshold ?? 5))),
      image: primaryUrl,
      gallery: imagesMeta.map((i) => i.url),
      imagesMeta,
      variantTitle: variants[0].title,
      rating: 5.0,
      reviews: 0,
      badge: payload.badge?.trim() || undefined,
      inStock: true,
      stockCount: variants.reduce((a, v) => a + v.inventoryQuantity, 0),
      variants,
      specs: (payload.specs || []).filter((s) => s.label?.trim() && s.value?.trim()),
      attributes: Object.entries(variants[0].attributes || {}).map(([key, value]) => ({
        key,
        name: key,
        value,
      })),
      legalMetrology: {
        mrp: `₹${Math.max(Number(payload.price), Number(payload.originalPrice)).toLocaleString('en-IN')} (incl. of all taxes)`,
        netQuantity: '1 Unit',
        countryOfOrigin: 'India',
        manufacturer: 'LookTop Retail Pvt. Ltd. / OS7',
        packer: 'LookTop Fulfilment Center, India',
        customerCare: 'support@looktop.in | looktop.in',
        hsnCode: cat.hsnCode,
        gstRate: `${gstRate}%`,
      },
      seo: {
        metaTitle: payload.seo?.metaTitle?.trim() || `${payload.title.trim()} | LookTop`,
        metaDescription:
          payload.seo?.metaDescription?.trim() ||
          `${payload.title.trim()} — curated ${cat.name} by LookTop.`,
      },
      scheduledPublishAt: payload.scheduledPublishAt || null,
      archivedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    store.products.unshift(record);

    for (const v of record.variants) {
      store.inventoryMovements.unshift({
        id: crypto.randomUUID(),
        productId: record.id,
        productTitle: record.title,
        variantId: v.id,
        sku: v.sku,
        previousQuantity: 0,
        newQuantity: v.inventoryQuantity,
        delta: v.inventoryQuantity,
        reason: 'Initial product creation',
        actorStaffId: actor.staffId,
        actorEmail: actor.email,
        occurredAt: nowIso,
      });
    }

    await recordAdminAuditEvent({
      actorStaffId: actor.staffId,
      actorEmail: actor.email,
      actorRole: actor.activeRole,
      action: 'PRODUCT_CREATED',
      targetType: 'PRODUCT',
      targetId: record.id,
      previousValue: null,
      updatedValue: { title: record.title, price: record.price, status: record.status },
      ipAddress: actor.ipAddress,
    });

    return { ok: true, product: record };
  });
}

export async function updateCmsProduct(
  productId: string,
  payload: Partial<UpsertProductPayload>,
  actor: { staffId: string; email: string; activeRole: string; ipAddress: string }
): Promise<
  | { ok: true; product: CmsProductRecord }
  | { ok: false; status: number; code: string; message: string }
> {
  return await withCatalogLock(async (store) => {
    const idx = store.products.findIndex((p) => p.id === productId);
    if (idx === -1) {
      return { ok: false, status: 404, code: 'PRODUCT_NOT_FOUND', message: 'Product not found.' };
    }
    const existing = store.products[idx];
    const nowIso = new Date().toISOString();

    const targetCategory = payload.categoryHandle
      ? CATEGORIES.find((c) => c.handle === payload.categoryHandle)
      : CATEGORIES.find((c) => c.handle === existing.categoryHandle);
    if (!targetCategory) {
      return { ok: false, status: 400, code: 'INVALID_CATEGORY', message: 'Invalid LookTop category.' };
    }

    let nextHandle = existing.handle;
    if (payload.handle && payload.handle.trim() !== existing.handle) {
      const candidate = slugifyHandle(payload.handle);
      if (
        candidate &&
        !store.products.some((p) => p.id !== existing.id && p.handle.toLowerCase() === candidate)
      ) {
        nextHandle = candidate;
      }
    }

    const nextPrice = typeof payload.price === 'number' ? Math.max(0, payload.price) : existing.price;
    const nextOriginalPrice =
      typeof payload.originalPrice === 'number'
        ? Math.max(nextPrice, payload.originalPrice)
        : Math.max(nextPrice, existing.originalPrice);

    const nextVariants = payload.variants
      ? buildVariantsAndStock({ ...(existing as unknown as UpsertProductPayload), ...payload, price: nextPrice, originalPrice: nextOriginalPrice }, existing)
      : existing.variants;

    // Track stock deltas on edited variants
    for (const nextVar of nextVariants) {
      const prevVar = existing.variants.find((v) => v.id === nextVar.id);
      const prevQty = prevVar ? prevVar.inventoryQuantity : 0;
      if (prevQty !== nextVar.inventoryQuantity) {
        store.inventoryMovements.unshift({
          id: crypto.randomUUID(),
          productId: existing.id,
          productTitle: payload.title?.trim() || existing.title,
          variantId: nextVar.id,
          sku: nextVar.sku,
          previousQuantity: prevQty,
          newQuantity: nextVar.inventoryQuantity,
          delta: nextVar.inventoryQuantity - prevQty,
          reason: 'Updated via Product Editor',
          actorStaffId: actor.staffId,
          actorEmail: actor.email,
          occurredAt: nowIso,
        });
      }
    }

    const nextImages =
      payload.imagesMeta && payload.imagesMeta.length > 0 ? payload.imagesMeta : existing.imagesMeta;

    const nextStatus = payload.status ?? existing.status;

    const updated = normalizeProductFields({
      ...existing,
      title: payload.title?.trim() ?? existing.title,
      subtitle: payload.subtitle?.trim() ?? existing.subtitle,
      shortDescription: payload.shortDescription?.trim() ?? existing.shortDescription,
      fullDescription: payload.fullDescription?.trim() ?? existing.fullDescription,
      handle: nextHandle,
      category: targetCategory.name,
      categoryHandle: targetCategory.handle,
      subcategory: payload.subcategory?.trim() ?? existing.subcategory,
      brand: payload.brand?.trim() ?? existing.brand,
      sku: payload.sku?.trim() ?? nextVariants[0]?.sku ?? existing.sku,
      tags: payload.tags ?? existing.tags,
      status: nextStatus,
      archivedAt: nextStatus === 'ARCHIVED' ? existing.archivedAt ?? nowIso : null,
      price: nextPrice,
      originalPrice: nextOriginalPrice,
      costPriceInr:
        payload.costPriceInr !== undefined ? payload.costPriceInr : existing.costPriceInr,
      gstRatePercent: payload.gstRatePercent ?? existing.gstRatePercent,
      lowStockThreshold: payload.lowStockThreshold ?? existing.lowStockThreshold,
      badge: payload.badge !== undefined ? payload.badge?.trim() || undefined : existing.badge,
      imagesMeta: nextImages,
      variants: nextVariants,
      specs:
        payload.specs !== undefined
          ? payload.specs.filter((s) => s.label?.trim() && s.value?.trim())
          : existing.specs,
      seo: {
        metaTitle: payload.seo?.metaTitle?.trim() || existing.seo.metaTitle,
        metaDescription:
          payload.seo?.metaDescription?.trim() || existing.seo.metaDescription,
      },
      scheduledPublishAt:
        payload.scheduledPublishAt !== undefined
          ? payload.scheduledPublishAt
          : existing.scheduledPublishAt,
      updatedAt: nowIso,
    });

    store.products[idx] = updated;

    await recordAdminAuditEvent({
      actorStaffId: actor.staffId,
      actorEmail: actor.email,
      actorRole: actor.activeRole,
      action: existing.price !== updated.price ? 'PRODUCT_PRICE_CHANGED' : 'PRODUCT_EDITED',
      targetType: 'PRODUCT',
      targetId: updated.id,
      previousValue: {
        title: existing.title,
        price: existing.price,
        status: existing.status,
      },
      updatedValue: {
        title: updated.title,
        price: updated.price,
        status: updated.status,
      },
      ipAddress: actor.ipAddress,
    });

    return { ok: true, product: updated };
  });
}

function productHasHistoricalOrders(productId: string): boolean {
  try {
    const payFile = resolveConfiguredDataPath('looktop-payments-store.json', PAYMENTS_STORE_FILE);
    const raw = fs.readFileSync(payFile, 'utf8');
    const data = JSON.parse(raw) as { orders?: Array<{ items?: Array<{ productId?: string }> }> };
    return (data.orders ?? []).some((ord) =>
      (ord.items ?? []).some((item) => item.productId === productId)
    );
  } catch {
    return false;
  }
}

export async function archiveOrDeleteCmsProduct(
  productId: string,
  mode: 'archive' | 'delete',
  actor: { staffId: string; email: string; activeRole: string; ipAddress: string }
): Promise<
  | { ok: true; mode: 'archive' | 'delete' }
  | { ok: false; status: number; code: string; message: string }
> {
  return await withCatalogLock(async (store) => {
    const idx = store.products.findIndex((p) => p.id === productId);
    if (idx === -1) {
      return { ok: false, status: 404, code: 'PRODUCT_NOT_FOUND', message: 'Product not found.' };
    }
    const target = store.products[idx];
    const nowIso = new Date().toISOString();

    if (mode === 'delete') {
      if (productHasHistoricalOrders(target.id)) {
        return {
          ok: false,
          status: 409,
          code: 'PRODUCT_HAS_ORDERS',
          message:
            'This product appears on customer orders and cannot be permanently deleted to protect financial records. Archive it instead.',
        };
      }
      store.products.splice(idx, 1);
      await recordAdminAuditEvent({
        actorStaffId: actor.staffId,
        actorEmail: actor.email,
        actorRole: actor.activeRole,
        action: 'PRODUCT_DELETED',
        targetType: 'PRODUCT',
        targetId: target.id,
        previousValue: { title: target.title, sku: target.sku },
        updatedValue: null,
        ipAddress: actor.ipAddress,
      });
      return { ok: true, mode: 'delete' };
    }

    target.status = 'ARCHIVED';
    target.archivedAt = nowIso;
    target.updatedAt = nowIso;
    store.products[idx] = normalizeProductFields(target);

    await recordAdminAuditEvent({
      actorStaffId: actor.staffId,
      actorEmail: actor.email,
      actorRole: actor.activeRole,
      action: 'PRODUCT_ARCHIVED',
      targetType: 'PRODUCT',
      targetId: target.id,
      previousValue: { status: 'PUBLISHED' },
      updatedValue: { status: 'ARCHIVED' },
      ipAddress: actor.ipAddress,
    });

    return { ok: true, mode: 'archive' };
  });
}

export async function bulkUpdateCmsProducts(
  input: {
    action: 'publish' | 'unpublish' | 'archive' | 'set_category' | 'adjust_stock';
    productIds: string[];
    categoryHandle?: string;
    stockDelta?: number;
  },
  actor: { staffId: string; email: string; activeRole: string; ipAddress: string }
): Promise<{ ok: true; updatedCount: number } | { ok: false; status: number; message: string }> {
  if (!Array.isArray(input.productIds) || input.productIds.length === 0) {
    return { ok: false, status: 400, message: 'Select at least one product.' };
  }

  return await withCatalogLock(async (store) => {
    const nowIso = new Date().toISOString();
    let count = 0;

    for (let i = 0; i < store.products.length; i++) {
      const p = store.products[i];
      if (!input.productIds.includes(p.id)) continue;

      if (input.action === 'publish') {
        p.status = 'PUBLISHED';
        p.archivedAt = null;
      } else if (input.action === 'unpublish') {
        p.status = 'DRAFT';
      } else if (input.action === 'archive') {
        p.status = 'ARCHIVED';
        p.archivedAt = nowIso;
      } else if (input.action === 'set_category' && input.categoryHandle) {
        const cat = CATEGORIES.find((c) => c.handle === input.categoryHandle);
        if (cat) {
          p.category = cat.name;
          p.categoryHandle = cat.handle;
        }
      } else if (input.action === 'adjust_stock' && typeof input.stockDelta === 'number') {
        for (const v of p.variants) {
          const prev = v.inventoryQuantity;
          const nextQty = Math.max(0, prev + Math.trunc(input.stockDelta));
          if (nextQty !== prev) {
            v.inventoryQuantity = nextQty;
            store.inventoryMovements.unshift({
              id: crypto.randomUUID(),
              productId: p.id,
              productTitle: p.title,
              variantId: v.id,
              sku: v.sku,
              previousQuantity: prev,
              newQuantity: nextQty,
              delta: nextQty - prev,
              reason: 'Bulk stock update',
              actorStaffId: actor.staffId,
              actorEmail: actor.email,
              occurredAt: nowIso,
            });
          }
        }
      }
      p.updatedAt = nowIso;
      store.products[i] = normalizeProductFields(p);
      count++;
    }

    await recordAdminAuditEvent({
      actorStaffId: actor.staffId,
      actorEmail: actor.email,
      actorRole: actor.activeRole,
      action: 'BULK_PRODUCT_ACTION',
      targetType: 'PRODUCT_BATCH',
      targetId: `${input.action}:${count}`,
      previousValue: null,
      updatedValue: { action: input.action, productIds: input.productIds },
      ipAddress: actor.ipAddress,
    });

    return { ok: true, updatedCount: count };
  });
}

export async function adjustVariantInventoryStock(
  input: {
    productId: string;
    variantId: string;
    newQuantity: number;
    lowStockThreshold?: number;
    reason: string;
  },
  actor: { staffId: string; email: string; activeRole: string; ipAddress: string }
): Promise<
  | { ok: true; product: CmsProductRecord }
  | { ok: false; status: number; message: string }
> {
  if (!input.reason?.trim()) {
    return { ok: false, status: 400, message: 'A reason is required for stock adjustments.' };
  }
  const qty = Math.max(0, Math.floor(Number(input.newQuantity)));
  if (Number.isNaN(qty)) {
    return { ok: false, status: 400, message: 'Valid non-negative stock quantity is required.' };
  }

  return await withCatalogLock(async (store) => {
    const idx = store.products.findIndex((p) => p.id === input.productId);
    if (idx === -1) {
      return { ok: false, status: 404, message: 'Product not found.' };
    }
    const p = store.products[idx];
    const variant = p.variants.find((v) => v.id === input.variantId);
    if (!variant) {
      return { ok: false, status: 404, message: 'Variant not found.' };
    }
    const nowIso = new Date().toISOString();
    const prevQty = variant.inventoryQuantity;
    variant.inventoryQuantity = qty;
    if (typeof input.lowStockThreshold === 'number' && input.lowStockThreshold >= 0) {
      p.lowStockThreshold = Math.floor(input.lowStockThreshold);
    }
    p.updatedAt = nowIso;
    store.products[idx] = normalizeProductFields(p);

    store.inventoryMovements.unshift({
      id: crypto.randomUUID(),
      productId: p.id,
      productTitle: p.title,
      variantId: variant.id,
      sku: variant.sku,
      previousQuantity: prevQty,
      newQuantity: qty,
      delta: qty - prevQty,
      reason: input.reason.trim(),
      actorStaffId: actor.staffId,
      actorEmail: actor.email,
      occurredAt: nowIso,
    });

    await recordAdminAuditEvent({
      actorStaffId: actor.staffId,
      actorEmail: actor.email,
      actorRole: actor.activeRole,
      action: 'STOCK_ADJUSTED',
      targetType: 'INVENTORY',
      targetId: `${p.id}:${variant.id}`,
      previousValue: { quantity: prevQty },
      updatedValue: { quantity: qty, reason: input.reason.trim() },
      ipAddress: actor.ipAddress,
    });

    return { ok: true, product: store.products[idx] };
  });
}

export async function moderateProductReview(
  reviewId: string,
  status: 'APPROVED' | 'HIDDEN',
  actor: { staffId: string; email: string; activeRole: string; ipAddress: string }
) {
  return await withCatalogLock(async (store) => {
    const rev = store.reviews.find((r) => r.id === reviewId);
    if (!rev) {
      return { ok: false as const, status: 404, message: 'Review not found.' };
    }
    const prev = rev.status;
    rev.status = status;
    await recordAdminAuditEvent({
      actorStaffId: actor.staffId,
      actorEmail: actor.email,
      actorRole: actor.activeRole,
      action: 'REVIEW_MODERATED',
      targetType: 'REVIEW',
      targetId: reviewId,
      previousValue: { status: prev },
      updatedValue: { status },
      ipAddress: actor.ipAddress,
    });
    return { ok: true as const, review: rev };
  });
}

export async function importCatalogProductsBatch(
  rows: Array<{
    title: string;
    categoryHandle: string;
    sku: string;
    price: number;
    originalPrice: number;
    stockQuantity: number;
    status?: ProductPublishStatus;
  }>,
  actor: { staffId: string; email: string; activeRole: string; ipAddress: string }
): Promise<{ imported: number; errors: string[] }> {
  const errors: string[] = [];
  let imported = 0;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r.title?.trim() || !CATEGORIES.some((c) => c.handle === r.categoryHandle)) {
      errors.push(`Row ${i + 1}: Invalid title or categoryHandle '${r.categoryHandle}'.`);
      continue;
    }
    const res = await createCmsProduct(
      {
        title: r.title.trim(),
        categoryHandle: r.categoryHandle,
        sku: r.sku?.trim() || `LT-IMP-${Date.now()}-${i}`,
        price: Number(r.price),
        originalPrice: Number(r.originalPrice || r.price),
        status: r.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT',
        imagesMeta: [
          {
            url: '/images/hero/hero-watches.webp',
            alt: r.title.trim(),
            isPrimary: true,
          },
        ],
        variants: [
          {
            title: 'Standard',
            sku: r.sku?.trim() || `LT-IMP-${Date.now()}-${i}`,
            price: Number(r.price),
            originalPrice: Number(r.originalPrice || r.price),
            inventoryQuantity: Math.max(0, Math.floor(Number(r.stockQuantity) || 0)),
            attributes: {},
          },
        ],
        specs: [],
      },
      actor
    );
    if (res.ok) {
      imported++;
    } else {
      errors.push(`Row ${i + 1}: ${res.message}`);
    }
  }

  return { imported, errors };
}

export async function commitOrderInventoryOnce(input: {
  orderNumber: string;
  items: Array<{ productId: string; variantId: string; quantity: number }>;
  actorId: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  return await withCatalogLock(async (store) => {
    const nowIso = new Date().toISOString();

    for (const item of input.items) {
      const p = store.products.find((prod) => prod.id === item.productId);
      const v = p?.variants.find((variant) => variant.id === item.variantId);
      if (!v) {
        return {
          ok: false as const,
          message: `Variant ${item.variantId} not found while committing inventory.`,
        };
      }
      if (v.inventoryQuantity < item.quantity) {
        return {
          ok: false as const,
          message: `Insufficient stock for ${p?.title ?? item.productId} (${v.title}). Available: ${v.inventoryQuantity}, required: ${item.quantity}.`,
        };
      }
    }

    for (const item of input.items) {
      const idx = store.products.findIndex((prod) => prod.id === item.productId);
      if (idx === -1) continue;
      const prod = store.products[idx];
      const variant = prod.variants.find((v) => v.id === item.variantId);
      if (!variant) continue;

      const prevQty = variant.inventoryQuantity;
      const nextQty = Math.max(0, prevQty - item.quantity);
      variant.inventoryQuantity = nextQty;
      prod.updatedAt = nowIso;
      store.products[idx] = normalizeProductFields(prod);

      store.inventoryMovements.unshift({
        id: crypto.randomUUID(),
        productId: prod.id,
        productTitle: prod.title,
        variantId: variant.id,
        sku: variant.sku,
        previousQuantity: prevQty,
        newQuantity: nextQty,
        delta: nextQty - prevQty,
        reason: `Committed on payment verification for order ${input.orderNumber}`,
        actorStaffId: input.actorId,
        actorEmail: input.actorId,
        occurredAt: nowIso,
      });
    }

    return { ok: true as const };
  });
}

export async function restoreOrderInventoryOnce(input: {
  orderNumber: string;
  items: Array<{ productId: string; variantId: string; quantity: number }>;
  actorId: string;
  reason: string;
}): Promise<void> {
  await withCatalogLock(async (store) => {
    const nowIso = new Date().toISOString();
    for (const item of input.items) {
      const idx = store.products.findIndex((prod) => prod.id === item.productId);
      if (idx === -1) continue;
      const prod = store.products[idx];
      const variant = prod.variants.find((v) => v.id === item.variantId);
      if (!variant) continue;

      const prevQty = variant.inventoryQuantity;
      const nextQty = prevQty + Math.max(0, item.quantity);
      variant.inventoryQuantity = nextQty;
      prod.updatedAt = nowIso;
      store.products[idx] = normalizeProductFields(prod);

      store.inventoryMovements.unshift({
        id: crypto.randomUUID(),
        productId: prod.id,
        productTitle: prod.title,
        variantId: variant.id,
        sku: variant.sku,
        previousQuantity: prevQty,
        newQuantity: nextQty,
        delta: item.quantity,
        reason: `${input.reason} (${input.orderNumber})`,
        actorStaffId: input.actorId,
        actorEmail: input.actorId,
        occurredAt: nowIso,
      });
    }
  });
}
