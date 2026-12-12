'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { POLICIES } from '@looktop/config';
import { useCart } from '@/context/CartContext';
import { computeDiscountPercent } from '@/lib/catalog';
import { trackLookTopEvent } from '@/lib/track-event';
import {
  Trash2,
  Plus,
  Minus,
  Info,
  ShoppingBag,
  ArrowRight,
  Truck,
} from 'lucide-react';

export default function CartPage() {
  const {
    items,
    itemCount,
    subtotal,
    shippingFee,
    amountNeededForFreeShipping,
    total,
    updateQuantity,
    removeItem,
  } = useCart();

  const mrpTotal = items.reduce(
    (acc, item) => acc + (item.originalPrice ?? item.price) * item.quantity,
    0
  );
  const productSavings = Math.max(0, mrpTotal - subtotal);

  useEffect(() => {
    trackLookTopEvent({
      eventType: 'cart_viewed',
      cartValueInr: subtotal,
      dedupeKey: `cart_${itemCount}`,
    });
  }, [itemCount, subtotal]);

  return (
    <div className="min-h-screen bg-black text-white pb-28 md:pb-20 max-w-3xl mx-auto px-3 sm:px-6 space-y-5">
      {/* Page Title */}
      <div className="pt-4 sm:pt-6 flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
          Your Cart ({itemCount} {itemCount === 1 ? 'Item' : 'Items'})
        </h1>
        <Link
          href="/collections"
          className="text-xs sm:text-sm font-semibold text-looktop-orange hover:underline"
        >
          Continue Shopping
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="bg-[#141416] border border-stone-800 rounded-3xl p-8 sm:p-12 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-looktop-orange/10 border border-looktop-orange/30 flex items-center justify-center text-looktop-orange">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-white">Your shopping bag is empty</h2>
          <p className="text-xs sm:text-sm text-stone-400 max-w-md mx-auto">
            Explore LookTop&apos;s curated watches, sunglasses, bags &amp; purses, hoodies, belts,
            and insulated bottles.
          </p>
          <Link
            href="/collections"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs sm:text-sm font-bold transition-colors"
          >
            <span>Explore Collections</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-4 sm:p-6 text-black space-y-5 shadow-2xl">
          {/* Free Shipping Progress Banner */}
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3 flex items-center gap-2.5 text-xs">
            <Truck className="w-4 h-4 text-looktop-orange shrink-0" />
            {amountNeededForFreeShipping > 0 ? (
              <span className="text-stone-700">
                Add{' '}
                <strong className="text-black">
                  ₹{amountNeededForFreeShipping.toLocaleString('en-IN')}
                </strong>{' '}
                more for Free India-wide Shipping (orders ≥ ₹
                {POLICIES.shipping.freeShippingThreshold}).
              </span>
            ) : (
              <span className="text-emerald-700 font-semibold">
                Your order qualifies for complimentary India-wide Express Shipping.
              </span>
            )}
          </div>

          {/* Cart Items */}
          <div className="space-y-4 divide-y divide-stone-100">
            {items.map((item) => {
              const discountPercent = computeDiscountPercent(item.price, item.originalPrice);

              return (
                <div
                  key={`${item.id}-${item.variantId}`}
                  className="pt-4 first:pt-0 flex items-center justify-between gap-3"
                >
                  <Link
                    href={`/products/${item.handle}`}
                    className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-stone-50 border border-stone-200 shrink-0"
                  >
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 space-y-1">
                    <Link
                      href={`/products/${item.handle}`}
                      className="block text-xs sm:text-sm font-bold text-black hover:text-looktop-orange truncate"
                    >
                      {item.title}
                    </Link>
                    {item.variantTitle && (
                      <p className="text-[11px] sm:text-xs text-stone-500 font-medium truncate">
                        {item.variantTitle}
                      </p>
                    )}

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs sm:text-sm font-extrabold text-black">
                        ₹{item.price.toLocaleString('en-IN')}
                      </span>
                      {item.originalPrice && item.originalPrice > item.price && (
                        <span className="text-[10px] sm:text-xs text-stone-400 line-through">
                          ₹{item.originalPrice.toLocaleString('en-IN')}
                        </span>
                      )}
                      {discountPercent > 0 && (
                        <span className="bg-[#FFF0E6] text-looktop-orange text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded">
                          {discountPercent}% OFF
                        </span>
                      )}
                    </div>

                    <div className="inline-flex items-center border border-stone-300 rounded-full bg-white px-2 py-0.5 mt-1 space-x-2.5">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1, item.variantId)}
                        className="text-stone-500 hover:text-black p-1"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold text-black min-w-[12px] text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1, item.variantId)}
                        className="text-stone-500 hover:text-black p-1"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.id, item.variantId)}
                    className="p-2 text-stone-400 hover:text-red-500 transition-colors"
                    aria-label={`Remove ${item.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Price Details */}
          <div className="space-y-2.5 pt-2 border-t border-stone-100">
            <h2 className="text-xs sm:text-sm font-bold text-black tracking-tight">
              Price Details
            </h2>

            <div className="space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between text-stone-700">
                <span>
                  MRP Total ({itemCount} {itemCount === 1 ? 'Item' : 'Items'})
                </span>
                <span className="font-bold text-black">
                  ₹{mrpTotal.toLocaleString('en-IN')}
                </span>
              </div>

              {productSavings > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Product Discount</span>
                  <span>- ₹{productSavings.toLocaleString('en-IN')}</span>
                </div>
              )}

              <div className="flex justify-between text-stone-700">
                <span className="inline-flex items-center gap-1">
                  Delivery Charges <Info className="w-3 h-3 text-stone-400" />
                </span>
                <span
                  className={
                    shippingFee === 0 ? 'text-emerald-600 font-semibold' : 'font-semibold text-black'
                  }
                >
                  {shippingFee === 0 ? 'Free' : `₹${shippingFee}`}
                </span>
              </div>
            </div>

            <div className="bg-[#FFF8F2] border border-orange-100 rounded-2xl p-3.5 flex items-center justify-between mt-3">
              <div>
                <p className="text-xs sm:text-sm font-bold text-black">Total Amount</p>
                {productSavings > 0 && (
                  <p className="text-[11px] text-stone-500">
                    You save ₹{productSavings.toLocaleString('en-IN')} on this order
                  </p>
                )}
              </div>
              <span className="text-xl sm:text-2xl font-extrabold text-black">
                ₹{total.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Proceed to Checkout CTA */}
          <div className="pt-2">
            <Link
              href="/checkout"
              className="w-full bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3.5 px-6 rounded-full text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-98"
            >
              <span>Proceed to Checkout →</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
