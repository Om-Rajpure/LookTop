'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Search,
  ShoppingBag,
  ArrowLeftRight,
  Package,
  ChevronRight,
  Check,
  ChevronDown,
  Truck,
  MapPin,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Box,
} from 'lucide-react';

export default function ReturnsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'return' | 'exchange'>('return');
  const [selectedItem, setSelectedItem] = useState('watch');
  const [reason, setReason] = useState('Product is defective / not working');
  const [submitted, setSubmitted] = useState(false);

  const items = [
    {
      id: 'watch',
      title: 'Fossil Chronograph Watch',
      meta: '₹12,999 • Qty: 1',
      image: '/images/extracted/cart-item-watch.png',
    },
    {
      id: 'sunglasses',
      title: 'Ray-Ban Wayfarer',
      meta: '₹5,499 • Qty: 1',
      image: '/images/extracted/cart-item-sunglasses.png',
    },
    {
      id: 'hoodie',
      title: 'Classic Hoodie (L)',
      meta: '₹1,999 • Qty: 1',
      image: '/images/extracted/cart-item-hoodie.png',
    },
  ];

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
        Returns & Exchange
      </h1>

      {/* White Sheet Container (Matching return.jpeg) */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 text-black space-y-5 shadow-2xl">
        
        {/* Segmented Tabs */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('return')}
            className={`py-3 px-4 rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
              activeTab === 'return'
                ? 'bg-looktop-orange text-white shadow-md'
                : 'border border-stone-300 text-stone-700 hover:border-black'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>Request Return</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('exchange')}
            className={`py-3 px-4 rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
              activeTab === 'exchange'
                ? 'bg-looktop-orange text-white shadow-md'
                : 'border border-stone-300 text-stone-700 hover:border-black'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>Request Exchange</span>
          </button>
        </div>

        {/* Order Reference Row */}
        <div className="border border-stone-200 rounded-2xl p-3.5 flex items-center justify-between bg-stone-50/50">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-orange-100 text-looktop-orange flex items-center justify-center shrink-0">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-black">Order #LL12873946</p>
              <p className="text-[11px] text-stone-500">Delivered on 15 Dec, 2026</p>
            </div>
          </div>
          <button
            type="button"
            className="text-xs font-semibold text-stone-600 hover:text-black flex items-center gap-0.5"
          >
            <span>View Order</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Select Item Section */}
        <div className="space-y-2.5">
          <h2 className="text-xs sm:text-sm font-bold text-black tracking-tight">
            Select Item
          </h2>

          <div className="space-y-2">
            {items.map((item) => {
              const isSelected = selectedItem === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedItem(item.id)}
                  className={`border rounded-2xl p-3.5 flex items-center justify-between cursor-pointer transition-all ${
                    isSelected
                      ? 'border-looktop-orange bg-[#FFF8F2]'
                      : 'border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    {/* Checkbox square */}
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center transition-colors ${
                        isSelected
                          ? 'bg-looktop-orange text-white'
                          : 'border-2 border-stone-300 bg-white'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>

                    <div className="relative w-12 h-12 rounded-lg border border-stone-200 bg-white overflow-hidden shrink-0">
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        className="object-contain p-0.5"
                      />
                    </div>

                    <div>
                      <p className="text-xs sm:text-sm font-bold text-black">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-stone-500">{item.meta}</p>
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-stone-400" />
                </div>
              );
            })}
          </div>
        </div>

        {/* Reason for Return */}
        <div className="space-y-2">
          <h2 className="text-xs sm:text-sm font-bold text-black tracking-tight">
            Reason for Return
          </h2>

          <div className="relative">
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full appearance-none border border-stone-200 bg-stone-50/50 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold text-black focus:outline-none focus:border-looktop-orange cursor-pointer"
            >
              <option value="Product is defective / not working">
                Product is defective / not working
              </option>
              <option value="Wrong item delivered">Wrong item delivered</option>
              <option value="Size / fit issue">Size / fit issue</option>
              <option value="Quality not as expected">Quality not as expected</option>
              <option value="Changed my mind">Changed my mind</option>
            </select>
            <ChevronDown className="w-4 h-4 text-stone-500 absolute right-4 top-3.5 pointer-events-none" />
          </div>
        </div>

        {/* Pickup Details */}
        <div className="space-y-2.5">
          <div className="flex items-start space-x-2.5">
            <Truck className="w-5 h-5 text-looktop-orange shrink-0 mt-0.5" />
            <div>
              <p className="text-xs sm:text-sm font-bold text-black">Pickup Details</p>
              <p className="text-[11px] text-stone-500 leading-tight">
                Our delivery partner will pick up the item from your address.
              </p>
            </div>
          </div>

          <div className="border border-stone-200 rounded-2xl p-3.5 flex items-center justify-between bg-stone-50/50">
            <div className="flex items-start space-x-2.5">
              <MapPin className="w-4 h-4 text-looktop-orange shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-black">Home</p>
                <p className="text-xs text-stone-600 max-w-xs">
                  B-402, Raheja Residency, Sector 20, Nerul, Navi Mumbai – 400706
                </p>
              </div>
            </div>

            <button
              type="button"
              className="flex items-center gap-1 text-[11px] font-semibold text-stone-600 hover:text-black bg-stone-100 px-2.5 py-1 rounded-full transition-colors shrink-0"
            >
              <Pencil className="w-3 h-3 text-stone-400" />
              <span>Change</span>
            </button>
          </div>
        </div>

        {/* 3 Badges Row */}
        <div className="grid grid-cols-3 gap-2 pt-1 border-t border-stone-100">
          <div className="flex flex-col items-center text-center space-y-1">
            <RotateCcw className="w-5 h-5 text-looktop-orange" />
            <span className="text-[10px] text-stone-700 font-bold leading-tight">
              7-Day Return Window
            </span>
          </div>

          <div className="flex flex-col items-center text-center space-y-1">
            <ShieldCheck className="w-5 h-5 text-looktop-orange" />
            <span className="text-[10px] text-stone-700 font-bold leading-tight">
              Easy & Hassle-Free
            </span>
          </div>

          <div className="flex flex-col items-center text-center space-y-1">
            <Box className="w-5 h-5 text-looktop-orange" />
            <span className="text-[10px] text-stone-700 font-bold leading-tight">
              Full Refund after Pickup
            </span>
          </div>
        </div>

        {/* Continue Action Button */}
        {submitted ? (
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold p-3.5 rounded-2xl text-center">
            ✓ Return request submitted successfully for Order #LL12873946. Pickup scheduled within 48 hours.
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setSubmitted(true)}
            className="w-full bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3.5 px-6 rounded-full text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-98"
          >
            <span>Continue →</span>
          </button>
        )}

      </div>

    </div>
  );
}
