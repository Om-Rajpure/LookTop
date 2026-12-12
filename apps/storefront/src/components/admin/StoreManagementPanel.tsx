'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { CATEGORIES } from '@looktop/config';
import { adminFetch, getAdminCsrfToken } from '@/lib/admin-client';
import type { StoreCmsConfig } from '@/lib/cms-store';
import type { CmsProductRecord } from '@/lib/catalog-store';
import {
  Store,
  Upload,
  ExternalLink,
  Check,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Eye,
  Truck,
  RotateCcw,
  Phone,
  Sparkles,
} from 'lucide-react';

interface StoreManagementPanelProps {
  section:
    | 'homepage'
    | 'hero'
    | 'trending'
    | 'new-arrivals'
    | 'nav'
    | 'content'
    | 'shipping'
    | 'returns'
    | 'contact';
  canWriteCms: boolean;
  canWriteSettings: boolean;
}

export default function StoreManagementPanel({
  section,
  canWriteCms,
  canWriteSettings,
}: StoreManagementPanelProps) {
  const [cms, setCms] = useState<StoreCmsConfig | null>(null);
  const [products, setProducts] = useState<CmsProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [cmsRes, prodRes] = await Promise.all([
        adminFetch('/api/admin/cms'),
        adminFetch('/api/admin/products'),
      ]);
      const cmsData = await cmsRes.json();
      if (cmsRes.ok && cmsData?.cms) {
        setCms(cmsData.cms as StoreCmsConfig);
      }
      const prodData = await prodRes.json().catch(() => ({}));
      if (prodRes.ok && Array.isArray(prodData?.products)) {
        setProducts(prodData.products as CmsProductRecord[]);
      }
    } catch {
      setErrorMsg('Unable to load store management configuration.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (successMessage = 'Storefront CMS saved and published live!') => {
    if (!cms) return;
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await adminFetch('/api/admin/cms', {
        method: 'PUT',
        body: JSON.stringify(cms),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message || 'Unable to save CMS configuration.');
        return;
      }
      setCms(data.cms as StoreCmsConfig);
      setStatusMsg(successMessage);
    } catch {
      setErrorMsg('Network error saving CMS changes.');
    } finally {
      setSaving(false);
    }
  };

  const uploadSlideOrBannerImage = async (
    file: File,
    onDone: (url: string) => void
  ) => {
    setErrorMsg(null);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/media/upload', {
      method: 'POST',
      headers: { 'x-looktop-csrf': getAdminCsrfToken() },
      credentials: 'same-origin',
      body: fd,
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data?.error?.message || 'Failed to upload image.');
      return;
    }
    onDone(data.url as string);
  };

  if (loading || !cms) {
    return (
      <div className="bg-[#111114] border border-stone-800 rounded-2xl p-6 text-xs text-stone-400">
        Loading LookTop Storefront CMS &amp; settings...
      </div>
    );
  }

  const isSettingsSection =
    section === 'shipping' || section === 'returns' || section === 'contact';
  const canEdit = isSettingsSection ? canWriteSettings : canWriteCms;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Store className="w-5 h-5 text-looktop-orange" />
            <span>
              {section === 'hero'
                ? 'Hero Carousel & Banners CMS'
                : section === 'trending'
                ? 'Trending Collections CMS'
                : section === 'new-arrivals'
                ? 'New Arrivals & Best Sellers Curation'
                : section === 'nav'
                ? 'Navigation Categories (6 Official Categories)'
                : section === 'content'
                ? 'Promotional Banner & Store Content'
                : section === 'shipping'
                ? 'Shipping Settings & Estimates'
                : section === 'returns'
                ? 'Return & Exchange Policies'
                : section === 'contact'
                ? 'Business & Support Contact Details'
                : 'Homepage Management & Section Visibility'}
            </span>
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Changes published here immediately update the live LookTop storefront without code
            edits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            target="_blank"
            className="px-3.5 py-2 rounded-xl border border-stone-700 hover:border-looktop-orange text-xs font-bold text-stone-200 flex items-center gap-1.5"
          >
            <span>Preview Live Homepage</span>
            <ExternalLink className="w-3.5 h-3.5 text-looktop-orange" />
          </Link>
          {canEdit && (
            <button
              type="button"
              disabled={saving}
              data-testid="cms-publish-btn"
              onClick={() => handleSave()}
              className="px-4 py-2 rounded-xl bg-looktop-orange hover:bg-looktop-orange-hover disabled:opacity-50 text-xs font-bold text-white"
            >
              {saving ? 'Publishing...' : 'Publish Live Changes'}
            </button>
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

      {/* 1. HOMEPAGE SECTION VISIBILITY & ORDER */}
      {(section === 'homepage' || section === 'nav') && (
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Eye className="w-4 h-4 text-looktop-orange" />
            <span>Homepage Section Visibility &amp; Official Category Integrity</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {(
              [
                ['heroCarousel', 'Hero Carousel'],
                ['categoryShortcuts', 'Category Shortcut Strip'],
                ['shopByCategory', 'Shop by Category Grid'],
                ['bestSellers', 'Best Sellers Grid'],
                ['promoBanner', 'Exclusive Offers Banner'],
                ['newArrivals', 'New Arrivals Grid'],
                ['trendingCollections', 'Trending Collections'],
                ['trustPillars', 'Why Shop with LookTop'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between bg-black border border-stone-800 rounded-xl px-3.5 py-2.5 cursor-pointer"
              >
                <span className="font-semibold text-white">{label}</span>
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={cms.sectionVisibility[key]}
                  onChange={(e) =>
                    setCms({
                      ...cms,
                      sectionVisibility: {
                        ...cms.sectionVisibility,
                        [key]: e.target.checked,
                      },
                    })
                  }
                />
              </label>
            ))}
          </div>

          <div className="border-t border-stone-800 pt-4 space-y-2">
            <p className="text-xs font-bold text-stone-300">
              Six Official Navigation Categories (Fixed Canonical Order)
            </p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <span
                  key={c.id}
                  className="px-3 py-1.5 rounded-full bg-black border border-stone-800 text-xs font-semibold text-white"
                >
                  {c.name}{' '}
                  <span className="text-[10px] text-stone-400 font-mono">
                    /collections/{c.handle}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. HERO CAROUSEL SLIDES EDITOR */}
      {(section === 'homepage' || section === 'hero') && (
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 pb-3">
            <h3 className="text-sm font-bold text-white">
              Hero Carousel Slides ({cms.heroSlides.length})
            </h3>
            <div className="flex items-center gap-3 text-xs">
              <label className="text-stone-400">
                Auto-Scroll Interval (ms):
                <input
                  type="number"
                  min={1500}
                  max={15000}
                  step={500}
                  value={cms.heroAutoScrollMs}
                  onChange={(e) =>
                    setCms({ ...cms, heroAutoScrollMs: Number(e.target.value) || 3000 })
                  }
                  className="ml-2 w-20 bg-black border border-stone-800 rounded-lg px-2 py-1 text-white"
                />
              </label>
              {canEdit && (
                <button
                  type="button"
                  onClick={() =>
                    setCms({
                      ...cms,
                      heroSlides: [
                        ...cms.heroSlides,
                        {
                          id: `slide-${Date.now()}`,
                          categoryHandle: 'watches',
                          eyebrow: 'FEATURED DROP',
                          heading: 'NEW COLLECTION',
                          description: 'Refined everyday luxury from LookTop.',
                          ctaLabel: 'Shop Now →',
                          href: '/collections/watches',
                          image: '/images/hero/hero-watches.webp',
                          imageAlt: 'LookTop luxury collection showcase',
                          desktopObjectPosition: 'right center',
                          mobileObjectPosition: '80% center',
                        },
                      ],
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-black border border-stone-700 hover:border-looktop-orange font-bold text-white flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Slide</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {cms.heroSlides.map((slide, idx) => (
              <div
                key={slide.id}
                className="bg-black border border-stone-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs"
              >
                <div className="space-y-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slide.image}
                    alt={slide.imageAlt}
                    className="w-full h-28 object-cover rounded-lg border border-stone-800 bg-[#18181b]"
                  />
                  {canEdit && (
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#18181b] border border-stone-700 hover:border-looktop-orange text-[11px] font-semibold text-white cursor-pointer w-full justify-center">
                      <Upload className="w-3 h-3 text-looktop-orange" />
                      <span>Upload Hero Image</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          uploadSlideOrBannerImage(f, (url) => {
                            setCms((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    heroSlides: prev.heroSlides.map((s, i) =>
                                      i === idx ? { ...s, image: url } : s
                                    ),
                                  }
                                : prev
                            );
                          });
                        }}
                      />
                    </label>
                  )}
                </div>

                <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={slide.eyebrow}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        heroSlides: cms.heroSlides.map((s, i) =>
                          i === idx ? { ...s, eyebrow: e.target.value } : s
                        ),
                      })
                    }
                    placeholder="Eyebrow"
                    className="bg-[#111114] border border-stone-800 rounded-lg px-3 py-2 text-white"
                  />
                  <input
                    type="text"
                    data-testid={`hero-heading-input-${idx}`}
                    value={slide.heading}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        heroSlides: cms.heroSlides.map((s, i) =>
                          i === idx ? { ...s, heading: e.target.value } : s
                        ),
                      })
                    }
                    placeholder="Heading"
                    className="bg-[#111114] border border-stone-800 rounded-lg px-3 py-2 text-white font-bold"
                  />
                  <input
                    type="text"
                    value={slide.description}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        heroSlides: cms.heroSlides.map((s, i) =>
                          i === idx ? { ...s, description: e.target.value } : s
                        ),
                      })
                    }
                    placeholder="Description"
                    className="sm:col-span-2 bg-[#111114] border border-stone-800 rounded-lg px-3 py-2 text-white"
                  />
                  <input
                    type="text"
                    value={slide.ctaLabel}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        heroSlides: cms.heroSlides.map((s, i) =>
                          i === idx ? { ...s, ctaLabel: e.target.value } : s
                        ),
                      })
                    }
                    placeholder="CTA Text"
                    className="bg-[#111114] border border-stone-800 rounded-lg px-3 py-2 text-white"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={slide.href}
                      onChange={(e) =>
                        setCms({
                          ...cms,
                          heroSlides: cms.heroSlides.map((s, i) =>
                            i === idx ? { ...s, href: e.target.value } : s
                          ),
                        })
                      }
                      placeholder="CTA Destination (/collections/...)"
                      className="flex-1 bg-[#111114] border border-stone-800 rounded-lg px-3 py-2 text-white font-mono"
                    />
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...cms.heroSlides];
                          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                          setCms({ ...cms, heroSlides: next });
                        }}
                        className="p-2 rounded-lg bg-stone-900 text-stone-300"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {idx < cms.heroSlides.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...cms.heroSlides];
                          [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                          setCms({ ...cms, heroSlides: next });
                        }}
                        className="p-2 rounded-lg bg-stone-900 text-stone-300"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {cms.heroSlides.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCms({
                            ...cms,
                            heroSlides: cms.heroSlides.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-2 rounded-lg bg-red-950/60 text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. PROMO BANNER EDITOR */}
      {(section === 'homepage' || section === 'content') && (
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-stone-800 pb-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-looktop-orange" />
              <span>Promotional Offer Banner</span>
            </h3>
            <label className="text-xs text-stone-300 flex items-center gap-2">
              <input
                type="checkbox"
                checked={cms.promoBanner.enabled}
                onChange={(e) =>
                  setCms({
                    ...cms,
                    promoBanner: { ...cms.promoBanner, enabled: e.target.checked },
                  })
                }
              />
              <span>Banner Enabled</span>
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <input
              type="text"
              value={cms.promoBanner.eyebrow}
              onChange={(e) =>
                setCms({
                  ...cms,
                  promoBanner: { ...cms.promoBanner, eyebrow: e.target.value },
                })
              }
              placeholder="Eyebrow"
              className="bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
            />
            <input
              type="text"
              value={cms.promoBanner.headlinePrefix}
              onChange={(e) =>
                setCms({
                  ...cms,
                  promoBanner: { ...cms.promoBanner, headlinePrefix: e.target.value },
                })
              }
              placeholder="Headline Prefix (e.g. UP TO )"
              className="bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
            />
            <input
              type="text"
              value={cms.promoBanner.headlineHighlight}
              onChange={(e) =>
                setCms({
                  ...cms,
                  promoBanner: { ...cms.promoBanner, headlineHighlight: e.target.value },
                })
              }
              placeholder="Highlight (e.g. 40% OFF)"
              className="bg-black border border-stone-800 rounded-xl px-3 py-2 text-looktop-orange font-bold"
            />
            <input
              type="text"
              value={cms.promoBanner.description}
              onChange={(e) =>
                setCms({
                  ...cms,
                  promoBanner: { ...cms.promoBanner, description: e.target.value },
                })
              }
              placeholder="Description"
              className="bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
            />
            <input
              type="text"
              value={cms.promoBanner.ctaLabel}
              onChange={(e) =>
                setCms({
                  ...cms,
                  promoBanner: { ...cms.promoBanner, ctaLabel: e.target.value },
                })
              }
              placeholder="CTA Button Text"
              className="bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
            />
            <input
              type="text"
              value={cms.promoBanner.ctaHref}
              onChange={(e) =>
                setCms({
                  ...cms,
                  promoBanner: { ...cms.promoBanner, ctaHref: e.target.value },
                })
              }
              placeholder="CTA URL"
              className="bg-black border border-stone-800 rounded-xl px-3 py-2 text-white font-mono"
            />
          </div>
        </div>
      )}

      {/* 4. TRENDING COLLECTIONS EDITOR */}
      {(section === 'homepage' || section === 'trending') && (
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white border-b border-stone-800 pb-2">
            Trending Collections Cards
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {cms.trendingCollections.map((col, idx) => (
              <div
                key={col.id}
                className="bg-black border border-stone-800 rounded-xl p-3 space-y-2.5"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={col.image}
                  alt={col.title}
                  className="w-full h-24 object-cover rounded-lg border border-stone-800"
                />
                <input
                  type="text"
                  value={col.title}
                  onChange={(e) =>
                    setCms({
                      ...cms,
                      trendingCollections: cms.trendingCollections.map((c, i) =>
                        i === idx ? { ...c, title: e.target.value } : c
                      ),
                    })
                  }
                  className="w-full bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-1.5 text-white font-bold"
                />
                <input
                  type="text"
                  value={col.description}
                  onChange={(e) =>
                    setCms({
                      ...cms,
                      trendingCollections: cms.trendingCollections.map((c, i) =>
                        i === idx ? { ...c, description: e.target.value } : c
                      ),
                    })
                  }
                  className="w-full bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-1.5 text-stone-300"
                />
                <input
                  type="text"
                  value={col.href}
                  onChange={(e) =>
                    setCms({
                      ...cms,
                      trendingCollections: cms.trendingCollections.map((c, i) =>
                        i === idx ? { ...c, href: e.target.value } : c
                      ),
                    })
                  }
                  className="w-full bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-1.5 text-stone-400 font-mono"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. NEW ARRIVALS & BEST SELLERS PICKER */}
      {(section === 'homepage' || section === 'new-arrivals') && (
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white border-b border-stone-800 pb-2">
            Featured Best Sellers &amp; New Arrivals Product Selection
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2">
              <p className="font-bold text-looktop-orange">
                Best Sellers ({cms.bestSellerProductIds.length} selected)
              </p>
              <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                {products
                  .filter((p) => p.status === 'PUBLISHED')
                  .map((p) => {
                    const checked = cms.bestSellerProductIds.includes(p.id);
                    return (
                      <label
                        key={`bs-${p.id}`}
                        className="flex items-center justify-between bg-black border border-stone-800 rounded-lg px-3 py-2 cursor-pointer"
                      >
                        <span className="text-white truncate pr-2">
                          {p.title} (₹{p.price})
                        </span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setCms({
                              ...cms,
                              bestSellerProductIds: e.target.checked
                                ? [...cms.bestSellerProductIds, p.id]
                                : cms.bestSellerProductIds.filter((id) => id !== p.id),
                            })
                          }
                        />
                      </label>
                    );
                  })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-bold text-looktop-orange">
                New Arrivals ({cms.newArrivalProductIds.length} selected)
              </p>
              <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                {products
                  .filter((p) => p.status === 'PUBLISHED')
                  .map((p) => {
                    const checked = cms.newArrivalProductIds.includes(p.id);
                    return (
                      <label
                        key={`na-${p.id}`}
                        className="flex items-center justify-between bg-black border border-stone-800 rounded-lg px-3 py-2 cursor-pointer"
                      >
                        <span className="text-white truncate pr-2">
                          {p.title} (₹{p.price})
                        </span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setCms({
                              ...cms,
                              newArrivalProductIds: e.target.checked
                                ? [...cms.newArrivalProductIds, p.id]
                                : cms.newArrivalProductIds.filter((id) => id !== p.id),
                            })
                          }
                        />
                      </label>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. SHIPPING SETTINGS */}
      {section === 'shipping' && (
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Truck className="w-4 h-4 text-looktop-orange" />
            <span>India Shipping Thresholds &amp; Delivery Promises</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-stone-400 mb-1">Free Shipping Threshold (₹)</label>
              <input
                type="number"
                value={cms.shippingSettings.freeShippingThresholdInr}
                onChange={(e) =>
                  setCms({
                    ...cms,
                    shippingSettings: {
                      ...cms.shippingSettings,
                      freeShippingThresholdInr: Number(e.target.value) || 0,
                    },
                  })
                }
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Standard Shipping Fee (₹)</label>
              <input
                type="number"
                value={cms.shippingSettings.flatShippingFeeInr}
                onChange={(e) =>
                  setCms({
                    ...cms,
                    shippingSettings: {
                      ...cms.shippingSettings,
                      flatShippingFeeInr: Number(e.target.value) || 0,
                    },
                  })
                }
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Express Surcharge (₹)</label>
              <input
                type="number"
                value={cms.shippingSettings.expressShippingFeeInr}
                onChange={(e) =>
                  setCms({
                    ...cms,
                    shippingSettings: {
                      ...cms.shippingSettings,
                      expressShippingFeeInr: Number(e.target.value) || 0,
                    },
                  })
                }
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-stone-400 mb-1">Header Announcement Text</label>
              <input
                type="text"
                value={cms.shippingSettings.announcementText}
                onChange={(e) =>
                  setCms({
                    ...cms,
                    shippingSettings: {
                      ...cms.shippingSettings,
                      announcementText: e.target.value,
                    },
                  })
                }
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* 7. RETURN POLICY */}
      {section === 'returns' && (
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-looktop-orange" />
            <span>Return &amp; Exchange Policy</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-stone-400 mb-1">Return Window (Days)</label>
              <input
                type="number"
                value={cms.returnPolicySettings.windowDays}
                onChange={(e) =>
                  setCms({
                    ...cms,
                    returnPolicySettings: {
                      ...cms.returnPolicySettings,
                      windowDays: Number(e.target.value) || 7,
                    },
                  })
                }
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Headline</label>
              <input
                type="text"
                value={cms.returnPolicySettings.headline}
                onChange={(e) =>
                  setCms({
                    ...cms,
                    returnPolicySettings: {
                      ...cms.returnPolicySettings,
                      headline: e.target.value,
                    },
                  })
                }
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-stone-400 mb-1">Policy Details</label>
              <textarea
                rows={3}
                value={cms.returnPolicySettings.details}
                onChange={(e) =>
                  setCms({
                    ...cms,
                    returnPolicySettings: {
                      ...cms.returnPolicySettings,
                      details: e.target.value,
                    },
                  })
                }
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* 8. CONTACT INFO */}
      {section === 'contact' && (
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Phone className="w-4 h-4 text-looktop-orange" />
            <span>LookTop Support &amp; Compliance Contact Information</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-stone-400 mb-1">Support Email</label>
              <input
                type="email"
                value={cms.contactSettings.supportEmail}
                onChange={(e) =>
                  setCms({
                    ...cms,
                    contactSettings: { ...cms.contactSettings, supportEmail: e.target.value },
                  })
                }
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-400 mb-1">WhatsApp / Helpline Number</label>
              <input
                type="text"
                value={cms.contactSettings.whatsappNumber}
                onChange={(e) =>
                  setCms({
                    ...cms,
                    contactSettings: {
                      ...cms.contactSettings,
                      whatsappNumber: e.target.value,
                    },
                  })
                }
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Operational Hours</label>
              <input
                type="text"
                value={cms.contactSettings.operationalHours}
                onChange={(e) =>
                  setCms({
                    ...cms,
                    contactSettings: {
                      ...cms.contactSettings,
                      operationalHours: e.target.value,
                    },
                  })
                }
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-stone-400 mb-1">Grievance Officer</label>
              <input
                type="text"
                value={cms.contactSettings.grievanceOfficerName}
                onChange={(e) =>
                  setCms({
                    ...cms,
                    contactSettings: {
                      ...cms.contactSettings,
                      grievanceOfficerName: e.target.value,
                    },
                  })
                }
                className="w-full bg-black border border-stone-800 rounded-xl px-3 py-2 text-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
