'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Search,
  ShoppingBag,
  Copy,
  Check,
  Truck,
  MapPin,
  Calendar,
  Phone,
} from 'lucide-react';

function TrackOrderContent() {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const orderId = '#LL12873946';

  const copyToClipboard = () => {
    navigator.clipboard.writeText(orderId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-black text-white pb-28 md:pb-20 max-w-2xl mx-auto px-3 sm:px-6 space-y-4">
      
      {/* Top Header Row with Back, Logo, Search & Cart */}
      <div className="pt-2 sm:pt-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          className="p-1.5 text-white hover:text-looktop-orange transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center -ml-1"
          aria-label="Back"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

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

      {/* Page Title */}
      <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
        Order Tracking
      </h1>

      {/* White Sheet Container (Matching order tracking.jpeg) */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 text-black space-y-5 shadow-2xl">
        
        {/* Order Meta Header Card */}
        <div className="border border-stone-200 rounded-2xl p-3.5 flex items-center justify-between bg-stone-50/50">
          {/* Item Thumbnails with 3 Items Badge */}
          <div className="flex flex-col items-center">
            <div className="flex -space-x-2 overflow-hidden">
              <div className="relative w-10 h-10 rounded-lg border border-stone-200 bg-white overflow-hidden">
                <Image
                  src="/images/extracted/cart-item-watch.png"
                  alt="Watch"
                  fill
                  className="object-contain"
                />
              </div>
              <div className="relative w-10 h-10 rounded-lg border border-stone-200 bg-white overflow-hidden">
                <Image
                  src="/images/extracted/cart-item-sunglasses.png"
                  alt="Sunglasses"
                  fill
                  className="object-contain"
                />
              </div>
              <div className="relative w-10 h-10 rounded-lg border border-stone-200 bg-white overflow-hidden">
                <Image
                  src="/images/extracted/cart-item-hoodie.png"
                  alt="Hoodie"
                  fill
                  className="object-contain"
                />
              </div>
            </div>
            <span className="bg-[#FFF0E6] text-looktop-orange font-bold text-[10px] px-2 py-0.5 rounded-full mt-1.5">
              3 Items
            </span>
          </div>

          {/* Order Details */}
          <div className="space-y-1 text-right text-xs">
            <div className="flex items-center justify-end gap-1.5">
              <span className="text-stone-500">Order ID</span>
              <button
                type="button"
                onClick={copyToClipboard}
                className="font-bold text-black hover:text-looktop-orange flex items-center gap-1"
              >
                <span>{orderId}</span>
                <Copy className="w-3 h-3 text-stone-400" />
              </button>
            </div>
            <div>
              <span className="text-stone-500 mr-1.5">Placed on</span>
              <span className="font-semibold text-stone-800">10 Dec, 2026 • 11:24 AM</span>
            </div>
            <div>
              <span className="text-stone-500 mr-1.5">Total Amount</span>
              <span className="font-extrabold text-sm sm:text-base text-black">₹15,997</span>
            </div>
          </div>
        </div>

        {/* 5-Step Vertical Timeline */}
        <div className="space-y-3 pt-1">
          {/* Step 1: Placed */}
          <div className="flex items-start space-x-3">
            <div className="flex flex-col items-center">
              <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </div>
              <div className="w-0.5 h-8 bg-emerald-500 mt-1" />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs sm:text-sm font-bold text-black">Order Placed</p>
              <p className="text-[11px] text-stone-500">10 Dec, 2026 • 11:24 AM</p>
              <p className="text-[11px] text-stone-600">Your order has been placed successfully.</p>
            </div>
          </div>

          {/* Step 2: Packed */}
          <div className="flex items-start space-x-3">
            <div className="flex flex-col items-center">
              <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </div>
              <div className="w-0.5 h-8 bg-emerald-500 mt-1" />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs sm:text-sm font-bold text-black">Packed</p>
              <p className="text-[11px] text-stone-500">11 Dec, 2026 • 02:10 PM</p>
              <p className="text-[11px] text-stone-600">Your order has been packed and is ready to ship.</p>
            </div>
          </div>

          {/* Step 3: Shipped */}
          <div className="flex items-start space-x-3">
            <div className="flex flex-col items-center">
              <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </div>
              <div className="w-0.5 h-8 bg-looktop-orange mt-1" />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs sm:text-sm font-bold text-black">Shipped</p>
              <p className="text-[11px] text-stone-500">12 Dec, 2026 • 09:30 AM</p>
              <p className="text-[11px] text-stone-600">Your order is on the way to your city.</p>
            </div>
          </div>

          {/* Step 4: Out for Delivery (Active Highlighted Card) */}
          <div className="bg-[#FFF8F2] border border-orange-200 rounded-2xl p-3.5 flex items-start space-x-3">
            <div className="flex flex-col items-center">
              <div className="w-7 h-7 rounded-full bg-looktop-orange text-white flex items-center justify-center shadow-sm">
                <Truck className="w-4 h-4" />
              </div>
              <div className="w-0.5 h-7 bg-stone-200 mt-1" />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs sm:text-sm font-extrabold text-black">Out for Delivery</p>
              <p className="text-[11px] text-looktop-orange font-bold">14 Dec, 2026 • 10:15 AM</p>
              <p className="text-[11px] text-stone-700">
                Your order is out for delivery and will reach you today.
              </p>
            </div>
          </div>

          {/* Step 5: Delivered */}
          <div className="flex items-start space-x-3 pl-1">
            <div className="w-5 h-5 rounded-full border-2 border-stone-300 bg-white shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-xs sm:text-sm font-bold text-stone-500">Delivered</p>
              <p className="text-[11px] text-stone-400">Expected by 15 Dec, 2026</p>
            </div>
          </div>
        </div>

        {/* Delivery Partner / Rider Card (Featuring 3D scooter rider) */}
        <div className="border border-stone-200 rounded-2xl p-3.5 flex items-center space-x-3.5 bg-stone-50/50">
          <div className="relative w-20 h-20 shrink-0">
            <Image
              src="/images/extracted/delivery-rider.png"
              alt="Delivery Rider on Scooter"
              fill
              className="object-contain"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-looktop-orange font-bold text-xs">
              <MapPin className="w-3.5 h-3.5" />
              <span className="text-black">Delivery Address</span>
            </div>
            <p className="text-xs text-stone-600 leading-snug">
              B-402, Raheja Residency, Sector 20, Nerul, Navi Mumbai – 400706
            </p>
          </div>
        </div>

        {/* Expected Delivery Bar */}
        <div className="bg-[#FFF8F2] border border-orange-200 rounded-2xl p-3 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <Calendar className="w-5 h-5 text-looktop-orange" />
            <div>
              <p className="text-[10px] text-stone-500 uppercase tracking-wider font-semibold">
                Expected Delivery
              </p>
              <p className="text-xs sm:text-sm font-bold text-looktop-orange">
                Today, 14 Dec, 2026
              </p>
            </div>
          </div>

          <div className="bg-orange-100 text-looktop-orange text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-looktop-orange" />
            <span>Out for Delivery</span>
          </div>
        </div>

        {/* 2 Action Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            className="flex items-center justify-center gap-1.5 border border-stone-300 hover:border-black text-black font-bold py-3 px-4 rounded-full text-xs sm:text-sm transition-colors"
          >
            <Phone className="w-4 h-4" />
            <span>Contact Support</span>
          </button>

          <button
            type="button"
            className="flex items-center justify-center gap-1.5 bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3 px-4 rounded-full text-xs sm:text-sm shadow-lg transition-transform active:scale-98"
          >
            <MapPin className="w-4 h-4" />
            <span>Track on Map</span>
          </button>
        </div>

      </div>

    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-white">Loading order tracking...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
