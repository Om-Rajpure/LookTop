'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams, notFound } from 'next/navigation';
import { CATEGORIES } from '@looktop/config';
import { useCart } from '@/context/CartContext';
import { FEATURED_PRODUCTS } from '@/data/products';
import { ArrowLeft, Star, ArrowRight, ShieldCheck, Filter, Truck } from 'lucide-react';

export default function CategoryPage() {
  const params = useParams();
  const handle = params?.handle as string;
  const { addItem } = useCart();
  const [pinInput, setPinInput] = useState('');
  const [pinResult, setPinResult] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState('featured');

  const category = CATEGORIES.find((c) => c.handle === handle);

  if (!category) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-display font-bold text-looktop-black">Collection Not Found</h1>
        <p className="text-xs text-looktop-slate mt-2">The requested category edit does not exist.</p>
        <Link
          href="/collections"
          className="mt-6 inline-flex items-center px-6 py-3 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase tracking-wider rounded"
        >
          Return to All Collections
        </Link>
      </div>
    );
  }

  // Filter products belonging to this category
  const categoryProducts = FEATURED_PRODUCTS.filter(
    (p) => p.category.toLowerCase().includes(category.name.toLowerCase().split(' ')[0])
  );

  const handlePinCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (/^[1-9][0-9]{5}$/.test(pinInput.trim())) {
      setPinResult(`PIN ${pinInput.trim()} is serviceable for Standard Delivery & Cash on Delivery.`);
    } else {
      setPinResult('Please enter a valid 6-digit Indian postal code.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center space-x-2 text-xs text-looktop-slate">
        <Link href="/" className="hover:text-looktop-black transition-colors">
          Home
        </Link>
        <span>/</span>
        <Link href="/collections" className="hover:text-looktop-black transition-colors">
          Collections
        </Link>
        <span>/</span>
        <span className="text-looktop-black font-semibold">{category.name}</span>
      </div>

      {/* Category Header Banner */}
      <div className="bg-looktop-white p-8 rounded-2xl border border-looktop-stone shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded bg-looktop-champagne/20 text-looktop-black">
                HSN Code: {category.hsnCode} (GST {category.defaultGSTRate}%)
              </span>
              <span className="text-xs text-looktop-slate flex items-center">
                <ShieldCheck className="w-3.5 h-3.5 mr-1 text-green-700" />
                Legal Metrology Verified
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-looktop-black">
              {category.name} Collection
            </h1>
            <p className="text-xs sm:text-sm text-looktop-slate leading-relaxed">
              {category.description}
            </p>
          </div>

          {/* Quick Pincode Checker */}
          <div className="bg-looktop-ivory p-4 rounded-xl border border-looktop-stone/80 text-xs w-full md:w-80">
            <p className="font-bold text-looktop-black mb-1.5 flex items-center">
              <Truck className="w-3.5 h-3.5 mr-1.5 text-looktop-champagne" />
              Check Delivery & COD Availability
            </p>
            <form onSubmit={handlePinCheck} className="flex gap-2">
              <input
                type="text"
                placeholder="Enter 6-digit PIN..."
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                maxLength={6}
                className="w-full px-3 py-1.5 bg-looktop-white border border-looktop-stone rounded text-xs focus:outline-none focus:border-looktop-champagne"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-looktop-black text-looktop-ivory font-bold uppercase text-[10px] rounded hover:bg-looktop-champagne hover:text-looktop-black transition-colors"
              >
                Check
              </button>
            </form>
            {pinResult && (
              <p className="mt-2 text-[11px] text-looktop-slate font-medium leading-tight">
                {pinResult}
              </p>
            )}
          </div>
        </div>

        {/* Category Facet Attributes */}
        <div className="mt-6 pt-6 border-t border-looktop-stone flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-looktop-slate mr-2 flex items-center">
            <Filter className="w-3 h-3 mr-1" />
            Category Facets:
          </span>
          {category.attributes.map((attr) => (
            <span
              key={attr.key}
              className="px-3 py-1 bg-looktop-ivory border border-looktop-stone/60 text-looktop-black text-[11px] font-medium rounded-full"
            >
              {attr.label}
            </span>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      <div>
        <div className="flex justify-between items-center mb-6 text-xs text-looktop-slate">
          <p>Showing curated items in {category.name}</p>
          <div className="flex items-center space-x-2">
            <span>Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-looktop-white border border-looktop-stone px-2 py-1 rounded text-xs font-medium focus:outline-none"
            >
              <option value="featured">Featured Curations</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>

        {categoryProducts.length === 0 ? (
          <div className="bg-looktop-white p-12 rounded-2xl border border-looktop-stone text-center space-y-4">
            <p className="font-display font-semibold text-base text-looktop-black">
              New inventory arriving soon in this collection.
            </p>
            <p className="text-xs text-looktop-slate max-w-sm mx-auto">
              Our curators are currently inspecting and certifying the new drop for {category.name}. Check back shortly or explore our featured arrivals.
            </p>
            <Link
              href="/"
              className="inline-flex items-center space-x-2 px-6 py-2.5 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase rounded"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Storefront</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {categoryProducts.map((prod) => (
              <div
                key={prod.id}
                className="bg-looktop-white rounded-2xl border border-looktop-stone overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-between group"
              >
                {/* 3:4 Aspect Ratio Product Card Image */}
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

                {/* Details & Actions */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-looktop-slate mb-1">
                      <span className="uppercase tracking-wider font-semibold">{prod.category}</span>
                      <span className="flex items-center text-amber-600 font-bold">
                        <Star className="w-3.5 h-3.5 fill-current mr-1" />
                        {prod.rating} ({prod.reviews})
                      </span>
                    </div>
                    <Link
                      href={`/products/${prod.handle}`}
                      className="font-display font-bold text-base text-looktop-black group-hover:text-looktop-champagne transition-colors line-clamp-1 block"
                    >
                      {prod.title}
                    </Link>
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
        )}
      </div>
    </div>
  );
}
