'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, ArrowRight, ShoppingBag } from 'lucide-react';
import { FEATURED_PRODUCTS } from '@/data/products';
import { useCart } from '@/context/CartContext';

export default function WishlistPage() {
  const { addItem } = useCart();
  // Showcase top 2 saved pieces as initial curated items
  const wishlistItems = [FEATURED_PRODUCTS[0], FEATURED_PRODUCTS[3]];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-looktop-stone gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-looktop-slate mb-1">
            <Link href="/" className="hover:text-looktop-black">Home</Link>
            <span>/</span>
            <span className="text-looktop-black font-semibold">Wishlist</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-looktop-black flex items-center">
            <Heart className="w-6 h-6 mr-2 text-looktop-champagne fill-current" />
            My Saved Pieces ({wishlistItems.length})
          </h1>
        </div>
        <Link
          href="/collections"
          className="inline-flex items-center text-xs font-bold uppercase tracking-wider text-looktop-slate hover:text-looktop-black"
        >
          Continue Shopping <ArrowRight className="w-3.5 h-3.5 ml-1" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {wishlistItems.map((product) => (
          <div
            key={product.id}
            className="group bg-looktop-white rounded-xl border border-looktop-stone overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-looktop-stone/20">
              <Image
                src={product.image}
                alt={product.title}
                fill
                className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                sizes="(max-width: 640px) 100vw, 300px"
              />
              <span className="absolute top-2.5 left-2.5 bg-looktop-black text-looktop-ivory text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">
                {product.category}
              </span>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <Link
                  href={`/products/${product.handle}`}
                  className="font-display text-sm font-bold text-looktop-black hover:text-looktop-champagne transition-colors line-clamp-1"
                >
                  {product.title}
                </Link>
                <p className="text-[11px] text-looktop-slate mt-0.5 line-clamp-1">{product.variantTitle}</p>
                <div className="flex items-baseline space-x-2 mt-2">
                  <span className="text-sm font-extrabold text-looktop-black font-price">
                    ₹{product.price.toLocaleString('en-IN')}
                  </span>
                  {product.originalPrice && (
                    <span className="text-xs text-looktop-slate line-through font-price">
                      ₹{product.originalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
              </div>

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
                className="w-full py-2.5 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase tracking-wider rounded hover:bg-looktop-champagne hover:text-looktop-black transition-colors flex items-center justify-center space-x-1.5"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Move to Bag</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
