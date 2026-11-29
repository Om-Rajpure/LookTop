'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCart } from '@/context/CartContext';
import { FEATURED_PRODUCTS } from '@/data/products';
import {
  ArrowRight,
  Heart,
  ShieldCheck,
  Truck,
  RotateCcw,
} from 'lucide-react';

// Exact 6 category items from reference mockup
const CATEGORY_ITEMS = [
  {
    name: 'Watches',
    handle: 'watches',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=300&q=80',
    circleImage: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=150&q=80',
  },
  {
    name: 'Sunglasses',
    handle: 'sunglasses',
    image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=300&q=80',
    circleImage: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=150&q=80',
  },
  {
    name: 'Belts',
    handle: 'belts',
    image: 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=300&q=80',
    circleImage: 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=150&q=80',
  },
  {
    name: 'Purses',
    handle: 'purses',
    image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=300&q=80',
    circleImage: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=150&q=80',
  },
  {
    name: 'Hoodies',
    handle: 'hoodies',
    image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=300&q=80',
    circleImage: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=150&q=80',
  },
  {
    name: 'Sports Shoes',
    handle: 'sports-shoes',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=300&q=80',
    circleImage: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=150&q=80',
  },
];

export default function HomePage() {
  const { addItem } = useCart();

  // Curated items from reference mockup with exact pricing and discount badges
  const trendingItems = [
    {
      id: 'prod_watch_01',
      variantId: 'var_watch_01_fossil',
      title: "Fossil Chronograph Men's Watch",
      handle: 'heritage-minimalist-chronograph-watch',
      category: 'Watches',
      price: 12999,
      originalPrice: 16999,
      discount: '23% OFF',
      image: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=400&q=80',
      variantTitle: 'Silver Black Stainless Steel',
    },
    {
      id: 'prod_sunglasses_01',
      variantId: 'var_sunglasses_01_rayban',
      title: "Ray-Ban Wayfarer Classic",
      handle: 'milano-acetate-square-sunglasses',
      category: 'Sunglasses',
      price: 5499,
      originalPrice: 6999,
      discount: '18% OFF',
      image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=400&q=80',
      variantTitle: 'Black Matte / UV400 Polarized',
    },
    {
      id: 'prod_hoodie_01',
      variantId: 'var_hoodie_01_classic',
      title: 'Classic Heavyweight Hoodie',
      handle: 'heavyweight-loopback-terry-hoodie',
      category: 'Hoodies',
      price: 1999,
      originalPrice: 2499,
      discount: '20% OFF',
      image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=400&q=80',
      variantTitle: 'Washed Charcoal Black / Relaxed Fit',
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-7 pb-6 sm:pb-12 bg-white overflow-x-hidden">
      {/* 1. Hero Luxury Banner (Screen 2 Home from Master Design) */}
      <section className="px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto pt-2 sm:pt-4">
        <div className="relative bg-[#0d0d10] text-white rounded-2xl sm:rounded-3xl overflow-hidden shadow-md">
          <div className="grid grid-cols-12 items-center min-h-[210px] sm:min-h-[320px] lg:min-h-[380px] p-4 sm:p-8 lg:p-10 relative">
            {/* Left Content */}
            <div className="col-span-7 space-y-1.5 sm:space-y-3 z-10 pr-2">
              <span className="text-[10px] sm:text-xs font-serif uppercase tracking-[0.25em] text-gray-300 font-medium block">
                PREMIUM
              </span>
              <h1 className="font-serif text-2xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight uppercase">
                WATCHES
              </h1>
              <p className="text-[11px] sm:text-xs text-gray-400 font-normal leading-relaxed max-w-[170px] sm:max-w-xs">
                Timeless Styles for Every Occasion
              </p>
              <div className="pt-2 sm:pt-3">
                <Link
                  href="/collections/watches"
                  className="inline-flex items-center space-x-1.5 border border-white/80 rounded-md sm:rounded-lg px-3.5 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-semibold text-white hover:bg-looktop-orange hover:border-looktop-orange transition-all"
                >
                  <span>Shop Watches</span>
                  <span className="text-xs">→</span>
                </Link>
              </div>
            </div>

            {/* Right Watch Close-up Visual */}
            <div className="col-span-5 relative h-44 sm:h-64 lg:h-80 flex items-center justify-end overflow-hidden">
              <div className="relative w-full h-full max-w-[200px] sm:max-w-[300px]">
                <Image
                  src="https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=700&q=85"
                  alt="Premium Chronograph Watch"
                  fill
                  priority
                  className="object-cover object-center scale-110 translate-x-2"
                  sizes="(max-width: 640px) 160px, 300px"
                />
              </div>
            </div>

            {/* Carousel Pagination Dots */}
            <div className="absolute bottom-2.5 left-0 right-0 flex items-center justify-center space-x-1.5 z-20">
              <span className="w-4 h-1 bg-looktop-orange rounded-full transition-all"></span>
              <span className="w-1.5 h-1 bg-white/40 rounded-full"></span>
              <span className="w-1.5 h-1 bg-white/40 rounded-full"></span>
              <span className="w-1.5 h-1 bg-white/40 rounded-full"></span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Circular Category Icons Row (Exact 6 rounded circle avatars) */}
      <section className="px-3 max-w-7xl mx-auto">
        <div className="grid grid-cols-6 gap-1 w-full text-center">
          {CATEGORY_ITEMS.map((cat) => (
            <Link
              key={cat.handle}
              href={`/collections/${cat.handle}`}
              className="flex flex-col items-center group cursor-pointer"
            >
              {/* Circle Avatar */}
              <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto rounded-full bg-[#f2f2f4] p-1 flex items-center justify-center overflow-hidden border border-stone-200/50 group-hover:border-looktop-orange transition-all shadow-2xs group-hover:scale-105">
                <div className="relative w-full h-full rounded-full overflow-hidden">
                  <Image
                    src={cat.circleImage}
                    alt={cat.name}
                    fill
                    className="object-cover object-center"
                    sizes="64px"
                    priority
                  />
                </div>
              </div>
              {/* Text Label */}
              <span className="text-[9px] sm:text-xs font-semibold text-looktop-black mt-1 leading-tight group-hover:text-looktop-orange transition-colors block text-center">
                {cat.name === 'Sports Shoes' ? (
                  <>
                    Sports<br />Shoes
                  </>
                ) : (
                  cat.name
                )}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. "Shop by Category" Section (Exact 2-Column Warm Beige Cards) */}
      <section className="px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-2">
        {/* Section Header */}
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base sm:text-lg font-bold text-looktop-black">
            Shop by Category
          </h2>
          <Link
            href="/collections"
            className="text-xs font-semibold text-looktop-black hover:text-looktop-orange flex items-center transition-colors"
          >
            <span>View All</span>
            <span className="ml-1 text-xs">→</span>
          </Link>
        </div>

        {/* 2-Column Grid (6 Cards) */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
          {CATEGORY_ITEMS.map((cat) => (
            <Link
              key={cat.handle}
              href={`/collections/${cat.handle}`}
              className="bg-looktop-beige rounded-xl sm:rounded-2xl p-3 sm:p-4 flex items-center justify-between h-20 sm:h-24 group hover:shadow-xs transition-all relative overflow-hidden border border-stone-200/40"
            >
              {/* Category Name & Arrow */}
              <div className="z-10 flex items-center space-x-1 pl-1">
                <span className="text-xs sm:text-sm font-bold text-looktop-black group-hover:text-looktop-orange transition-colors leading-tight">
                  {cat.name}
                </span>
                <span className="text-xs font-bold text-looktop-black group-hover:text-looktop-orange group-hover:translate-x-0.5 transition-transform">
                  →
                </span>
              </div>

              {/* Product Photo */}
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 -mr-1">
                <Image
                  src={cat.image}
                  alt={cat.name}
                  fill
                  className="object-cover object-center rounded-lg group-hover:scale-105 transition-transform duration-300"
                  sizes="80px"
                  priority
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. "Trending Now 🔥" Section (Exact 3 Cards from mockup) */}
      <section className="px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-2">
        {/* Section Header */}
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base sm:text-lg font-bold text-looktop-black flex items-center">
            <span>Trending Now</span>
            <span className="ml-1 text-base">🔥</span>
          </h2>
          <Link
            href="/collections"
            className="text-xs font-semibold text-looktop-black hover:text-looktop-orange flex items-center transition-colors"
          >
            <span>View All</span>
            <span className="ml-1 text-xs">→</span>
          </Link>
        </div>

        {/* 3 Product Cards matching the exact bottom cards in the reference mockup */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {trendingItems.map((product) => (
            <div
              key={product.id}
              className="bg-[#f6f6f6] rounded-xl sm:rounded-2xl p-2 sm:p-3 flex flex-col justify-between border border-stone-200/50 group hover:shadow-xs transition-all relative"
            >
              {/* Image Container with Exact Circular Heart in Top Right */}
              <div className="relative aspect-[3/4] w-full rounded-lg overflow-hidden bg-white mb-1.5">
                <Image
                  src={product.image}
                  alt={product.title}
                  fill
                  className="object-cover object-center group-hover:scale-105 transition-transform duration-300"
                  sizes="(max-width: 640px) 110px, 200px"
                  priority
                />
                {/* Heart / Wishlist Button - Exact 24x24 Circular Shape */}
                <button
                  type="button"
                  className="icon-btn absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/90 backdrop-blur-xs text-looktop-black hover:text-red-500 hover:fill-red-500 transition-colors shadow-2xs flex items-center justify-center p-0 z-10"
                  aria-label="Save to Wishlist"
                >
                  <Heart className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>

              {/* Title, Price & Discount Badge */}
              <div className="space-y-0.5">
                <Link
                  href={`/products/${product.handle}`}
                  className="font-medium text-[11px] sm:text-xs text-looktop-black line-clamp-1 hover:text-looktop-orange transition-colors block"
                >
                  {product.title}
                </Link>
                <div className="flex flex-wrap items-baseline gap-1">
                  <span className="text-[11px] sm:text-xs font-extrabold text-looktop-black font-price">
                    ₹{product.price.toLocaleString('en-IN')}
                  </span>
                  {product.originalPrice && (
                    <span className="text-[9px] text-gray-400 line-through font-price">
                      ₹{product.originalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                  {product.discount && (
                    <span className="text-[8px] font-bold text-red-600 bg-red-50 px-1 rounded">
                      {product.discount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Trust Badges / Value Proposition */}
      <section className="px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto pt-2">
        <div className="bg-[#faf9f6] rounded-xl sm:rounded-2xl p-3.5 sm:p-5 border border-stone-200/60 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-looktop-black">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-looktop-orange flex-shrink-0" />
            <div>
              <p className="font-bold text-[11px]">100% Owned Curated Inventory</p>
              <p className="text-[10px] text-gray-500">Inspected at Bhiwandi Hub</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Truck className="w-4 h-4 text-looktop-orange flex-shrink-0" />
            <div>
              <p className="font-bold text-[11px]">Complimentary Shipping</p>
              <p className="text-[10px] text-gray-500">Free delivery on orders above ₹999</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <RotateCcw className="w-4 h-4 text-looktop-orange flex-shrink-0" />
            <div>
              <p className="font-bold text-[11px]">7-Day Size Exchanges</p>
              <p className="text-[10px] text-gray-500">Reverse pickup across India</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
