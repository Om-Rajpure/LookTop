'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, LayoutGrid, Heart, ShoppingBag, User } from 'lucide-react';
import { useCart } from '@/context/CartContext';

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { itemCount, setIsCartOpen } = useCart();

  // Hide mobile bottom navigation on the internal unified dashboard routes
  if (pathname.startsWith('/dashboard')) {
    return null;
  }

  const navLinks = [
    { label: 'Home', href: '/', icon: Home },
    { label: 'Shop', href: '/collections', icon: LayoutGrid },
    { label: 'Wishlist', href: '/wishlist', icon: Heart },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 md:hidden">
      <div className="flex items-center justify-around h-16 px-2">
        {navLinks.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href || (link.href !== '/' && pathname.startsWith(link.href));
          return (
            <Link
              key={link.label}
              href={link.href}
              className={`flex flex-col items-center justify-center flex-1 min-h-[44px] min-w-[44px] transition-colors ${
                isActive ? 'text-looktop-orange font-bold' : 'text-gray-500 hover:text-looktop-orange'
              }`}
            >
              <Icon className="w-5 h-5 mb-1" strokeWidth={isActive ? 2.2 : 1.6} />
              <span className="text-[10px] tracking-tight">{link.label}</span>
            </Link>
          );
        })}

        {/* Cart Bag Button with Orange Count Badge */}
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className={`flex flex-col items-center justify-center flex-1 min-h-[44px] min-w-[44px] transition-colors ${
            pathname.startsWith('/checkout') ? 'text-looktop-orange font-bold' : 'text-gray-500 hover:text-looktop-orange'
          }`}
          aria-label="Open Cart"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5 mb-1" strokeWidth={pathname.startsWith('/checkout') ? 2.2 : 1.6} />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-2 bg-looktop-orange text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                {itemCount}
              </span>
            )}
          </div>
          <span className="text-[10px] tracking-tight">Cart</span>
        </button>

        {/* Account Link */}
        <Link
          href="/account"
          className={`flex flex-col items-center justify-center flex-1 min-h-[44px] min-w-[44px] transition-colors ${
            pathname.startsWith('/account') ? 'text-looktop-orange font-bold' : 'text-gray-500 hover:text-looktop-orange'
          }`}
        >
          <User className="w-5 h-5 mb-1" strokeWidth={pathname.startsWith('/account') ? 2.2 : 1.6} />
          <span className="text-[10px] tracking-tight">Account</span>
        </Link>
      </div>
    </div>
  );
}
