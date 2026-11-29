'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { POLICIES } from '@looktop/config';

export interface CartItem {
  id: string;
  variantId: string;
  title: string;
  handle: string;
  category: string;
  price: number;
  originalPrice?: number;
  image: string;
  variantTitle?: string;
  quantity: number;
}

interface CartContextType {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  shippingFee: number;
  freeShippingThreshold: number;
  freeShippingProgress: number;
  amountNeededForFreeShipping: number;
  total: number;
  isCartOpen: boolean;
  isCodSelected: boolean;
  codFee: number;
  setIsCartOpen: (open: boolean) => void;
  setIsCodSelected: (cod: boolean) => void;
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const INITIAL_CART_ITEMS: CartItem[] = [
  {
    id: 'cart-1',
    variantId: 'var-fossil-silver',
    title: 'Fossil Chronograph Watch',
    variantTitle: 'Silver Black',
    handle: 'fossil-chronograph-mens-watch',
    category: 'watches',
    price: 12999,
    originalPrice: 16999,
    image: '/images/extracted/cart-item-watch.png',
    quantity: 1,
  },
  {
    id: 'cart-2',
    variantId: 'var-rayban-black',
    title: 'Ray-Ban Wayfarer',
    variantTitle: 'Black',
    handle: 'rayban-wayfarer-classic',
    category: 'sunglasses',
    price: 5499,
    originalPrice: 6999,
    image: '/images/extracted/cart-item-sunglasses.png',
    quantity: 1,
  },
  {
    id: 'cart-3',
    variantId: 'var-hoodie-l',
    title: 'Classic Hoodie',
    variantTitle: 'Black • L',
    handle: 'classic-heavyweight-hoodie-black',
    category: 'hoodies',
    price: 1999,
    originalPrice: 2499,
    image: '/images/extracted/cart-item-hoodie.png',
    quantity: 1,
  },
];

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(INITIAL_CART_ITEMS);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCodSelected, setIsCodSelected] = useState(false);
  const [hasHydrated, setHasHydrated] = useState(false);

  // Load cart from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('looktop_cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setItems(parsed);
        }
      }
    } catch (e) {
      console.warn('Failed to load cart from localStorage:', e);
    }
    setHasHydrated(true);
  }, []);

  // Save cart to localStorage on changes
  useEffect(() => {
    if (hasHydrated) {
      try {
        localStorage.setItem('looktop_cart', JSON.stringify(items));
      } catch (e) {
        console.warn('Failed to save cart to localStorage:', e);
      }
    }
  }, [items, hasHydrated]);

  const addItem = (newItem: Omit<CartItem, 'quantity'>, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === newItem.id && i.variantId === newItem.variantId);
      if (existing) {
        return prev.map((i) =>
          i.id === newItem.id && i.variantId === newItem.variantId
            ? { ...i, quantity: i.quantity + quantity }
            : i
        );
      }
      return [...prev, { ...newItem, quantity }];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(id);
      return;
    }
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, quantity } : i)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const clearCart = () => {
    setItems([]);
  };

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const freeShippingThreshold = POLICIES.shipping.freeShippingThreshold; // 999
  const isFreeShipping = subtotal >= freeShippingThreshold || subtotal === 0;
  const shippingFee = isFreeShipping ? 0 : POLICIES.shipping.flatShippingFee; // 79
  const codFee = isCodSelected && subtotal > 0 ? POLICIES.cashOnDelivery.convenienceFee : 0; // 49

  const freeShippingProgress = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));
  const amountNeededForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const total = subtotal + shippingFee + codFee;

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        shippingFee,
        freeShippingThreshold,
        freeShippingProgress,
        amountNeededForFreeShipping,
        total,
        isCartOpen,
        isCodSelected,
        codFee,
        setIsCartOpen,
        setIsCodSelected,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
