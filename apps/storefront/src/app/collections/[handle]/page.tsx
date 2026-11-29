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
  Heart,
  Filter,
  SlidersHorizontal,
  ChevronDown,
  ShoppingBag,
  Check,
} from 'lucide-react';

export default function CategoryPage() {
  const params = useParams();
  const handle = params?.handle as string;
  const { addItem } = useCart();
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc' | 'rating'>('popular');
  const [priceFilter, setPriceFilter] = useState<string>('all');
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [wishlistState, setWishlistState] = useState<Record<string, boolean>>({});

  const category = CATEGORIES.find((c) => c.handle === handle) || CATEGORIES[0];

  // Available products for this category
  const rawCategoryProducts = useMemo(() => {
    const list = FEATURED_PRODUCTS.filter(
      (p) =>
        p.categoryHandle === handle ||
        p.category.toLowerCase().includes(handle.replace('-', ' ').split(' ')[0])
    );
    // If fewer than 4, include others to populate the 2-column grid nicely
    if (list.length < 4) {
      return [...list, ...FEATURED_PRODUCTS.slice(0, 4 - list.length)];
    }
    return list;
  }, [handle]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let list = [...rawCategoryProducts];

    // Filter by Price Range
    if (priceFilter === 'under-3000') {
      list = list.filter((p) => p.price < 3000);
    } else if (priceFilter === '3000-5000') {
      list = list.filter((p) => p.price >= 3000 && p.price <= 5000);
    } else if (priceFilter === 'above-5000') {
      list = list.filter((p) => p.price > 5000);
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
  }, [rawCategoryProducts, priceFilter, sortBy]);

  const toggleWishlist = (id: string) => {
    setWishlistState((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4 pb-12 bg-white min-h-screen">
      {/* Category Subheader (Exact Match to Screen 3 in Master Design) */}
      <div className="px-4 py-2.5 border-b border-stone-200 flex items-center justify-between bg-white sticky top-16 z-30">
        <Link
          href="/collections"
          className="flex items-center text-xs font-bold text-looktop-black hover:text-looktop-orange transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          <span>{category.name} ({rawCategoryProducts.length * 31} Products)</span>
        </Link>
      </div>

      {/* Filter & Sort Controls Row (Screen 3) */}
      <div className="px-4 flex items-center justify-between gap-3">
        {/* Filter Trigger Button */}
        <button
          type="button"
          onClick={() => setFilterDrawerOpen(!filterDrawerOpen)}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-looktop-black hover:border-looktop-orange transition-colors"
        >
          <Filter className="w-3.5 h-3.5" />
          <span>Filter</span>
        </button>

        {/* Sort Dropdown */}
        <div className="relative">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="appearance-none pl-3 pr-7 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-looktop-black bg-white focus:outline-none focus:border-looktop-orange transition-colors cursor-pointer"
          >
            <option value="popular">Sort: Popular</option>
            <option value="price-asc">Sort: Price Low to High</option>
            <option value="price-desc">Sort: Price High to Low</option>
            <option value="rating">Sort: Highest Rated</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-2.5 pointer-events-none text-stone-500" />
        </div>
      </div>

      {/* Optional Filter Panel Dropdown */}
      {filterDrawerOpen && (
        <div className="mx-4 p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs space-y-2">
          <p className="font-bold text-looktop-black">Price Range:</p>
          <div className="flex flex-wrap gap-2">
            {['all', 'under-3000', '3000-5000', 'above-5000'].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setPriceFilter(val)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  priceFilter === val
                    ? 'bg-looktop-orange text-white'
                    : 'bg-white border border-stone-300 text-stone-700'
                }`}
              >
                {val === 'all'
                  ? 'All'
                  : val === 'under-3000'
                  ? 'Under ₹3,000'
                  : val === '3000-5000'
                  ? '₹3,000 - ₹5,000'
                  : 'Above ₹5,000'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2-Column Product Grid (Screen 3 in Master Design) */}
      <div className="px-4 grid grid-cols-2 gap-3 sm:gap-4 max-w-7xl mx-auto">
        {filteredProducts.map((product) => {
          const discountPercent = product.originalPrice
            ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
            : 20;

          return (
            <div
              key={product.id}
              className="bg-white rounded-xl border border-stone-200 p-2.5 sm:p-3 flex flex-col justify-between group hover:shadow-xs transition-all relative"
            >
              {/* Product Image & Wishlist Button */}
              <div className="relative aspect-[3/4] w-full rounded-lg overflow-hidden bg-stone-50 mb-2">
                <Image
                  src={product.image}
                  alt={product.title}
                  fill
                  className="object-cover object-center group-hover:scale-105 transition-transform duration-300"
                  sizes="(max-width: 640px) 160px, 300px"
                  priority
                />
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className="icon-btn absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/90 backdrop-blur-xs text-looktop-black hover:text-red-500 transition-colors shadow-2xs flex items-center justify-center p-0 z-10"
                  aria-label="Save to Wishlist"
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      wishlistState[product.id] ? 'fill-red-500 text-red-500' : ''
                    }`}
                    strokeWidth={1.5}
                  />
                </button>
              </div>

              {/* Title, Pricing & Discount Tag */}
              <div className="space-y-1">
                <Link
                  href={`/products/${product.handle}`}
                  className="font-medium text-xs text-looktop-black line-clamp-1 hover:text-looktop-orange transition-colors block"
                >
                  {product.title}
                </Link>
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="text-xs sm:text-sm font-extrabold text-looktop-black font-price">
                    ₹{product.price.toLocaleString('en-IN')}
                  </span>
                  {product.originalPrice && (
                    <span className="text-[10px] text-gray-400 line-through font-price">
                      ₹{product.originalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                  <span className="text-[9px] font-bold text-red-600 bg-red-50 px-1 py-0.5 rounded">
                    {discountPercent}% OFF
                  </span>
                </div>
              </div>

              {/* Quick Add CTA */}
              <button
                type="button"
                onClick={() =>
                  addItem({
                    id: product.id,
                    variantId: product.variantId,
                    title: product.title,
                    handle: product.handle,
                    category: product.category,
                    price: product.price,
                    originalPrice: product.originalPrice,
                    image: product.image,
                    variantTitle: product.variantTitle,
                  })
                }
                className="mt-2.5 w-full py-1.5 bg-looktop-black text-white text-[10px] font-bold uppercase rounded-md hover:bg-looktop-orange transition-colors flex items-center justify-center space-x-1"
              >
                <ShoppingBag className="w-3 h-3" />
                <span>Add to Bag</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
