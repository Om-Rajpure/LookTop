'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CATEGORIES } from '@looktop/config';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { Search, ShoppingBag, Heart, User, Menu, X, ShieldCheck } from 'lucide-react';
import CartDrawer from './CartDrawer';
import SearchDrawer from './SearchDrawer';

export default function Header() {
  const { itemCount } = useCart();
  const { count: wishlistCount } = useWishlist();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <>
      {/* Top Brand & Announcement Bar (Desktop Only) */}
      <div className="hidden md:flex bg-looktop-black text-white text-xs py-2 px-4 text-center font-medium tracking-wide items-center justify-between">
        <div className="flex items-center space-x-2 text-looktop-orange">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>100% Curated Owned Inventory • India-Wide Delivery</span>
        </div>
        <div>
          <span>Complimentary Express Shipping on Orders Above ₹999</span>
        </div>
        <div className="flex items-center space-x-4 text-[11px] text-stone-300">
          <Link href="/dashboard" className="hover:text-looktop-orange transition-colors">
            Staff Dashboard
          </Link>
          <Link href="/track" className="hover:text-looktop-orange transition-colors">
            Track Order
          </Link>
        </div>
      </div>

      {/* Main Header (Exact Brand Logo & Layout from Master Design) */}
      <header className="sticky top-0 z-40 bg-black/95 backdrop-blur-md border-b border-[#1f1f23] transition-all duration-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-2 lg:gap-4">
          {/* Mobile & Tablet Menu Button (Removed cleanly from desktop >=1024px) */}
          <div className="flex items-center lg:hidden shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 sm:p-2 text-white hover:text-looktop-orange focus:outline-none min-h-[40px] min-w-[40px] flex items-center justify-center -ml-1 sm:-ml-2"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5 sm:w-6 sm:h-6" /> : <Menu className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.8} />}
            </button>
          </div>

          {/* LEFT (Desktop) / CENTER (Mobile): Official Brand Logo */}
          <div className="flex-1 min-w-0 flex justify-center lg:justify-start lg:flex-none">
            <Link href="/" className="inline-flex items-center group py-1 shrink-0">
              <div className="relative h-7 sm:h-9 w-28 min-[360px]:w-36 sm:w-44 lg:w-40 xl:w-44 flex items-center">
                <Image
                  src="/images/logo/looktop-header-dark.png"
                  alt="LookTop Official Logo"
                  fill
                  priority
                  className="object-contain object-center lg:object-left group-hover:opacity-90 transition-opacity"
                  sizes="(max-width: 640px) 160px, 180px"
                />
              </div>
            </Link>
          </div>

          {/* CENTER (Desktop): Six Official Category Links */}
          <nav
            className="hidden lg:flex flex-1 items-center justify-center space-x-4 xl:space-x-7 px-2"
            aria-label="Primary categories"
          >
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={`/collections/${cat.handle}`}
                className="text-[13px] xl:text-sm font-semibold text-stone-200 hover:text-looktop-orange transition-colors tracking-wide py-2 relative group whitespace-nowrap"
              >
                {cat.name}
                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-looktop-orange transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
          </nav>

          {/* RIGHT: Utility Action Icons (Search, Wishlist, Account on desktop, Cart) */}
          <div className="flex items-center space-x-0.5 sm:space-x-2 lg:space-x-1 xl:space-x-2 -mr-1 sm:-mr-2 shrink-0">
            {/* Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-1.5 sm:p-2 text-white hover:text-looktop-orange transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
              aria-label="Search catalog"
            >
              <Search className="w-5 h-5" strokeWidth={1.8} />
            </button>

            {/* Wishlist Icon */}
            <Link
              href="/wishlist"
              className="flex p-1.5 sm:p-2 text-white hover:text-looktop-orange transition-colors min-h-[40px] min-w-[40px] items-center justify-center relative"
              aria-label={`Wishlist containing ${wishlistCount} saved items`}
            >
              <div className="relative">
                <Heart className="w-5 h-5" strokeWidth={1.8} />
                {wishlistCount > 0 && (
                  <span
                    data-testid="navbar-wishlist-count"
                    className="absolute -top-1.5 -right-2 bg-looktop-orange text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs"
                  >
                    {wishlistCount}
                  </span>
                )}
              </div>
            </Link>

            {/* Account / Dashboard Portal Icon (Desktop Only) */}
            <Link
              href="/account"
              className="hidden lg:flex p-2 text-white hover:text-looktop-orange transition-colors min-h-[44px] min-w-[44px] items-center justify-center"
              aria-label="Customer account"
            >
              <User className="w-5 h-5" strokeWidth={1.8} />
            </Link>

            {/* Cart Button with Fiery Orange Count Badge */}
            <Link
              href="/cart"
              className="p-1.5 sm:p-2 text-white hover:text-looktop-orange transition-colors relative min-h-[40px] min-w-[40px] flex items-center justify-center"
              aria-label={`Cart containing ${itemCount} items`}
            >
              <div className="relative">
                <ShoppingBag className="w-5 h-5" strokeWidth={1.8} />
                {itemCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 bg-looktop-orange text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                    {itemCount}
                  </span>
                )}
              </div>
            </Link>
          </div>
        </div>

        {/* Mobile Navigation Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#1f1f23] bg-[#111114] px-4 pt-3 pb-6 space-y-3 shadow-2xl text-white max-h-[75vh] overflow-y-auto">
            <p className="text-[10px] uppercase font-bold tracking-widest text-stone-400">
              Categories
            </p>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/collections/${cat.handle}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-lg bg-stone-900 hover:bg-white/10 hover:text-looktop-orange text-xs font-semibold text-stone-200 transition-colors flex items-center"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
            <div className="pt-3 border-t border-[#1f1f23] flex items-center justify-between text-xs font-semibold">
              <Link
                href="/track"
                onClick={() => setMobileMenuOpen(false)}
                className="text-stone-300 hover:text-looktop-orange"
              >
                Track Your Order
              </Link>
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="text-stone-300 hover:text-looktop-orange"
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
