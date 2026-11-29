'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Check,
  Copy,
  Truck,
  ChevronRight,
  Circle,
  Menu,
  Search,
  ShoppingBag,
} from 'lucide-react';

export default function OrderSuccessPage() {
  const [copied, setCopied] = useState(false);
  const orderId = '#LL12873946';

  const copyToClipboard = () => {
    navigator.clipboard.writeText(orderId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-black text-white pb-28 md:pb-20 max-w-2xl mx-auto px-3 sm:px-6 space-y-4">
      
      {/* Header */}
      <div className="pt-2 sm:pt-4 flex items-center justify-between">
        <Link
          href="/"
          className="p-1.5 text-white hover:text-looktop-orange transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center -ml-1"
          aria-label="Home"
        >
          <Menu className="w-6 h-6" />
        </Link>

        <div className="relative h-7 w-36 flex items-center justify-center">
          <Image
            src="/images/logo/looktop-header-dark.png"
            alt="LookTop Official Logo"
            fill
            className="object-contain"
            priority
          />
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            className="p-1.5 text-white hover:text-looktop-orange min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </button>
          <Link
            href="/cart"
            className="p-1.5 text-white hover:text-looktop-orange relative min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Cart"
          >
            <ShoppingBag className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 bg-looktop-orange text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
              0
            </span>
          </Link>
        </div>
      </div>

      {/* White Sheet Container (Matching order success.jpeg) */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 text-black space-y-6 shadow-2xl">
        
        {/* Celebration Checkmark & Confetti */}
        <div className="text-center space-y-2 pt-2">
          <div className="relative inline-block">
            {/* Confetti rays */}
            <div className="absolute -inset-4 flex items-center justify-center pointer-events-none">
              <span className="absolute -top-3 w-1.5 h-3 bg-looktop-orange rounded-full rotate-12" />
              <span className="absolute -top-1 -left-4 w-2 h-1.5 bg-amber-400 rounded-full -rotate-45" />
              <span className="absolute -top-2 -right-4 w-1.5 h-2.5 bg-looktop-orange rounded-full 45" />
              <span className="absolute top-4 -left-6 w-2 h-1.5 bg-orange-400 rounded-full" />
              <span className="absolute top-4 -right-6 w-2 h-1.5 bg-amber-500 rounded-full" />
              <span className="absolute -bottom-1 -left-4 w-1.5 h-2 bg-looktop-orange rounded-full rotate-45" />
              <span className="absolute -bottom-1 -right-4 w-2 h-1 bg-orange-400 rounded-full -rotate-12" />
            </div>

            {/* Green Check Circle */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg relative z-10">
              <Check className="w-9 h-9 sm:w-11 sm:h-11 stroke-[3]" />
            </div>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-black tracking-tight pt-1">
            Order Placed Successfully!
          </h1>
          <p className="text-xs sm:text-sm text-stone-500">
            Thank you for shopping with LookTop.
          </p>
        </div>

        {/* Order Info Table Card */}
        <div className="border border-stone-200 rounded-2xl p-4 bg-stone-50/60 space-y-2.5 text-xs sm:text-sm">
          <div className="flex items-center justify-between">
            <span className="text-stone-500 font-medium">Order ID</span>
            <button
              type="button"
              onClick={copyToClipboard}
              className="flex items-center gap-1.5 font-bold text-black hover:text-looktop-orange transition-colors"
            >
              <span>{orderId}</span>
              <Copy className="w-3.5 h-3.5 text-stone-500" />
              {copied && <span className="text-[10px] text-emerald-600 font-normal">Copied!</span>}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-stone-500 font-medium">Order Date</span>
            <span className="font-semibold text-stone-800">10 Dec, 2026 • 11:24 AM</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-stone-500 font-medium">Total Amount</span>
            <span className="font-extrabold text-base sm:text-lg text-black">₹15,997</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-stone-500 font-medium">Payment Method</span>
            <div className="flex items-center gap-1.5 font-semibold text-stone-800">
              <div className="w-4 h-4 rounded bg-emerald-500/20 text-emerald-700 text-[9px] font-bold flex items-center justify-center">
                UPI
              </div>
              <span>UPI (Google Pay)</span>
            </div>
          </div>
        </div>

        {/* Order Summary (3 Items) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs sm:text-sm font-bold text-black tracking-tight">
              Order Summary (3 Items)
            </h2>
            <button
              type="button"
              className="text-xs font-semibold text-stone-600 hover:text-black flex items-center gap-0.5"
            >
              <span>View Details</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center space-x-3">
            <div className="relative w-14 h-14 rounded-xl border border-stone-200 bg-stone-50 overflow-hidden">
              <Image
                src="/images/extracted/cart-item-watch.png"
                alt="Watch"
                fill
                className="object-contain p-1"
              />
              <span className="absolute bottom-0.5 right-0.5 bg-orange-100 text-looktop-orange font-bold text-[9px] px-1 rounded">
                ×1
              </span>
            </div>

            <div className="relative w-14 h-14 rounded-xl border border-stone-200 bg-stone-50 overflow-hidden">
              <Image
                src="/images/extracted/cart-item-sunglasses.png"
                alt="Sunglasses"
                fill
                className="object-contain p-1"
              />
              <span className="absolute bottom-0.5 right-0.5 bg-orange-100 text-looktop-orange font-bold text-[9px] px-1 rounded">
                ×1
              </span>
            </div>

            <div className="relative w-14 h-14 rounded-xl border border-stone-200 bg-stone-50 overflow-hidden">
              <Image
                src="/images/extracted/cart-item-hoodie.png"
                alt="Hoodie"
                fill
                className="object-contain p-1"
              />
              <span className="absolute bottom-0.5 right-0.5 bg-orange-100 text-looktop-orange font-bold text-[9px] px-1 rounded">
                ×1
              </span>
            </div>
          </div>
        </div>

        {/* Delivery Estimate Box */}
        <div className="bg-[#FFF8F2] border border-orange-200 rounded-2xl p-3.5 flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-orange-100 text-looktop-orange flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-black">Delivery Estimate</p>
            <p className="text-xs text-stone-600 font-medium">
              12 – 15 Dec, 2026 (3 – 5 business days)
            </p>
          </div>
        </div>

        {/* 5-Step Order Progress Line */}
        <div className="border border-stone-100 rounded-2xl p-4 space-y-3.5">
          {/* Step 1: Placed */}
          <div className="flex items-start space-x-3">
            <div className="flex flex-col items-center">
              <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              <div className="w-0.5 h-6 bg-stone-200 mt-1" />
            </div>
            <div>
              <p className="text-xs font-bold text-black">Order Placed</p>
              <p className="text-[11px] text-stone-500">10 Dec, 2026 • 11:24 AM</p>
            </div>
          </div>

          {/* Step 2: Packed */}
          <div className="flex items-start space-x-3">
            <div className="flex flex-col items-center">
              <div className="w-5 h-5 rounded-full border-2 border-stone-300 bg-white" />
              <div className="w-0.5 h-6 bg-stone-200 mt-1" />
            </div>
            <div>
              <p className="text-xs font-bold text-black">Packed</p>
              <p className="text-[11px] text-stone-500">Expected by 11 Dec, 2026</p>
            </div>
          </div>

          {/* Step 3: Shipped */}
          <div className="flex items-start space-x-3">
            <div className="flex flex-col items-center">
              <div className="w-5 h-5 rounded-full border-2 border-stone-300 bg-white" />
              <div className="w-0.5 h-6 bg-stone-200 mt-1" />
            </div>
            <div>
              <p className="text-xs font-bold text-black">Shipped</p>
              <p className="text-[11px] text-stone-500">Expected by 12 Dec, 2026</p>
            </div>
          </div>

          {/* Step 4: Out for Delivery */}
          <div className="flex items-start space-x-3">
            <div className="flex flex-col items-center">
              <div className="w-5 h-5 rounded-full border-2 border-stone-300 bg-white" />
              <div className="w-0.5 h-6 bg-stone-200 mt-1" />
            </div>
            <div>
              <p className="text-xs font-bold text-black">Out for Delivery</p>
              <p className="text-[11px] text-stone-500">Expected by 14 Dec, 2026</p>
            </div>
          </div>

          {/* Step 5: Delivered */}
          <div className="flex items-start space-x-3">
            <div className="w-5 h-5 rounded-full border-2 border-stone-300 bg-white" />
            <div>
              <p className="text-xs font-bold text-black">Delivered</p>
              <p className="text-[11px] text-stone-500">Expected by 15 Dec, 2026</p>
            </div>
          </div>
        </div>

        {/* 2 CTA Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <Link
            href="/track"
            className="flex items-center justify-center border border-stone-300 hover:border-black text-black font-bold py-3 px-4 rounded-full text-xs sm:text-sm transition-colors text-center"
          >
            Track Order
          </Link>

          <Link
            href="/"
            className="flex items-center justify-center bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3 px-4 rounded-full text-xs sm:text-sm shadow-lg transition-transform active:scale-98 text-center"
          >
            Continue Shopping →
          </Link>
        </div>

      </div>

    </div>
  );
}
