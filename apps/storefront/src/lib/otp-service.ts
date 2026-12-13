import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  atomicWriteJson,
  getRuntimeSecret,
  parseCanonicalIndianMobile,
  resolveConfiguredDataPath,
} from '@/lib/security-utils';

export type OtpPurpose =
  | 'CUSTOMER_LOGIN'
  | 'CUSTOMER_REGISTER'
  | 'PASSWORD_RESET'
  | 'TRACK_ORDER';

export type OtpDeliverySender = (payload: {
  phone10: string;
  e164: string;
  purpose: OtpPurpose;
  otp: string;
  expiresInMinutes: number;
  orderNumber?: string;
}) => Promise<{ delivered: true; provider: string } | { delivered: false; code: string; message: string }>;

interface OtpChallengeRecord {
  id: string;
  purpose: OtpPurpose;
  phone: string;
  orderNumber: string | null;
  otpHash: string;
  attempts: number;
  maxAttempts: number;
  createdAt: number;
  expiresAt: number;
  consumedAt: number | null;
}

interface OtpRequestLogRecord {
  phone: string;
  purpose: OtpPurpose;
  ipHash: string;
  requestedAt: number;
}

interface OtpLockoutRecord {
  phone: string;
  purpose: OtpPurpose;
  lockedUntil: number;
}

interface OtpStoreData {
  challenges: OtpChallengeRecord[];
  requestLogs: OtpRequestLogRecord[];
  lockouts: OtpLockoutRecord[];
}

const DEFAULT_OTP_FILE = path.join(os.tmpdir(), 'looktop-otp-store.json');
function getOtpStoreFile() {
  return resolveConfiguredDataPath('looktop-otp-store.json', DEFAULT_OTP_FILE);
}

function getOtpPolicy() {
  const ttlSeconds = Math.max(60, Number(process.env.LOOKTOP_OTP_TTL_SECONDS) || 300);
  const cooldownSeconds = Math.max(15, Number(process.env.LOOKTOP_OTP_COOLDOWN_SECONDS) || 60);
  const maxPerHourPhone = Math.max(1, Number(process.env.LOOKTOP_OTP_MAX_PER_HOUR) || 5);
  const maxPerHourIp = Math.max(3, Number(process.env.LOOKTOP_OTP_MAX_PER_HOUR_IP) || 15);
  const maxAttempts = Math.max(3, Number(process.env.LOOKTOP_OTP_MAX_ATTEMPTS) || 5);
  const lockoutMinutes = 10;
  return {
    ttlMs: ttlSeconds * 1000,
    ttlMinutes: Math.max(1, Math.round(ttlSeconds / 60)),
    cooldownMs: cooldownSeconds * 1000,
    maxPerHourPhone,
    maxPerHourIp,
    maxAttempts,
    lockoutMs: lockoutMinutes * 60 * 1000,
  };
}

function getOtpSigningSecret(): string {
  return getRuntimeSecret(
    ['CUSTOMER_SESSION_SECRET', 'JWT_SECRET'],
    'looktop_otp_secret'
  );
}

function hashValue(val: string): string {
  return crypto
    .createHmac('sha256', getOtpSigningSecret())
    .update(val)
    .digest('hex');
}

function hashOtpCode(phone: string, purpose: OtpPurpose, orderNumber: string | null, otp: string): string {
  return hashValue(`otp:${purpose}:${phone}:${orderNumber ?? ''}:${otp}`);
}

let otpQueue: Promise<unknown> = Promise.resolve();

async function withOtpLock<T>(fn: (store: OtpStoreData) => Promise<T> | T): Promise<T> {
  const next = otpQueue.then(async () => {
    const storeFile = getOtpStoreFile();
    let store: OtpStoreData = { challenges: [], requestLogs: [], lockouts: [] };
    try {
      const raw = await fs.readFile(storeFile, 'utf8');
      const parsed = JSON.parse(raw) as Partial<OtpStoreData>;
      store = {
        challenges: Array.isArray(parsed.challenges) ? parsed.challenges : [],
        requestLogs: Array.isArray(parsed.requestLogs) ? parsed.requestLogs : [],
        lockouts: Array.isArray(parsed.lockouts) ? parsed.lockouts : [],
      };
    } catch {
      store = { challenges: [], requestLogs: [], lockouts: [] };
    }

    const now = Date.now();
    const hourAgo = now - 60 * 60 * 1000;
    store.challenges = store.challenges.filter((c) => c.expiresAt > now && c.consumedAt === null);
    store.requestLogs = store.requestLogs.filter((l) => l.requestedAt > hourAgo);
    store.lockouts = store.lockouts.filter((l) => l.lockedUntil > now);

    const res = await fn(store);
    await atomicWriteJson(storeFile, store);
    return res;
  });

  otpQueue = next.catch(() => undefined);
  return next;
}

export async function dispatchOtpViaConfiguredProvider(payload: {
  phone10: string;
  e164: string;
  purpose: OtpPurpose;
  otp: string;
  expiresInMinutes: number;
  orderNumber?: string;
}): Promise<
  | { delivered: true; provider: string }
  | { delivered: false; code: string; message: string }
> {
  const provider = process.env.LOOKTOP_OTP_PROVIDER?.trim().toLowerCase() || '';
  const apiKey = process.env.LOOKTOP_OTP_API_KEY?.trim() || '';
  const webhookUrl = process.env.LOOKTOP_OTP_WEBHOOK_URL?.trim() || '';

  if (!provider || (provider === 'webhook' && !webhookUrl)) {
    return {
      delivered: false,
      code: 'OTP_PROVIDER_NOT_CONFIGURED',
      message:
        'Live SMS/WhatsApp OTP delivery is not yet configured on this server. Use Mobile + Password sign-in or contact support.',
    };
  }

  if (provider === 'webhook' && webhookUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
        },
        body: JSON.stringify({
          to: payload.e164,
          phone10: payload.phone10,
          purpose: payload.purpose,
          otp: payload.otp,
          expiresInMinutes: payload.expiresInMinutes,
          orderNumber: payload.orderNumber ?? null,
          senderId: process.env.LOOKTOP_OTP_SENDER_ID?.trim() || 'LOOKTP',
          templateId: process.env.LOOKTOP_OTP_TEMPLATE_ID?.trim() || null,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        return {
          delivered: false,
          code: 'OTP_DELIVERY_FAILED',
          message: 'Unable to deliver verification OTP right now. Please retry shortly.',
        };
      }
      return { delivered: true, provider: 'webhook' };
    } catch {
      return {
        delivered: false,
        code: 'OTP_DELIVERY_FAILED',
        message: 'OTP delivery service timed out. Please try again.',
      };
    }
  }

  if (provider === 'msg91') {
    const templateId = process.env.LOOKTOP_OTP_TEMPLATE_ID?.trim();
    if (!apiKey || !templateId) {
      return {
        delivered: false,
        code: 'OTP_PROVIDER_NOT_CONFIGURED',
        message: 'MSG91 OTP credentials (API key and DLT template ID) are incomplete.',
      };
    }
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch('https://control.msg91.com/api/v5/otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          authkey: apiKey,
        },
        body: JSON.stringify({
          template_id: templateId,
          mobile: `91${payload.phone10}`,
          otp: payload.otp,
          otp_expiry: payload.expiresInMinutes,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        return {
          delivered: false,
          code: 'OTP_DELIVERY_FAILED',
          message: 'SMS gateway rejected OTP delivery. Please retry in a moment.',
        };
      }
      return { delivered: true, provider: 'msg91' };
    } catch {
      return {
        delivered: false,
        code: 'OTP_DELIVERY_FAILED',
        message: 'SMS gateway unreachable. Please try again shortly.',
      };
    }
  }

  return {
    delivered: false,
    code: 'OTP_PROVIDER_NOT_CONFIGURED',
    message: `Unsupported OTP provider "${provider}". Configure webhook or msg91 credentials.`,
  };
}

export async function issueOtpChallenge(input: {
  phoneRaw: string;
  purpose: OtpPurpose;
  ipAddress: string;
  orderNumber?: string | null;
  sender?: OtpDeliverySender;
}): Promise<
  | {
      ok: true;
      maskedPhone: string;
      expiresInSeconds: number;
      expiresInMinutes: number;
      retryAfterSeconds: number;
      provider: string;
    }
  | {
      ok: false;
      status: number;
      code: string;
      message: string;
      retryAfterSeconds?: number;
    }
> {
  const parsed = parseCanonicalIndianMobile(input.phoneRaw);
  if (!parsed.ok) {
    return {
      ok: false,
      status: 400,
      code: parsed.code,
      message: parsed.message,
    };
  }

  const policy = getOtpPolicy();
  const phone10 = parsed.mobile10;
  const orderRef = input.orderNumber?.trim().toUpperCase() || null;
  const ipHash = hashValue(`ip:${input.ipAddress}`);
  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashOtpCode(phone10, input.purpose, orderRef, otp);

  const preCheck = await withOtpLock((store) => {
    const now = Date.now();

    const lockout = store.lockouts.find(
      (l) => l.phone === phone10 && l.purpose === input.purpose && l.lockedUntil > now
    );
    if (lockout) {
      const retryAfterSeconds = Math.max(30, Math.ceil((lockout.lockedUntil - now) / 1000));
      return {
        ok: false as const,
        status: 429,
        code: 'OTP_TEMP_COOLDOWN',
        message: `Too many failed verification attempts. Please wait ${Math.ceil(retryAfterSeconds / 60)} minute(s) before requesting a new OTP.`,
        retryAfterSeconds,
      };
    }

    const lastPhoneReq = store.requestLogs
      .filter((l) => l.phone === phone10 && l.purpose === input.purpose)
      .sort((a, b) => b.requestedAt - a.requestedAt)[0];

    if (lastPhoneReq && now - lastPhoneReq.requestedAt < policy.cooldownMs) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((lastPhoneReq.requestedAt + policy.cooldownMs - now) / 1000)
      );
      return {
        ok: false as const,
        status: 429,
        code: 'OTP_COOLDOWN_ACTIVE',
        message: `Please wait ${retryAfterSeconds} seconds before requesting another OTP.`,
        retryAfterSeconds,
      };
    }

    const phoneHourlyCount = store.requestLogs.filter((l) => l.phone === phone10).length;
    if (phoneHourlyCount >= policy.maxPerHourPhone) {
      return {
        ok: false as const,
        status: 429,
        code: 'OTP_HOURLY_LIMIT',
        message: 'Maximum OTP requests per hour reached for this number. Please try again later.',
        retryAfterSeconds: 900,
      };
    }

    const ipHourlyCount = store.requestLogs.filter((l) => l.ipHash === ipHash).length;
    if (ipHourlyCount >= policy.maxPerHourIp) {
      return {
        ok: false as const,
        status: 429,
        code: 'OTP_IP_LIMIT',
        message: 'Too many OTP requests from this network. Please try again later.',
        retryAfterSeconds: 900,
      };
    }

    return { ok: true as const };
  });

  if (!preCheck.ok) {
    return preCheck;
  }

  const sender = input.sender ?? dispatchOtpViaConfiguredProvider;
  const delivery = await sender({
    phone10,
    e164: parsed.e164,
    purpose: input.purpose,
    otp,
    expiresInMinutes: policy.ttlMinutes,
    orderNumber: orderRef ?? undefined,
  });

  if (!delivery.delivered) {
    return {
      ok: false,
      status: delivery.code === 'OTP_PROVIDER_NOT_CONFIGURED' ? 503 : 502,
      code: delivery.code,
      message: delivery.message,
    };
  }

  await withOtpLock((store) => {
    const now = Date.now();
    // Invalidate previous active OTPs for same phone & purpose
    for (const c of store.challenges) {
      if (c.phone === phone10 && c.purpose === input.purpose) {
        c.consumedAt = now;
      }
    }

    store.challenges.unshift({
      id: crypto.randomUUID(),
      purpose: input.purpose,
      phone: phone10,
      orderNumber: orderRef,
      otpHash,
      attempts: 0,
      maxAttempts: policy.maxAttempts,
      createdAt: now,
      expiresAt: now + policy.ttlMs,
      consumedAt: null,
    });

    store.requestLogs.unshift({
      phone: phone10,
      purpose: input.purpose,
      ipHash,
      requestedAt: now,
    });
  });

  return {
    ok: true,
    maskedPhone: parsed.masked,
    expiresInSeconds: Math.round(policy.ttlMs / 1000),
    expiresInMinutes: policy.ttlMinutes,
    retryAfterSeconds: Math.round(policy.cooldownMs / 1000),
    provider: delivery.provider,
  };
}

export async function verifyOtpChallenge(input: {
  phoneRaw: string;
  purpose: OtpPurpose;
  otp: string;
  orderNumber?: string | null;
}): Promise<
  | { ok: true; phone10: string }
  | { ok: false; status: number; code: string; message: string }
> {
  const parsed = parseCanonicalIndianMobile(input.phoneRaw);
  if (!parsed.ok) {
    return { ok: false, status: 400, code: parsed.code, message: parsed.message };
  }

  const code = (input.otp || '').trim();
  if (!/^[0-9]{6}$/.test(code)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_OTP_FORMAT',
      message: 'Please enter the 6-digit verification OTP.',
    };
  }

  const phone10 = parsed.mobile10;
  const orderRef = input.orderNumber?.trim().toUpperCase() || null;
  const policy = getOtpPolicy();

  return await withOtpLock((store) => {
    const now = Date.now();
    const rec = store.challenges.find(
      (c) =>
        c.phone === phone10 &&
        c.purpose === input.purpose &&
        (orderRef === null ? c.orderNumber === null : c.orderNumber === orderRef) &&
        c.consumedAt === null
    );

    if (!rec) {
      return {
        ok: false as const,
        status: 401,
        code: 'OTP_EXPIRED_OR_MISSING',
        message: 'Verification OTP expired or not found. Please request a new OTP.',
      };
    }

    if (rec.expiresAt <= now) {
      rec.consumedAt = now;
      return {
        ok: false as const,
        status: 401,
        code: 'OTP_EXPIRED',
        message: 'Verification OTP has expired. Please request a fresh OTP.',
      };
    }

    const expectedHash = hashOtpCode(phone10, input.purpose, orderRef, code);
    const a = Buffer.from(expectedHash, 'utf8');
    const b = Buffer.from(rec.otpHash, 'utf8');
    const valid = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!valid) {
      rec.attempts += 1;
      const remaining = Math.max(0, rec.maxAttempts - rec.attempts);
      if (remaining === 0) {
        rec.consumedAt = now;
        store.lockouts.push({
          phone: phone10,
          purpose: input.purpose,
          lockedUntil: now + policy.lockoutMs,
        });
      }
      return {
        ok: false as const,
        status: 401,
        code: remaining === 0 ? 'OTP_MAX_ATTEMPTS' : 'INVALID_OTP',
        message:
          remaining > 0
            ? `Incorrect OTP. ${remaining} attempt(s) remaining.`
            : 'Too many failed verification attempts. Please wait 10 minutes before requesting a new OTP.',
      };
    }

    rec.consumedAt = now;
    return { ok: true as const, phone10 };
  });
}
