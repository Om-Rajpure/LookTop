'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CATEGORIES } from '@looktop/config';
import { useCart } from '@/context/CartContext';
import { Search, ShoppingBag, Heart, User, Menu, X, ShieldCheck, Crown } from 'lucide-react';
import CartDrawer from './CartDrawer';
import SearchDrawer from './SearchDrawer';

export default function Header() {
  const { itemCount, setIsCartOpen } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <>
      {/* Top Brand & Announcement Bar (Desktop Only per Reference Mockup) */}
      <div className="hidden md:flex bg-looktop-black text-looktop-ivory text-xs py-2 px-4 text-center font-medium tracking-wide items-center justify-between">
        <div className="flex items-center space-x-2 text-looktop-champagne">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>100% Curated Owned Inventory • India-Wide Delivery</span>
        </div>
        <div>
          <span>Complimentary Express Shipping on Orders Above ₹999</span>
        </div>
        <div className="flex items-center space-x-4 text-[11px] text-looktop-stone">
          <Link href="/dashboard" className="hover:text-looktop-champagne transition-colors">
            Staff Dashboard
          </Link>
          <Link href="/track" className="hover:text-looktop-champagne transition-colors">
            Track Order
          </Link>
        </div>
      </div>

      {/* Main Editorial Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-looktop-stone/70 transition-all duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 sm:h-20 flex items-center justify-between">
          {/* Mobile Menu Button */}
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-looktop-black hover:text-looktop-champagne focus:outline-none min-h-[44px] min-w-[44px] flex items-center justify-center -ml-2"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" strokeWidth={1.75} />}
            </button>
          </div>

          {/* Brand Wordmark (Exact Crown + Serif Typography from Reference Design) */}
          <div className="flex-1 text-center">
            <Link href="/" className="inline-flex flex-col items-center group py-1">
              <Crown className="w-4 h-4 text-looktop-black group-hover:text-looktop-champagne transition-colors" strokeWidth={1.5} />
              <span className="font-serif italic text-2xl sm:text-3xl font-bold tracking-tight text-looktop-black group-hover:text-looktop-champagne transition-colors leading-tight mt-0.5">
                LookTop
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

          {/* Utility Action Icons (Exact 3 Icons on Right: Search, Wishlist, Cart with 0 Badge) */}
          <div className="flex items-center space-x-1 sm:space-x-3 -mr-2">
            {/* Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 text-looktop-black hover:text-looktop-champagne transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Search catalog"
            >
              <Search className="w-5 h-5" strokeWidth={1.75} />
            </button>

            {/* Wishlist Icon */}
            <Link
              href="/wishlist"
              className="flex p-2 text-looktop-black hover:text-looktop-champagne transition-colors min-h-[44px] min-w-[44px] items-center justify-center"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5" strokeWidth={1.75} />
            </Link>

            {/* Account / Dashboard Portal Icon (Desktop Only) */}
            <Link
              href="/account"
              className="hidden lg:flex p-2 text-looktop-black hover:text-looktop-champagne transition-colors min-h-[44px] min-w-[44px] items-center justify-center"
              aria-label="Customer account"
            >
              <User className="w-5 h-5" strokeWidth={1.75} />
            </Link>

            {/* Cart Button with Count Badge */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="p-2 text-looktop-black hover:text-looktop-champagne transition-colors relative min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label={`Bag containing ${itemCount} items`}
            >
              <div className="relative">
                <ShoppingBag className="w-5 h-5" strokeWidth={1.75} />
                <span className="absolute -top-1 -right-1 bg-looktop-black text-white text-[9px] font-bold w-3.5 h-3.5 rounded-full flex items-center justify-center">
                  {itemCount}
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-looktop-stone/70 bg-white px-4 pt-3 pb-6 space-y-3 shadow-lg">
            <p className="text-[10px] uppercase font-bold tracking-widest text-looktop-slate">
              Categories
            </p>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/collections/${cat.handle}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-lg bg-looktop-ivory/60 hover:bg-looktop-champagne/15 text-xs font-semibold text-looktop-black"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
            <div className="pt-3 border-t border-looktop-stone/60 flex items-center justify-between text-xs font-semibold">
              <Link
                href="/track"
                onClick={() => setMobileMenuOpen(false)}
                className="text-looktop-slate hover:text-looktop-black"
              >
                Track Your Order
              </Link>
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="text-looktop-slate hover:text-looktop-black"
              >
                Staff Portal
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Cart & Search Drawers */}
      <CartDrawer />
      <SearchDrawer isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
