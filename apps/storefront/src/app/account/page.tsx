'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Menu,
  Search,
  ShoppingBag,
  Pencil,
  Package,
  Heart,
  Star,
  Coins,
  ChevronRight,
  MapPin,
  CreditCard,
  Bell,
  Settings,
  Headphones,
  Mail,
  Phone,
} from 'lucide-react';

export default function MyAccountPage() {
  const menuItems = [
    {
      title: 'My Orders',
      subtitle: 'Track, return or manage your orders',
      icon: Package,
      href: '/track',
    },
    {
      title: 'My Wishlist',
      subtitle: 'Your saved products',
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
      title: 'LookTop Coins',
      subtitle: 'View balance and earn more coins',
      icon: Coins,
      href: '#',
    },
    {
      title: 'Notifications',
      subtitle: 'Order, offers and account alerts',
      icon: Bell,
      href: '#',
    },
    {
      title: 'Account Settings',
      subtitle: 'Privacy, security and app preferences',
      icon: Settings,
      href: '#',
    },
    {
      title: 'Help & Support',
      subtitle: 'Get help, raise a request or chat with us',
      icon: Headphones,
      href: '/return',
    },
  ];

  return (
    <div className="min-h-screen bg-black text-white pb-28 md:pb-20 max-w-2xl mx-auto px-3 sm:px-6 space-y-4">
      
      {/* Top Header Row with Menu, Logo, Search & Cart */}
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

      {/* Page Title */}
      <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
        My Account
      </h1>

      {/* White Sheet Container (Matching my account.jpeg) */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 text-black space-y-6 shadow-2xl">
        
        {/* User Profile Card */}
        <div className="bg-[#FFF8F2] border border-orange-200/80 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            {/* Avatar with edit badge */}
            <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-looktop-orange shadow-md shrink-0">
              <Image
                src="/images/extracted/avatar-om.png"
                alt="Om Rajpure Profile"
                fill
                className="object-cover"
              />
            </div>

            <div className="space-y-0.5">
              <h2 className="text-base sm:text-lg font-extrabold text-black">
                Om Rajpure
              </h2>
              <div className="flex items-center gap-1.5 text-xs text-stone-600">
                <Mail className="w-3.5 h-3.5 text-stone-400" />
                <span>omrajpure@gmail.com</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-stone-600">
                <Phone className="w-3.5 h-3.5 text-stone-400" />
                <span>+91 98765 43210</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="border border-stone-300 hover:border-black rounded-full px-3 py-1.5 text-xs font-semibold text-black flex items-center gap-1 transition-colors"
          >
            <Pencil className="w-3 h-3 text-stone-500" />
            <span>Edit Profile</span>
            <ChevronRight className="w-3 h-3 text-stone-400" />
          </button>
        </div>

        {/* 4 Stat Tiles */}
        <div className="grid grid-cols-4 gap-2">
          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-2.5 flex flex-col items-center text-center space-y-1">
            <Package className="w-5 h-5 text-looktop-orange" />
            <span className="text-base sm:text-lg font-extrabold text-black leading-none">
              12
            </span>
            <span className="text-[10px] text-stone-500 font-medium">Orders</span>
          </div>

          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-2.5 flex flex-col items-center text-center space-y-1">
            <Heart className="w-5 h-5 text-looktop-orange" />
            <span className="text-base sm:text-lg font-extrabold text-black leading-none">
              18
            </span>
            <span className="text-[10px] text-stone-500 font-medium">Wishlist</span>
          </div>

          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-2.5 flex flex-col items-center text-center space-y-1">
            <Star className="w-5 h-5 text-looktop-orange" />
            <span className="text-base sm:text-lg font-extrabold text-black leading-none">
              6
            </span>
            <span className="text-[10px] text-stone-500 font-medium">Reviews</span>
          </div>

          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-2.5 flex flex-col items-center text-center space-y-1">
            <Coins className="w-5 h-5 text-looktop-orange" />
            <span className="text-base sm:text-lg font-extrabold text-black leading-none">
              750
            </span>
            <span className="text-[10px] text-stone-500 font-medium leading-tight">
              LookTop Coins
            </span>
          </div>
        </div>

        {/* My Orders Active Card */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs sm:text-sm font-bold text-black tracking-tight">
              My Orders
            </h3>
            <Link
              href="/track"
              className="text-xs font-semibold text-stone-600 hover:text-black flex items-center gap-0.5"
            >
              <span>View All Orders</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <Link
            href="/track"
            className="border border-stone-200 rounded-2xl p-3.5 flex items-center justify-between bg-stone-50/60 hover:border-looktop-orange transition-colors block"
          >
            <div className="flex items-center space-x-3">
              <div className="relative w-12 h-12 rounded-xl border border-stone-200 bg-white overflow-hidden shrink-0">
                <Image
                  src="/images/extracted/cart-item-watch.png"
                  alt="Watch"
                  fill
                  className="object-contain"
                />
              </div>

              <div className="space-y-0.5">
                <p className="text-xs font-bold text-black">Order #LL12873946</p>
                <p className="text-[11px] text-stone-500">3 Items • ₹15,997</p>
                <div className="flex items-center gap-1.5 pt-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-xs font-bold text-emerald-600">
                    Out for Delivery
                  </span>
                  <span className="text-[10px] text-stone-500">
                    Arriving Today by 10:00 PM
                  </span>
                </div>
              </div>
            </div>

            <ChevronRight className="w-4 h-4 text-stone-400" />
          </Link>
        </div>

        {/* 8 Menu Rows */}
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
