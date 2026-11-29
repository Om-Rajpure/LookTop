'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { CATEGORIES } from '@looktop/config';
import { useCart } from '@/context/CartContext';
import {
  ChevronLeft,
  Heart,
  SlidersHorizontal,
  ChevronDown,
  Filter,
} from 'lucide-react';

export default function CategoryProductsPage() {
  const params = useParams();
  const handle = (params?.handle as string) || 'watches';
  const { addItem } = useCart();
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});
  const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortBy, setSortBy] = useState('Popular');

  const toggleWishlist = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // 4 Watches matching Reference Mockup `products.jpeg`
  const products = [
    {
      id: 'fossil-chrono',
      title: "Fossil Chronograph Men's Watch",
      price: 12999,
      originalPrice: 16999,
      discount: '23% OFF',
      image: '/images/extracted/watch_fossil_white.png',
      href: '/products/heritage-minimalist-chronograph-watch',
    },
    {
      id: 'titan-minimalist',
      title: "Titan Minimalist Men's Watch",
      price: 6499,
      originalPrice: 7999,
      discount: '18% OFF',
      image: '/images/extracted/watch_titan_white.png',
      href: '/products/heritage-minimalist-chronograph-watch',
    },
    {
      id: 'casio-edifice',
      title: 'Casio Edifice Chronograph',
      price: 9999,
      originalPrice: 12499,
      discount: '20% OFF',
      image: '/images/extracted/watch_casio_white.png',
      href: '/products/heritage-minimalist-chronograph-watch',
    },
    {
      id: 'dw-classic',
      title: 'Daniel Wellington Classic',
      price: 11499,
      originalPrice: 13499,
      discount: '15% OFF',
      image: '/images/extracted/watch_dw_white.png',
      href: '/products/heritage-minimalist-chronograph-watch',
    },
  ];

  return (
    <div className="min-h-screen bg-black text-white pb-24 md:pb-16 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-4">
      
      {/* Subheader: `< Watches (124 Products)` */}
      <div className="pt-2 sm:pt-4 flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-1.5 text-white hover:text-looktop-orange transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
          <h1 className="text-lg sm:text-xl font-bold tracking-tight capitalize">
            {handle.replace('-', ' ')}
          </h1>
          <span className="text-xs sm:text-sm text-stone-400 font-normal ml-1">
            (124 Products)
          </span>
        </Link>
      </div>

      {/* Filter & Sort Bar */}
      <div className="grid grid-cols-2 gap-3">
        {/* Filter Button */}
        <button
          type="button"
          onClick={() => setFilterOpen(!filterOpen)}
          className="flex items-center justify-center gap-2 bg-[#1c1c1e] hover:bg-[#2c2c2e] border border-stone-800 text-white rounded-full py-2.5 px-4 text-xs sm:text-sm font-medium transition-colors"
        >
          <Filter className="w-4 h-4" />
          <span>Filter</span>
        </button>

        {/* Sort Button */}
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

      {/* 2-Column Product Cards Grid (Matching products.jpeg White Cards on Black Screen) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-1">
        {products.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl p-3 sm:p-4 text-black flex flex-col justify-between shadow-lg hover:shadow-xl transition-all group relative"
          >
            {/* Wishlist Heart Top-Right */}
            <button
              type="button"
              onClick={(e) => toggleWishlist(item.id, e)}
              className="absolute top-2.5 right-2.5 z-10 p-1 text-black hover:text-looktop-orange transition-colors"
              aria-label="Wishlist"
            >
              <Heart
                className={`w-5 h-5 ${wishlist[item.id] ? 'fill-looktop-orange text-looktop-orange' : 'text-black'}`}
                strokeWidth={1.8}
              />
            </button>

            {/* Product Image */}
            <Link href={item.href} className="block relative aspect-square w-full">
              <Image
                src={item.image}
                alt={item.title}
                fill
                className="object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                sizes="(max-width: 640px) 50vw, 25vw"
              />
            </Link>

            {/* Product Details */}
            <div className="pt-2 space-y-1">
              <Link href={item.href} className="block">
                <h2 className="text-xs sm:text-sm font-bold text-black line-clamp-2 leading-snug group-hover:text-looktop-orange">
                  {item.title}
                </h2>
              </Link>

              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span className="text-sm sm:text-base font-extrabold text-black">
                  ₹{item.price.toLocaleString('en-IN')}
                </span>
                <span className="text-[11px] sm:text-xs text-stone-400 line-through">
                  ₹{item.originalPrice.toLocaleString('en-IN')}
                </span>
                <span className="text-[10px] sm:text-xs font-bold text-[#FF4B26] ml-auto">
                  {item.discount}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
