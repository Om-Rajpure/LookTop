'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useWishlist } from '@/context/WishlistContext';
import { useCart } from '@/context/CartContext';
import {
  Menu,
  Search,
  ShoppingBag,
  Package,
  Heart,
  Coins,
  ChevronRight,
  MapPin,
  CreditCard,
  Headphones,
  Mail,
  LogIn,
  LogOut,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

export default function MyAccountPage() {
  const {
    count: wishlistCount,
    customer,
    isLoading,
    loginCustomer,
    logoutCustomer,
  } = useWishlist();
  const { itemCount } = useCart();

  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await loginCustomer(emailInput, nameInput);
    if (!res.ok) {
      setAuthError(res.error || 'Unable to sign in.');
    } else {
      setEmailInput('');
      setNameInput('');
    }
  };

  const menuItems = [
    {
      title: 'My Orders',
      subtitle: 'Track, return or manage your orders',
      icon: Package,
      href: '/track',
    },
    {
      title: 'My Wishlist',
      subtitle: `${wishlistCount} saved ${wishlistCount === 1 ? 'piece' : 'pieces'}`,
      icon: Heart,
      href: '/wishlist',
    },
    {
      title: 'Saved Addresses',
      subtitle: 'Manage your delivery addresses',
      icon: MapPin,
      href: '/checkout',
    },
    {
      title: 'Payment Methods',
      subtitle: 'UPI, Cards, Net Banking & Wallets',
      icon: CreditCard,
      href: '/checkout',
    },
    {
      title: 'Help & Support',
      subtitle: 'Get help, raise a return or exchange request',
      icon: Headphones,
      href: '/returns',
    },
  ];

  return (
    <div className="min-h-screen bg-black text-white pb-28 md:pb-20 max-w-2xl mx-auto px-3 sm:px-6 space-y-4">
      {/* Top Header Row */}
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
          <Link
            href="/collections"
            className="p-1.5 text-white hover:text-looktop-orange min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Browse collections"
          >
            <Search className="w-5 h-5" />
          </Link>
          <Link
            href="/cart"
            className="p-1.5 text-white hover:text-looktop-orange relative min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Cart"
          >
            <ShoppingBag className="w-5 h-5" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-looktop-orange text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                {itemCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">My Account</h1>

      <div className="bg-white rounded-3xl p-4 sm:p-6 text-black space-y-6 shadow-2xl">
        {/* Authenticated Customer Profile OR Sign-In Form */}
        {customer ? (
          <div
            data-testid="account-authenticated-card"
            className="bg-[#FFF8F2] border border-orange-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-center space-x-3.5 min-w-0">
              <div className="w-14 h-14 rounded-full bg-looktop-orange text-white font-display font-extrabold text-xl flex items-center justify-center shrink-0 shadow-md">
                {customer.name.slice(0, 1).toUpperCase()}
              </div>

              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-base sm:text-lg font-extrabold text-black truncate">
                    {customer.name}
                  </h2>
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                </div>
                <div className="flex items-center gap-1.5 text-xs text-stone-600 truncate">
                  <Mail className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span className="truncate">{customer.email}</span>
                </div>
                <p className="text-[11px] text-emerald-700 font-semibold">
                  Wishlist synced to your LookTop account
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={logoutCustomer}
              disabled={isLoading}
              className="border border-stone-300 hover:border-red-500 hover:text-red-600 rounded-full px-4 py-2 text-xs font-bold text-black flex items-center justify-center gap-1.5 transition-colors shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div
            data-testid="account-login-card"
            className="bg-[#FFF8F2] border border-orange-200/80 rounded-2xl p-4 sm:p-5 space-y-3.5"
          >
            <div className="space-y-1">
              <h2 className="text-sm sm:text-base font-extrabold text-black">
                Sign in to LookTop
              </h2>
              <p className="text-xs text-stone-600">
                Sign in to sync your saved wishlist items across sessions and devices. Any guest
                items you saved will be merged automatically.
              </p>
            </div>

            {authError && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-2.5 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Email address (e.g. aarav@example.in)"
                  aria-label="Email address"
                  className="w-full border border-stone-300 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm bg-white focus:outline-none"
                />
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Your name (optional)"
                  aria-label="Full name"
                  className="w-full border border-stone-300 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs sm:text-sm bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>{isLoading ? 'Signing in...' : 'Sign In & Sync Wishlist'}</span>
              </button>
            </form>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <Link
            href="/wishlist"
            className="bg-stone-50 hover:border-looktop-orange border border-stone-200 rounded-2xl p-3 flex flex-col items-center text-center space-y-1 transition-colors"
          >
            <Heart className="w-5 h-5 text-looktop-orange" />
            <span
              data-testid="account-wishlist-count"
              className="text-base sm:text-lg font-extrabold text-black leading-none"
            >
              {wishlistCount}
            </span>
            <span className="text-[11px] text-stone-500 font-medium">Wishlist</span>
          </Link>

          <Link
            href="/cart"
            className="bg-stone-50 hover:border-looktop-orange border border-stone-200 rounded-2xl p-3 flex flex-col items-center text-center space-y-1 transition-colors"
          >
            <ShoppingBag className="w-5 h-5 text-looktop-orange" />
            <span className="text-base sm:text-lg font-extrabold text-black leading-none">
              {itemCount}
            </span>
            <span className="text-[11px] text-stone-500 font-medium">In Bag</span>
          </Link>

          <Link
            href="/track"
            className="bg-stone-50 hover:border-looktop-orange border border-stone-200 rounded-2xl p-3 flex flex-col items-center text-center space-y-1 transition-colors"
          >
            <Coins className="w-5 h-5 text-looktop-orange" />
            <span className="text-base sm:text-lg font-extrabold text-black leading-none">
              Track
            </span>
            <span className="text-[11px] text-stone-500 font-medium">Orders</span>
          </Link>
        </div>

        {/* Account Menu Rows */}
        <div className="divide-y divide-stone-100 border-t border-stone-100">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                className="py-3.5 flex items-center justify-between hover:bg-stone-50 rounded-xl px-2 transition-colors group"
              >
                <div className="flex items-center space-x-3.5">
                  <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-looktop-orange shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-black group-hover:text-looktop-orange transition-colors">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-stone-500">{item.subtitle}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-looktop-orange transition-colors" />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
