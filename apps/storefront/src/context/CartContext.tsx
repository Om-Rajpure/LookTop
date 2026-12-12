'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { POLICIES } from '@looktop/config';
import { resolveCatalogProductAndVariant } from '@/lib/catalog';
import { trackLookTopEvent } from '@/lib/track-event';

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
  addItem: (
    item: Omit<CartItem, 'quantity'>,
    quantity?: number,
    options?: { openDrawer?: boolean }
  ) => void;
  updateQuantity: (id: string, quantity: number, variantId?: string) => void;
  removeItem: (id: string, variantId?: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const INITIAL_CART_ITEMS: CartItem[] = [];

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(INITIAL_CART_ITEMS);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCodSelected, setIsCodSelected] = useState(false);
  const [hasHydrated, setHasHydrated] = useState(false);

  // Load & sanitize cart from localStorage on mount (migrates legacy demo IDs to canonical catalog IDs)
  useEffect(() => {
    try {
      const saved = localStorage.getItem('looktop_cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const normalized: CartItem[] = [];
          for (const raw of parsed) {
            if (!raw || typeof raw.id !== 'string' || !raw.quantity || raw.quantity < 1) {
              continue;
            }
            const resolved = resolveCatalogProductAndVariant(
              raw.id,
              typeof raw.variantId === 'string' ? raw.variantId : undefined
            );
            if (!resolved) continue;
            const { product, variant } = resolved;
            normalized.push({
              id: product.id,
              variantId: variant.id,
              title: product.title,
              handle: product.handle,
              category: product.category,
              price: variant.price,
              originalPrice: variant.originalPrice ?? product.originalPrice,
              image: product.image,
              variantTitle: variant.title,
              quantity: Math.max(1, Math.min(variant.inventoryQuantity, Math.floor(raw.quantity))),
            });
          }
          setItems(normalized);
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

  const addItem = (
    newItem: Omit<CartItem, 'quantity'>,
    quantity = 1,
    options: { openDrawer?: boolean } = {}
  ) => {
    const { openDrawer = true } = options;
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
    const nextValue =
      items.reduce((acc, i) => acc + i.price * i.quantity, 0) + newItem.price * quantity;
    trackLookTopEvent({
      eventType: 'add_to_cart',
      productId: newItem.id,
      categoryHandle: newItem.category?.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      cartValueInr: nextValue,
      cartItems: [
        ...items.map((i) => ({ productId: i.id, title: i.title, quantity: i.quantity, price: i.price })),
        { productId: newItem.id, title: newItem.title, quantity, price: newItem.price },
      ],
    });
    if (openDrawer) {
      setIsCartOpen(true);
    }
  };

  const updateQuantity = (id: string, quantity: number, variantId?: string) => {
    if (quantity <= 0) {
      removeItem(id, variantId);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.id === id && (!variantId || i.variantId === variantId) ? { ...i, quantity } : i
      )
    );
  };

  const removeItem = (id: string, variantId?: string) => {
    setItems((prev) =>
      prev.filter((i) => !(i.id === id && (!variantId || i.variantId === variantId)))
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const freeShippingThreshold = POLICIES.shipping.freeShippingThreshold; // 999
  const isFreeShipping = subtotal >= freeShippingThreshold || subtotal === 0;
  const shippingFee = isFreeShipping ? 0 : POLICIES.shipping.flatShippingFee; // 79
  // COD uses ₹100 online advance deducted from order total, never an extra charge
  const codFee = 0;

  const freeShippingProgress = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));
  const amountNeededForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const total = subtotal + shippingFee;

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
