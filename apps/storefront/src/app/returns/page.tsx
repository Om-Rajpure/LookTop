'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft,
  RotateCcw,
  CheckSquare,
  Square,
  ShieldCheck,
  Check,
  ChevronRight,
} from 'lucide-react';

export default function ReturnsPage() {
  const [mode, setMode] = useState<'return' | 'exchange'>('return');
  const [selectedItems, setSelectedItems] = useState<Record<string, boolean>>({
    item_watch: true,
  });
  const [submitted, setSubmitted] = useState(false);

  const orderItems = [
    {
      id: 'item_watch',
      title: "Fossil Chronograph Watch",
      price: 12999,
      image: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=200&q=80',
    },
    {
      id: 'item_sunglasses',
      title: "Ray-Ban Wayfarer",
      price: 5499,
      image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=200&q=80',
    },
    {
      id: 'item_hoodie',
      title: "Classic Hoodie (L)",
      price: 1999,
      image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=200&q=80',
    },
  ];

  const toggleItem = (id: string) => {
    setSelectedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleContinue = () => {
    setSubmitted(true);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-4 sm:py-8 space-y-5 bg-white min-h-screen pb-24">
      {/* Header Row (Screen 10 in Master Design) */}
      <div className="flex items-center justify-between pb-2 border-b border-stone-200">
        <Link
          href="/account"
          className="flex items-center text-xs font-bold text-looktop-black hover:text-looktop-orange transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          <span>Returns & Exchange</span>
        </Link>
      </div>

      {/* Segmented Toggle: Request Return | Request Exchange (Screen 10) */}
      <div className="p-1 bg-stone-100 rounded-xl flex items-center text-xs font-bold">
        <button
          type="button"
          onClick={() => setMode('return')}
          className={`flex-1 py-2 rounded-lg transition-all ${
            mode === 'return'
              ? 'bg-looktop-orange text-white shadow-xs'
              : 'text-stone-600 hover:text-looktop-black'
          }`}
        >
          Request Return
        </button>
        <button
          type="button"
          onClick={() => setMode('exchange')}
          className={`flex-1 py-2 rounded-lg transition-all ${
            mode === 'exchange'
              ? 'bg-looktop-orange text-white shadow-xs'
              : 'text-stone-600 hover:text-looktop-black'
          }`}
        >
          Request Exchange
        </button>
      </div>

      {/* Select Order Section (Screen 10) */}
      <div className="space-y-2">
        <span className="text-xs font-bold text-looktop-black block">Select Order</span>
        <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200 flex items-center justify-between">
          <div>
            <span className="font-bold text-xs text-looktop-black block">Order #LL12873946</span>
            <span className="text-[11px] text-stone-500">Delivered on 15 Dec, 2026</span>
          </div>
          <ChevronRight className="w-4 h-4 text-stone-400" />
        </div>
      </div>

      {/* Select Item to Return Section (Screen 10) */}
      <div className="space-y-2.5">
        <span className="text-xs font-bold text-looktop-black block">
          Select Item to {mode === 'return' ? 'Return' : 'Exchange'}
        </span>

        <div className="space-y-2">
          {orderItems.map((item) => {
            const isChecked = !!selectedItems[item.id];
            return (
              <div
                key={item.id}
                onClick={() => toggleItem(item.id)}
                className={`p-3 rounded-2xl border flex items-center space-x-3 cursor-pointer transition-colors ${
                  isChecked
                    ? 'border-looktop-orange bg-orange-50/20'
                    : 'border-stone-200 bg-white'
                }`}
              >
                {/* Checkbox */}
                <div className="text-looktop-orange flex-shrink-0">
                  {isChecked ? (
                    <CheckSquare className="w-5 h-5 fill-looktop-orange text-white" />
                  ) : (
                    <Square className="w-5 h-5 text-stone-300" />
                  )}
                </div>

                {/* Thumbnail */}
                <div className="relative w-12 h-14 rounded-lg overflow-hidden bg-stone-50 border border-stone-200 flex-shrink-0">
                  <Image src={item.image} alt={item.title} fill className="object-cover" sizes="48px" />
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <span className="font-semibold text-xs text-looktop-black truncate block">
                    {item.title}
                  </span>
                  <span className="text-xs font-bold text-looktop-black font-price">
                    ₹{item.price.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {submitted ? (
        <div className="p-4 bg-green-50 border border-green-200 rounded-2xl text-xs text-green-900 space-y-1 text-center">
          <p className="font-bold text-sm">Request Submitted Successfully!</p>
          <p>Reverse pickup scheduled within 24-48 hours by BlueDart Courier.</p>
        </div>
      ) : (
        /* Primary Continue CTA (Screen 10) */
        <div className="pt-3">
          <button
            type="button"
            onClick={handleContinue}
            className="w-full py-3.5 bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center justify-center"
          >
            Continue
          </button>
        </div>
      )}
    </div>
  );
}
