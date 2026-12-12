'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { POLICIES, type CategoryDefinition } from '@looktop/config';
import type { LookTopProduct, ProductVariant } from '@/data/products';
import { useCart } from '@/context/CartContext';
import { trackLookTopEvent } from '@/lib/track-event';
import {
  computeDiscountPercent,
  extractVariantOptionGroups,
  type CustomerExperienceItem,
} from '@/lib/catalog';
import ProductGallery from './ProductGallery';
import DeliveryChecker from './DeliveryChecker';
import SimilarProducts from './SimilarProducts';
import CustomerExperiencesSection from './CustomerExperiencesSection';
import WishlistButton from '@/components/wishlist/WishlistButton';
import {
  ChevronRight,
  ChevronDown,
  Share2,
  Star,
  ShieldCheck,
  RotateCcw,
  Truck,
  CreditCard,
  ShoppingBag,
  Zap,
  Minus,
  Plus,
  Check,
  AlertCircle,
  MessageCircle,
  Mail,
  FileText,
  PackageCheck,
} from 'lucide-react';

interface ProductDetailClientProps {
  product: LookTopProduct;
  categoryDefinition?: CategoryDefinition;
  similarProducts: LookTopProduct[];
  customerExperiences: CustomerExperienceItem[];
  initialVariantId?: string;
  supportConfig: {
    email: string;
    whatsappNumber: string | null;
    hours: string;
    parentBrand: {
      name: string;
      url: string;
    };
  };
}

export default function ProductDetailClient({
  product,
  categoryDefinition,
  similarProducts,
  customerExperiences,
  initialVariantId,
  supportConfig,
}: ProductDetailClientProps) {
  const router = useRouter();
  const { addItem, setIsCartOpen } = useCart();

  const variants = useMemo<ProductVariant[]>(() => {
    if (product.variants && product.variants.length > 0) {
      return product.variants;
    }
    return [
      {
        id: product.variantId,
        title: product.variantTitle,
        sku: product.id.toUpperCase(),
        price: product.price,
        originalPrice: product.originalPrice,
        inventoryQuantity: product.stockCount,
        attributes: {},
      },
    ];
  }, [product]);

  const initialVariant = useMemo(() => {
    if (initialVariantId) {
      const matched = variants.find((v) => v.id === initialVariantId);
      if (matched) return matched;
    }
    return variants.find((v) => v.id === product.variantId) ?? variants[0];
  }, [variants, initialVariantId, product.variantId]);

  const [selectedVariantId, setSelectedVariantId] = useState<string>(initialVariant.id);
  const [quantity, setQuantity] = useState<number>(1);
  const [shareCopied, setShareCopied] = useState(false);
  const [actionStatus, setActionStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [submittingMode, setSubmittingMode] = useState<'cart' | 'buy_now' | null>(null);
  const [showMobileStickyBar, setShowMobileStickyBar] = useState(false);

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    description: true,
    specifications: false,
    shipping: false,
    legal: false,
  });

  const primaryCtaRef = useRef<HTMLDivElement>(null);

  const activeVariant = useMemo(
    () => variants.find((v) => v.id === selectedVariantId) ?? variants[0],
    [variants, selectedVariantId]
  );

  const optionGroups = useMemo(() => extractVariantOptionGroups(variants), [variants]);

  const availableStock = product.inStock ? activeVariant.inventoryQuantity : 0;
  const isOutOfStock = availableStock <= 0;

  useEffect(() => {
    trackLookTopEvent({
      eventType: 'product_viewed',
      productId: product.id,
      categoryHandle: product.categoryHandle,
      dedupeKey: product.id,
    });
  }, [product.id, product.categoryHandle]);

  useEffect(() => {
    setQuantity((prev) => {
      if (availableStock <= 0) return 1;
      return Math.min(Math.max(1, prev), availableStock);
    });
  }, [availableStock, activeVariant.id]);

  // Observe primary CTA container to reveal mobile sticky purchase bar only when scrolled out of view
  useEffect(() => {
    const target = primaryCtaRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setShowMobileStickyBar(!entry.isIntersecting);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const activePrice = activeVariant.price;
  const activeOriginalPrice =
    activeVariant.originalPrice ?? product.originalPrice ?? activePrice;
  const discountPercent = computeDiscountPercent(activePrice, activeOriginalPrice);
  const savingsAmount = Math.max(0, activeOriginalPrice - activePrice);

  const galleryImages = useMemo(() => {
    const base =
      product.gallery && product.gallery.length > 0 ? product.gallery : [product.image];
    return base.includes(product.image) ? base : [product.image, ...base];
  }, [product]);

  const handleSelectOption = (attrKey: string, attrValue: string) => {
    const currentAttrs = { ...(activeVariant.attributes || {}), [attrKey]: attrValue };

    // Exact match across all current attribute selections first
    const exactMatch = variants.find((v) =>
      Object.entries(currentAttrs).every(([k, val]) => v.attributes?.[k] === val)
    );
    // Fallback to first variant matching the clicked attribute
    const partialMatch =
      exactMatch ?? variants.find((v) => v.attributes?.[attrKey] === attrValue);

    if (partialMatch) {
      setSelectedVariantId(partialMatch.id);
      setActionStatus(null);
      trackLookTopEvent({
        eventType: 'variant_selected',
        productId: product.id,
        categoryHandle: product.categoryHandle,
      });
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('variant', partialMatch.id);
        window.history.replaceState({}, '', url.toString());
      }
    }
  };

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: product.title,
          text: `Check out ${product.title} on LookTop`,
          url,
        });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard && url) {
        await navigator.clipboard.writeText(url);
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2000);
      }
    } catch {
      // User cancelled share dialog
    }
  };

  const validateAndProcessPurchase = async (mode: 'cart' | 'buy_now') => {
    if (isOutOfStock) {
      setActionStatus({
        type: 'error',
        message: 'This variant is currently out of stock.',
      });
      return;
    }

    setSubmittingMode(mode);
    setActionStatus(null);

    try {
      const response = await fetch('/api/store/checkout-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          items: [
            {
              product_id: product.id,
              variant_id: activeVariant.id,
              quantity,
            },
          ],
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setActionStatus({
          type: 'error',
          message:
            payload?.error?.message || 'Unable to validate product availability right now.',
        });
        return;
      }

      const validatedItem = payload?.items?.[0];
      const serverPrice = validatedItem?.unitPrice ?? activePrice;
      const serverOriginalPrice = validatedItem?.originalUnitPrice ?? activeOriginalPrice;

      addItem(
        {
          id: product.id,
          variantId: activeVariant.id,
          title: product.title,
          handle: product.handle,
          category: product.category,
          price: serverPrice,
          originalPrice: serverOriginalPrice,
          image: product.image,
          variantTitle: activeVariant.title,
        },
        quantity,
        { openDrawer: mode !== 'buy_now' }
      );

      if (mode === 'buy_now') {
        setIsCartOpen(false);
        router.push('/checkout');
      } else {
        setActionStatus({
          type: 'success',
          message: `Added ${quantity} × ${activeVariant.title} to your bag.`,
        });
      }
    } catch {
      setActionStatus({
        type: 'error',
        message: 'Network error while validating item stock. Please try again.',
      });
    } finally {
      setSubmittingMode(null);
    }
  };

  const combinedSpecs = useMemo(() => {
    const specRows = [...(product.specs ?? [])];
    const existingLabels = new Set(specRows.map((s) => s.label.toLowerCase()));
    for (const attr of product.attributes ?? []) {
      if (!existingLabels.has(attr.name.toLowerCase())) {
        specRows.push({ label: attr.name, value: attr.value });
      }
    }
    return specRows;
  }, [product.specs, product.attributes]);

  return (
    <div className="min-h-screen bg-black text-white pb-36 md:pb-16">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-2.5 sm:pt-4 space-y-5 sm:space-y-6">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-[11px] sm:text-xs text-stone-400 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <Link href="/" className="hover:text-looktop-orange transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-600 shrink-0" />
          <Link href="/collections" className="hover:text-looktop-orange transition-colors">
            Collections
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-600 shrink-0" />
          <Link
            href={`/collections/${product.categoryHandle}`}
            className="hover:text-looktop-orange transition-colors"
          >
            {product.category}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-600 shrink-0" />
          <span className="text-stone-200 font-medium truncate">{product.title}</span>
        </nav>

        {/* Main 2-Column Product Fold (Desktop: 54/46 sticky gallery + info; Mobile: Stacked) */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] gap-5 lg:gap-8 xl:gap-10 items-start">
          {/* LEFT COLUMN: Sticky Image Gallery */}
          <div className="lg:sticky lg:top-20">
            <ProductGallery
              images={galleryImages}
              title={product.title}
              discountPercent={discountPercent}
              badge={product.badge}
            />
          </div>

          {/* RIGHT COLUMN: Product Information, Variants, Purchase & Policies */}
          <div className="space-y-3.5 sm:space-y-4">
            {/* Eyebrow, Wishlist & Share */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  href={`/collections/${product.categoryHandle}`}
                  className="text-[11px] font-bold uppercase tracking-widest text-looktop-orange hover:underline"
                >
                  LookTop • {product.category}
                </Link>
                {categoryDefinition?.hsnCode && (
                  <span className="text-[10px] font-medium text-stone-500 border border-stone-800 px-2 py-0.5 rounded-full">
                    HSN {categoryDefinition.hsnCode}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <WishlistButton
                  productId={product.id}
                  variantId={activeVariant.id}
                  productTitle={product.title}
                  className="w-9 h-9 rounded-full bg-[#141416] hover:bg-[#1e1e22] border border-stone-800 flex items-center justify-center"
                  inactiveIconClassName="text-stone-300"
                />
                <button
                  type="button"
                  onClick={handleShare}
                  className="icon-btn w-9 h-9 rounded-full bg-[#141416] hover:bg-[#1e1e22] border border-stone-800 flex items-center justify-center text-stone-300 hover:text-white transition-colors"
                  aria-label="Share product"
                >
                  {shareCopied ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Share2 className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Product H1 Title */}
            <div className="space-y-1.5">
              <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-tight">
                {product.title}
              </h1>

              {/* Rating & Live Stock Indicator */}
              <div className="flex items-center flex-wrap gap-x-3 gap-y-1.5 text-xs sm:text-sm">
                {product.rating > 0 && (
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-0.5 text-looktop-orange">
                      <Star className="w-4 h-4 fill-looktop-orange text-looktop-orange" />
                      <span className="font-bold text-white">{product.rating.toFixed(1)}</span>
                    </div>
                    <span className="text-stone-400">({product.reviews} verified ratings)</span>
                  </div>
                )}

                <span className="text-stone-700">|</span>

                {isOutOfStock ? (
                  <span className="inline-flex items-center gap-1 text-red-400 font-semibold">
                    <AlertCircle className="w-4 h-4" />
                    Out of Stock
                  </span>
                ) : availableStock <= 5 ? (
                  <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                    <PackageCheck className="w-4 h-4" />
                    Only {availableStock} left in stock
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                    <ShieldCheck className="w-4 h-4" />
                    In Stock • Ready to Dispatch
                  </span>
                )}
              </div>
            </div>

            {/* Price & Discount Block */}
            <div className="bg-[#141416] border border-stone-800/80 rounded-2xl p-3 sm:p-3.5 space-y-1">
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span
                  data-testid="product-current-price"
                  className="font-price text-2xl sm:text-[26px] font-extrabold text-white"
                >
                  ₹{activePrice.toLocaleString('en-IN')}
                </span>
                {activeOriginalPrice > activePrice && (
                  <span className="font-price text-sm text-stone-500 line-through">
                    ₹{activeOriginalPrice.toLocaleString('en-IN')}
                  </span>
                )}
                {discountPercent > 0 && (
                  <span className="bg-looktop-orange/15 border border-looktop-orange/40 text-looktop-orange text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                    {discountPercent}% OFF • Save ₹{savingsAmount.toLocaleString('en-IN')}
                  </span>
                )}
              </div>

              <p className="text-[11px] text-stone-400">
                {POLICIES.tax.pricesInclusiveOfGST
                  ? 'MRP inclusive of all taxes (GST invoice provided).'
                  : 'Applicable GST calculated at checkout.'}{' '}
                {activePrice >= POLICIES.shipping.freeShippingThreshold ? (
                  <span className="text-emerald-400 font-medium">
                    Qualifies for Free India-wide Shipping.
                  </span>
                ) : (
                  <span>
                    Free shipping on orders above ₹{POLICIES.shipping.freeShippingThreshold}.
                  </span>
                )}
              </p>
            </div>

            {/* Category-Specific Dynamic Variant Selectors */}
            {optionGroups.length > 0 && (
              <div className="space-y-2.5">
                {optionGroups.map((group) => {
                  const selectedVal = activeVariant.attributes?.[group.key];
                  return (
                    <div key={group.key} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-stone-300">
                          {group.label}:{' '}
                          <span className="text-white font-bold">{selectedVal}</span>
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {group.values.map((val) => {
                          const isSelected = selectedVal === val;
                          const matchingVariant = variants.find(
                            (v) => v.attributes?.[group.key] === val
                          );
                          const isOptionOutOfStock =
                            !product.inStock ||
                            (matchingVariant ? matchingVariant.inventoryQuantity <= 0 : false);

                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => handleSelectOption(group.key, val)}
                              aria-pressed={isSelected}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all min-h-[44px] md:min-h-[36px] flex items-center gap-1.5 ${
                                isSelected
                                  ? 'bg-looktop-orange border-looktop-orange text-white shadow-md'
                                  : isOptionOutOfStock
                                  ? 'bg-[#111114] border-stone-800 text-stone-500 line-through opacity-70 hover:border-stone-700'
                                  : 'bg-[#141416] border-stone-800 text-stone-200 hover:border-looktop-orange/70 hover:text-white'
                              }`}
                            >
                              <span>{val}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quantity Selector & SKU */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-stone-300">
                  Quantity
                </label>
                <div className="inline-flex items-center bg-[#141416] border border-stone-800 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1 || isOutOfStock}
                    className="w-10 h-10 flex items-center justify-center text-white hover:bg-[#1f1f24] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span
                    data-testid="product-quantity-value"
                    className="w-10 text-center text-sm font-bold text-white select-none"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(availableStock, q + 1))}
                    disabled={quantity >= availableStock || isOutOfStock}
                    className="w-10 h-10 flex items-center justify-center text-white hover:bg-[#1f1f24] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="text-right text-[11px] text-stone-400 space-y-0.5">
                <p>
                  SKU: <span className="text-stone-200 font-mono">{activeVariant.sku}</span>
                </p>
                <p>
                  {isOutOfStock
                    ? 'Currently unavailable'
                    : `${availableStock} unit${availableStock === 1 ? '' : 's'} available`}
                </p>
              </div>
            </div>

            {/* Action Feedback Banner */}
            {actionStatus && (
              <div
                role="status"
                className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-medium flex items-center justify-between gap-3 border ${
                  actionStatus.type === 'success'
                    ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-200'
                    : 'bg-red-950/40 border-red-700/60 text-red-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {actionStatus.type === 'success' ? (
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  )}
                  <span>{actionStatus.message}</span>
                </div>
                {actionStatus.type === 'success' && (
                  <Link
                    href="/cart"
                    className="text-xs font-bold text-looktop-orange hover:underline shrink-0"
                  >
                    View Cart →
                  </Link>
                )}
              </div>
            )}

            {/* Primary Purchase Buttons */}
            <div ref={primaryCtaRef} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => validateAndProcessPurchase('cart')}
                disabled={isOutOfStock || submittingMode !== null}
                className="w-full min-h-[44px] py-3 px-5 rounded-full bg-[#141416] hover:bg-[#1f1f24] border border-stone-700 hover:border-white text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{submittingMode === 'cart' ? 'Validating...' : 'Add to Cart'}</span>
              </button>

              <button
                type="button"
                onClick={() => validateAndProcessPurchase('buy_now')}
                disabled={isOutOfStock || submittingMode !== null}
                className="w-full min-h-[44px] py-3 px-5 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-looktop-orange/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Zap className="w-4 h-4 fill-white" />
                <span>{submittingMode === 'buy_now' ? 'Reserving...' : 'Buy It Now'}</span>
              </button>
            </div>

            {/* India PIN Code Delivery & COD Checker */}
            <DeliveryChecker orderValue={activePrice * quantity} />

            {/* 4 LookTop Trust Pillars */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              <div className="bg-[#141416] border border-stone-800/80 rounded-xl p-3 flex flex-col items-center text-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-looktop-orange" />
                <span className="text-[11px] font-semibold text-stone-200 leading-tight">
                  100% Owned Inventory
                </span>
              </div>
              <div className="bg-[#141416] border border-stone-800/80 rounded-xl p-3 flex flex-col items-center text-center gap-1.5">
                <RotateCcw className="w-4 h-4 text-looktop-orange" />
                <span className="text-[11px] font-semibold text-stone-200 leading-tight">
                  {POLICIES.returns.windowDays}-Day Returns
                </span>
              </div>
              <div className="bg-[#141416] border border-stone-800/80 rounded-xl p-3 flex flex-col items-center text-center gap-1.5">
                <Truck className="w-4 h-4 text-looktop-orange" />
                <span className="text-[11px] font-semibold text-stone-200 leading-tight">
                  India-Wide Express
                </span>
              </div>
              <div className="bg-[#141416] border border-stone-800/80 rounded-xl p-3 flex flex-col items-center text-center gap-1.5">
                <CreditCard className="w-4 h-4 text-looktop-orange" />
                <span className="text-[11px] font-semibold text-stone-200 leading-tight">
                  UPI, Cards &amp; COD
                </span>
              </div>
            </div>

            {/* Collapsible Information Accordions */}
            <div className="divide-y divide-stone-800/90 border border-stone-800/90 rounded-2xl bg-[#111114] overflow-hidden">
              {/* 1. Description */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('description')}
                  aria-expanded={openSections.description}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#18181c] transition-colors"
                >
                  <span className="text-xs sm:text-sm font-bold text-white">
                    Product Description
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-400 transition-transform ${
                      openSections.description ? 'rotate-180 text-looktop-orange' : ''
                    }`}
                  />
                </button>
                {openSections.description && (
                  <div className="px-4 pb-4 text-xs sm:text-sm text-stone-300 leading-relaxed space-y-2">
                    <p>
                      {categoryDefinition?.description ||
                        `${product.title} from LookTop's curated ${product.category} collection.`}
                    </p>
                    <p className="text-xs text-stone-400">
                      Selected configuration:{' '}
                      <span className="text-stone-200 font-medium">{activeVariant.title}</span>.
                      Every item is physically inspected at our Bhiwandi fulfilment hub prior to
                      dispatch.
                    </p>
                  </div>
                )}
              </div>

              {/* 2. Specifications */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('specifications')}
                  aria-expanded={openSections.specifications}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#18181c] transition-colors"
                >
                  <span className="text-xs sm:text-sm font-bold text-white">
                    Specifications &amp; Attributes
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-400 transition-transform ${
                      openSections.specifications ? 'rotate-180 text-looktop-orange' : ''
                    }`}
                  />
                </button>
                {openSections.specifications && (
                  <div className="px-4 pb-4">
                    <dl className="divide-y divide-stone-800/60 text-xs">
                      {combinedSpecs.map((spec) => (
                        <div
                          key={spec.label}
                          className="py-2 flex items-start justify-between gap-4"
                        >
                          <dt className="text-stone-400 shrink-0">{spec.label}</dt>
                          <dd className="text-stone-100 font-medium text-right">{spec.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>

              {/* 3. Shipping, Returns & COD Policy */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('shipping')}
                  aria-expanded={openSections.shipping}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#18181c] transition-colors"
                >
                  <span className="text-xs sm:text-sm font-bold text-white">
                    Shipping, Returns &amp; Payment Policy
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-400 transition-transform ${
                      openSections.shipping ? 'rotate-180 text-looktop-orange' : ''
                    }`}
                  />
                </button>
                {openSections.shipping && (
                  <div className="px-4 pb-4 text-xs text-stone-300 space-y-2 leading-relaxed">
                    <p>
                      <strong className="text-white">Shipping:</strong> Free India-wide delivery on
                      orders ≥ ₹{POLICIES.shipping.freeShippingThreshold}; flat ₹
                      {POLICIES.shipping.flatShippingFee} below threshold. Typical delivery in{' '}
                      {POLICIES.shipping.estimatedDeliveryDaysMin}–
                      {POLICIES.shipping.estimatedDeliveryDaysMax} business days.
                    </p>
                    <p>
                      <strong className="text-white">Returns &amp; Exchanges:</strong>{' '}
                      {POLICIES.returns.windowDays}-day return window with{' '}
                      {POLICIES.returns.reversePickupFee === 0
                        ? 'free reverse pickup'
                        : `₹${POLICIES.returns.reversePickupFee} pickup fee`}
                      . {POLICIES.returns.conditions}
                    </p>
                    <p>
                      <strong className="text-white">Payments:</strong> Prepaid UPI, Credit/Debit
                      Cards, NetBanking. Cash on Delivery available on serviceable PIN codes for
                      orders ₹{POLICIES.cashOnDelivery.minCartValue.toLocaleString('en-IN')}–₹
                      {POLICIES.cashOnDelivery.maxCartValue.toLocaleString('en-IN')} (₹
                      {POLICIES.cashOnDelivery.convenienceFee} COD fee, OTP verification required).
                    </p>
                    <div className="pt-1 flex items-center gap-4 text-[11px] font-semibold">
                      <Link href="/shipping-policy" className="text-looktop-orange hover:underline">
                        Full Shipping Policy
                      </Link>
                      <Link href="/returns" className="text-looktop-orange hover:underline">
                        Returns &amp; Exchange Portal
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* 4. Legal Metrology & Manufacturer Details */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('legal')}
                  aria-expanded={openSections.legal}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#18181c] transition-colors"
                >
                  <span className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-looktop-orange" />
                    <span>Legal Metrology &amp; Compliance</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-400 transition-transform ${
                      openSections.legal ? 'rotate-180 text-looktop-orange' : ''
                    }`}
                  />
                </button>
                {openSections.legal && (
                  <div className="px-4 pb-4">
                    <dl className="divide-y divide-stone-800/60 text-xs">
                      <div className="py-1.5 flex justify-between gap-4">
                        <dt className="text-stone-400">MRP</dt>
                        <dd className="text-stone-200 text-right">{product.legalMetrology.mrp}</dd>
                      </div>
                      <div className="py-1.5 flex justify-between gap-4">
                        <dt className="text-stone-400">Net Quantity</dt>
                        <dd className="text-stone-200 text-right">
                          {product.legalMetrology.netQuantity}
                        </dd>
                      </div>
                      <div className="py-1.5 flex justify-between gap-4">
                        <dt className="text-stone-400">Country of Origin</dt>
                        <dd className="text-stone-200 text-right">
                          {product.legalMetrology.countryOfOrigin}
                        </dd>
                      </div>
                      <div className="py-1.5 flex justify-between gap-4">
                        <dt className="text-stone-400">HSN / GST</dt>
                        <dd className="text-stone-200 text-right">
                          {product.legalMetrology.hsnCode} ({product.legalMetrology.gstRate})
                        </dd>
                      </div>
                      <div className="py-1.5 space-y-0.5">
                        <dt className="text-stone-400">Manufacturer / Importer</dt>
                        <dd className="text-stone-200">{product.legalMetrology.manufacturer}</dd>
                      </div>
                      <div className="py-1.5 space-y-0.5">
                        <dt className="text-stone-400">Packer</dt>
                        <dd className="text-stone-200">{product.legalMetrology.packer}</dd>
                      </div>
                      <div className="py-1.5 space-y-0.5">
                        <dt className="text-stone-400">Customer Care</dt>
                        <dd className="text-stone-200">{product.legalMetrology.customerCare}</dd>
                      </div>
                    </dl>
                  </div>
                )}
              </div>
            </div>

            {/* Support & OS7 Parent Brand Attribution */}
            <div className="bg-[#141416] border border-stone-800/80 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <p className="font-semibold text-white">Need sizing or product help?</p>
                <p className="text-[11px] text-stone-400">
                  {supportConfig.hours} •{' '}
                  <a
                    href={supportConfig.parentBrand.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-looktop-orange transition-colors"
                  >
                    An {supportConfig.parentBrand.name} Brand
                  </a>
                </p>
              </div>

              {supportConfig.whatsappNumber ? (
                <a
                  href={`https://wa.me/${supportConfig.whatsappNumber}?text=${encodeURIComponent(
                    `Hi LookTop, I need help with ${product.title} (${activeVariant.sku})`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-semibold transition-colors shrink-0"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Support</span>
                </a>
              ) : (
                <a
                  href={`mailto:${supportConfig.email}?subject=${encodeURIComponent(
                    `Product Inquiry: ${product.title} (${activeVariant.sku})`
                  )}`}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-black hover:bg-[#1e1e22] border border-stone-700 text-stone-200 font-semibold transition-colors shrink-0"
                >
                  <Mail className="w-4 h-4 text-looktop-orange" />
                  <span>{supportConfig.email}</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Similar / Recommended Products (Same Category Only) */}
        <SimilarProducts
          products={similarProducts}
          categoryName={product.category}
          categoryHandle={product.categoryHandle}
        />

        {/* LookTop Customer Delivery Screenshots & Reviews */}
        <CustomerExperiencesSection
          entries={customerExperiences}
          productTitle={product.title}
          supportEmail={supportConfig.email}
          whatsappNumber={supportConfig.whatsappNumber}
        />
      </div>

      {/* Mobile Sticky Purchase Bar (positioned cleanly above MobileBottomNav) */}
      {showMobileStickyBar && (
        <div
          data-testid="mobile-sticky-purchase-bar"
          className="fixed bottom-16 left-0 right-0 z-30 md:hidden bg-[#0D0D10]/95 backdrop-blur-md border-t border-stone-800 px-3 py-2.5 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2.5 max-w-lg mx-auto">
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-white font-price leading-tight">
                ₹{activePrice.toLocaleString('en-IN')}
              </p>
              <p className="text-[10px] text-stone-400 truncate">{activeVariant.title}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => validateAndProcessPurchase('cart')}
                disabled={isOutOfStock || submittingMode !== null}
                className="px-3.5 py-2 rounded-full bg-[#1c1c1f] border border-stone-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
              <button
                type="button"
                onClick={() => validateAndProcessPurchase('buy_now')}
                disabled={isOutOfStock || submittingMode !== null}
                className="px-4 py-2 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5 fill-white" />
                <span>{isOutOfStock ? 'Sold Out' : 'Buy Now'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
