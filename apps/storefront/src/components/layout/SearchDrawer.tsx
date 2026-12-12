'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CATEGORIES } from '@looktop/config';
import { FEATURED_PRODUCTS, type LookTopProduct } from '@/data/products';
import WishlistButton from '@/components/wishlist/WishlistButton';
import { Search, X, ArrowRight } from 'lucide-react';

interface SearchDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SearchDrawer({ isOpen, onClose }: SearchDrawerProps) {
  const [query, setQuery] = useState('');
  const [catalogProducts, setCatalogProducts] = useState<LookTopProduct[]>(FEATURED_PRODUCTS);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      fetch('/api/store/catalog', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (Array.isArray(data?.products)) {
            setCatalogProducts(data.products as LookTopProduct[]);
          }
        })
        .catch(() => undefined);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  const matchingProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return catalogProducts
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.variantTitle.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [query, catalogProducts]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-looktop-black/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-x-0 top-0 bg-[#111114] border-b border-stone-800 shadow-2xl p-4 sm:p-8 max-h-[85vh] overflow-y-auto">
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-stone-800">
            <div className="flex items-center space-x-3 flex-1 mr-4">
              <Search className="w-5 h-5 text-looktop-orange flex-shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search watches, sunglasses, bags & purses, hoodies, belts, bottles..."
                className="w-full bg-transparent text-base sm:text-lg font-display font-medium text-white placeholder-stone-500 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-stone-400 hover:text-white min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Close search"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {query.trim().length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                Matching Products ({matchingProducts.length})
              </p>

              {matchingProducts.length === 0 ? (
                <p className="text-xs sm:text-sm text-stone-400 py-2">
                  No products matched &ldquo;{query.trim()}&rdquo;. Try searching for watches,
                  sunglasses, hoodies, belts, purses, or bottles.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {matchingProducts.map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#18181b] border border-stone-800 hover:border-looktop-orange/60 transition-colors"
                    >
                      <Link
                        href={`/products/${product.handle}`}
                        onClick={onClose}
                        className="flex items-center gap-3 min-w-0 flex-1"
                      >
                        <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-black border border-stone-800 shrink-0">
                          <Image
                            src={product.image}
                            alt={product.title}
                            fill
                            className="object-cover"
                            sizes="56px"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-white truncate">
                            {product.title}
                          </p>
                          <p className="text-[11px] text-stone-400 truncate">
                            {product.category} • ₹{product.price.toLocaleString('en-IN')}
                          </p>
                        </div>
                      </Link>

                      <WishlistButton
                        productId={product.id}
                        variantId={product.variantId}
                        productTitle={product.title}
                        className="w-9 h-9 rounded-full bg-black/70 border border-stone-800 flex items-center justify-center shrink-0"
                        inactiveIconClassName="text-stone-300"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Quick Categories & Suggested Searches */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-3">
              Explore Collections
            </p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/collections/${cat.handle}`}
                  onClick={onClose}
                  className="px-4 py-2 bg-[#18181b] hover:bg-looktop-orange text-stone-200 hover:text-white text-xs font-medium rounded-full border border-stone-800 hover:border-looktop-orange transition-colors flex items-center space-x-1.5"
                >
                  <span>{cat.name}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
