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
  phone: string;
  maskedPhone: string;
  email: string | null;
  name: string;
  phoneVerified: boolean;
  hasPassword: boolean;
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

interface AuthResult {
  ok: boolean;
  error?: string;
  code?: string;
  message?: string;
  retryAfterSeconds?: number;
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
  requestCustomerOtp: (
    phone: string,
    purpose: 'CUSTOMER_LOGIN' | 'CUSTOMER_REGISTER' | 'PASSWORD_RESET'
  ) => Promise<AuthResult & { maskedPhone?: string; expiresInMinutes?: number }>;
  verifyOtpAndSignIn: (input: {
    phone: string;
    otp: string;
    mode: 'LOGIN' | 'REGISTER';
    name?: string;
    email?: string;
    password?: string;
  }) => Promise<AuthResult>;
  loginWithPassword: (phone: string, password: string) => Promise<AuthResult>;
  resetPasswordWithOtp: (input: {
    phone: string;
    otp: string;
    newPassword: string;
  }) => Promise<AuthResult>;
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

function readGuestCartSnapshot(): Array<{ product_id: string; variant_id: string; quantity: number }> {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem('looktop_cart');
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<{ id?: string; variantId?: string; quantity?: number }>;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((i) => typeof i?.id === 'string' && typeof i?.variantId === 'string' && typeof i?.quantity === 'number')
      .map((i) => ({
        product_id: i.id!,
        variant_id: i.variantId!,
        quantity: i.quantity!,
      }));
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

  const wishlistedIdSet = useMemo(() => new Set(records.map((r) => r.productId)), [records]);

  const items = useMemo<ResolvedWishlistItem[]>(() => {
    const resolved: ResolvedWishlistItem[] = [];
    for (const record of records) {
      const product = PRODUCTS_BY_ID.get(record.productId);
      if (!product) continue;
      const variant =
        (record.variantId ? product.variants.find((v) => v.id === record.variantId) : undefined) ??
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

  const finalizeSignedInState = useCallback(
    (payload: {
      customer: CustomerProfile;
      wishlistItems?: WishlistRecord[];
      cartItems?: Array<{ productId: string; variantId: string; quantity: number }>;
    }) => {
      setCustomer(payload.customer);
      setRecords(deduplicateRecords(payload.wishlistItems ?? []));
      clearGuestWishlistStorage();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('looktop:auth-changed', {
            detail: { customer: payload.customer, cartItems: payload.cartItems ?? [] },
          })
        );
      }
    },
    []
  );

  const requestCustomerOtp = useCallback(
    async (
      phone: string,
      purpose: 'CUSTOMER_LOGIN' | 'CUSTOMER_REGISTER' | 'PASSWORD_RESET'
    ) => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/store/auth/otp/request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone, purpose }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          maskedPhone?: string;
          expiresInMinutes?: number;
          retryAfterSeconds?: number;
          message?: string;
          error?: { code?: string; message?: string };
        };
        if (!res.ok) {
          return {
            ok: false,
            code: data.error?.code,
            error: data.error?.message || 'Unable to send verification OTP.',
          };
        }
        return {
          ok: true,
          maskedPhone: data.maskedPhone,
          expiresInMinutes: data.expiresInMinutes,
          retryAfterSeconds: data.retryAfterSeconds,
          message: data.message,
        };
      } catch {
        return { ok: false, error: 'Network error while requesting OTP.' };
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const verifyOtpAndSignIn = useCallback(
    async (input: {
      phone: string;
      otp: string;
      mode: 'LOGIN' | 'REGISTER';
      name?: string;
      email?: string;
      password?: string;
    }) => {
      setIsLoading(true);
      try {
        const guestWishlist = readGuestWishlistFromStorage().map((item) => ({
          product_id: item.productId,
          variant_id: item.variantId,
        }));
        const guestCart = readGuestCartSnapshot();

        const res = await fetch('/api/store/auth/otp/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...input,
            guestWishlist,
            guestCart,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          customer?: CustomerProfile;
          wishlistItems?: WishlistRecord[];
          cartItems?: Array<{ productId: string; variantId: string; quantity: number }>;
          error?: { code?: string; message?: string };
        };
        if (!res.ok || !data.customer) {
          return {
            ok: false,
            code: data.error?.code,
            error: data.error?.message || 'Verification failed.',
          };
        }
        finalizeSignedInState({
          customer: data.customer,
          wishlistItems: data.wishlistItems,
          cartItems: data.cartItems,
        });
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while verifying OTP.' };
      } finally {
        setIsLoading(false);
      }
    },
    [finalizeSignedInState]
  );

  const loginWithPassword = useCallback(
    async (phone: string, password: string) => {
      setIsLoading(true);
      try {
        const guestWishlist = readGuestWishlistFromStorage().map((item) => ({
          product_id: item.productId,
          variant_id: item.variantId,
        }));
        const guestCart = readGuestCartSnapshot();

        const res = await fetch('/api/store/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone, password, guestWishlist, guestCart }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          customer?: CustomerProfile;
          wishlistItems?: WishlistRecord[];
          cartItems?: Array<{ productId: string; variantId: string; quantity: number }>;
          error?: { code?: string; message?: string };
        };
        if (!res.ok || !data.customer) {
          return {
            ok: false,
            code: data.error?.code,
            error: data.error?.message || 'Invalid mobile number or password.',
          };
        }
        finalizeSignedInState({
          customer: data.customer,
          wishlistItems: data.wishlistItems,
          cartItems: data.cartItems,
        });
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while signing in.' };
      } finally {
        setIsLoading(false);
      }
    },
    [finalizeSignedInState]
  );

  const resetPasswordWithOtp = useCallback(
    async (input: { phone: string; otp: string; newPassword: string }) => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/store/auth/password/reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const data = (await res.json().catch(() => ({}))) as {
          customer?: CustomerProfile;
          message?: string;
          error?: { code?: string; message?: string };
        };
        if (!res.ok || !data.customer) {
          return {
            ok: false,
            code: data.error?.code,
            error: data.error?.message || 'Unable to reset password.',
          };
        }
        setCustomer(data.customer);
        return { ok: true, message: data.message };
      } catch {
        return { ok: false, error: 'Network error while resetting password.' };
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const logoutCustomer = useCallback(async () => {
    setIsLoading(true);
    try {
      await fetch('/api/store/auth/logout', { method: 'POST' });
    } finally {
      clearGuestWishlistStorage();
      setCustomer(null);
      setRecords([]);
      setIsLoading(false);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('looktop:auth-changed', { detail: { loggedOut: true } })
        );
      }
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
        requestCustomerOtp,
        verifyOtpAndSignIn,
        loginWithPassword,
        resetPasswordWithOtp,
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
