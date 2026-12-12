'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, Star, ArrowRight } from 'lucide-react';
import type { LookTopProduct } from '@/data/products';
import { computeDiscountPercent } from '@/lib/catalog';

interface SimilarProductsProps {
  products: LookTopProduct[];
  categoryName: string;
  categoryHandle: string;
}

export default function SimilarProducts({
  products,
  categoryName,
  categoryHandle,
}: SimilarProductsProps) {
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});

  if (!products || products.length === 0) {
    return null;
  }

  const toggleWishlist = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      aria-labelledby="similar-products-heading"
      className="pt-8 sm:pt-12 border-t border-stone-900 space-y-5"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center">
          <span className="w-1.5 h-6 bg-looktop-orange rounded-full mr-2.5" />
          <div>
            <h2
              id="similar-products-heading"
              className="font-display text-lg sm:text-2xl font-bold tracking-tight text-white"
            >
              You May Also Like
            </h2>
            <p className="text-xs text-stone-400">
              More curated pieces from {categoryName}
            </p>
          </div>
        </div>

        <Link
          href={`/collections/${categoryHandle}`}
          className="text-xs sm:text-sm font-semibold text-stone-300 hover:text-looktop-orange transition-colors flex items-center gap-1 shrink-0"
        >
          <span>View {categoryName}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div
        className={`grid grid-cols-2 ${
          products.length >= 4
            ? 'md:grid-cols-4'
            : products.length === 3
            ? 'md:grid-cols-3'
            : 'md:grid-cols-2 lg:grid-cols-3'
        } gap-3 sm:gap-5`}
      >
        {products.map((item) => {
          const discountPercent = computeDiscountPercent(item.price, item.originalPrice);
          const variantCount = item.variants?.length ?? 0;

          return (
            <div
              key={item.id}
              className="bg-[#141416] border border-[#242426] hover:border-looktop-orange/60 rounded-2xl p-3 sm:p-4 flex flex-col justify-between transition-all group relative shadow-lg"
            >
              <div>
                <div className="relative aspect-[4/5] w-full rounded-xl overflow-hidden bg-[#0c0c0e] border border-stone-800/70">
                  {discountPercent > 0 && (
                    <span className="absolute top-2 left-2 z-10 bg-looktop-orange text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                      {discountPercent}% OFF
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={(e) => toggleWishlist(item.id, e)}
                    className="icon-btn absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-black/70 hover:bg-black text-white hover:text-looktop-orange flex items-center justify-center transition-colors"
                    aria-label={`Save ${item.title} to wishlist`}
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        wishlist[item.id] ? 'fill-looktop-orange text-looktop-orange' : 'text-white'
                      }`}
                    />
                  </button>

                  <Link href={`/products/${item.handle}`} className="block w-full h-full">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                      sizes="(max-width: 640px) 50vw, 25vw"
                    />
                  </Link>

                  {item.rating > 0 && (
                    <div className="absolute bottom-2 left-2 bg-black/80 backdrop-blur-xs border border-stone-800 text-[10px] sm:text-xs text-white px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Star className="w-3 h-3 fill-looktop-orange text-looktop-orange" />
                      <span className="font-semibold">{item.rating.toFixed(1)}</span>
                      <span className="text-stone-400">({item.reviews})</span>
                    </div>
                  )}
                </div>

                <div className="pt-3 space-y-1">
                  <Link href={`/products/${item.handle}`} className="block">
                    <h3 className="text-xs sm:text-sm font-semibold text-white line-clamp-2 leading-snug group-hover:text-looktop-orange transition-colors">
                      {item.title}
                    </h3>
                  </Link>
                  <p className="text-[11px] text-stone-400 line-clamp-1">
                    {variantCount > 1 ? `${variantCount} variants available` : item.variantTitle}
                  </p>
                </div>
              </div>

              <div className="pt-2.5 flex items-baseline gap-2 flex-wrap">
                <span className="text-sm sm:text-base font-extrabold text-white font-price">
                  ₹{item.price.toLocaleString('en-IN')}
                </span>
                {item.originalPrice > item.price && (
                  <span className="text-[11px] sm:text-xs text-stone-500 line-through font-price">
                    ₹{item.originalPrice.toLocaleString('en-IN')}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
