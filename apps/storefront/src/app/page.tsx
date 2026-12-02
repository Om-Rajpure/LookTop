'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCart } from '@/context/CartContext';
import HeroCarousel from '@/components/home/HeroCarousel';
import { STOREFRONT_CATEGORIES } from '@/data/categories';
import {
  Heart,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  RotateCcw,
  Truck,
  Star,
  ChevronRight,
} from 'lucide-react';

export default function HomePage() {
  const { addItem } = useCart();
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});

  const toggleWishlist = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Best Sellers from Reference Mockup
  const bestSellers = [
    {
      id: 'fossil-chrono',
      title: "Fossil Chronograph Men's Watch",
      rating: '4.8 (1.2K)',
      price: 12999,
      originalPrice: 16999,
      discount: '23% OFF',
      image: '/images/extracted/bestseller_watch_fossil.png',
      href: '/products/heritage-minimalist-chronograph-watch',
    },
    {
      id: 'casio-edifice',
      title: 'Casio Edifice Chronograph',
      rating: '4.6 (842)',
      price: 9999,
      originalPrice: 12499,
      discount: '20% OFF',
      image: '/images/extracted/bestseller_watch_casio.png',
      href: '/products/heritage-minimalist-chronograph-watch',
    },
    {
      id: 'dw-classic',
      title: 'Daniel Wellington Classic',
      rating: '4.7 (519)',
      price: 11499,
      originalPrice: 13499,
      discount: '15% OFF',
      image: '/images/extracted/bestseller_watch_dw.png',
      href: '/products/heritage-minimalist-chronograph-watch',
    },
  ];

  // New Arrivals from Reference Mockup
  const newArrivals = [
    {
      id: 'new-titan',
      title: "Titan Chronograph Men's Watch",
      price: 8999,
      image: '/images/extracted/new_img_titan-watch.png',
      href: '/products/heritage-minimalist-chronograph-watch',
    },
    {
      id: 'new-wayfarer',
      title: 'Wayfarer Sunglasses',
      price: 3499,
      image: '/images/extracted/new_img_wayfarer.png',
      href: '/collections/sunglasses',
    },
    {
      id: 'new-belt',
      title: 'Premium Leather Belt',
      price: 1999,
      image: '/images/extracted/new_img_leather-belt.png',
      href: '/collections/belts',
    },
    {
      id: 'new-hoodie',
      title: 'Classic Hoodie (Unisex)',
      price: 1999,
      image: '/images/extracted/new_img_classic-hoodie.png',
      href: '/collections/hoodies',
    },
  ];

  // Trending Collections
  const trendingCollections = [
    { name: 'Everyday Essentials', image: '/images/extracted/trending-essentials.png', href: '/collections/watches' },
    { name: 'Premium Picks', image: '/images/extracted/trending-premium.png', href: '/collections/sunglasses' },
    { name: 'Gift Collection', image: '/images/extracted/trending-gift.png', href: '/collections/watches' },
  ];

  return (
    <div className="min-h-screen bg-black text-white pb-24 md:pb-16 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-6 sm:space-y-10">
      
      {/* 1. LUXURY HERO CAROUSEL */}
      <HeroCarousel />

      {/* 2. SIX OFFICIAL CATEGORY SHORTCUTS (6 on desktop row, clean horizontal strip on mobile) */}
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

      {/* 3. SHOP BY CATEGORY (All 6 Official Categories) */}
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

      {/* 4. BEST SELLERS SECTION */}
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
          {bestSellers.map((item) => (
            <div
              key={item.id}
              className="bg-[#141416] border border-[#242426] hover:border-looktop-orange/60 rounded-2xl p-3 flex flex-col justify-between transition-all group relative shadow-md"
            >
              {/* Product Top: Wishlist & Rating */}
              <div className="relative">
                <button
                  type="button"
                  onClick={(e) => toggleWishlist(item.id, e)}
                  className="absolute top-1 right-1 z-10 p-1 text-white hover:text-looktop-orange"
                  aria-label="Wishlist"
                >
                  <Heart
                    className={`w-4 h-4 ${wishlist[item.id] ? 'fill-looktop-orange text-looktop-orange' : 'text-white'}`}
                  />
                </button>

                <Link href={item.href} className="block relative h-36 sm:h-48 w-full">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    className="object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                    sizes="(max-width: 640px) 50vw, 33vw"
                  />
                </Link>

                <div className="absolute bottom-1 left-1 bg-black/80 backdrop-blur-xs border border-stone-800 text-[10px] sm:text-xs text-white px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Star className="w-3 h-3 fill-looktop-orange text-looktop-orange" />
                  <span>{item.rating}</span>
                </div>
              </div>

              {/* Product Meta & Pricing */}
              <div className="pt-2.5 space-y-1">
                <Link href={item.href} className="block">
                  <h3 className="text-xs sm:text-sm font-medium text-white line-clamp-1 group-hover:text-looktop-orange">
                    {item.title}
                  </h3>
                </Link>

                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  <span className="text-sm sm:text-base font-bold text-white">
                    ₹{item.price.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[11px] sm:text-xs text-stone-500 line-through">
                    ₹{item.originalPrice.toLocaleString('en-IN')}
                  </span>
                  <span className="bg-looktop-orange text-white text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded">
                    {item.discount}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. EXCLUSIVE OFFERS PROMO BANNER */}
      <section className="pt-2">
        <Link
          href="/collections/watches"
          className="block relative rounded-3xl overflow-hidden aspect-[21/9] sm:aspect-[24/8] border border-orange-500/30 shadow-2xl hover:scale-[1.008] transition-transform"
        >
          <Image
            src="/images/extracted/exclusive-offer-banner.png"
            alt="Exclusive Offers - Up to 40% OFF"
            fill
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 1200px"
          />
        </Link>
      </section>

      {/* 6. NEW ARRIVALS SECTION */}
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
                <span className="absolute top-1 left-1 z-10 bg-looktop-orange text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                  New
                </span>
                <button
                  type="button"
                  onClick={(e) => toggleWishlist(item.id, e)}
                  className="absolute top-1 right-1 z-10 p-1 text-white hover:text-looktop-orange"
                  aria-label="Wishlist"
                >
                  <Heart
                    className={`w-4 h-4 ${wishlist[item.id] ? 'fill-looktop-orange text-looktop-orange' : 'text-white'}`}
                  />
                </button>

                <Link href={item.href} className="block relative h-32 sm:h-40 w-full">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    className="object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                    sizes="(max-width: 640px) 50vw, 25vw"
                  />
                </Link>
              </div>

              <div className="pt-2 space-y-1">
                <Link href={item.href} className="block">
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

      {/* 7. TRENDING COLLECTIONS */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <span className="w-1.5 h-5 bg-looktop-orange rounded-full mr-2" />
            <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-white">
              Trending Collections
            </h2>
          </div>
          <Link
            href="/collections/watches"
            className="text-xs sm:text-sm text-stone-400 hover:text-white flex items-center gap-1"
          >
            View All →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {trendingCollections.map((col) => (
            <Link
              key={col.name}
              href={col.href}
              className="relative rounded-2xl overflow-hidden aspect-[16/7] border border-stone-800 shadow-md group hover:scale-[1.01] transition-transform"
            >
              <Image
                src={col.image}
                alt={col.name}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-300"
                sizes="(max-width: 640px) 100vw, 33vw"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* 8. WHY SHOP WITH LOOKTOP? */}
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

    </div>
  );
}
