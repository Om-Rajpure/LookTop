'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import HeroCarousel from '@/components/home/HeroCarousel';
import PromoBanner from '@/components/home/PromoBanner';
import TrendingCollections from '@/components/home/TrendingCollections';
import { STOREFRONT_CATEGORIES } from '@/data/categories';
import { FEATURED_PRODUCTS, type LookTopProduct } from '@/data/products';
import WishlistButton from '@/components/wishlist/WishlistButton';
import { computeDiscountPercent } from '@/lib/catalog';
import type { StoreCmsConfig } from '@/lib/cms-store';
import { trackLookTopEvent } from '@/lib/track-event';
import {
  ShieldCheck,
  CreditCard,
  RotateCcw,
  Truck,
  Star,
} from 'lucide-react';

export default function HomePage() {
  const [products, setProducts] = useState<LookTopProduct[]>(FEATURED_PRODUCTS);
  const [cms, setCms] = useState<StoreCmsConfig | null>(null);

  useEffect(() => {
    trackLookTopEvent({ eventType: 'homepage_viewed', dedupeKey: 'home' });
    fetch('/api/store/catalog', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.products)) {
          setProducts(data.products as LookTopProduct[]);
        }
      })
      .catch(() => undefined);

    fetch('/api/store/cms', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.cms) {
          setCms(data.cms as StoreCmsConfig);
        }
      })
      .catch(() => undefined);
  }, []);

  const vis = cms?.sectionVisibility;

  const bestSellers =
    cms?.bestSellerProductIds?.length
      ? cms.bestSellerProductIds
          .map((id) => products.find((p) => p.id === id))
          .filter((p): p is LookTopProduct => Boolean(p))
      : products.filter((p) => p.categoryHandle === 'watches').slice(0, 3);

  const newArrivals =
    cms?.newArrivalProductIds?.length
      ? cms.newArrivalProductIds
          .map((id) => products.find((p) => p.id === id))
          .filter((p): p is LookTopProduct => Boolean(p))
      : [
          products.find((p) => p.id === 'prod_sunglasses_01'),
          products.find((p) => p.id === 'prod_belt_01'),
          products.find((p) => p.id === 'prod_hoodie_01'),
          products.find((p) => p.id === 'prod_purse_01'),
        ].filter((p): p is LookTopProduct => Boolean(p));

  return (
    <div className="min-h-screen bg-black text-white pb-24 md:pb-16 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-6 sm:space-y-10">
      
      {/* 1. LUXURY HERO CAROUSEL */}
      {vis?.heroCarousel !== false && (
        <HeroCarousel
          slides={cms?.heroSlides}
          autoScrollMs={cms?.heroAutoScrollMs}
        />
      )}

      {/* 2. SIX OFFICIAL CATEGORY SHORTCUTS (6 on desktop row, clean horizontal strip on mobile) */}
      {vis?.categoryShortcuts !== false && (
      <section aria-label="Category shortcuts">
        <div className="flex md:grid md:grid-cols-6 gap-3 sm:gap-4 overflow-x-auto pb-1 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {STOREFRONT_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={cat.href}
              className="flex-shrink-0 w-[68px] sm:w-[78px] md:w-auto snap-start flex flex-col items-center group cursor-pointer"
            >
              <div className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 bg-[#161618] border border-[#2c2c2e] group-hover:border-looktop-orange rounded-2xl flex items-center justify-center p-2 relative overflow-hidden transition-all shadow-md">
                <div className="relative w-full h-full">
                  <Image
                    src={cat.shortcutImage}
                    alt={cat.name}
                    fill
                    className="object-contain transition-transform duration-300 group-hover:scale-105"
                    sizes="80px"
                  />
                </div>
              </div>
              <span className="text-[11px] sm:text-xs text-stone-300 font-medium mt-1.5 text-center leading-tight group-hover:text-looktop-orange transition-colors">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </section>
      )}

      {/* 3. SHOP BY CATEGORY (All 6 Official Categories) */}
      {vis?.shopByCategory !== false && (
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-white">
            Shop by Category
          </h2>
          <Link
            href="/collections"
            className="text-xs sm:text-sm text-stone-400 hover:text-white flex items-center gap-1"
          >
            View All →
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
          {STOREFRONT_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={cat.href}
              className="relative rounded-2xl overflow-hidden aspect-[16/10] sm:aspect-[16/9] bg-[#0c0c0f] border border-stone-800 hover:border-looktop-orange/70 shadow-md hover:scale-[1.01] transition-all group"
            >
              <Image
                src={cat.showcaseImage}
                alt={cat.name}
                fill
                className="object-cover object-right group-hover:scale-105 transition-transform duration-300"
                sizes="(max-width: 768px) 50vw, 33vw"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#08080a] from-20% via-[#08080a]/70 via-55% to-transparent"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"
              />
              <div className="absolute inset-0 p-3 sm:p-4 flex flex-col justify-end">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-looktop-orange hidden sm:block">
                  {cat.tagline}
                </span>
                <span className="text-xs sm:text-base font-bold text-white group-hover:text-looktop-orange transition-colors flex items-center gap-1">
                  <span>{cat.name}</span>
                  <span aria-hidden="true">→</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      )}

      {/* 4. BEST SELLERS SECTION */}
      {vis?.bestSellers !== false && (
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <span className="w-1.5 h-5 bg-looktop-orange rounded-full mr-2" />
            <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-white">
              Best Sellers
            </h2>
          </div>
          <Link
            href="/collections/watches"
            className="text-xs sm:text-sm text-stone-400 hover:text-white flex items-center gap-1"
          >
            View All →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-6">
          {bestSellers.map((item) => {
            const discountPercent = computeDiscountPercent(item.price, item.originalPrice);
            return (
              <div
                key={item.id}
                className="bg-[#141416] border border-[#242426] hover:border-looktop-orange/60 rounded-2xl p-3 flex flex-col justify-between transition-all group relative shadow-md"
              >
                {/* Product Top: Wishlist & Rating */}
                <div className="relative">
                  <WishlistButton
                    productId={item.id}
                    variantId={item.variantId}
                    productTitle={item.title}
                    className="absolute top-1.5 right-1.5 z-10 w-8 h-8 rounded-full bg-black/70 hover:bg-black flex items-center justify-center"
                    inactiveIconClassName="text-white"
                  />

                  <Link href={`/products/${item.handle}`} className="block relative h-36 sm:h-48 w-full rounded-xl overflow-hidden bg-black/40">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                      sizes="(max-width: 640px) 50vw, 33vw"
                    />
                  </Link>

                  <div className="absolute bottom-1.5 left-1.5 bg-black/80 backdrop-blur-xs border border-stone-800 text-[10px] sm:text-xs text-white px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Star className="w-3 h-3 fill-looktop-orange text-looktop-orange" />
                    <span>
                      {item.rating.toFixed(1)} ({item.reviews})
                    </span>
                  </div>
                </div>

                {/* Product Meta & Pricing */}
                <div className="pt-2.5 space-y-1">
                  <Link href={`/products/${item.handle}`} className="block">
                    <h3 className="text-xs sm:text-sm font-medium text-white line-clamp-1 group-hover:text-looktop-orange">
                      {item.title}
                    </h3>
                  </Link>

                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span className="text-sm sm:text-base font-bold text-white">
                      ₹{item.price.toLocaleString('en-IN')}
                    </span>
                    {item.originalPrice > item.price && (
                      <span className="text-[11px] sm:text-xs text-stone-500 line-through">
                        ₹{item.originalPrice.toLocaleString('en-IN')}
                      </span>
                    )}
                    {discountPercent > 0 && (
                      <span className="bg-looktop-orange text-white text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded">
                        {discountPercent}% OFF
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      )}

      {/* 5. EXCLUSIVE OFFERS PROMO BANNER */}
      {vis?.promoBanner !== false && <PromoBanner config={cms?.promoBanner} />}

      {/* 6. NEW ARRIVALS SECTION */}
      {vis?.newArrivals !== false && (
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <span className="w-1.5 h-5 bg-looktop-orange rounded-full mr-2" />
            <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-white">
              New Arrivals
            </h2>
          </div>
          <Link
            href="/collections/watches"
            className="text-xs sm:text-sm text-stone-400 hover:text-white flex items-center gap-1"
          >
            View All →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {newArrivals.map((item) => (
            <div
              key={item.id}
              className="bg-[#141416] border border-[#242426] hover:border-looktop-orange/60 rounded-2xl p-3 flex flex-col justify-between transition-all group relative shadow-md"
            >
              <div className="relative">
                <span className="absolute top-1.5 left-1.5 z-10 bg-looktop-orange text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                  New
                </span>
                <WishlistButton
                  productId={item.id}
                  variantId={item.variantId}
                  productTitle={item.title}
                  className="absolute top-1.5 right-1.5 z-10 w-8 h-8 rounded-full bg-black/70 hover:bg-black flex items-center justify-center"
                  inactiveIconClassName="text-white"
                />

                <Link href={`/products/${item.handle}`} className="block relative h-32 sm:h-40 w-full rounded-xl overflow-hidden bg-black/40">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                    sizes="(max-width: 640px) 50vw, 25vw"
                  />
                </Link>
              </div>

              <div className="pt-2 space-y-1">
                <Link href={`/products/${item.handle}`} className="block">
                  <h3 className="text-xs sm:text-sm font-medium text-white line-clamp-1 group-hover:text-looktop-orange">
                    {item.title}
                  </h3>
                </Link>
                <p className="text-sm sm:text-base font-bold text-white">
                  ₹{item.price.toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* 7. TRENDING COLLECTIONS */}
      {vis?.trendingCollections !== false && (
        <TrendingCollections collections={cms?.trendingCollections} />
      )}

      {/* 8. WHY SHOP WITH LOOKTOP? */}
      {vis?.trustPillars !== false && (
      <section className="pt-2">
        <div className="flex items-center mb-3">
          <span className="w-1.5 h-5 bg-looktop-orange rounded-full mr-2" />
          <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-white">
            Why Shop with LOOKTOP?
          </h2>
        </div>

        <div className="bg-[#121214] border border-[#222] rounded-2xl p-4 sm:p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-looktop-orange/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-looktop-orange" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-white">Authentic Products</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-looktop-orange/30 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5 text-looktop-orange" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-white">Secure Payments</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-looktop-orange/30 flex items-center justify-center shrink-0">
              <RotateCcw className="w-5 h-5 text-looktop-orange" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-white">Easy Returns</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-looktop-orange/30 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5 text-looktop-orange" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-white">Reliable Delivery</p>
            </div>
          </div>
        </div>
      </section>
      )}

    </div>
  );
}
