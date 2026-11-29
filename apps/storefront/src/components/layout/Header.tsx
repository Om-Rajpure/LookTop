'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CATEGORIES } from '@looktop/config';
import { useCart } from '@/context/CartContext';
import { Search, ShoppingBag, Heart, User, Menu, X, ShieldCheck } from 'lucide-react';
import CartDrawer from './CartDrawer';
import SearchDrawer from './SearchDrawer';

export default function Header() {
  const { itemCount, setIsCartOpen } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <>
      {/* Top Brand & Announcement Bar */}
      <div className="bg-looktop-black text-looktop-ivory text-xs py-2 px-4 text-center font-medium tracking-wide flex items-center justify-between">
        <div className="hidden md:flex items-center space-x-2 text-looktop-champagne">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>100% Curated Owned Inventory • India-Wide Delivery</span>
        </div>
        <div className="mx-auto md:mx-0">
          <span>Complimentary Express Shipping on Orders Above ₹999</span>
        </div>
        <div className="hidden md:flex items-center space-x-4 text-[11px] text-looktop-stone">
          <Link href="/dashboard" className="hover:text-looktop-champagne transition-colors">
            Staff Dashboard
          </Link>
          <Link href="/track" className="hover:text-looktop-champagne transition-colors">
            Track Order
          </Link>
        </div>
      </div>

      {/* Main Editorial Header */}
      <header className="sticky top-0 z-40 bg-looktop-ivory/95 backdrop-blur-md border-b border-looktop-stone transition-all duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Mobile Menu Button */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-looktop-black hover:text-looktop-champagne focus:outline-none min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          {/* Brand Wordmark */}
          <div className="flex-1 lg:flex-none text-center lg:text-left">
            <Link href="/" className="inline-block group">
              <span className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-looktop-black group-hover:text-looktop-champagne transition-colors">
                LOOKTOP
              </span>
              <span className="block text-[9px] tracking-[0.25em] text-looktop-slate uppercase font-medium">
                Curated Luxury
              </span>
            </Link>
          </div>

          {/* Desktop Categories Navigation */}
          <nav className="hidden lg:flex items-center space-x-8">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={`/collections/${cat.handle}`}
                className="text-sm font-medium text-looktop-black hover:text-looktop-champagne transition-colors tracking-wide py-2 relative group"
              >
                {cat.name}
                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-looktop-champagne transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
          </nav>

          {/* Utility Action Icons */}
          <div className="flex items-center space-x-2 sm:space-x-4">
            {/* Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 text-looktop-black hover:text-looktop-champagne transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Search catalog"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* Wishlist Icon */}
            <Link
              href="/wishlist"
              className="hidden sm:flex p-2 text-looktop-black hover:text-looktop-champagne transition-colors min-h-[44px] min-w-[44px] items-center justify-center"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5" />
            </Link>

            {/* Account / Dashboard Portal Icon */}
            <Link
              href="/account"
              className="hidden sm:flex p-2 text-looktop-black hover:text-looktop-champagne transition-colors min-h-[44px] min-w-[44px] items-center justify-center"
              aria-label="Customer account"
            >
              <User className="w-5 h-5" />
            </Link>

            {/* Cart Button with Count Badge */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="p-2 text-looktop-black hover:text-looktop-champagne transition-colors relative min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label={`Bag containing ${itemCount} items`}
            >
              <ShoppingBag className="w-5 h-5" />
              {itemCount > 0 && (
                <span className="absolute top-1.5 right-1.5 bg-looktop-black text-looktop-ivory text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Flyout Navigation */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-looktop-ivory border-b border-looktop-stone px-4 pt-2 pb-6 space-y-3 animate-in slide-in-from-top-2 duration-200">
            <div className="text-xs uppercase tracking-wider text-looktop-slate font-semibold mb-2">
              Product Categories
            </div>
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={`/collections/${cat.handle}`}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2.5 text-base font-medium text-looktop-black border-b border-looktop-stone/50 hover:text-looktop-champagne"
              >
                {cat.name}
              </Link>
            ))}
            <div className="pt-4 flex flex-col space-y-2 text-sm text-looktop-slate">
              <Link
                href="/track"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 flex items-center space-x-2"
              >
                <span>Track Your Order</span>
              </Link>
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-looktop-champagne font-semibold flex items-center space-x-2"
              >
                <span>Staff Dashboard Portal</span>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Cart Slide-Over Drawer */}
      <CartDrawer />

      {/* Real-Time Search Drawer */}
      <SearchDrawer isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
