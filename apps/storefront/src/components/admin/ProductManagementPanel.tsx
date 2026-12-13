'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { CATEGORIES } from '@looktop/config';
import { adminFetch, getAdminCsrfToken } from '@/lib/admin-client';
import type {
  CmsProductRecord,
  ProductImageMeta,
  ProductPublishStatus,
  ProductReviewRecord,
} from '@/lib/catalog-store';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Archive,
  ExternalLink,
  Upload,
  Check,
  AlertCircle,
  Download,
  FileSpreadsheet,
  Star,
  ArrowUp,
  ArrowDown,
  Package,
  RefreshCw,
  Tag,
} from 'lucide-react';

const SPEC_TEMPLATES: Record<string, string[]> = {
  watches: ['Movement', 'Dial Colour', 'Strap Material', 'Case Material', 'Display Type', 'Water Resistance'],
  sunglasses: ['Frame Material', 'Lens Type', 'Lens Colour', 'UV Protection'],
  'bags-purses': ['Material', 'Dimensions', 'Compartments', 'Closure'],
  hoodies: ['Size', 'Fabric', 'Fit', 'Colour'],
  belts: ['Material', 'Width', 'Size', 'Buckle Type'],
  bottles: ['Capacity', 'Material', 'Lid Type', 'Insulation'],
};

interface ProductManagementPanelProps {
  mode: 'list' | 'create' | 'categories' | 'collections' | 'reviews';
  canWrite: boolean;
  canDelete: boolean;
  initialStatusFilter?: 'ALL' | 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  filterSyncKey?: number;
  onModeChange: (nextNavId: string) => void;
  onCatalogMutated?: () => void;
}

interface EditorFormState {
  id: string | null;
  title: string;
  subtitle: string;
  shortDescription: string;
  fullDescription: string;
  categoryHandle: string;
  subcategory: string;
  brand: string;
  sku: string;
  handle: string;
  tagsText: string;
  status: ProductPublishStatus;
  badge: string;
  price: string;
  originalPrice: string;
  costPriceInr: string;
  gstRatePercent: string;
  lowStockThreshold: string;
  imagesMeta: ProductImageMeta[];
  variants: Array<{
    id?: string;
    title: string;
    sku: string;
    price: string;
    originalPrice: string;
    inventoryQuantity: string;
    attributesText: string;
  }>;
  specs: Array<{ label: string; value: string }>;
  metaTitle: string;
  metaDescription: string;
  scheduledPublishAt: string;
}

function makeEmptyEditorForm(): EditorFormState {
  const defaultCat = CATEGORIES[0]?.handle || 'watches';
  return {
    id: null,
    title: '',
    subtitle: '',
    shortDescription: '',
    fullDescription: '',
    categoryHandle: defaultCat,
    subcategory: '',
    brand: 'LookTop',
    sku: '',
    handle: '',
    tagsText: 'looktop, owned-inventory',
    status: 'DRAFT',
    badge: '',
    price: '',
    originalPrice: '',
    costPriceInr: '',
    gstRatePercent: String(CATEGORIES[0]?.defaultGSTRate ?? 18),
    lowStockThreshold: '5',
    imagesMeta: [],
    variants: [
      {
        title: 'Standard',
        sku: '',
        price: '',
        originalPrice: '',
        inventoryQuantity: '10',
        attributesText: 'colour=Obsidian Black',
      },
    ],
    specs: (SPEC_TEMPLATES[defaultCat] ?? []).map((label) => ({ label, value: '' })),
    metaTitle: '',
    metaDescription: '',
    scheduledPublishAt: '',
  };
}

function productToEditorForm(p: CmsProductRecord): EditorFormState {
  const catFields = SPEC_TEMPLATES[p.categoryHandle] ?? [];
  const mergedSpecs = [...p.specs];
  for (const field of catFields) {
    if (!mergedSpecs.some((s) => s.label.toLowerCase() === field.toLowerCase())) {
      mergedSpecs.push({ label: field, value: '' });
    }
  }

  return {
    id: p.id,
    title: p.title,
    subtitle: p.subtitle || '',
    shortDescription: p.shortDescription || '',
    fullDescription: p.fullDescription || '',
    categoryHandle: p.categoryHandle,
    subcategory: p.subcategory || p.category,
    brand: p.brand || 'LookTop',
    sku: p.sku,
    handle: p.handle,
    tagsText: (p.tags ?? []).join(', '),
    status: p.status,
    badge: p.badge || '',
    price: String(p.price),
    originalPrice: String(p.originalPrice),
    costPriceInr: p.costPriceInr !== null ? String(p.costPriceInr) : '',
    gstRatePercent: String(p.gstRatePercent ?? 18),
    lowStockThreshold: String(p.lowStockThreshold ?? 5),
    imagesMeta: p.imagesMeta?.length
      ? p.imagesMeta
      : [{ url: p.image, alt: p.title, isPrimary: true }],
    variants: p.variants.map((v) => ({
      id: v.id,
      title: v.title,
      sku: v.sku,
      price: String(v.price),
      originalPrice: String(v.originalPrice),
      inventoryQuantity: String(v.inventoryQuantity),
      attributesText: Object.entries(v.attributes || {})
        .map(([k, val]) => `${k}=${val}`)
        .join(', '),
    })),
    specs: mergedSpecs,
    metaTitle: p.seo?.metaTitle || `${p.title} | LookTop`,
    metaDescription: p.seo?.metaDescription || '',
    scheduledPublishAt: p.scheduledPublishAt ? p.scheduledPublishAt.slice(0, 16) : '',
  };
}

function parseAttributesText(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of raw.split(',')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key && val) out[key] = val;
  }
  return out;
}

export default function ProductManagementPanel({
  mode,
  canWrite,
  canDelete,
  initialStatusFilter,
  filterSyncKey,
  onModeChange,
  onCatalogMutated,
}: ProductManagementPanelProps) {
  const [products, setProducts] = useState<CmsProductRecord[]>([]);
  const [reviews, setReviews] = useState<ProductReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter ?? 'ALL');

  useEffect(() => {
    if (initialStatusFilter) {
      setStatusFilter(initialStatusFilter);
      setCurrentPage(1);
    }
  }, [initialStatusFilter, filterSyncKey]);
  const [stockFilter, setStockFilter] = useState('ALL');
  const [sortField, setSortField] = useState<'updatedAt' | 'priceAsc' | 'priceDesc' | 'stockAsc' | 'title'>('updatedAt');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Multi-select Bulk Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkCategory, setBulkCategory] = useState(CATEGORIES[0]?.handle || 'watches');
  const [bulkStockDelta, setBulkStockDelta] = useState('5');

  // Editor state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [form, setForm] = useState<EditorFormState>(makeEmptyEditorForm);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');

  // Confirmation & Import dialogs
  const [deleteTarget, setDeleteTarget] = useState<CmsProductRecord | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importCsvText, setImportCsvText] = useState('title,categoryHandle,sku,price,originalPrice,stockQuantity,status\n');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await adminFetch('/api/admin/products');
      const payload = await res.json();
      if (!res.ok) {
        setErrorMsg(payload?.error?.message || 'Unable to load product catalogue.');
        return;
      }
      setProducts(payload.products ?? []);
      setReviews(payload.reviews ?? []);
    } catch {
      setErrorMsg('Network error loading catalogue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (mode === 'create') {
      setEditingProductId('NEW');
      setForm(makeEmptyEditorForm());
      setErrorMsg(null);
      setStatusMsg(null);
    } else {
      setEditingProductId(null);
    }
  }, [mode]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.sku.toLowerCase().includes(q) &&
        !p.id.toLowerCase().includes(q) &&
        !p.variants.some((v) => v.sku.toLowerCase().includes(q))
      ) {
        return false;
      }
      if (categoryFilter !== 'ALL' && p.categoryHandle !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (stockFilter === 'IN_STOCK' && p.stockCount <= (p.lowStockThreshold ?? 5)) return false;
      if (
        stockFilter === 'LOW_STOCK' &&
        (p.stockCount <= 0 || p.stockCount > (p.lowStockThreshold ?? 5))
      ) {
        return false;
      }
      if (stockFilter === 'OUT_OF_STOCK' && p.stockCount > 0) return false;
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sortField === 'priceAsc') return a.price - b.price;
      if (sortField === 'priceDesc') return b.price - a.price;
      if (sortField === 'stockAsc') return a.stockCount - b.stockCount;
      if (sortField === 'title') return a.title.localeCompare(b.title);
      return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    });
    return list;
  }, [products, searchQuery, categoryFilter, statusFilter, stockFilter, sortField]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const pagedProducts = filteredProducts.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const openEditProduct = (p: CmsProductRecord) => {
    setEditingProductId(p.id);
    setForm(productToEditorForm(p));
    setErrorMsg(null);
    setStatusMsg(null);
  };

  const handleCategorySwitchInForm = (newCatHandle: string) => {
    const cat = CATEGORIES.find((c) => c.handle === newCatHandle);
    const catFields = SPEC_TEMPLATES[newCatHandle] ?? [];
    setForm((prev) => {
      const existingNonEmpty = prev.specs.filter((s) => s.value.trim().length > 0);
      const nextSpecs = [...existingNonEmpty];
      for (const f of catFields) {
        if (!nextSpecs.some((s) => s.label.toLowerCase() === f.toLowerCase())) {
          nextSpecs.push({ label: f, value: '' });
        }
      }
      return {
        ...prev,
        categoryHandle: newCatHandle,
        gstRatePercent: String(cat?.defaultGSTRate ?? prev.gstRatePercent),
        specs: nextSpecs,
      };
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setErrorMsg(null);

    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        headers: {
          'x-looktop-csrf': getAdminCsrfToken(),
        },
        credentials: 'same-origin',
        body: fd,
      });
      const payload = await res.json();
      if (!res.ok) {
        setErrorMsg(payload?.error?.message || 'Image upload failed.');
        return;
      }
      setForm((prev) => ({
        ...prev,
        imagesMeta: [
          ...prev.imagesMeta,
          {
            url: payload.url,
            alt: prev.title || file.name.replace(/\.[^.]+$/, ''),
            isPrimary: prev.imagesMeta.length === 0,
          },
        ],
      }));
    } catch {
      setErrorMsg('Network error uploading image.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (targetStatus: ProductPublishStatus) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const numericPrice = Number(form.price);
    const numericOrig = Number(form.originalPrice || form.price);
    if (!form.title.trim() || Number.isNaN(numericPrice) || numericPrice < 0) {
      setErrorMsg('Enter a valid product title and non-negative selling price.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        shortDescription: form.shortDescription.trim(),
        fullDescription: form.fullDescription.trim(),
        categoryHandle: form.categoryHandle,
        subcategory: form.subcategory.trim(),
        brand: form.brand.trim() || 'LookTop',
        sku: form.sku.trim(),
        handle: form.handle.trim(),
        tags: form.tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        status: targetStatus,
        badge: form.badge.trim(),
        price: numericPrice,
        originalPrice: Number.isNaN(numericOrig) ? numericPrice : numericOrig,
        costPriceInr: form.costPriceInr ? Number(form.costPriceInr) : null,
        gstRatePercent: Number(form.gstRatePercent) || 18,
        lowStockThreshold: Math.max(1, Math.floor(Number(form.lowStockThreshold) || 5)),
        imagesMeta: form.imagesMeta,
        variants: form.variants.map((v) => ({
          id: v.id,
          title: v.title.trim() || 'Standard',
          sku: v.sku.trim() || form.sku.trim(),
          price: Number(v.price || numericPrice),
          originalPrice: Number(v.originalPrice || numericOrig || numericPrice),
          inventoryQuantity: Math.max(0, Math.floor(Number(v.inventoryQuantity) || 0)),
          attributes: parseAttributesText(v.attributesText),
        })),
        specs: form.specs.filter((s) => s.label.trim() && s.value.trim()),
        seo: {
          metaTitle: form.metaTitle.trim(),
          metaDescription: form.metaDescription.trim(),
        },
        scheduledPublishAt: form.scheduledPublishAt
          ? new Date(form.scheduledPublishAt).toISOString()
          : null,
      };

      const isNew = !form.id;
      const res = await adminFetch(
        isNew ? '/api/admin/products' : `/api/admin/products/${form.id}`,
        {
          method: isNew ? 'POST' : 'PATCH',
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message || 'Unable to save product.');
        return;
      }

      setStatusMsg(
        isNew
          ? `Product "${data.product.title}" created (${data.product.status}).`
          : `Updated "${data.product.title}" — live storefront synchronized.`
      );
      await loadProducts();
      onCatalogMutated?.();
      if (isNew) {
        setForm(productToEditorForm(data.product));
        setEditingProductId(data.product.id);
      } else {
        setForm(productToEditorForm(data.product));
      }
    } catch {
      setErrorMsg('Network error saving product.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeleteOrArchive = async (actionMode: 'archive' | 'delete') => {
    if (!deleteTarget) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await adminFetch(
      `/api/admin/products/${deleteTarget.id}?mode=${actionMode}`,
      { method: 'DELETE' }
    );
    const payload = await res.json();
    if (!res.ok) {
      setErrorMsg(payload?.error?.message || 'Unable to process product removal.');
      setDeleteTarget(null);
      return;
    }
    setStatusMsg(
      actionMode === 'delete'
        ? `Permanently deleted "${deleteTarget.title}".`
        : `Archived "${deleteTarget.title}" (removed from public storefront while preserving order records).`
    );
    setDeleteTarget(null);
    await loadProducts();
    onCatalogMutated?.();
  };

  const handleBulkAction = async (
    action: 'publish' | 'unpublish' | 'archive' | 'set_category' | 'adjust_stock'
  ) => {
    if (selectedIds.length === 0) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await adminFetch('/api/admin/products/bulk', {
      method: 'POST',
      body: JSON.stringify({
        action,
        productIds: selectedIds,
        categoryHandle: action === 'set_category' ? bulkCategory : undefined,
        stockDelta: action === 'adjust_stock' ? Number(bulkStockDelta) || 0 : undefined,
      }),
    });
    const payload = await res.json();
    if (!res.ok) {
      setErrorMsg(payload?.error?.message || 'Bulk action failed.');
      return;
    }
    setStatusMsg(`Applied "${action}" across ${payload.updatedCount} product(s).`);
    setSelectedIds([]);
    await loadProducts();
    onCatalogMutated?.();
  };

  const handleExportCsv = () => {
    const header = ['id', 'title', 'categoryHandle', 'sku', 'price', 'originalPrice', 'stockQuantity', 'status'];
    const lines = products.map((p) =>
      [
        p.id,
        `"${p.title.replace(/"/g, '""')}"`,
        p.categoryHandle,
        p.sku,
        p.price,
        p.originalPrice,
        p.stockCount,
        p.status,
      ].join(',')
    );
    const csv = [header.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `looktop-catalogue-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    const lines = importCsvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      setErrorMsg('Provide header row + at least 1 product row.');
      return;
    }
    const rows = lines.slice(1).map((line) => {
      const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      return {
        title: cols[0] ?? '',
        categoryHandle: cols[1] ?? 'watches',
        sku: cols[2] ?? '',
        price: Number(cols[3] ?? 0),
        originalPrice: Number(cols[4] ?? cols[3] ?? 0),
        stockQuantity: Number(cols[5] ?? 10),
        status: (cols[6]?.toUpperCase() === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT') as ProductPublishStatus,
      };
    });

    const res = await adminFetch('/api/admin/products/import', {
      method: 'POST',
      body: JSON.stringify({ rows }),
    });
    const payload = await res.json();
    if (!res.ok) {
      setErrorMsg(payload?.error?.message || 'CSV import failed.');
      return;
    }
    setImportOpen(false);
    setStatusMsg(
      `Imported ${payload.imported} product(s).` +
        (payload.errors?.length ? ` Warnings: ${payload.errors.join(' | ')}` : '')
    );
    await loadProducts();
    onCatalogMutated?.();
  };

  // RENDER CATEGORIES / COLLECTIONS SUMMARY VIEW
  if (!editingProductId && (mode === 'categories' || mode === 'collections')) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Tag className="w-5 h-5 text-looktop-orange" />
              <span>
                {mode === 'categories'
                  ? 'Official Categories (6 Categories)'
                  : 'Curated Collections & Merchandise'}
              </span>
            </h2>
            <p className="text-xs text-stone-400 mt-0.5">
              Live product counts, SKUs, and GST/HSN configuration synchronized with the storefront.
            </p>
          </div>
          {canWrite && (
            <button
              type="button"
              onClick={() => onModeChange('catalogue-add')}
              className="px-4 py-2 rounded-xl bg-looktop-orange hover:bg-looktop-orange-hover text-xs font-bold text-white flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map((cat) => {
            const catProducts = products.filter((p) => p.categoryHandle === cat.handle);
            const publishedCount = catProducts.filter((p) => p.status === 'PUBLISHED').length;
            const totalStock = catProducts.reduce((a, p) => a + p.stockCount, 0);
            return (
              <div
                key={cat.id}
                className="bg-[#111114] border border-stone-800 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">{cat.name}</h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-stone-900 text-stone-300 border border-stone-800">
                    HSN {cat.hsnCode} • {cat.defaultGSTRate}% GST
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs bg-black/50 border border-stone-800/80 rounded-xl p-2.5 text-center">
                  <div>
                    <span className="text-stone-400 text-[10px] block">Products</span>
                    <strong className="text-white">{catProducts.length}</strong>
                  </div>
                  <div>
                    <span className="text-stone-400 text-[10px] block">Published</span>
                    <strong className="text-emerald-400">{publishedCount}</strong>
                  </div>
                  <div>
                    <span className="text-stone-400 text-[10px] block">Units</span>
                    <strong className="text-looktop-orange">{totalStock}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat.handle);
                    onModeChange('catalogue-products');
                  }}
                  className="w-full py-2 rounded-xl border border-stone-700 hover:border-looktop-orange text-xs font-bold text-stone-200 hover:text-white transition-colors"
                >
                  Filter Products in {cat.name} →
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // RENDER REVIEWS MODERATION
  if (!editingProductId && mode === 'reviews') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Star className="w-5 h-5 text-looktop-orange" />
            <span>Product Reviews &amp; Customer Proof Moderation</span>
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Only genuine verified-purchase customer reviews approved here appear on product pages.
          </p>
        </div>

        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-6 text-center space-y-2">
          {reviews.length === 0 ? (
            <>
              <p className="text-sm font-bold text-white">No Customer Reviews Awaiting Moderation</p>
              <p className="text-xs text-stone-400 max-w-md mx-auto">
                LookTop never displays fabricated reviews. Real customer submissions and approved
                WhatsApp/delivery photos will populate this queue for approval.
              </p>
            </>
          ) : (
            <div className="space-y-3 text-left">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-black border border-stone-800 rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">
                      {rev.authorName} ({rev.city}) • {rev.rating}/5 ★
                    </p>
                    <p className="text-stone-300 mt-0.5">{rev.quote}</p>
                    <p className="text-[11px] text-stone-500 mt-1">{rev.productTitle}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-stone-900 text-stone-300">
                      {rev.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // RENDER FULL ADD / EDIT PRODUCT FORM
  if (editingProductId) {
    const discountPct =
      Number(form.originalPrice) > Number(form.price)
        ? Math.round(
            ((Number(form.originalPrice) - Number(form.price)) / Number(form.originalPrice)) * 100
          )
        : 0;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Package className="w-5 h-5 text-looktop-orange" />
              <span>{form.id ? `Edit Product — ${form.title}` : 'Add New Product'}</span>
            </h2>
            <p className="text-xs text-stone-400 mt-0.5">
              Changes save directly to LookTop&apos;s catalog engine and synchronize to storefront pages &amp;
              checkout validation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {form.handle && form.id && (
              <Link
                href={`/products/${form.handle}`}
                target="_blank"
                className="px-3.5 py-2 rounded-xl border border-stone-700 hover:border-looktop-orange text-xs font-bold text-stone-200 flex items-center gap-1.5"
              >
                <span>Preview on Storefront</span>
                <ExternalLink className="w-3.5 h-3.5 text-looktop-orange" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingProductId(null);
                onModeChange('catalogue-products');
              }}
              className="px-3.5 py-2 rounded-xl border border-stone-700 text-xs font-semibold text-stone-300"
            >
              ← Back to All Products
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="bg-red-950/50 border border-red-700/60 rounded-xl p-3 text-xs text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}
        {statusMsg && (
          <div className="bg-emerald-950/50 border border-emerald-700/60 rounded-xl p-3 text-xs text-emerald-200 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Section 1: Basic Information */}
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white border-b border-stone-800 pb-2">
            1. Product Basic Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
            <div>
              <label className="block text-stone-300 font-semibold mb-1">Product Name *</label>
              <input
                type="text"
                data-testid="product-form-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Obsidian Automatic Chronograph Watch"
                className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-300 font-semibold mb-1">Subtitle</label>
              <input
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="e.g. Sapphire Coated Crystal • 316L Steel"
                className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-300 font-semibold mb-1">Category *</label>
              <select
                data-testid="product-form-category"
                value={form.categoryHandle}
                onChange={(e) => handleCategorySwitchInForm(e.target.value)}
                className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.handle}>
                    {c.name} (HSN {c.hsnCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-stone-300 font-semibold mb-1">Primary SKU</label>
              <input
                type="text"
                data-testid="product-form-sku"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="e.g. LT-WAT-101"
                className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-stone-300 font-semibold mb-1">Brand / Badge</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  placeholder="LookTop"
                  className="bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-white"
                />
                <input
                  type="text"
                  value={form.badge}
                  onChange={(e) => setForm({ ...form, badge: e.target.value })}
                  placeholder="Badge (e.g. New Arrival)"
                  className="bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-stone-300 font-semibold mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={form.tagsText}
                onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-stone-300 font-semibold mb-1">Short Description</label>
              <input
                type="text"
                value={form.shortDescription}
                onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-stone-300 font-semibold mb-1">Full Description</label>
              <textarea
                rows={3}
                value={form.fullDescription}
                onChange={(e) => setForm({ ...form, fullDescription: e.target.value })}
                className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Pricing, Tax & Thresholds */}
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-stone-800 pb-2">
            <h3 className="text-sm font-bold text-white">2. Pricing, Cost &amp; GST Configuration</h3>
            {discountPct > 0 && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-700/60 text-emerald-300">
                {discountPct}% Discount off MRP
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div>
              <label className="block text-stone-300 font-semibold mb-1">Selling Price (₹) *</label>
              <input
                type="number"
                min={0}
                data-testid="product-form-price"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-white font-bold"
              />
            </div>
            <div>
              <label className="block text-stone-300 font-semibold mb-1">Original MRP (₹)</label>
              <input
                type="number"
                min={0}
                data-testid="product-form-original-price"
                value={form.originalPrice}
                onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-300 font-semibold mb-1">Unit Cost (₹)</label>
              <input
                type="number"
                min={0}
                value={form.costPriceInr}
                onChange={(e) => setForm({ ...form, costPriceInr: e.target.value })}
                className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-300 font-semibold mb-1">GST Rate (%)</label>
              <input
                type="number"
                min={0}
                value={form.gstRatePercent}
                onChange={(e) => setForm({ ...form, gstRatePercent: e.target.value })}
                className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-300 font-semibold mb-1">Low-Stock Alert</label>
              <input
                type="number"
                min={1}
                value={form.lowStockThreshold}
                onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-white"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Product Images */}
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white border-b border-stone-800 pb-2">
            3. Product Images &amp; Gallery Order
          </h3>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{uploadingImage ? 'Uploading...' : 'Upload PNG / JPG / WEBP'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>

            <div className="flex flex-1 min-w-[240px] gap-2">
              <input
                type="text"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="Or paste /images/... path or image URL"
                className="flex-1 bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newImageUrl.trim()) return;
                  setForm((prev) => ({
                    ...prev,
                    imagesMeta: [
                      ...prev.imagesMeta,
                      {
                        url: newImageUrl.trim(),
                        alt: prev.title || 'LookTop product image',
                        isPrimary: prev.imagesMeta.length === 0,
                      },
                    ],
                  }));
                  setNewImageUrl('');
                }}
                className="px-3.5 py-2 rounded-xl border border-stone-700 hover:border-looktop-orange font-bold text-white"
              >
                Add URL
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {form.imagesMeta.map((img, idx) => (
              <div
                key={`${img.url}-${idx}`}
                className={`bg-black border rounded-xl p-3 space-y-2 text-xs ${
                  img.isPrimary ? 'border-looktop-orange' : 'border-stone-800'
                }`}
              >
                <div className="relative h-32 w-full rounded-lg overflow-hidden bg-[#18181b] flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.alt}
                    className="h-full w-full object-contain"
                  />
                  {img.isPrimary && (
                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-looktop-orange text-white text-[10px] font-bold">
                      Primary
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={img.alt}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      imagesMeta: prev.imagesMeta.map((item, i) =>
                        i === idx ? { ...item, alt: e.target.value } : item
                      ),
                    }))
                  }
                  placeholder="SEO alt text"
                  className="w-full bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-1.5 text-[11px] text-white"
                />
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        imagesMeta: prev.imagesMeta.map((item, i) => ({
                          ...item,
                          isPrimary: i === idx,
                        })),
                      }))
                    }
                    className="text-[11px] font-bold text-looktop-orange hover:underline"
                  >
                    Set Primary
                  </button>
                  <div className="flex items-center gap-1">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => {
                            const next = [...prev.imagesMeta];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            return { ...prev, imagesMeta: next };
                          })
                        }
                        className="p-1 rounded bg-stone-900 text-stone-300"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                    )}
                    {idx < form.imagesMeta.length - 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => {
                            const next = [...prev.imagesMeta];
                            [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                            return { ...prev, imagesMeta: next };
                          })
                        }
                        className="p-1 rounded bg-stone-900 text-stone-300"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          imagesMeta: prev.imagesMeta.filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-1 rounded bg-red-950/60 text-red-300"
                      title="Remove Image"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Variants */}
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-stone-800 pb-2">
            <h3 className="text-sm font-bold text-white">4. Variants, SKUs &amp; Stock</h3>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  variants: [
                    ...prev.variants,
                    {
                      title: `Variant ${prev.variants.length + 1}`,
                      sku: `${prev.sku || 'LT-SKU'}-${prev.variants.length + 1}`,
                      price: prev.price,
                      originalPrice: prev.originalPrice,
                      inventoryQuantity: '10',
                      attributesText: 'colour=Matte Black',
                    },
                  ],
                }))
              }
              className="px-3 py-1.5 rounded-lg bg-black border border-stone-700 hover:border-looktop-orange text-xs font-bold text-white"
            >
              + Add Variant
            </button>
          </div>
          <div className="space-y-3">
            {form.variants.map((v, idx) => (
              <div
                key={v.id || idx}
                className="bg-black border border-stone-800 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-6 gap-2.5 text-xs items-end"
              >
                <div>
                  <label className="text-[10px] text-stone-400 block mb-1">Variant Title</label>
                  <input
                    type="text"
                    value={v.title}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        variants: prev.variants.map((item, i) =>
                          i === idx ? { ...item, title: e.target.value } : item
                        ),
                      }))
                    }
                    className="w-full bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-1.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-stone-400 block mb-1">SKU</label>
                  <input
                    type="text"
                    value={v.sku}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        variants: prev.variants.map((item, i) =>
                          i === idx ? { ...item, sku: e.target.value } : item
                        ),
                      }))
                    }
                    className="w-full bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-stone-400 block mb-1">Price (₹)</label>
                  <input
                    type="number"
                    value={v.price}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        variants: prev.variants.map((item, i) =>
                          i === idx ? { ...item, price: e.target.value } : item
                        ),
                      }))
                    }
                    className="w-full bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-1.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-stone-400 block mb-1">Stock</label>
                  <input
                    type="number"
                    min={0}
                    data-testid={`variant-stock-input-${idx}`}
                    value={v.inventoryQuantity}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        variants: prev.variants.map((item, i) =>
                          i === idx ? { ...item, inventoryQuantity: e.target.value } : item
                        ),
                      }))
                    }
                    className="w-full bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-1.5 text-white font-bold"
                  />
                </div>
                <div className="sm:col-span-2 flex gap-2">
                  <div className="flex-1">
                    <label className="text-[10px] text-stone-400 block mb-1">
                      Attributes (key=val, comma-separated)
                    </label>
                    <input
                      type="text"
                      value={v.attributesText}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((item, i) =>
                            i === idx ? { ...item, attributesText: e.target.value } : item
                          ),
                        }))
                      }
                      className="w-full bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                  {form.variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.filter((_, i) => i !== idx),
                        }))
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-red-950/60 text-red-300 self-end"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 5: Category-Specific Specifications */}
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-stone-800 pb-2">
            <h3 className="text-sm font-bold text-white">
              5. Category Specifications ({CATEGORIES.find((c) => c.handle === form.categoryHandle)?.name})
            </h3>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  specs: [...prev.specs, { label: '', value: '' }],
                }))
              }
              className="text-xs font-bold text-looktop-orange hover:underline"
            >
              + Custom Field
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {form.specs.map((sp, idx) => (
              <div key={`${sp.label}-${idx}`} className="flex gap-2">
                <input
                  type="text"
                  value={sp.label}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      specs: prev.specs.map((item, i) =>
                        i === idx ? { ...item, label: e.target.value } : item
                      ),
                    }))
                  }
                  placeholder="Specification"
                  className="w-2/5 bg-black border border-stone-800 rounded-xl px-3 py-2 text-stone-300 font-semibold"
                />
                <input
                  type="text"
                  value={sp.value}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      specs: prev.specs.map((item, i) =>
                        i === idx ? { ...item, value: e.target.value } : item
                      ),
                    }))
                  }
                  placeholder={`Enter ${sp.label || 'value'}`}
                  className="flex-1 bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-white"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Section 6: SEO & Publish Actions */}
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white border-b border-stone-800 pb-2">
            6. SEO, Scheduling &amp; Publishing
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-stone-300 font-semibold mb-1">URL Slug</label>
              <input
                type="text"
                value={form.handle}
                onChange={(e) => setForm({ ...form, handle: e.target.value })}
                placeholder="auto-generated-from-title"
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-stone-300 font-semibold mb-1">Meta Title</label>
              <input
                type="text"
                value={form.metaTitle}
                onChange={(e) => setForm({ ...form, metaTitle: e.target.value })}
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-300 font-semibold mb-1">
                Schedule Publish (Optional)
              </label>
              <input
                type="datetime-local"
                value={form.scheduledPublishAt}
                onChange={(e) => setForm({ ...form, scheduledPublishAt: e.target.value })}
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-stone-300 font-semibold mb-1">Meta Description</label>
              <input
                type="text"
                value={form.metaDescription}
                onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-stone-800">
            <button
              type="button"
              disabled={saving || !canWrite}
              data-testid="product-save-draft-btn"
              onClick={() => handleSaveProduct('DRAFT')}
              className="px-4 py-2.5 rounded-xl border border-stone-700 hover:border-white text-xs font-bold text-stone-200 disabled:opacity-50"
            >
              Save as Draft
            </button>
            <button
              type="button"
              disabled={saving || !canWrite}
              data-testid="product-publish-btn"
              onClick={() => handleSaveProduct('PUBLISHED')}
              className="px-5 py-2.5 rounded-xl bg-looktop-orange hover:bg-looktop-orange-hover text-xs font-bold text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Publish Live to Storefront'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // RENDER ALL PRODUCTS TABLE & BULK TOOLS
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Package className="w-5 h-5 text-looktop-orange" />
            <span>All Products ({filteredProducts.length})</span>
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Search, filter, bulk-update, import/export CSV, or edit live storefront products.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2 rounded-xl border border-stone-800 bg-[#18181b] hover:border-stone-600 text-xs font-semibold text-stone-200 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          {canWrite && (
            <>
              <button
                type="button"
                onClick={() => setImportOpen(true)}
                className="px-3 py-2 rounded-xl border border-stone-800 bg-[#18181b] hover:border-stone-600 text-xs font-semibold text-stone-200 flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Import CSV</span>
              </button>
              <button
                type="button"
                data-testid="add-new-product-btn"
                onClick={() => {
                  setEditingProductId('NEW');
                  setForm(makeEmptyEditorForm());
                }}
                className="px-4 py-2 rounded-xl bg-looktop-orange hover:bg-looktop-orange-hover text-xs font-bold text-white flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-950/50 border border-red-700/60 text-red-200 rounded-xl p-3 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div className="bg-emerald-950/50 border border-emerald-700/60 text-emerald-200 rounded-xl p-3 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="bg-[#111114] border border-stone-800 rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
        <div className="lg:col-span-2 relative">
          <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            data-testid="products-search-input"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search name, SKU, or product ID..."
            className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl pl-8 pr-3 py-2 text-white"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
        >
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.handle}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </select>

        <select
          value={stockFilter}
          onChange={(e) => {
            setStockFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
        >
          <option value="ALL">All Stock</option>
          <option value="IN_STOCK">In Stock</option>
          <option value="LOW_STOCK">Low Stock</option>
          <option value="OUT_OF_STOCK">Out of Stock</option>
        </select>

        <select
          value={sortField}
          onChange={(e) => setSortField(e.target.value as typeof sortField)}
          className="bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
        >
          <option value="updatedAt">Recently Updated</option>
          <option value="title">Name (A–Z)</option>
          <option value="priceAsc">Price: Low to High</option>
          <option value="priceDesc">Price: High to Low</option>
          <option value="stockAsc">Lowest Stock First</option>
        </select>
      </div>

      {/* Bulk Action Strip */}
      {selectedIds.length > 0 && canWrite && (
        <div className="bg-[#18181b] border border-looktop-orange/50 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-white">{selectedIds.length} product(s) selected</span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleBulkAction('publish')}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-950/70 border border-emerald-700/60 text-emerald-300 font-bold"
            >
              Publish
            </button>
            <button
              type="button"
              onClick={() => handleBulkAction('unpublish')}
              className="px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-stone-200 font-bold"
            >
              Set Draft
            </button>
            <button
              type="button"
              onClick={() => handleBulkAction('archive')}
              className="px-2.5 py-1.5 rounded-lg bg-amber-950/60 border border-amber-700/60 text-amber-300 font-bold"
            >
              Archive
            </button>
            <div className="flex items-center gap-1">
              <select
                value={bulkCategory}
                onChange={(e) => setBulkCategory(e.target.value)}
                className="bg-black border border-stone-700 rounded-lg px-2 py-1 text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.handle}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleBulkAction('set_category')}
                className="px-2.5 py-1 rounded-lg bg-black border border-stone-700 text-looktop-orange font-bold"
              >
                Move Category
              </button>
            </div>
            <div className="flex items-center gap-1">
              <input
                type="number"
                value={bulkStockDelta}
                onChange={(e) => setBulkStockDelta(e.target.value)}
                className="w-16 bg-black border border-stone-700 rounded-lg px-2 py-1 text-white"
              />
              <button
                type="button"
                onClick={() => handleBulkAction('adjust_stock')}
                className="px-2.5 py-1 rounded-lg bg-black border border-stone-700 text-white font-bold"
              >
                Adjust Stock
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Catalogue Table */}
      <div className="bg-[#111114] border border-stone-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-[#18181b] border-b border-stone-800 text-stone-400">
                <th className="p-3 w-10">
                  <input
                    type="checkbox"
                    checked={
                      pagedProducts.length > 0 &&
                      pagedProducts.every((p) => selectedIds.includes(p.id))
                    }
                    onChange={(e) =>
                      setSelectedIds(
                        e.target.checked ? pagedProducts.map((p) => p.id) : []
                      )
                    }
                  />
                </th>
                <th className="p-3 font-bold">Product</th>
                <th className="p-3 font-bold">Category</th>
                <th className="p-3 font-bold">Pricing (INR)</th>
                <th className="p-3 font-bold">Stock</th>
                <th className="p-3 font-bold">Status</th>
                <th className="p-3 font-bold">Updated</th>
                <th className="p-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800/80">
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-stone-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-looktop-orange" />
                    Loading catalogue...
                  </td>
                </tr>
              ) : pagedProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-stone-400">
                    No matching products found.
                  </td>
                </tr>
              ) : (
                pagedProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked
                              ? [...prev, p.id]
                              : prev.filter((id) => id !== p.id)
                          )
                        }
                      />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.image}
                          alt={p.title}
                          className="w-11 h-11 rounded-lg object-cover bg-black border border-stone-800 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate max-w-[230px]">
                            {p.title}
                          </p>
                          <p className="text-[10px] font-mono text-stone-400">
                            {p.sku} • {p.variants.length} var
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-stone-300">{p.category}</td>
                    <td className="p-3">
                      <p className="font-bold text-white">
                        ₹{p.price.toLocaleString('en-IN')}
                      </p>
                      {p.originalPrice > p.price && (
                        <p className="text-[10px] text-stone-500 line-through">
                          ₹{p.originalPrice.toLocaleString('en-IN')}
                        </p>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`font-bold ${
                          p.stockCount <= 0
                            ? 'text-red-400'
                            : p.stockCount <= (p.lowStockThreshold ?? 5)
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                        }`}
                      >
                        {p.stockCount} units
                      </span>
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          p.status === 'PUBLISHED'
                            ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                            : p.status === 'DRAFT'
                            ? 'bg-amber-950/60 border-amber-700/60 text-amber-300'
                            : 'bg-stone-900 border-stone-700 text-stone-400'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="p-3 text-[11px] text-stone-400 whitespace-nowrap">
                      {new Date(p.updatedAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                      <Link
                        href={`/products/${p.handle}`}
                        target="_blank"
                        className="inline-flex p-1.5 rounded-lg bg-black border border-stone-800 hover:border-looktop-orange text-stone-300"
                        title="View Live Page"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                      {canWrite && (
                        <button
                          type="button"
                          data-testid={`edit-product-${p.id}`}
                          onClick={() => openEditProduct(p)}
                          className="inline-flex p-1.5 rounded-lg bg-black border border-stone-800 hover:border-looktop-orange text-looktop-orange"
                          title="Edit Product"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          data-testid={`delete-product-${p.id}`}
                          onClick={() => setDeleteTarget(p)}
                          className="inline-flex p-1.5 rounded-lg bg-black border border-stone-800 hover:border-red-500 text-red-400"
                          title="Archive / Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-stone-800 flex items-center justify-between text-xs text-stone-400">
            <span>
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg border border-stone-800 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded-lg border border-stone-800 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete / Archive Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">
              Archive or Delete &ldquo;{deleteTarget.title}&rdquo;
            </h3>
            <p className="text-xs text-stone-400 leading-relaxed">
              Archiving hides this product from the live storefront while preserving all
              historical orders and ledger references. Permanent deletion is blocked automatically
              if the product appears on any order.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-stone-700 text-xs font-semibold text-stone-300"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="confirm-archive-product-btn"
                onClick={() => handleConfirmDeleteOrArchive('archive')}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white flex items-center gap-1"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>Archive Safely</span>
              </button>
              <button
                type="button"
                data-testid="confirm-delete-product-btn"
                onClick={() => handleConfirmDeleteOrArchive('delete')}
                className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      {importOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleImportCsv}
            className="w-full max-w-lg bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4"
          >
            <h3 className="text-sm font-bold text-white">Bulk Import Products (CSV)</h3>
            <textarea
              rows={6}
              value={importCsvText}
              onChange={(e) => setImportCsvText(e.target.value)}
              className="w-full bg-black border border-stone-800 rounded-xl p-3 font-mono text-[11px] text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-stone-700 text-xs font-semibold text-stone-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-looktop-orange text-xs font-bold text-white"
              >
                Validate &amp; Import
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
