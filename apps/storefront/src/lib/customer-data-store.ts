import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { cookies } from 'next/headers';
import { getAllCatalogProductsSync } from '@/lib/catalog-store';
import {
  atomicWriteJson,
  getRuntimeSecret,
  parseCanonicalIndianMobile,
  resolveConfiguredDataPath,
} from '@/lib/security-utils';

export const GUEST_SID_COOKIE = 'looktop_guest_sid';

export interface StoredCartLine {
  productId: string;
  variantId: string;
  quantity: number;
  updatedAt: string;
}

export interface SavedCustomerAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
  createdAt: string;
}

interface CustomerDataStoreState {
  carts: Record<string, StoredCartLine[]>; // keyed by cust_<id> or guest_<sid>
  addresses: Record<string, SavedCustomerAddress[]>; // keyed by cust_<id>
}

const DEFAULT_CUSTOMER_DATA_FILE = path.join(os.tmpdir(), 'looktop-customer-data.json');
function getCustomerDataFile() {
  return resolveConfiguredDataPath('looktop-customer-data.json', DEFAULT_CUSTOMER_DATA_FILE);
}

function getGuestSidSecret(): string {
  return getRuntimeSecret(['CUSTOMER_SESSION_SECRET', 'JWT_SECRET'], 'looktop_guest_sid');
}

export function createSignedGuestSidToken(sid?: string): { sid: string; token: string } {
  const id = sid || `guest_${crypto.randomBytes(16).toString('hex')}`;
  const sig = crypto
    .createHmac('sha256', getGuestSidSecret())
    .update(id)
    .digest('base64url');
  return { sid: id, token: `${id}.${sig}` };
}

export function verifySignedGuestSidToken(token: string | undefined): string | null {
  if (!token || !token.includes('.')) return null;
  const [sid, sig] = token.split('.');
  if (!sid || !sig || !sid.startsWith('guest_')) return null;
  const expected = crypto
    .createHmac('sha256', getGuestSidSecret())
    .update(sid)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return sid;
}

export async function getOrResolveGuestSid(): Promise<{
  sid: string;
  signedToken: string | null;
}> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(GUEST_SID_COOKIE)?.value;
  const existing = verifySignedGuestSidToken(raw);
  if (existing) {
    return { sid: existing, signedToken: null };
  }
  const created = createSignedGuestSidToken();
  return { sid: created.sid, signedToken: created.token };
}

let dataQueue: Promise<unknown> = Promise.resolve();

async function withCustomerDataLock<T>(
  fn: (store: CustomerDataStoreState) => Promise<T> | T
): Promise<T> {
  const next = dataQueue.then(async () => {
    const storeFile = getCustomerDataFile();
    let store: CustomerDataStoreState = { carts: {}, addresses: {} };
    try {
      const raw = await fs.readFile(storeFile, 'utf8');
      const parsed = JSON.parse(raw) as Partial<CustomerDataStoreState>;
      store = {
        carts: parsed.carts && typeof parsed.carts === 'object' ? parsed.carts : {},
        addresses: parsed.addresses && typeof parsed.addresses === 'object' ? parsed.addresses : {},
      };
    } catch {
      store = { carts: {}, addresses: {} };
    }
    const res = await fn(store);
    await atomicWriteJson(storeFile, store);
    return res;
  });

  dataQueue = next.catch(() => undefined);
  return next;
}

function sanitizeCartLines(
  lines: Array<{ productId?: string; variantId?: string; quantity?: number; updatedAt?: string }>
): StoredCartLine[] {
  const catalog = getAllCatalogProductsSync();
  const byProd = new Map(catalog.map((p) => [p.id, p]));
  const merged = new Map<string, StoredCartLine>();

  for (const item of lines) {
    if (!item?.productId || typeof item.quantity !== 'number' || item.quantity < 1) continue;
    const prod = byProd.get(item.productId);
    if (!prod) continue;
    const variant =
      (item.variantId ? prod.variants.find((v) => v.id === item.variantId) : undefined) ??
      prod.variants[0];
    if (!variant || variant.inventoryQuantity <= 0) continue;

    const key = `${prod.id}::${variant.id}`;
    const existing = merged.get(key);
    const nextQty = Math.min(
      variant.inventoryQuantity,
      (existing?.quantity ?? 0) + Math.floor(item.quantity)
    );
    if (nextQty <= 0) continue;
    merged.set(key, {
      productId: prod.id,
      variantId: variant.id,
      quantity: nextQty,
      updatedAt: item.updatedAt || new Date().toISOString(),
    });
  }

  return Array.from(merged.values());
}

export async function getCartForOwner(ownerKey: string): Promise<StoredCartLine[]> {
  return await withCustomerDataLock((store) => sanitizeCartLines(store.carts[ownerKey] ?? []));
}

export async function setCartForOwner(
  ownerKey: string,
  items: Array<{ productId: string; variantId: string; quantity: number }>
): Promise<StoredCartLine[]> {
  return await withCustomerDataLock((store) => {
    const cleaned = sanitizeCartLines(items);
    store.carts[ownerKey] = cleaned;
    return cleaned;
  });
}

export async function mergeGuestCartIntoCustomer(input: {
  customerId: string;
  guestSid?: string | null;
  clientItems?: Array<{ productId: string; variantId: string; quantity: number }>;
}): Promise<StoredCartLine[]> {
  return await withCustomerDataLock((store) => {
    const existing = store.carts[input.customerId] ?? [];
    const serverGuest = input.guestSid ? store.carts[input.guestSid] ?? [] : [];
    const clientItems = Array.isArray(input.clientItems) ? input.clientItems : [];

    // Combine saved customer cart + guest cart without duplicating (productId, variantId)
    const combined = sanitizeCartLines([
      ...existing,
      ...(serverGuest.length > 0 ? serverGuest : clientItems),
    ]);
    store.carts[input.customerId] = combined;
    if (input.guestSid) {
      delete store.carts[input.guestSid];
    }
    return combined;
  });
}

export async function listSavedAddresses(customerId: string): Promise<SavedCustomerAddress[]> {
  return await withCustomerDataLock((store) => store.addresses[customerId] ?? []);
}

export async function saveCustomerAddress(
  customerId: string,
  input: {
    label?: string;
    fullName: string;
    phone: string;
    addressLine: string;
    city: string;
    state: string;
    pincode: string;
    isDefault?: boolean;
  }
): Promise<
  | { ok: true; addresses: SavedCustomerAddress[] }
  | { ok: false; code: string; message: string }
> {
  const parsedPhone = parseCanonicalIndianMobile(input.phone);
  if (!parsedPhone.ok) {
    return { ok: false, code: parsedPhone.code, message: parsedPhone.message };
  }
  const pin = input.pincode.trim();
  if (!/^[1-9][0-9]{5}$/.test(pin)) {
    return {
      ok: false,
      code: 'INVALID_PINCODE',
      message: 'Please enter a valid 6-digit Indian PIN code.',
    };
  }
  if (!input.fullName.trim() || !input.addressLine.trim() || !input.city.trim() || !input.state.trim()) {
    return {
      ok: false,
      code: 'INCOMPLETE_ADDRESS',
      message: 'Full name, street address, city, and state are required.',
    };
  }

  return await withCustomerDataLock((store) => {
    const current = store.addresses[customerId] ?? [];
    const nextIsDefault = Boolean(input.isDefault) || current.length === 0;
    const mapped = nextIsDefault
      ? current.map((a) => ({ ...a, isDefault: false }))
      : [...current];

    mapped.unshift({
      id: `addr_${crypto.randomBytes(6).toString('hex')}`,
      label: (input.label?.trim() || 'Home').slice(0, 32),
      fullName: input.fullName.trim().slice(0, 80),
      phone: parsedPhone.mobile10,
      addressLine: input.addressLine.trim().slice(0, 240),
      city: input.city.trim().slice(0, 80),
      state: input.state.trim().slice(0, 80),
      pincode: pin,
      isDefault: nextIsDefault,
      createdAt: new Date().toISOString(),
    });

    store.addresses[customerId] = mapped.slice(0, 10);
    return { ok: true as const, addresses: store.addresses[customerId] };
  });
}

export async function deleteSavedAddress(
  customerId: string,
  addressId: string
): Promise<SavedCustomerAddress[]> {
  return await withCustomerDataLock((store) => {
    const current = store.addresses[customerId] ?? [];
    const next = current.filter((a) => a.id !== addressId);
    if (next.length > 0 && !next.some((a) => a.isDefault)) {
      next[0].isDefault = true;
    }
    store.addresses[customerId] = next;
    return next;
  });
}
