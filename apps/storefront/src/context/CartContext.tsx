'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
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

function normalizeCartLines(
  rawLines: Array<{ id?: string; productId?: string; variantId?: string; quantity?: number }>
): CartItem[] {
  const dedup = new Map<string, CartItem>();
  for (const raw of rawLines) {
    const pid = raw.id || raw.productId;
    if (!pid || typeof raw.quantity !== 'number' || raw.quantity < 1) continue;
    const resolved = resolveCatalogProductAndVariant(
      pid,
      typeof raw.variantId === 'string' ? raw.variantId : undefined
    );
    if (!resolved) continue;
    const { product, variant } = resolved;
    if (variant.inventoryQuantity <= 0) continue;

    const key = `${product.id}::${variant.id}`;
    const existing = dedup.get(key);
    const nextQty = Math.min(
      variant.inventoryQuantity,
      (existing?.quantity ?? 0) + Math.floor(raw.quantity)
    );
    dedup.set(key, {
      id: product.id,
      variantId: variant.id,
      title: product.title,
      handle: product.handle,
      category: product.category,
      price: variant.price,
      originalPrice: variant.originalPrice ?? product.originalPrice,
      image: product.image,
      variantTitle: variant.title,
      quantity: nextQty,
    });
  }
  return Array.from(dedup.values());
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(INITIAL_CART_ITEMS);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCodSelected, setIsCodSelected] = useState(false);
  const [hasHydrated, setHasHydrated] = useState(false);
  const skipNextSyncRef = useRef(false);

  const syncCartToServer = useCallback(async (nextItems: CartItem[]) => {
    try {
      await fetch('/api/store/cart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          items: nextItems.map((i) => ({
            product_id: i.id,
            variant_id: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });
    } catch {
      // Offline resilient: guest localStorage retains state cleanly
    }
  }, []);

  // Load & sanitize cart on mount and synchronize with signed server cart
  useEffect(() => {
    let active = true;

    async function hydrate() {
      let localNormalized: CartItem[] = [];
      try {
        const saved = localStorage.getItem('looktop_cart');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            localNormalized = normalizeCartLines(parsed);
          }
        }
      } catch {
        // Ignore storage errors
      }

      if (!active) return;
      if (localNormalized.length > 0) {
        skipNextSyncRef.current = true;
        setItems(localNormalized);
      }

      try {
        const res = await fetch('/api/store/cart', { cache: 'no-store' });
        if (res.ok && active) {
          const data = (await res.json()) as {
            scope?: 'customer' | 'guest';
            items?: Array<{ productId: string; variantId: string; quantity: number }>;
          };
          const serverItems = normalizeCartLines(data.items ?? []);
          if (data.scope === 'customer' || serverItems.length > 0) {
            skipNextSyncRef.current = true;
            setItems(serverItems);
            try {
              localStorage.setItem('looktop_cart', JSON.stringify(serverItems));
            } catch {
              // Ignore quota errors
            }
          } else if (localNormalized.length > 0) {
            void syncCartToServer(localNormalized);
          }
        }
      } catch {
        // Retain sanitized local cart when offline
      }

      if (active) setHasHydrated(true);
    }

    void hydrate();

    const handleAuthChanged = (evt: Event) => {
      const detail = (evt as CustomEvent<{
        loggedOut?: boolean;
        cartItems?: Array<{ productId: string; variantId: string; quantity: number }>;
      }>).detail;

      if (detail?.loggedOut) {
        skipNextSyncRef.current = true;
        setItems([]);
        try {
          localStorage.removeItem('looktop_cart');
        } catch {
          // Ignore storage error
        }
        return;
      }

      if (Array.isArray(detail?.cartItems)) {
        const normalized = normalizeCartLines(detail.cartItems);
        skipNextSyncRef.current = true;
        setItems(normalized);
        try {
          localStorage.setItem('looktop_cart', JSON.stringify(normalized));
        } catch {
          // Ignore storage error
        }
      }
    };

    window.addEventListener('looktop:auth-changed', handleAuthChanged);
    return () => {
      active = false;
      window.removeEventListener('looktop:auth-changed', handleAuthChanged);
    };
  }, [syncCartToServer]);

  useEffect(() => {
    if (!hasHydrated) return;
    try {
      localStorage.setItem('looktop_cart', JSON.stringify(items));
    } catch {
      // Ignore quota errors
    }
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    void syncCartToServer(items);
  }, [items, hasHydrated, syncCartToServer]);

  const addItem = (
    newItem: Omit<CartItem, 'quantity'>,
    quantity = 1,
    options: { openDrawer?: boolean } = {}
  ) => {
    const { openDrawer = true } = options;
    setItems((prev) => {
      const resolved = resolveCatalogProductAndVariant(newItem.id, newItem.variantId);
      const maxStock = resolved?.variant.inventoryQuantity ?? 99;
      const existing = prev.find((i) => i.id === newItem.id && i.variantId === newItem.variantId);
      if (existing) {
        return prev.map((i) =>
          i.id === newItem.id && i.variantId === newItem.variantId
            ? { ...i, quantity: Math.min(maxStock, i.quantity + quantity) }
            : i
        );
      }
      return [...prev, { ...newItem, quantity: Math.min(maxStock, Math.max(1, quantity)) }];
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
