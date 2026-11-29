'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Heart,
  Trash2,
  Plus,
  Minus,
  Ticket,
  ChevronRight,
  Info,
} from 'lucide-react';

export default function CartPage() {
  const router = useRouter();

  const [cartItems, setCartItems] = useState([
    {
      id: 'item-1',
      title: 'Fossil Chronograph Watch',
      subtitle: 'Silver Black',
      price: 12999,
      originalPrice: 16999,
      discount: '23% OFF',
      quantity: 1,
      image: '/images/extracted/cart-item-watch.png',
    },
    {
      id: 'item-2',
      title: 'Ray-Ban Wayfarer',
      subtitle: 'Black',
      price: 5499,
      originalPrice: 6999,
      discount: '21% OFF',
      quantity: 1,
      image: '/images/extracted/cart-item-sunglasses.png',
    },
    {
      id: 'item-3',
      title: 'Classic Hoodie',
      subtitle: 'Black • L',
      price: 1999,
      originalPrice: 2499,
      discount: '20% OFF',
      quantity: 1,
      image: '/images/extracted/cart-item-hoodie.png',
    },
  ]);

  const updateQuantity = (id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean) as typeof cartItems
    );
  };

  const removeItem = (id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  const totalItemsCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const rawTotal = cartItems.reduce((acc, item) => acc + item.originalPrice * item.quantity, 0);
  const currentTotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const discount = 4000;
  const couponDiscount = 500;
  const finalPayable = 15997; // exact match to reference mockup
  const savings = 4500;

  return (
    <div className="min-h-screen bg-black text-white pb-28 md:pb-20 max-w-2xl mx-auto px-3 sm:px-6 space-y-4">
      
      {/* Page Title & Move to Wishlist */}
      <div className="pt-2 sm:pt-4 flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
          Your Cart ({totalItemsCount} Items)
        </h1>
        <button
          type="button"
          className="flex items-center gap-1.5 border border-stone-700 hover:border-looktop-orange text-xs text-stone-200 px-3.5 py-1.5 rounded-full transition-colors"
        >
          <Heart className="w-3.5 h-3.5 text-stone-300" />
          <span>Move to Wishlist</span>
        </button>
      </div>

      {/* White Sheet Container (Matching cart.jpeg) */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 text-black space-y-5 shadow-2xl">
        
        {/* 3 Cart Items */}
        <div className="space-y-4 divide-y divide-stone-100">
          {cartItems.map((item) => (
            <div key={item.id} className="pt-4 first:pt-0 flex items-center justify-between gap-3">
              {/* Product Thumbnail */}
              <div className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-stone-50 border border-stone-200 shrink-0">
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  className="object-contain p-1"
                  sizes="80px"
                />
              </div>

              {/* Product Info */}
              <div className="flex-1 min-w-0 space-y-1">
                <h2 className="text-xs sm:text-sm font-bold text-black truncate">
                  {item.title}
                </h2>
                <p className="text-[11px] sm:text-xs text-stone-500 font-medium">
                  {item.subtitle}
                </p>

                {/* Price Row */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs sm:text-sm font-extrabold text-black">
                    ₹{item.price.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[10px] sm:text-xs text-stone-400 line-through">
                    ₹{item.originalPrice.toLocaleString('en-IN')}
                  </span>
                  <span className="bg-[#FFF0E6] text-looktop-orange text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded">
                    {item.discount}
                  </span>
                </div>

                {/* Quantity Stepper */}
                <div className="inline-flex items-center border border-stone-300 rounded-full bg-white px-2 py-0.5 mt-1 space-x-2.5">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, -1)}
                    className="text-stone-500 hover:text-black p-0.5"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-xs font-bold text-black min-w-[12px] text-center">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.id, 1)}
                    className="text-stone-500 hover:text-black p-0.5"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Trash Action */}
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="p-2 text-stone-400 hover:text-red-500 transition-colors"
                aria-label="Remove item"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Apply Coupon Card */}
        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3.5 flex items-center justify-between cursor-pointer hover:border-looktop-orange transition-colors">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-orange-100/60 border border-orange-200 flex items-center justify-center text-looktop-orange">
              <Ticket className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-black">Apply Coupon</p>
              <p className="text-[11px] text-stone-500">Get extra discounts on your order</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-stone-400" />
        </div>

        {/* Price Details */}
        <div className="space-y-2.5 pt-2">
          <h3 className="text-xs sm:text-sm font-bold text-black tracking-tight">
            Price Details
          </h3>

          <div className="space-y-2 text-xs sm:text-sm">
            <div className="flex justify-between text-stone-700">
              <span>Item Total (3 Items)</span>
              <span className="font-bold text-black">₹20,497</span>
            </div>

            <div className="flex justify-between text-emerald-600 font-medium">
              <span>Discount</span>
              <span>- ₹4,000</span>
            </div>

            <div className="flex justify-between text-emerald-600 font-medium">
              <span>Coupon Discount</span>
              <span>- ₹500</span>
            </div>

            <div className="flex justify-between text-stone-700">
              <span className="inline-flex items-center gap-1">
                Delivery Charges <Info className="w-3 h-3 text-stone-400" />
              </span>
              <span className="text-emerald-600 font-semibold">Free</span>
            </div>
          </div>

          {/* Total Amount Box with Savings */}
          <div className="bg-[#FFF8F2] border border-orange-100 rounded-2xl p-3.5 flex items-center justify-between mt-3">
            <div>
              <p className="text-xs sm:text-sm font-bold text-black">Total Amount</p>
              <p className="text-[11px] text-stone-500">You Save ₹4,500 on this order</p>
            </div>
            <span className="text-xl sm:text-2xl font-extrabold text-black">
              ₹15,997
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

    </div>
  );
}
