'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import {
  ChevronLeft,
  Heart,
  ShoppingBag,
  Star,
  ShieldCheck,
  Gem,
  RotateCcw,
  Truck,
  Tag,
  ChevronRight,
  Zap,
} from 'lucide-react';

export default function SingleProductPage() {
  const router = useRouter();
  const { addItem } = useCart();
  const [selectedColor, setSelectedColor] = useState('Silver Black');
  const [activeThumb, setActiveThumb] = useState(0);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [addedNotice, setAddedNotice] = useState(false);

  const thumbnails = [
    { id: 0, image: '/images/extracted/sp-thumb-1.png', label: 'Front' },
    { id: 1, image: '/images/extracted/sp-thumb-2.png', label: 'Side' },
    { id: 2, image: '/images/extracted/sp-thumb-3.png', label: 'Case Back' },
    { id: 3, image: '/images/extracted/sp-thumb-4.png', label: 'On Wrist' },
    { id: 4, image: '/images/extracted/sp-thumb-5.png', label: 'Video' },
  ];

  const colors = [
    { name: 'Silver Black', bg: 'bg-black border-2 border-stone-300 ring-2 ring-white' },
    { name: 'Silver Steel', bg: 'bg-stone-300 border border-stone-500' },
    { name: 'Rose Gold', bg: 'bg-[#C5A059] border border-[#a18140]' },
  ];

  const handleAddToCart = () => {
    addItem({
      id: 'prod_fossil_chrono',
      variantId: 'var_fossil_01',
      title: "Fossil Chronograph Men's Watch",
      handle: 'heritage-minimalist-chronograph-watch',
      category: 'Watches',
      price: 12999,
      originalPrice: 16999,
      image: '/images/extracted/watch_fossil_white.png',
      variantTitle: selectedColor,
    });
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2000);
  };

  const handleBuyNow = () => {
    handleAddToCart();
    router.push('/checkout');
  };

  return (
    <div className="min-h-screen bg-black text-white pb-28 md:pb-20 max-w-2xl mx-auto px-4 sm:px-6 space-y-4">
      
      {/* Top Header Row with Back, Logo, Cart & Wishlist */}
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
          <Link
            href="/cart"
            className="p-1.5 text-white hover:text-looktop-orange relative min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Cart"
          >
            <ShoppingBag className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 bg-looktop-orange text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
              2
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setIsWishlisted(!isWishlisted)}
            className="p-1.5 text-white hover:text-looktop-orange min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Wishlist"
          >
            <Heart
              className={`w-5 h-5 ${isWishlisted ? 'fill-looktop-orange text-looktop-orange' : 'text-white'}`}
            />
          </button>
        </div>
      </div>

      {/* Main Image Showcase on Black with Magma Aura */}
      <div className="relative rounded-3xl overflow-hidden bg-[#0c0c0e] border border-stone-800 shadow-2xl aspect-square w-full">
        {/* Top-left Fire Badge */}
        <div className="absolute top-3 left-3 z-10 bg-looktop-orange text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-md">
          <span>🔥</span>
          <span>23% OFF</span>
        </div>

        {/* Top-right Counter */}
        <div className="absolute top-3 right-3 z-10 bg-black/60 backdrop-blur-xs text-white text-xs font-medium px-2.5 py-1 rounded-full">
          {activeThumb + 1} / 6
        </div>

        <div className="relative w-full h-full">
          <Image
            src="/images/extracted/product-showcase-watch.png"
            alt="Fossil Chronograph Men's Watch Showcase"
            fill
            priority
            className="object-cover"
            sizes="(max-width: 640px) 100vw, 640px"
          />
        </div>
      </div>

      {/* 5 Thumbnails Gallery */}
      <div className="grid grid-cols-5 gap-2 pt-1">
        {thumbnails.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveThumb(t.id)}
            className={`relative rounded-xl overflow-hidden aspect-square border-2 transition-all p-1 bg-[#141416] ${
              activeThumb === t.id
                ? 'border-looktop-orange ring-1 ring-looktop-orange'
                : 'border-stone-800 hover:border-stone-600'
            }`}
          >
            <Image
              src={t.image}
              alt={t.label}
              fill
              className="object-contain p-1"
              sizes="80px"
            />
          </button>
        ))}
      </div>

      {/* Product Title & Rating */}
      <div className="pt-2 space-y-1.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
          Fossil Chronograph Men&apos;s Watch
        </h1>

        <div className="flex items-center space-x-2 text-xs sm:text-sm">
          <div className="flex items-center text-looktop-orange gap-1 font-semibold">
            <Star className="w-4 h-4 fill-looktop-orange text-looktop-orange" />
            <span className="text-white font-bold">4.8</span>
            <span className="text-stone-400 font-normal">(1,246 Reviews)</span>
          </div>
          <span className="text-stone-600">|</span>
          <div className="flex items-center text-emerald-400 gap-1 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>100% Authentic</span>
          </div>
        </div>
      </div>

      {/* Price Block */}
      <div className="flex items-baseline space-x-3 pt-1">
        <span className="text-2xl sm:text-3xl font-extrabold text-white">
          ₹12,999
        </span>
        <span className="text-sm sm:text-base text-stone-500 line-through">
          ₹16,999
        </span>
        <span className="bg-[#FFF0E6] text-looktop-orange text-xs sm:text-sm font-bold px-2.5 py-1 rounded-full">
          23% OFF
        </span>
      </div>

      {/* Color Selector */}
      <div className="pt-1 space-y-2">
        <div className="text-xs sm:text-sm font-semibold text-white">
          Color: <span className="font-normal text-stone-300">{selectedColor}</span>
        </div>
        <div className="flex items-center space-x-3">
          {colors.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => setSelectedColor(c.name)}
              className={`w-7 h-7 rounded-full transition-transform ${c.bg} ${
                selectedColor === c.name ? 'scale-110 shadow-md ring-2 ring-white' : 'opacity-80 hover:opacity-100'
              }`}
              aria-label={c.name}
            />
          ))}
        </div>
      </div>

      {/* 4 Feature Value Props */}
      <div className="grid grid-cols-4 gap-2 py-3 border-y border-stone-800/80">
        <div className="flex flex-col items-center text-center space-y-1">
          <Gem className="w-5 h-5 text-looktop-orange" />
          <span className="text-[10px] sm:text-xs text-stone-300 font-medium leading-tight">
            Premium Quality
          </span>
        </div>
        <div className="flex flex-col items-center text-center space-y-1">
          <ShieldCheck className="w-5 h-5 text-looktop-orange" />
          <span className="text-[10px] sm:text-xs text-stone-300 font-medium leading-tight">
            1 Year Warranty
          </span>
        </div>
        <div className="flex flex-col items-center text-center space-y-1">
          <RotateCcw className="w-5 h-5 text-looktop-orange" />
          <span className="text-[10px] sm:text-xs text-stone-300 font-medium leading-tight">
            Easy Returns
          </span>
        </div>
        <div className="flex flex-col items-center text-center space-y-1">
          <Truck className="w-5 h-5 text-looktop-orange" />
          <span className="text-[10px] sm:text-xs text-stone-300 font-medium leading-tight">
            Free Delivery
          </span>
        </div>
      </div>

      {/* Offer / Coupon Banner */}
      <div className="bg-[#141416] border border-looktop-orange/40 rounded-2xl p-3 sm:p-3.5 flex items-center justify-between shadow-md">
        <div className="flex items-center space-x-2.5">
          <Tag className="w-5 h-5 text-looktop-orange shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-stone-200">
            Get Flat 10% OFF on Prepaid Orders
          </span>
        </div>
        <ChevronRight className="w-4 h-4 text-stone-400" />
      </div>

      {/* Added notice banner */}
      {addedNotice && (
        <div className="bg-emerald-950/90 border border-emerald-500 text-emerald-200 text-xs text-center py-2 rounded-xl">
          ✓ Added to cart successfully!
        </div>
      )}

      {/* Fixed Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-black/95 backdrop-blur-md border-t border-[#1f1f23] p-3 sm:p-4">
        <div className="max-w-2xl mx-auto grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleAddToCart}
            className="flex items-center justify-center gap-2 bg-[#1c1c1e] hover:bg-[#2c2c2e] border border-stone-700 text-white font-bold py-3 px-4 rounded-full text-xs sm:text-sm transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Add to Cart</span>
          </button>

          <button
            type="button"
            onClick={handleBuyNow}
            className="flex items-center justify-center gap-2 bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3 px-4 rounded-full text-xs sm:text-sm shadow-lg transition-transform active:scale-95"
          >
            <Zap className="w-4 h-4 fill-white" />
            <span>Buy Now</span>
          </button>
        </div>
      </div>

    </div>
  );
}
