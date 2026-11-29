'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { CATEGORIES } from '@looktop/config';
import { useCart } from '@/context/CartContext';
import { FEATURED_PRODUCTS, LookTopProduct } from '@/data/products';
import {
  ArrowLeft,
  Star,
  ArrowRight,
  ShieldCheck,
  Filter,
  Truck,
  ShoppingBag,
  SlidersHorizontal,
  Check,
} from 'lucide-react';

export default function CategoryPage() {
  const params = useParams();
  const handle = params?.handle as string;
  const { addItem } = useCart();
  const [pinInput, setPinInput] = useState('');
  const [pinResult, setPinResult] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');
  const [priceFilter, setPriceFilter] = useState<string>('all');
  const [selectedAttribute, setSelectedAttribute] = useState<string>('all');
  const [addedItemNotice, setAddedItemNotice] = useState<string | null>(null);

  const category = CATEGORIES.find((c) => c.handle === handle);

  // Available products for this category
  const rawCategoryProducts = useMemo(() => {
    return FEATURED_PRODUCTS.filter(
      (p) =>
        p.categoryHandle === handle ||
        p.category.toLowerCase().includes(handle.replace('-', ' ').split(' ')[0])
    );
  }, [handle]);

  // Extract unique attribute values for dynamic facet filter
  const attributeOptions = useMemo(() => {
    const values = new Set<string>();
    rawCategoryProducts.forEach((p) => {
      p.attributes?.forEach((a) => {
        values.add(a.value);
      });
    });
    return Array.from(values);
  }, [rawCategoryProducts]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let list = [...rawCategoryProducts];

    // Filter by Price Range
    if (priceFilter === 'under-2000') {
      list = list.filter((p) => p.price < 2000);
    } else if (priceFilter === '2000-3000') {
      list = list.filter((p) => p.price >= 2000 && p.price <= 3000);
    } else if (priceFilter === 'above-3000') {
      list = list.filter((p) => p.price > 3000);
    }

    // Filter by Selected Attribute
    if (selectedAttribute !== 'all') {
      list = list.filter((p) =>
        p.attributes?.some((a) => a.value === selectedAttribute)
      );
    }

    // Sort order
    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating') {
      list.sort((a, b) => b.rating - a.rating);
    }

    return list;
  }, [rawCategoryProducts, priceFilter, selectedAttribute, sortBy]);

  const handlePinCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (/^[1-9][0-9]{5}$/.test(pinInput.trim())) {
      setPinResult(`✓ PIN ${pinInput.trim()} is serviceable for Standard Delivery & Cash on Delivery.`);
    } else {
      setPinResult('Please enter a valid 6-digit Indian postal code.');
    }
  };

  const handleQuickAdd = (p: LookTopProduct) => {
    addItem({
      id: p.id,
      variantId: p.variantId,
      title: p.title,
      handle: p.handle,
      category: p.category,
      price: p.price,
      originalPrice: p.originalPrice,
      image: p.image,
      variantTitle: p.variantTitle,
    });
    setAddedItemNotice(p.id);
    setTimeout(() => setAddedItemNotice(null), 2000);
  };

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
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
      <div className="bg-looktop-white p-6 sm:p-8 rounded-2xl border border-looktop-stone shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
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
                className="px-3.5 py-1.5 bg-looktop-black text-looktop-ivory font-bold uppercase text-[11px] rounded hover:bg-looktop-champagne hover:text-looktop-black transition-colors"
              >
                Check
              </button>
            </form>
            {pinResult && <p className="text-[11px] font-medium text-looktop-slate mt-1.5">{pinResult}</p>}
          </div>
        </div>
      </div>

      {/* Filter & Sort Controls */}
      <div className="bg-looktop-white p-4 rounded-xl border border-looktop-stone flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center text-looktop-black font-bold">
            <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5 text-looktop-champagne" />
            <span>Filter By:</span>
          </div>

          {/* Price Filter */}
          <select
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value)}
            className="px-3 py-1.5 bg-looktop-ivory border border-looktop-stone rounded text-xs font-medium text-looktop-black focus:outline-none focus:border-looktop-black"
          >
            <option value="all">All Prices</option>
            <option value="under-2000">Under ₹2,000</option>
            <option value="2000-3000">₹2,000 - ₹3,000</option>
            <option value="above-3000">Above ₹3,000</option>
          </select>

          {/* Dynamic Attribute Filter */}
          {attributeOptions.length > 0 && (
            <select
              value={selectedAttribute}
              onChange={(e) => setSelectedAttribute(e.target.value)}
              className="px-3 py-1.5 bg-looktop-ivory border border-looktop-stone rounded text-xs font-medium text-looktop-black focus:outline-none focus:border-looktop-black"
            >
              <option value="all">All Specifications</option>
              {attributeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          )}

          {(priceFilter !== 'all' || selectedAttribute !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setPriceFilter('all');
                setSelectedAttribute('all');
              }}
              className="text-[11px] text-red-600 hover:underline font-bold"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Sort Controls */}
        <div className="flex items-center space-x-2">
          <span className="text-looktop-slate font-medium">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-1.5 bg-looktop-ivory border border-looktop-stone rounded text-xs font-medium text-looktop-black focus:outline-none focus:border-looktop-black"
          >
            <option value="featured">Featured Curations</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      {/* Product Catalog Grid (3:4 Portrait Ratio with Centered Zoom) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
        {filteredProducts.map((product) => (
          <div
            key={product.id}
            className="group bg-looktop-white rounded-2xl border border-looktop-stone overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-lg transition-all duration-300"
          >
            {/* 3:4 Portrait Image Container */}
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-looktop-stone/15">
              <Image
                src={product.image}
                alt={product.title}
                fill
                className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
              />
              {product.badge && (
                <span className="absolute top-3 left-3 bg-looktop-black text-looktop-ivory text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded shadow-sm">
                  {product.badge}
                </span>
              )}
              <div className="absolute top-3 right-3 bg-looktop-white/90 backdrop-blur-sm px-2 py-0.5 rounded text-[10px] font-bold text-amber-600 flex items-center shadow-sm">
                <Star className="w-3 h-3 fill-current mr-1" />
                {product.rating}
              </div>
            </div>

            {/* Product Card Details */}
            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-looktop-slate">
                  <span className="uppercase tracking-wider font-semibold text-looktop-champagne">
                    {product.category}
                  </span>
                  <span className="text-green-700 font-semibold flex items-center">
                    <Check className="w-3 h-3 mr-0.5" /> In Stock ({product.stockCount})
                  </span>
                </div>
                <Link
                  href={`/products/${product.handle}`}
                  className="font-display text-base font-bold text-looktop-black hover:text-looktop-champagne transition-colors block line-clamp-1"
                >
                  {product.title}
                </Link>
                <p className="text-xs text-looktop-slate line-clamp-2 leading-relaxed">
                  {product.variantTitle}
                </p>
              </div>

              {/* Price & Action CTA */}
              <div className="pt-2 border-t border-looktop-stone/80 flex items-center justify-between">
                <div>
                  <div className="flex items-baseline space-x-2">
                    <span className="text-lg font-extrabold text-looktop-black font-price">
                      ₹{product.price.toLocaleString('en-IN')}
                    </span>
                    {product.originalPrice && (
                      <span className="text-xs text-looktop-slate line-through font-price">
                        ₹{product.originalPrice.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-looktop-slate">Incl. all taxes</span>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => handleQuickAdd(product)}
                    className="p-2.5 bg-looktop-ivory border border-looktop-stone hover:border-looktop-black text-looktop-black rounded-lg transition-colors"
                    aria-label="Quick Add to Bag"
                  >
                    <ShoppingBag className="w-4 h-4" />
                  </button>
                  <Link
                    href={`/products/${product.handle}`}
                    className="px-4 py-2.5 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-looktop-champagne hover:text-looktop-black transition-colors"
                  >
                    {addedItemNotice === product.id ? 'Added ✓' : 'Details'}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-16 bg-looktop-white rounded-2xl border border-looktop-stone space-y-3">
          <p className="text-sm font-semibold text-looktop-black">No products match your active filter criteria.</p>
          <button
            type="button"
            onClick={() => {
              setPriceFilter('all');
              setSelectedAttribute('all');
            }}
            className="px-4 py-2 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase rounded"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}
