import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { cookies } from 'next/headers';

export const GUEST_ORDERS_COOKIE = 'looktop_guest_orders';
export const GUEST_VERIFIED_PHONE_COOKIE = 'looktop_guest_track_phone';

const GUEST_SESSION_SECRET =
  process.env.CUSTOMER_SESSION_SECRET ||
  process.env.JWT_SECRET ||
  'looktop_dev_customer_session_secret_change_in_prod';

const OTP_STORE_FILE = path.join(os.tmpdir(), 'looktop-track-otp-store.json');

interface GuestOrdersTokenPayload {
  orderRefs: string[]; // stores both order UUIDs and LT- orderNumbers created in this browser
  exp: number;
}

interface GuestVerifiedPhonePayload {
  phone: string;
  orderNumber?: string;
  exp: number;
}

interface OtpChallengeRecord {
  id: string;
  orderNumber: string;
  phone: string;
  otpHash: string;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
  expiresAt: string;
  consumedAt: string | null;
}

function signEncoded(encoded: string): string {
  return crypto
    .createHmac('sha256', GUEST_SESSION_SECRET)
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
  const digits = (raw || '').replace(/[^0-9]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(-10);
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
  if (!payload || !/^[6-9][0-9]{9}$/.test(payload.phone || '')) return null;
  return payload.phone;
}

export function createVerifiedGuestPhoneToken(phone: string, orderNumber?: string): string {
  return encodeSignedToken<GuestVerifiedPhonePayload>({
    phone: normalizeIndianPhone(phone),
    orderNumber,
    exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
  });
}

let otpQueue: Promise<unknown> = Promise.resolve();

async function withOtpLock<T>(fn: (records: OtpChallengeRecord[]) => Promise<T>): Promise<T> {
  const run = otpQueue.then(async () => {
    let records: OtpChallengeRecord[] = [];
    try {
      const raw = await fs.readFile(OTP_STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) records = parsed as OtpChallengeRecord[];
    } catch {
      records = [];
    }
    const now = Date.now();
    records = records.filter((r) => Date.parse(r.expiresAt) > now && !r.consumedAt);
    const result = await fn(records);
    const tmp = `${OTP_STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(records, null, 2), 'utf8');
    await fs.rename(tmp, OTP_STORE_FILE);
    return result;
  });
  otpQueue = run.catch(() => undefined);
  return run;
}

function hashOtp(phone: string, orderNumber: string, otp: string): string {
  return crypto
    .createHmac('sha256', GUEST_SESSION_SECRET)
    .update(`${phone}:${orderNumber}:${otp}`)
    .digest('hex');
}

export async function createTrackOtpChallenge(input: {
  orderNumber: string;
  phone: string;
}): Promise<{
  ok: true;
  maskedPhone: string;
  expiresInMinutes: number;
  sandboxOtp?: string;
}> {
  const otp = String(crypto.randomInt(100000, 999999));
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString();
  const normPhone = normalizeIndianPhone(input.phone);
  const normOrder = normalizeOrderRef(input.orderNumber);

  await withOtpLock(async (records) => {
    // Invalidate prior active OTPs for same phone+order
    for (const r of records) {
      if (r.phone === normPhone && r.orderNumber === normOrder) {
        r.consumedAt = now.toISOString();
      }
    }
    records.unshift({
      id: crypto.randomUUID(),
      orderNumber: normOrder,
      phone: normPhone,
      otpHash: hashOtp(normPhone, normOrder, otp),
      attempts: 0,
      maxAttempts: 5,
      createdAt: now.toISOString(),
      expiresAt,
      consumedAt: null,
    });
  });

  const liveSmsEnabled = process.env.LOOKTOP_LIVE_SMS_ENABLED === 'true';

  return {
    ok: true,
    maskedPhone: `••••••${normPhone.slice(-4)}`,
    expiresInMinutes: 10,
    ...(liveSmsEnabled ? {} : { sandboxOtp: otp }),
  };
}

export async function verifyTrackOtpChallenge(input: {
  orderNumber: string;
  phone: string;
  otp: string;
}): Promise<{ ok: true } | { ok: false; code: string; message: string }> {
  const normPhone = normalizeIndianPhone(input.phone);
  const normOrder = normalizeOrderRef(input.orderNumber);
  const code = (input.otp || '').trim();

  if (!/^[0-9]{6}$/.test(code)) {
    return {
      ok: false,
      code: 'INVALID_OTP_FORMAT',
      message: 'Please enter the 6-digit verification OTP sent to your mobile number.',
    };
  }

  return await withOtpLock(async (records) => {
    const rec = records.find(
      (r) => r.phone === normPhone && r.orderNumber === normOrder && !r.consumedAt
    );
    if (!rec) {
      return {
        ok: false,
        code: 'OTP_EXPIRED_OR_MISSING',
        message: 'OTP has expired or was not requested for this order. Please request a new OTP.',
      };
    }

    if (Date.parse(rec.expiresAt) <= Date.now()) {
      rec.consumedAt = new Date().toISOString();
      return {
        ok: false,
        code: 'OTP_EXPIRED',
        message: 'Your verification OTP has expired. Please request a fresh OTP.',
      };
    }

    if (rec.attempts >= rec.maxAttempts) {
      rec.consumedAt = new Date().toISOString();
      return {
        ok: false,
        code: 'OTP_MAX_ATTEMPTS',
        message: 'Too many incorrect OTP attempts. Please request a new OTP.',
      };
    }

    const expectedHash = hashOtp(normPhone, normOrder, code);
    const a = Buffer.from(expectedHash, 'utf8');
    const b = Buffer.from(rec.otpHash, 'utf8');
    const match = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!match) {
      rec.attempts += 1;
      const remaining = Math.max(0, rec.maxAttempts - rec.attempts);
      if (remaining === 0) {
        rec.consumedAt = new Date().toISOString();
      }
      return {
        ok: false,
        code: 'INVALID_OTP',
        message:
          remaining > 0
            ? `Incorrect OTP. ${remaining} attempt(s) remaining.`
            : 'Too many failed OTP attempts. Please request a new OTP.',
      };
    }

    rec.consumedAt = new Date().toISOString();
    return { ok: true };
  });
}
