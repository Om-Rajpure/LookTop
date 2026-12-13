import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { issueOtpChallenge, verifyOtpChallenge } from '@/lib/otp-service';
import {
  getRuntimeSecret,
  normalizeStrictIndianPhone,
  parseCanonicalIndianMobile,
} from '@/lib/security-utils';

export const GUEST_ORDERS_COOKIE = 'looktop_guest_orders';
export const GUEST_VERIFIED_PHONE_COOKIE = 'looktop_guest_track_phone';

function getGuestSessionSecret(): string {
  return getRuntimeSecret(
    ['GUEST_SESSION_SECRET', 'CUSTOMER_SESSION_SECRET', 'JWT_SECRET'],
    'looktop_guest_session_secret'
  );
}

interface GuestOrdersTokenPayload {
  orderRefs: string[];
  exp: number;
}

interface GuestVerifiedPhonePayload {
  phone: string;
  orderNumber?: string;
  exp: number;
}

function signEncoded(encoded: string): string {
  return crypto
    .createHmac('sha256', getGuestSessionSecret())
    .update(encoded)
    .digest('base64url');
}

function verifySignedToken<T extends { exp: number }>(token: string | undefined): T | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expected = signEncoded(encoded);
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function encodeSignedToken<T extends { exp: number }>(payload: T): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${encoded}.${signEncoded(encoded)}`;
}

export function normalizeIndianPhone(raw: string): string {
  return normalizeStrictIndianPhone(raw);
}

export function normalizeOrderRef(raw: string): string {
  return (raw || '').trim().replace(/^#/, '').toUpperCase();
}

export async function getAuthorizedGuestOrderRefs(): Promise<string[]> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(GUEST_ORDERS_COOKIE)?.value;
  const payload = verifySignedToken<GuestOrdersTokenPayload>(raw);
  if (!payload || !Array.isArray(payload.orderRefs)) return [];
  return payload.orderRefs;
}

export async function buildUpdatedGuestOrdersToken(newRefs: string[]): Promise<string> {
  const existing = await getAuthorizedGuestOrderRefs();
  const merged = Array.from(
    new Set([...newRefs.map((r) => r.trim()).filter(Boolean), ...existing])
  ).slice(0, 30);
  return encodeSignedToken<GuestOrdersTokenPayload>({
    orderRefs: merged,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
}

export async function getVerifiedGuestTrackingPhone(): Promise<string | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(GUEST_VERIFIED_PHONE_COOKIE)?.value;
  const payload = verifySignedToken<GuestVerifiedPhonePayload>(raw);
  if (!payload) return null;
  const parsed = parseCanonicalIndianMobile(payload.phone);
  return parsed.ok ? parsed.mobile10 : null;
}

export function createVerifiedGuestPhoneToken(phone: string, orderNumber?: string): string {
  const mobile10 = normalizeStrictIndianPhone(phone);
  if (!mobile10) {
    throw new Error('INVALID_INDIAN_MOBILE');
  }
  return encodeSignedToken<GuestVerifiedPhonePayload>({
    phone: mobile10,
    orderNumber,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  });
}

export async function createTrackOtpChallenge(input: {
  orderNumber: string;
  phone: string;
  ipAddress?: string;
}) {
  return await issueOtpChallenge({
    phoneRaw: input.phone,
    purpose: 'TRACK_ORDER',
    orderNumber: normalizeOrderRef(input.orderNumber),
    ipAddress: input.ipAddress || '127.0.0.1',
  });
}

export async function verifyTrackOtpChallenge(input: {
  orderNumber: string;
  phone: string;
  otp: string;
}): Promise<{ ok: true } | { ok: false; code: string; message: string }> {
  const res = await verifyOtpChallenge({
    phoneRaw: input.phone,
    purpose: 'TRACK_ORDER',
    orderNumber: normalizeOrderRef(input.orderNumber),
    otp: input.otp,
  });
  if (!res.ok) {
    return { ok: false, code: res.code, message: res.message };
  }
  return { ok: true };
}
