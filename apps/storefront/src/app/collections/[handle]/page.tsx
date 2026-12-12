'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { CATEGORIES, resolveCategoryByHandle } from '@looktop/config';
import { FEATURED_PRODUCTS, type LookTopProduct } from '@/data/products';
import WishlistButton from '@/components/wishlist/WishlistButton';
import { trackLookTopEvent } from '@/lib/track-event';
import {
  ChevronLeft,
  SlidersHorizontal,
  ChevronDown,
  Filter,
} from 'lucide-react';

export default function CategoryProductsPage() {
  const params = useParams();
  const rawHandle = (params?.handle as string) || 'watches';
  const activeCategory = resolveCategoryByHandle(rawHandle);

  const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortBy, setSortBy] = useState('Popular');
  const [catalogProducts, setCatalogProducts] = useState<LookTopProduct[]>(FEATURED_PRODUCTS);

  useEffect(() => {
    if (activeCategory) {
      trackLookTopEvent({
        eventType: 'category_viewed',
        categoryHandle: activeCategory.handle,
        dedupeKey: activeCategory.handle,
      });
    }
    fetch('/api/store/catalog', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.products)) {
          setCatalogProducts(data.products as LookTopProduct[]);
        }
      })
      .catch(() => undefined);
  }, [rawHandle]);

  const products = useMemo(() => {
    if (!activeCategory) return [];
    const matched = catalogProducts.filter(
      (p) => p.categoryHandle === activeCategory.handle
    );

    const sorted = [...matched];
    if (sortBy === 'Price: Low to High') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'Price: High to Low') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'Newest') {
      sorted.reverse();
    }
    return sorted;
  }, [activeCategory, sortBy, catalogProducts]);

  if (!activeCategory) {
    return (
      <div className="min-h-screen bg-black text-white pb-24 md:pb-16 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-12 space-y-6 text-center">
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Category Not Found</h1>
        <p className="text-sm text-stone-400 max-w-md mx-auto">
          The collection &ldquo;{rawHandle}&rdquo; is not available. Browse one of LookTop&apos;s six official collections below.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={`/collections/${cat.handle}`}
              className="px-4 py-2 rounded-full bg-[#161618] border border-stone-800 hover:border-looktop-orange text-xs sm:text-sm font-semibold text-white hover:text-looktop-orange transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white pb-24 md:pb-16 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-4">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="pt-3 flex items-center gap-2 text-xs text-stone-400">
        <Link href="/" className="hover:text-looktop-orange transition-colors">
          Home
        </Link>
        <span>/</span>
        <Link href="/collections" className="hover:text-looktop-orange transition-colors">
          Collections
        </Link>
        <span>/</span>
        <span className="text-white font-semibold">{activeCategory.name}</span>
      </nav>

      {/* Subheader */}
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-1.5 text-white hover:text-looktop-orange transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
          <h1 className="text-lg sm:text-2xl font-bold tracking-tight">
            {activeCategory.name}
          </h1>
          <span className="text-xs sm:text-sm text-stone-400 font-normal ml-1">
            ({products.length} {products.length === 1 ? 'Product' : 'Products'})
          </span>
        </Link>
      </div>

      {/* Category Selector Pills (All 6 Official Categories) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {CATEGORIES.map((cat) => {
          const isCurrent = cat.handle === activeCategory.handle;
          return (
            <Link
              key={cat.id}
              href={`/collections/${cat.handle}`}
              className={`flex-shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap flex items-center ${
                isCurrent
                  ? 'bg-looktop-orange border-looktop-orange text-white'
                  : 'bg-[#141416] border-stone-800 text-stone-300 hover:border-looktop-orange hover:text-white'
              }`}
            >
              {cat.name}
            </Link>
          );
        })}
      </div>

      {/* Filter & Sort Bar */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setFilterOpen(!filterOpen)}
          className="flex items-center justify-center gap-2 bg-[#1c1c1e] hover:bg-[#2c2c2e] border border-stone-800 text-white rounded-full py-2.5 px-4 text-xs sm:text-sm font-medium transition-colors"
        >
          <Filter className="w-4 h-4" />
          <span>Filter</span>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setSortOpen(!sortOpen)}
            className="w-full flex items-center justify-between bg-[#1c1c1e] hover:bg-[#2c2c2e] border border-stone-800 text-white rounded-full py-2.5 px-4 text-xs sm:text-sm font-medium transition-colors"
          >
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4" />
              <span>Sort: {sortBy}</span>
            </div>
            <ChevronDown className="w-4 h-4" />
          </button>

          {sortOpen && (
            <div className="absolute right-0 top-12 z-20 w-44 bg-[#1c1c1e] border border-stone-800 rounded-2xl p-2 shadow-2xl space-y-1">
              {['Popular', 'Price: Low to High', 'Price: High to Low', 'Newest'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setSortBy(opt);
                    setSortOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                    sortBy === opt ? 'bg-looktop-orange text-white' : 'text-stone-300 hover:bg-stone-800'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Category Attributes Filter Drawer */}
      {filterOpen && (
        <div className="bg-[#141416] border border-stone-800 rounded-2xl p-4 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
            {activeCategory.name} Specifications (HSN {activeCategory.hsnCode} • GST {activeCategory.defaultGSTRate}%)
          </p>
          <div className="flex flex-wrap gap-2">
            {activeCategory.attributes.map((attr) => (
              <span
                key={attr.key}
                className="px-3 py-1 rounded-full bg-black border border-stone-800 text-xs text-stone-300"
              >
                {attr.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Product Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
        {products.map((item) => {
          const discountPercent = item.originalPrice
            ? Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)
            : 0;

          return (
            <div
              key={item.id}
              className="bg-white rounded-2xl p-3 sm:p-4 text-black flex flex-col justify-between shadow-lg hover:shadow-xl transition-all group relative"
            >
              <WishlistButton
                productId={item.id}
                variantId={item.variantId}
                productTitle={item.title}
                className="absolute top-4 right-4 z-10 p-1.5 rounded-full bg-white/90 hover:text-looktop-orange shadow-sm"
                iconClassName="w-5 h-5"
                inactiveIconClassName="text-black"
              />

              <Link href={`/products/${item.handle}`} className="block relative aspect-square w-full bg-stone-50 rounded-xl overflow-hidden">
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                  sizes="(max-width: 640px) 50vw, 25vw"
                />
              </Link>

              <div className="pt-2.5 space-y-1">
                <Link href={`/products/${item.handle}`} className="block">
                  <h2 className="text-xs sm:text-sm font-bold text-black line-clamp-2 leading-snug group-hover:text-looktop-orange">
                    {item.title}
                  </h2>
                </Link>

                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  <span className="text-sm sm:text-base font-extrabold text-black">
                    ₹{item.price.toLocaleString('en-IN')}
                  </span>
                  {item.originalPrice > item.price && (
                    <span className="text-[11px] sm:text-xs text-stone-400 line-through">
                      ₹{item.originalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                  {discountPercent > 0 && (
                    <span className="text-[10px] sm:text-xs font-bold text-[#FF4B26] ml-auto">
                      {discountPercent}% OFF
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
