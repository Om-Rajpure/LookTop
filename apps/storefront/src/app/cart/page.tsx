'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCart } from '@/context/CartContext';
import {
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Tag,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';

export default function CartPage() {
  const { items, updateQuantity, removeItem, subtotal, itemCount } = useCart();

  const discountAmount = items.length > 0 ? 4000 : 0;
  const finalTotal = Math.max(0, subtotal - discountAmount);

  return (
    <div className="max-w-xl mx-auto px-4 py-4 sm:py-8 space-y-5 bg-white min-h-screen pb-24">
      {/* Page Title (Screen 5 in Master Design) */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-200">
        <h1 className="font-display text-lg font-bold text-looktop-black">
          Your Cart ({itemCount} {itemCount === 1 ? 'item' : 'items'})
        </h1>
        <Link href="/collections" className="text-xs font-semibold text-looktop-orange hover:underline">
          Continue Shopping
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-16 space-y-3">
          <ShoppingBag className="w-12 h-12 mx-auto text-stone-300" />
          <p className="text-sm font-semibold text-looktop-black">Your bag is empty.</p>
          <Link
            href="/collections"
            className="inline-flex items-center px-5 py-2.5 bg-looktop-orange text-white text-xs font-bold rounded-xl"
          >
            Explore Collections
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Item List (Screen 5 in Master Design) */}
          <div className="divide-y divide-stone-100">
            {items.map((item) => (
              <div key={item.id} className="py-3.5 flex items-center justify-between gap-3">
                {/* Thumbnail */}
                <div className="relative w-16 h-18 rounded-lg overflow-hidden bg-stone-50 border border-stone-200 flex-shrink-0">
                  <Image src={item.image} alt={item.title} fill className="object-cover" sizes="64px" />
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 space-y-0.5">
                  <h3 className="font-semibold text-xs text-looktop-black truncate">
                    {item.title}
                  </h3>
                  {item.variantTitle && (
                    <p className="text-[11px] text-stone-500 font-medium">
                      {item.variantTitle}
                    </p>
                  )}
                  <div className="flex items-baseline space-x-1.5 pt-0.5">
                    <span className="text-xs font-bold text-looktop-black font-price">
                      ₹{item.price.toLocaleString('en-IN')}
                    </span>
                    {item.originalPrice && (
                      <span className="text-[10px] text-stone-400 line-through font-price">
                        ₹{item.originalPrice.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>

                  {/* Quantity Stepper */}
                  <div className="inline-flex items-center border border-stone-300 rounded-md bg-stone-50 mt-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="p-1 hover:bg-stone-200 text-stone-700 transition-colors"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-2.5 text-xs font-bold text-looktop-black font-price">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="p-1 hover:bg-stone-200 text-stone-700 transition-colors"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Trash Icon */}
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="p-2 text-stone-400 hover:text-red-500 transition-colors flex-shrink-0"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Apply Coupon Row (Screen 5) */}
          <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2 text-stone-700 font-medium">
              <Tag className="w-4 h-4 text-looktop-orange" />
              <span>Apply Coupon / Promo Code</span>
            </div>
            <span className="font-bold text-looktop-orange text-xs cursor-pointer hover:underline">
              Apply →
            </span>
          </div>

          {/* Price Summary Breakdown (Screen 5) */}
          <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-2 text-xs">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal ({itemCount} items)</span>
              <span className="font-price font-semibold text-looktop-black">
                ₹{subtotal.toLocaleString('en-IN')}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-green-700">
                <span>Discount</span>
                <span className="font-price font-semibold">-₹{discountAmount.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="pt-2 border-t border-stone-200 flex justify-between text-sm font-bold text-looktop-black">
              <span>Total</span>
              <span className="font-price text-looktop-black">
                ₹{finalTotal.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Fixed Proceed to Checkout CTA (Screen 5) */}
          <div className="pt-2">
            <Link
              href="/checkout"
              className="w-full py-3.5 bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center justify-center space-x-1.5"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
