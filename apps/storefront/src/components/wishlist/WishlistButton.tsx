'use client';

import React, { useState } from 'react';
import { Heart } from 'lucide-react';
import { useWishlist } from '@/context/WishlistContext';

interface WishlistButtonProps {
  productId: string;
  variantId?: string;
  productTitle?: string;
  className?: string;
  iconClassName?: string;
  inactiveIconClassName?: string;
}

export default function WishlistButton({
  productId,
  variantId,
  productTitle,
  className = '',
  iconClassName = 'w-4 h-4',
  inactiveIconClassName = 'text-white',
}: WishlistButtonProps) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [animating, setAnimating] = useState(false);

  const saved = isWishlisted(productId);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setAnimating(true);
    setTimeout(() => setAnimating(false), 260);
    await toggleWishlist(productId, variantId);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={saved}
      aria-label={
        saved
          ? `Remove ${productTitle || 'product'} from wishlist`
          : `Add ${productTitle || 'product'} to wishlist`
      }
      data-wishlisted={saved ? 'true' : 'false'}
      className={`icon-btn transition-transform duration-200 active:scale-90 ${
        animating ? 'scale-125' : 'scale-100'
      } ${className}`}
    >
      <Heart
        className={`transition-colors duration-200 ${iconClassName} ${
          saved ? 'fill-looktop-orange text-looktop-orange' : inactiveIconClassName
        }`}
        strokeWidth={1.9}
      />
    </button>
  );
}
