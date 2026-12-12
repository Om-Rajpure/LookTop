'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useWishlist } from '@/context/WishlistContext';
import { useCart } from '@/context/CartContext';
import { computeDiscountPercent } from '@/lib/catalog';
import {
  Heart,
  ArrowRight,
  ShoppingBag,
  Trash2,
  Check,
  AlertCircle,
  UserCheck,
  LogOut,
} from 'lucide-react';

export default function WishlistPage() {
  const {
    items,
    count,
    isHydrated,
    customer,
    removeFromWishlist,
    logoutCustomer,
  } = useWishlist();
  const { addItem } = useCart();

  const [movingProductId, setMovingProductId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleMoveToBag = async (productId: string) => {
    const entry = items.find((item) => item.product.id === productId);
    if (!entry) return;

    const { product, variant } = entry;
    setMovingProductId(product.id);
    setFeedback(null);

    try {
      const response = await fetch('/api/store/checkout-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'cart',
          items: [
            {
              product_id: product.id,
              variant_id: variant.id,
              quantity: 1,
            },
          ],
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setFeedback({
          type: 'error',
          message:
            payload?.error?.message ||
            `Could not add ${product.title} to your bag due to availability.`,
        });
        return;
      }

      const validated = payload?.items?.[0];
      addItem(
        {
          id: product.id,
          variantId: variant.id,
          title: product.title,
          handle: product.handle,
          category: product.category,
          price: validated?.unitPrice ?? variant.price,
          originalPrice: validated?.originalUnitPrice ?? variant.originalPrice,
          image: product.image,
          variantTitle: variant.title,
        },
        1
      );

      await removeFromWishlist(product.id);
      setFeedback({
        type: 'success',
        message: `Moved ${product.title} (${variant.title}) to your shopping bag.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error while verifying stock. Item kept in your wishlist.',
      });
    } finally {
      setMovingProductId(null);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-14 space-y-8 pb-28 md:pb-16">
      {/* Header Row with High-Contrast White Typography & LookTop Orange Heart */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between pb-6 border-b border-stone-800 gap-4">
        <div className="space-y-1.5">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center space-x-2 text-xs text-stone-400 whitespace-nowrap"
          >
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <span className="text-stone-600">/</span>
            <span className="text-white font-semibold">Wishlist</span>
          </nav>

          <h1
            data-testid="wishlist-heading"
            className="font-display text-2xl sm:text-3xl font-extrabold text-white flex items-center tracking-tight"
          >
            <Heart className="w-6 h-6 mr-2.5 text-looktop-orange fill-looktop-orange shrink-0" />
            <span>My Saved Pieces</span>
            {isHydrated && (
              <span className="ml-2 text-stone-300 font-bold">({count})</span>
            )}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {customer ? (
            <div className="flex items-center gap-2.5 bg-[#141416] border border-stone-800 rounded-full px-3.5 py-1.5 text-xs">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="text-stone-200 truncate max-w-[180px]">{customer.email}</span>
              <button
                type="button"
                onClick={logoutCustomer}
                className="text-stone-400 hover:text-looktop-orange font-semibold inline-flex items-center gap-1 ml-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <Link
              href="/account"
              className="text-xs font-semibold text-stone-300 hover:text-white bg-[#141416] border border-stone-800 hover:border-looktop-orange/60 px-3.5 py-2 rounded-full transition-colors"
            >
              Sign in to sync wishlist
            </Link>
          )}

          <Link
            href="/collections"
            className="inline-flex items-center text-xs font-bold uppercase tracking-wider text-stone-200 hover:text-looktop-orange transition-colors"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>
      </div>

      {/* Action Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm font-medium flex items-center justify-between gap-3 border ${
            feedback.type === 'success'
              ? 'bg-emerald-950/50 border-emerald-700/60 text-emerald-200'
              : 'bg-red-950/50 border-red-700/60 text-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          {feedback.type === 'success' && (
            <Link
              href="/cart"
              className="text-xs font-bold text-looktop-orange hover:underline shrink-0"
            >
              View Bag →
            </Link>
          )}
        </div>
      )}

      {/* Loading / Empty / Saved Grid */}
      {!isHydrated ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-96 rounded-xl bg-[#141416] border border-stone-800 animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div
          data-testid="wishlist-empty-state"
          className="bg-[#141416] border border-stone-800 rounded-3xl px-6 py-14 sm:py-20 text-center space-y-4 max-w-xl mx-auto"
        >
          <div className="w-16 h-16 mx-auto rounded-full bg-looktop-orange/10 border border-looktop-orange/30 flex items-center justify-center text-looktop-orange">
            <Heart className="w-7 h-7" />
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
            Your Wishlist is Empty
          </h2>
          <p className="text-xs sm:text-sm text-stone-400 max-w-sm mx-auto leading-relaxed">
            Save the pieces you love and find them here whenever you&apos;re ready.
          </p>
          <div className="pt-2">
            <Link
              href="/collections"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors shadow-lg"
            >
              <span>Explore Collections</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {items.map(({ product, variant }) => {
            const discountPercent = computeDiscountPercent(
              variant.price,
              variant.originalPrice
            );
            const productUrl = `/products/${product.handle}?variant=${variant.id}`;
            const isOutOfStock = !product.inStock || variant.inventoryQuantity <= 0;
            const isMoving = movingProductId === product.id;

            return (
              <div
                key={product.id}
                data-testid={`wishlist-card-${product.id}`}
                className="group bg-looktop-white rounded-xl border border-stone-200 overflow-hidden flex flex-col justify-between shadow-lg hover:shadow-xl transition-all relative"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-stone-100">
                  <Link href={productUrl} className="block w-full h-full">
                    <Image
                      src={product.image}
                      alt={product.title}
                      fill
                      className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    />
                  </Link>

                  <span className="absolute top-2.5 left-2.5 bg-looktop-black text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                    {product.category}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeFromWishlist(product.id)}
                    aria-label={`Remove ${product.title} from wishlist`}
                    className="icon-btn absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-white/95 hover:bg-red-50 text-stone-700 hover:text-red-600 border border-stone-200 shadow-sm flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1">
                    <Link
                      href={productUrl}
                      className="font-display text-sm font-bold text-looktop-black hover:text-looktop-orange transition-colors line-clamp-2 leading-snug block"
                    >
                      {product.title}
                    </Link>
                    <p className="text-xs text-stone-600 line-clamp-1">{variant.title}</p>

                    <div className="flex items-baseline flex-wrap gap-x-2 gap-y-1 pt-1.5">
                      <span className="text-sm sm:text-base font-extrabold text-looktop-black font-price">
                        ₹{variant.price.toLocaleString('en-IN')}
                      </span>
                      {variant.originalPrice > variant.price && (
                        <span className="text-xs text-stone-500 line-through font-price">
                          ₹{variant.originalPrice.toLocaleString('en-IN')}
                        </span>
                      )}
                      {discountPercent > 0 && (
                        <span className="text-[11px] font-bold text-looktop-orange">
                          {discountPercent}% OFF
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isOutOfStock || isMoving}
                    onClick={() => handleMoveToBag(product.id)}
                    className="w-full min-h-[44px] py-2.5 px-4 bg-looktop-black text-white text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-looktop-orange transition-colors flex items-center justify-center space-x-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>
                      {isOutOfStock
                        ? 'Out of Stock'
                        : isMoving
                        ? 'Adding...'
                        : 'Move to Bag'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
