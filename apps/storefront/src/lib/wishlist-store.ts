import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { getAllCatalogProductsSync } from '@/lib/catalog-store';
import { resolveConfiguredDataPath } from '@/lib/security-utils';

export interface StoredWishlistRecord {
  productId: string;
  variantId?: string;
  addedAt: string;
}

const MEDUSA_BACKEND_URL =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || 'http://localhost:9000';

const STORE_FILE = path.join(os.tmpdir(), 'looktop-customer-wishlists.json');

function getValidProductIds(): Set<string> {
  return new Set(getAllCatalogProductsSync().map((p) => p.id));
}

async function readStore(): Promise<Record<string, StoredWishlistRecord[]>> {
  try {
    const file = resolveConfiguredDataPath('looktop-customer-wishlists.json', STORE_FILE);
    const raw = await fs.readFile(file, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, StoredWishlistRecord[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeStore(store: Record<string, StoredWishlistRecord[]>): Promise<void> {
  const file = resolveConfiguredDataPath('looktop-customer-wishlists.json', STORE_FILE);
  await fs.writeFile(file, JSON.stringify(store, null, 2), 'utf8');
}

function normalizeRecords(records: StoredWishlistRecord[]): StoredWishlistRecord[] {
  const validIds = getValidProductIds();
  const seen = new Set<string>();
  const result: StoredWishlistRecord[] = [];
  for (const r of records) {
    if (!r?.productId || !validIds.has(r.productId) || seen.has(r.productId)) {
      continue;
    }
    seen.add(r.productId);
    result.push({
      productId: r.productId,
      variantId: r.variantId,
      addedAt: r.addedAt || new Date().toISOString(),
    });
  }
  return result;
}

async function tryMedusaWishlistRequest(
  endpoint: string,
  method: 'GET' | 'POST' | 'DELETE',
  customerId: string,
  body?: unknown
): Promise<StoredWishlistRecord[] | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    const internalSecret = process.env.LOOKTOP_INTERNAL_API_SECRET?.trim();
    const res = await fetch(`${MEDUSA_BACKEND_URL}${endpoint}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-looktop-customer-id': customerId,
        ...(internalSecret ? { 'x-looktop-internal-secret': internalSecret } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const data = (await res.json()) as {
      items?: Array<{
        product_id: string;
        variant_id?: string | null;
        added_at?: string;
      }>;
    };
    if (!Array.isArray(data.items)) return null;
    return normalizeRecords(
      data.items.map((item) => ({
        productId: item.product_id,
        variantId: item.variant_id ?? undefined,
        addedAt: item.added_at || new Date().toISOString(),
      }))
    );
  } catch {
    return null;
  }
}

export async function getCustomerWishlist(customerId: string): Promise<StoredWishlistRecord[]> {
  const upstream = await tryMedusaWishlistRequest(
    '/store/looktop/wishlist',
    'GET',
    customerId
  );
  if (upstream) return upstream;

  const store = await readStore();
  return normalizeRecords(store[customerId] ?? []);
}

export async function listAllCustomerWishlistsForAdmin(): Promise<
  Record<string, StoredWishlistRecord[]>
> {
  return await readStore();
}

export async function addCustomerWishlistItem(
  customerId: string,
  productId: string,
  variantId?: string
): Promise<StoredWishlistRecord[]> {
  if (!getValidProductIds().has(productId)) {
    throw new Error('INVALID_PRODUCT_ID');
  }

  const upstream = await tryMedusaWishlistRequest(
    '/store/looktop/wishlist',
    'POST',
    customerId,
    { product_id: productId, variant_id: variantId }
  );
  if (upstream) return upstream;

  const store = await readStore();
  const current = normalizeRecords(store[customerId] ?? []);
  if (!current.some((item) => item.productId === productId)) {
    current.unshift({
      productId,
      variantId,
      addedAt: new Date().toISOString(),
    });
  }
  store[customerId] = current;
  await writeStore(store);
  return current;
}

export async function removeCustomerWishlistItem(
  customerId: string,
  productId: string
): Promise<StoredWishlistRecord[]> {
  const upstream = await tryMedusaWishlistRequest(
    '/store/looktop/wishlist',
    'DELETE',
    customerId,
    { product_id: productId }
  );
  if (upstream) return upstream;

  const store = await readStore();
  const current = normalizeRecords(store[customerId] ?? []);
  const next = current.filter((item) => item.productId !== productId);
  store[customerId] = next;
  await writeStore(store);
  return next;
}

export async function mergeCustomerWishlistItems(
  customerId: string,
  guestItems: Array<{ productId: string; variantId?: string }>
): Promise<StoredWishlistRecord[]> {
  const upstream = await tryMedusaWishlistRequest(
    '/store/looktop/wishlist/merge',
    'POST',
    customerId,
    {
      items: guestItems.map((item) => ({
        product_id: item.productId,
        variant_id: item.variantId ?? null,
      })),
    }
  );
  if (upstream) return upstream;

  const store = await readStore();
  const validIds = getValidProductIds();
  const existing = normalizeRecords(store[customerId] ?? []);
  const seen = new Set(existing.map((item) => item.productId));

  for (const guest of guestItems) {
    if (!guest?.productId || !validIds.has(guest.productId) || seen.has(guest.productId)) {
      continue;
    }
    seen.add(guest.productId);
    existing.push({
      productId: guest.productId,
      variantId: guest.variantId,
      addedAt: new Date().toISOString(),
    });
  }

  store[customerId] = existing;
  await writeStore(store);
  return existing;
}
