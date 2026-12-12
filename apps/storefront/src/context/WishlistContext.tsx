'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { FEATURED_PRODUCTS, type LookTopProduct, type ProductVariant } from '@/data/products';
import { trackLookTopEvent } from '@/lib/track-event';

const GUEST_WISHLIST_KEY = 'looktop_guest_wishlist';

export interface CustomerProfile {
  id: string;
  email: string;
  name: string;
}

export interface WishlistRecord {
  productId: string;
  variantId?: string;
  addedAt: string;
}

export interface ResolvedWishlistItem {
  product: LookTopProduct;
  variant: ProductVariant;
  addedAt: string;
}

interface WishlistContextType {
  items: ResolvedWishlistItem[];
  count: number;
  isHydrated: boolean;
  isLoading: boolean;
  customer: CustomerProfile | null;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string, variantId?: string) => Promise<boolean>;
  removeFromWishlist: (productId: string) => Promise<void>;
  loginCustomer: (
    email: string,
    name?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  logoutCustomer: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

const PRODUCTS_BY_ID = new Map(FEATURED_PRODUCTS.map((p) => [p.id, p]));

async function refreshLiveCatalogMap(): Promise<void> {
  try {
    const res = await fetch('/api/store/catalog', { cache: 'no-store' });
    if (!res.ok) return;
    const data = (await res.json()) as { products?: LookTopProduct[] };
    if (!Array.isArray(data.products)) return;
    PRODUCTS_BY_ID.clear();
    for (const p of data.products) {
      PRODUCTS_BY_ID.set(p.id, p);
    }
  } catch {
    // Fallback cleanly to bundled baseline catalog
  }
}

function deduplicateRecords(records: WishlistRecord[]): WishlistRecord[] {
  const seen = new Set<string>();
  const unique: WishlistRecord[] = [];
  for (const record of records) {
    if (!record?.productId || !PRODUCTS_BY_ID.has(record.productId) || seen.has(record.productId)) {
      continue;
    }
    seen.add(record.productId);
    unique.push({
      productId: record.productId,
      variantId: record.variantId,
      addedAt: record.addedAt || new Date().toISOString(),
    });
  }
  return unique;
}

function readGuestWishlistFromStorage(): WishlistRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GUEST_WISHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WishlistRecord[];
    return Array.isArray(parsed) ? deduplicateRecords(parsed) : [];
  } catch {
    return [];
  }
}

function writeGuestWishlistToStorage(records: WishlistRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(deduplicateRecords(records)));
  } catch {
    // Ignore storage quota errors
  }
}

function clearGuestWishlistStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GUEST_WISHLIST_KEY);
  } catch {
    // Ignore storage errors
  }
}

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [records, setRecords] = useState<WishlistRecord[]>([]);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const pendingToggleIds = useRef<Set<string>>(new Set());
  const customerRef = useRef<CustomerProfile | null>(null);
  customerRef.current = customer;

  useEffect(() => {
    let active = true;

    async function initialize() {
      await refreshLiveCatalogMap();
      try {
        const sessionRes = await fetch('/api/store/auth/session', { cache: 'no-store' });
        if (sessionRes.ok) {
          const sessionData = (await sessionRes.json()) as { customer: CustomerProfile | null };
          if (!active) return;

          if (sessionData.customer) {
            setCustomer(sessionData.customer);
            const wishlistRes = await fetch('/api/store/wishlist', { cache: 'no-store' });
            if (wishlistRes.ok && active) {
              const wishlistData = (await wishlistRes.json()) as { items?: WishlistRecord[] };
              setRecords(deduplicateRecords(wishlistData.items ?? []));
            }
            setIsHydrated(true);
            return;
          }
        }
      } catch {
        // Fallback cleanly to guest storage when offline
      }

      if (!active) return;
      setCustomer(null);
      setRecords(readGuestWishlistFromStorage());
      setIsHydrated(true);
    }

    initialize();
    return () => {
      active = false;
    };
  }, []);

  const wishlistedIdSet = useMemo(
    () => new Set(records.map((r) => r.productId)),
    [records]
  );

  const items = useMemo<ResolvedWishlistItem[]>(() => {
    const resolved: ResolvedWishlistItem[] = [];
    for (const record of records) {
      const product = PRODUCTS_BY_ID.get(record.productId);
      if (!product) continue;
      const variant =
        (record.variantId
          ? product.variants.find((v) => v.id === record.variantId)
          : undefined) ??
        product.variants.find((v) => v.id === product.variantId) ??
        product.variants[0] ?? {
          id: product.variantId,
          title: product.variantTitle,
          sku: product.id.toUpperCase(),
          price: product.price,
          originalPrice: product.originalPrice,
          inventoryQuantity: product.stockCount,
          attributes: {},
        };

      resolved.push({
        product,
        variant,
        addedAt: record.addedAt,
      });
    }
    return resolved;
  }, [records]);

  const isWishlisted = useCallback(
    (productId: string) => wishlistedIdSet.has(productId),
    [wishlistedIdSet]
  );

  const addRecord = useCallback(async (productId: string, variantId?: string) => {
    if (!PRODUCTS_BY_ID.has(productId)) return;

    if (customerRef.current) {
      setRecords((prev) =>
        deduplicateRecords([
          { productId, variantId, addedAt: new Date().toISOString() },
          ...prev,
        ])
      );
      const res = await fetch('/api/store/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId, variant_id: variantId }),
      });
      if (res.ok) {
        const data = (await res.json()) as { items?: WishlistRecord[] };
        setRecords(deduplicateRecords(data.items ?? []));
      } else {
        setRecords((prev) => prev.filter((item) => item.productId !== productId));
      }
      return;
    }

    setRecords((prev) => {
      const next = deduplicateRecords([
        { productId, variantId, addedAt: new Date().toISOString() },
        ...prev,
      ]);
      writeGuestWishlistToStorage(next);
      return next;
    });
  }, []);

  const removeFromWishlist = useCallback(async (productId: string) => {
    if (customerRef.current) {
      let snapshot: WishlistRecord[] = [];
      setRecords((prev) => {
        snapshot = prev;
        return prev.filter((item) => item.productId !== productId);
      });
      const res = await fetch('/api/store/wishlist', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId }),
      });
      if (res.ok) {
        const data = (await res.json()) as { items?: WishlistRecord[] };
        setRecords(deduplicateRecords(data.items ?? []));
      } else {
        setRecords(snapshot);
      }
      return;
    }

    setRecords((prev) => {
      const next = prev.filter((item) => item.productId !== productId);
      writeGuestWishlistToStorage(next);
      return next;
    });
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string, variantId?: string): Promise<boolean> => {
      if (!PRODUCTS_BY_ID.has(productId)) return false;
      if (pendingToggleIds.current.has(productId)) {
        return wishlistedIdSet.has(productId);
      }

      pendingToggleIds.current.add(productId);
      const currentlySaved = wishlistedIdSet.has(productId);
      try {
        if (currentlySaved) {
          await removeFromWishlist(productId);
          trackLookTopEvent({ eventType: 'wishlist_removed', productId });
          return false;
        } else {
          await addRecord(productId, variantId);
          trackLookTopEvent({ eventType: 'wishlist_added', productId });
          return true;
        }
      } finally {
        pendingToggleIds.current.delete(productId);
      }
    },
    [addRecord, removeFromWishlist, wishlistedIdSet]
  );

  const loginCustomer = useCallback(async (email: string, name?: string) => {
    setIsLoading(true);
    try {
      const guestSnapshot = readGuestWishlistFromStorage();

      const loginRes = await fetch('/api/store/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name }),
      });
      const loginPayload = (await loginRes.json()) as {
        customer?: CustomerProfile;
        error?: { message?: string };
      };

      if (!loginRes.ok || !loginPayload.customer) {
        return {
          ok: false,
          error: loginPayload.error?.message || 'Unable to sign in.',
        };
      }

      setCustomer(loginPayload.customer);

      if (guestSnapshot.length > 0) {
        const mergeRes = await fetch('/api/store/wishlist/merge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: guestSnapshot.map((item) => ({
              product_id: item.productId,
              variant_id: item.variantId,
            })),
          }),
        });
        if (mergeRes.ok) {
          const mergeData = (await mergeRes.json()) as { items?: WishlistRecord[] };
          setRecords(deduplicateRecords(mergeData.items ?? []));
          clearGuestWishlistStorage();
          return { ok: true };
        }
      }

      const wishlistRes = await fetch('/api/store/wishlist', { cache: 'no-store' });
      if (wishlistRes.ok) {
        const wishlistData = (await wishlistRes.json()) as { items?: WishlistRecord[] };
        setRecords(deduplicateRecords(wishlistData.items ?? []));
      } else {
        setRecords([]);
      }
      clearGuestWishlistStorage();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while signing in.' };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logoutCustomer = useCallback(async () => {
    setIsLoading(true);
    try {
      await fetch('/api/store/auth/logout', { method: 'POST' });
    } finally {
      clearGuestWishlistStorage();
      setCustomer(null);
      setRecords([]);
      setIsLoading(false);
    }
  }, []);

  return (
    <WishlistContext.Provider
      value={{
        items,
        count: items.length,
        isHydrated,
        isLoading,
        customer,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
        loginCustomer,
        logoutCustomer,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return ctx;
};
