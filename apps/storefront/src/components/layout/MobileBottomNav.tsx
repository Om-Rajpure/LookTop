'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, LayoutGrid, Heart, ShoppingBag, User } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { itemCount } = useCart();
  const { count: wishlistCount } = useWishlist();

  // Hide mobile bottom navigation on internal admin & dashboard routes
  if (pathname.startsWith('/admin') || pathname.startsWith('/dashboard')) {
    return null;
  }

  const navLinks = [
    { label: 'Home', href: '/', icon: Home, exact: true },
    { label: 'Shop', href: '/collections/watches', icon: LayoutGrid, exact: false },
    { label: 'Wishlist', href: '/wishlist', icon: Heart, exact: false },
  ];

  const isCartActive = pathname.startsWith('/cart') || pathname.startsWith('/checkout');
  const isAccountActive = pathname.startsWith('/account');

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-black/98 backdrop-blur-md border-t border-[#1f1f23] md:hidden">
      <div className="flex items-center justify-around h-16 px-2">
        {navLinks.map((link) => {
          const Icon = link.icon;
          const isActive = link.exact
            ? pathname === link.href
            : pathname.startsWith(link.href) || (link.href.startsWith('/collections') && pathname.startsWith('/products'));
          return (
            <Link
              key={link.label}
              href={link.href}
              className={`flex flex-col items-center justify-center flex-1 min-h-[44px] min-w-[44px] transition-all relative ${
                isActive ? 'text-looktop-orange font-bold' : 'text-stone-300 hover:text-white'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5 mb-0.5" strokeWidth={isActive ? 2.4 : 1.8} />
                {link.label === 'Wishlist' && wishlistCount > 0 && (
                  <span
                    data-testid="mobile-wishlist-count"
                    className="absolute -top-1.5 -right-2 bg-looktop-orange text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs"
                  >
                    {wishlistCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] tracking-tight">{link.label}</span>
              {isActive && (
                <span className="w-7 h-0.5 bg-looktop-orange rounded-full mt-0.5" />
              )}
            </Link>
          );
        })}

        {/* Cart Bag Button with Orange Count Badge */}
        <Link
          href="/cart"
          className={`flex flex-col items-center justify-center flex-1 min-h-[44px] min-w-[44px] transition-all relative ${
            isCartActive ? 'text-looktop-orange font-bold' : 'text-stone-300 hover:text-white'
          }`}
          aria-label="Open Cart"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5 mb-0.5" strokeWidth={isCartActive ? 2.4 : 1.8} />
            {itemCount > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-looktop-orange text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                {itemCount}
              </span>
            )}
          </div>
          <span className="text-[10px] tracking-tight">Cart</span>
          {isCartActive && (
            <span className="w-7 h-0.5 bg-looktop-orange rounded-full mt-0.5" />
          )}
        </Link>

        {/* Account Link */}
        <Link
          href="/account"
          className={`flex flex-col items-center justify-center flex-1 min-h-[44px] min-w-[44px] transition-all relative ${
            isAccountActive ? 'text-looktop-orange font-bold' : 'text-stone-300 hover:text-white'
          }`}
        >
          <User className="w-5 h-5 mb-0.5" strokeWidth={isAccountActive ? 2.4 : 1.8} />
          <span className="text-[10px] tracking-tight">Account</span>
          {isAccountActive && (
            <span className="w-7 h-0.5 bg-looktop-orange rounded-full mt-0.5" />
          )}
        </Link>
      </div>
    </div>
  );
}
