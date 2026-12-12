'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCart } from '@/context/CartContext';
import { X, Plus, Minus, Trash2, ArrowRight, ShieldCheck, Truck } from 'lucide-react';

export default function CartDrawer() {
  const {
    items,
    itemCount,
    subtotal,
    shippingFee,
    freeShippingThreshold,
    freeShippingProgress,
    amountNeededForFreeShipping,
    total,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeItem,
  } = useCart();

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-looktop-black/60 backdrop-blur-sm transition-opacity duration-300"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-looktop-ivory shadow-2xl flex flex-col">
          {/* Drawer Header */}
          <div className="p-6 border-b border-looktop-stone flex items-center justify-between">
            <div>
              <h2 className="text-xl font-display font-bold text-looktop-black">
                Your Shopping Bag ({itemCount})
              </h2>
              <p className="text-xs text-looktop-slate mt-0.5">
                Curated items reserved for checkout
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsCartOpen(false)}
              className="p-2 text-looktop-slate hover:text-looktop-black transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Close cart"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Free Shipping Progress Bar */}
          <div className="bg-looktop-stone/40 px-6 py-3.5 border-b border-looktop-stone">
            {amountNeededForFreeShipping > 0 ? (
              <p className="text-xs text-looktop-black font-medium mb-1.5 flex items-center">
                <Truck className="w-3.5 h-3.5 mr-1.5 text-looktop-champagne" />
                Add <span className="font-bold ml-1 mr-1">₹{amountNeededForFreeShipping}</span> more
                for Free Express Delivery
              </p>
            ) : (
              <p className="text-xs text-looktop-black font-semibold mb-1.5 flex items-center text-green-800">
                <ShieldCheck className="w-4 h-4 mr-1 text-green-700" />
                You have unlocked Free Express Delivery!
              </p>
            )}
            <div className="w-full bg-looktop-stone h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-looktop-champagne h-full transition-all duration-300"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {items.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 mx-auto mb-4 bg-looktop-stone/50 rounded-full flex items-center justify-center text-looktop-slate">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-display font-semibold text-looktop-black">
                  Your bag is empty
                </h3>
                <p className="text-xs text-looktop-slate mt-1 max-w-xs mx-auto">
                  Explore our six curated lifestyle edits and discover timeless everyday luxury.
                </p>
                <Link
                  href="/collections"
                  onClick={() => setIsCartOpen(false)}
                  className="mt-6 inline-flex items-center justify-center px-6 py-3 bg-looktop-black text-looktop-ivory text-xs font-semibold tracking-wider uppercase hover:bg-looktop-champagne hover:text-looktop-black transition-colors rounded"
                >
                  Explore Collections
                </Link>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={`${item.id}-${item.variantId}`}
                  className="flex space-x-4 border-b border-looktop-stone pb-6"
                >
                  {/* Portrait 3:4 Aspect Ratio Product Thumbnail */}
                  <div className="relative w-20 h-24 bg-looktop-white rounded overflow-hidden flex-shrink-0 border border-looktop-stone/60">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      className="object-cover object-center"
                      sizes="80px"
                    />
                  </div>

                  {/* Details */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <Link
                          href={`/products/${item.handle}`}
                          onClick={() => setIsCartOpen(false)}
                          className="text-sm font-semibold text-looktop-black hover:text-looktop-champagne transition-colors line-clamp-1"
                        >
                          {item.title}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id, item.variantId)}
                          className="text-looktop-slate hover:text-red-600 transition-colors p-1"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {item.variantTitle && (
                        <p className="text-xs text-looktop-slate mt-0.5">
                          {item.variantTitle}
                        </p>
                      )}
                      <p className="text-sm font-bold text-looktop-black mt-1">
                        ₹{item.price.toLocaleString('en-IN')}
                      </p>
                    </div>

                    {/* Quantity Controls */}
                    <div className="flex items-center space-x-2 mt-3">
                      <div className="flex items-center border border-looktop-stone rounded bg-looktop-white">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1, item.variantId)}
                          className="p-1.5 text-looktop-black hover:bg-looktop-ivory transition-colors min-h-[32px] min-w-[32px] flex items-center justify-center"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-xs font-semibold text-looktop-black">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1, item.variantId)}
                          className="p-1.5 text-looktop-black hover:bg-looktop-ivory transition-colors min-h-[32px] min-w-[32px] flex items-center justify-center"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Drawer Footer with Pricing Breakdown */}
          {items.length > 0 && (
            <div className="p-6 bg-looktop-white border-t border-looktop-stone space-y-4">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-looktop-slate">
                  <span>Subtotal</span>
                  <span className="font-semibold text-looktop-black">
                    ₹{subtotal.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between text-looktop-slate">
                  <span>Standard Shipping</span>
                  <span className="font-semibold text-looktop-black">
                    {shippingFee === 0 ? (
                      <span className="text-green-700 font-bold">FREE</span>
                    ) : (
                      `₹${shippingFee}`
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-looktop-black pt-2 border-t border-looktop-stone">
                  <span>Estimated Total</span>
                  <span>₹{total.toLocaleString('en-IN')}</span>
                </div>
                <p className="text-[10px] text-looktop-slate text-center">
                  Taxes calculated. Free 7-day returns & cash on delivery available.
                </p>
              </div>

              {/* Checkout CTA */}
              <Link
                href="/checkout"
                onClick={() => setIsCartOpen(false)}
                className="w-full py-4 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase tracking-widest hover:bg-looktop-champagne hover:text-looktop-black transition-all flex items-center justify-center space-x-2 rounded shadow-sm"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
