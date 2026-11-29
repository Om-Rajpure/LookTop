'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CATEGORIES } from '@looktop/config';
import { useCart } from '@/context/CartContext';
import { FEATURED_PRODUCTS, CATEGORY_CARDS } from '@/data/products';
import { ArrowRight, ShieldCheck, Truck, RotateCcw, CreditCard, Sparkles, Star } from 'lucide-react';

export default function HomePage() {
  const { addItem } = useCart();

  return (
    <div className="space-y-16 sm:space-y-24">
      {/* Editorial Hero Section */}
      <section className="relative bg-looktop-ivory pt-8 pb-16 sm:pt-16 sm:pb-24 border-b border-looktop-stone overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Narrative */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-looktop-champagne/15 border border-looktop-champagne/40 text-looktop-black text-xs font-semibold tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-looktop-champagne" />
                <span>The 2026 Winter Editorial Collection</span>
              </div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-looktop-black leading-[1.1]">
                Curated Everyday <br />
                <span className="italic font-normal">Luxury Essentials.</span>
              </h1>
              <p className="text-base sm:text-lg text-looktop-slate max-w-xl mx-auto lg:mx-0 leading-relaxed font-normal">
                Refined fashion essentials across watches, eyewear, handcrafted leather belts, structured purses, heavyweight loopback hoodies, and athletic footwear. 100% owned inventory, dispatched directly to your doorstep.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-4">
                <Link
                  href="/collections"
                  className="w-full sm:w-auto px-8 py-4 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase tracking-widest hover:bg-looktop-champagne hover:text-looktop-black transition-all flex items-center justify-center space-x-2 rounded shadow-md"
                >
                  <span>Explore The Catalog</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/collections/watches"
                  className="w-full sm:w-auto px-8 py-4 bg-looktop-white text-looktop-black text-xs font-bold uppercase tracking-widest border border-looktop-stone hover:border-looktop-black transition-all flex items-center justify-center rounded"
                >
                  <span>View Timepieces</span>
                </Link>
              </div>

              {/* Trust Subtext */}
              <div className="pt-6 border-t border-looktop-stone/60 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-looktop-slate">
                <span className="flex items-center space-x-1.5">
                  <Truck className="w-4 h-4 text-looktop-champagne" />
                  <span>Free Shipping over ₹999</span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <CreditCard className="w-4 h-4 text-looktop-champagne" />
                  <span>Cash on Delivery Available</span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <RotateCcw className="w-4 h-4 text-looktop-champagne" />
                  <span>7-Day Easy Returns</span>
                </span>
              </div>
            </div>

            {/* Right Hero High-Res Portrait Composite */}
            <div className="lg:col-span-5 relative">
              <div className="relative aspect-[3/4] w-full max-w-md mx-auto rounded-2xl overflow-hidden shadow-2xl border-4 border-looktop-white">
                <Image
                  src="https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1000&q=85"
                  alt="LookTop Minimalist Watch Luxury Editorial"
                  fill
                  priority
                  className="object-cover object-center"
                  sizes="(max-width: 768px) 100vw, 500px"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-looktop-black/60 via-transparent to-transparent flex items-end p-6">
                  <div className="text-looktop-ivory">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-looktop-champagne">
                      Signature Timepiece
                    </span>
                    <h3 className="text-xl font-display font-bold">Heritage Chronograph</h3>
                    <p className="text-xs text-looktop-stone mt-1">₹3,499 • Japanese Movement</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Six Categories Showcase (Approved Instruction 1) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 pb-4 border-b border-looktop-stone">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-looktop-champagne">
              Curated Edits
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-looktop-black mt-1">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/collections"
            className="mt-2 sm:mt-0 text-xs font-bold uppercase tracking-wider text-looktop-black hover:text-looktop-champagne transition-colors inline-flex items-center space-x-1"
          >
            <span>View All (6)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 6 Category Portrait Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-6">
          {CATEGORY_CARDS.map((cat) => (
            <Link
              key={cat.handle}
              href={`/collections/${cat.handle}`}
              className="group flex flex-col space-y-3"
            >
              <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden bg-looktop-white border border-looktop-stone shadow-sm group-hover:shadow-md transition-all">
                <Image
                  src={cat.image}
                  alt={cat.name}
                  fill
                  className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  sizes="(max-width: 768px) 50vw, 200px"
                />
                <div className="absolute inset-0 bg-looktop-black/15 group-hover:bg-looktop-black/0 transition-colors" />
              </div>
              <div className="text-center sm:text-left">
                <h3 className="font-display font-bold text-sm text-looktop-black group-hover:text-looktop-champagne transition-colors">
                  {cat.name}
                </h3>
                <p className="text-[11px] text-looktop-slate">{cat.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Editorial Products Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 pb-4 border-b border-looktop-stone">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-looktop-champagne">
              Curator's Choice
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-looktop-black mt-1">
              Featured Essentials
            </h2>
          </div>
          <p className="text-xs text-looktop-slate mt-2 sm:mt-0">
            Portrait photography with full product detail & instant checkout
          </p>
        </div>

        {/* Product Cards Grid with Portrait 3:4 Aspect Ratio */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {FEATURED_PRODUCTS.map((prod) => (
            <div
              key={prod.id}
              className="bg-looktop-white rounded-2xl border border-looktop-stone overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-between group"
            >
              {/* Image Container with 3:4 Aspect Ratio & Badges */}
              <div className="relative aspect-[3/4] w-full bg-looktop-ivory/50 overflow-hidden">
                <Image
                  src={prod.image}
                  alt={prod.title}
                  fill
                  className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />
                {prod.badge && (
                  <span className="absolute top-3 left-3 bg-looktop-black text-looktop-ivory text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                    {prod.badge}
                  </span>
                )}
              </div>

              {/* Content & Actions */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-looktop-slate mb-1">
                    <span className="uppercase tracking-wider font-semibold">{prod.category}</span>
                    <span className="flex items-center text-amber-600 font-bold">
                      <Star className="w-3.5 h-3.5 fill-current mr-1" />
                      {prod.rating} ({prod.reviews})
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base text-looktop-black group-hover:text-looktop-champagne transition-colors line-clamp-1">
                    {prod.title}
                  </h3>
                  <p className="text-xs text-looktop-slate mt-1 line-clamp-1">
                    {prod.variantTitle}
                  </p>
                  <div className="flex items-baseline space-x-2 mt-3">
                    <span className="text-lg font-bold text-looktop-black font-price">
                      ₹{prod.price.toLocaleString('en-IN')}
                    </span>
                    {prod.originalPrice && (
                      <span className="text-xs text-looktop-slate line-through font-price">
                        ₹{prod.originalPrice.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Direct Add to Bag Button */}
                <button
                  type="button"
                  onClick={() =>
                    addItem({
                      id: prod.id,
                      variantId: prod.variantId,
                      title: prod.title,
                      handle: prod.handle,
                      category: prod.category,
                      price: prod.price,
                      originalPrice: prod.originalPrice,
                      image: prod.image,
                      variantTitle: prod.variantTitle,
                    })
                  }
                  className="w-full py-3 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase tracking-wider hover:bg-looktop-champagne hover:text-looktop-black transition-all rounded flex items-center justify-center space-x-2 min-h-[44px]"
                >
                  <span>Add to Bag</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Instagram & Paid Social Acquisition Banner */}
      <section className="bg-looktop-black text-looktop-ivory py-16 px-4 sm:px-6 lg:px-8 border-y border-looktop-stone">
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <span className="text-xs font-bold uppercase tracking-widest text-looktop-champagne">
            Curated in India • Delivered Countrywide
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-looktop-ivory">
            Timeless Quality. Transparent Commerce.
          </h2>
          <p className="text-xs sm:text-sm text-looktop-stone max-w-xl mx-auto leading-relaxed">
            From verified GST invoices to rigorous product quality checks and dedicated customer care, LookTop is built for the modern Indian lifestyle shopper.
          </p>
          <div className="pt-4 flex justify-center">
            <Link
              href="/collections"
              className="px-8 py-3.5 bg-looktop-champagne text-looktop-black text-xs font-bold uppercase tracking-widest hover:bg-looktop-ivory transition-colors rounded shadow-sm"
            >
              Start Shopping Now
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
