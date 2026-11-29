'use client';

import React from 'react';
import Link from 'next/link';
import {
  Package,
  RotateCcw,
  Heart,
  MapPin,
  CreditCard,
  Settings,
  Bell,
  HelpCircle,
  LogOut,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';

export default function AccountPage() {
  const menuItems = [
    { label: 'My Orders', icon: Package, href: '/track' },
    { label: 'Returns & Exchanges', icon: RotateCcw, href: '/returns' },
    { label: 'Wishlist', icon: Heart, href: '/wishlist' },
    { label: 'Saved Addresses', icon: MapPin, href: '/checkout' },
    { label: 'Payment Methods', icon: CreditCard, href: '/checkout' },
    { label: 'Account Settings', icon: Settings, href: '/account' },
    { label: 'Notifications', icon: Bell, href: '/account' },
    { label: 'Help & Support', icon: HelpCircle, href: '/track' },
  ];

  return (
    <div className="max-w-md mx-auto px-4 py-4 sm:py-8 space-y-4 bg-white min-h-screen pb-24">
      {/* Title */}
      <h1 className="font-display text-lg font-bold text-looktop-black pb-2 border-b border-stone-200">
        My Account
      </h1>

      {/* User Profile Card (Screen 11 in Master Design) */}
      <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {/* Avatar OR */}
          <div className="w-12 h-12 rounded-full bg-looktop-black text-white font-bold text-sm flex items-center justify-center flex-shrink-0">
            OR
          </div>
          <div>
            <h2 className="font-bold text-sm text-looktop-black">Om Rajpure</h2>
            <p className="text-[11px] text-stone-500">om.rajpure@example.com</p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-stone-400" />
      </div>

      {/* Account Navigation List (Screen 11 in Master Design) */}
      <div className="rounded-2xl border border-stone-200 divide-y divide-stone-100 overflow-hidden bg-white shadow-2xs">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              className="p-3.5 flex items-center justify-between hover:bg-stone-50 transition-colors group"
            >
              <div className="flex items-center space-x-3 text-stone-700 group-hover:text-looktop-orange transition-colors">
                <Icon className="w-4 h-4 text-stone-500 group-hover:text-looktop-orange transition-colors" />
                <span className="text-xs font-semibold text-looktop-black">{item.label}</span>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-looktop-orange transition-colors" />
            </Link>
          );
        })}

        {/* Logout Row */}
        <button
          type="button"
          onClick={() => alert('Logged out successfully.')}
          className="w-full p-3.5 flex items-center justify-between hover:bg-red-50/50 transition-colors text-left"
        >
          <div className="flex items-center space-x-3 text-red-600">
            <LogOut className="w-4 h-4" />
            <span className="text-xs font-semibold">Logout</span>
          </div>
          <ChevronRight className="w-4 h-4 text-stone-400" />
        </button>
      </div>
    </div>
  );
}
