import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  atomicWriteJson,
  getRuntimeSecret,
  hashPasswordScrypt,
  parseCanonicalIndianMobile,
  resolveConfiguredDataPath,
  validatePasswordStrength,
  verifyPasswordScrypt,
} from '@/lib/security-utils';

export interface CustomerAccountRecord {
  id: string;
  phone: string; // canonical 10-digit Indian mobile (unique)
  phoneVerified: boolean;
  email: string | null;
  name: string;
  passwordHash: string | null;
  failedPasswordAttempts: number;
  passwordCooldownUntil: number | null;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

export interface CustomerServerSessionRecord {
  id: string;
  customerId: string;
  phone: string;
  createdAt: number;
  lastActiveAt: number;
  expiresAt: number;
  revokedAt: number | null;
}

interface CustomerAuthStoreData {
  accounts: CustomerAccountRecord[];
  sessions: CustomerServerSessionRecord[];
}

export interface PublicCustomerProfile {
  id: string;
  phone: string;
  maskedPhone: string;
  email: string | null;
  name: string;
  phoneVerified: boolean;
  hasPassword: boolean;
}

const DEFAULT_CUSTOMER_AUTH_FILE = path.join(os.tmpdir(), 'looktop-customer-auth-store.json');
function getCustomerAuthStoreFile() {
  return resolveConfiguredDataPath('looktop-customer-auth-store.json', DEFAULT_CUSTOMER_AUTH_FILE);
}
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_PASSWORD_FAILURES = 5;
const PASSWORD_COOLDOWN_MS = 5 * 60 * 1000;

function getCustomerSessionSecret(): string {
  return getRuntimeSecret(
    ['CUSTOMER_SESSION_SECRET', 'JWT_SECRET'],
    'looktop_customer_session_secret'
  );
}

let customerAuthQueue: Promise<unknown> = Promise.resolve();

async function withCustomerAuthLock<T>(
  fn: (store: CustomerAuthStoreData) => Promise<T> | T
): Promise<T> {
  const next = customerAuthQueue.then(async () => {
    const storeFile = getCustomerAuthStoreFile();
    let store: CustomerAuthStoreData = { accounts: [], sessions: [] };
    try {
      const raw = await fs.readFile(storeFile, 'utf8');
      const parsed = JSON.parse(raw) as Partial<CustomerAuthStoreData>;
      store = {
        accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      };
    } catch {
      store = { accounts: [], sessions: [] };
    }

    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    store.sessions = store.sessions.filter((s) => s.expiresAt > cutoff);

    const res = await fn(store);
    await atomicWriteJson(storeFile, store);
    return res;
  });

  customerAuthQueue = next.catch(() => undefined);
  return next;
}

export function signCustomerSessionSid(sid: string, exp: number): string {
  const payload = Buffer.from(JSON.stringify({ sid, exp }), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getCustomerSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyCustomerSessionSid(
  token: string | undefined
): { sid: string; exp: number } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  const expected = crypto
    .createHmac('sha256', getCustomerSessionSecret())
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sid?: string;
      exp?: number;
    };
    if (!parsed.sid || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return { sid: parsed.sid, exp: parsed.exp };
  } catch {
    return null;
  }
}

function toPublicProfile(account: CustomerAccountRecord): PublicCustomerProfile {
  return {
    id: account.id,
    phone: account.phone,
    maskedPhone: `••••••${account.phone.slice(-4)}`,
    email: account.email,
    name: account.name,
    phoneVerified: account.phoneVerified,
    hasPassword: Boolean(account.passwordHash),
  };
}

function createRotatedSession(
  store: CustomerAuthStoreData,
  account: CustomerAccountRecord,
  previousSid?: string | null
): { sessionToken: string; expiresAt: number } {
  const now = Date.now();
  if (previousSid) {
    const prev = store.sessions.find((s) => s.id === previousSid && !s.revokedAt);
    if (prev) prev.revokedAt = now;
  }
  const sid = crypto.randomUUID();
  const expiresAt = now + SESSION_TTL_MS;
  store.sessions.unshift({
    id: sid,
    customerId: account.id,
    phone: account.phone,
    createdAt: now,
    lastActiveAt: now,
    expiresAt,
    revokedAt: null,
  });
  return { sessionToken: signCustomerSessionSid(sid, expiresAt), expiresAt };
}

export async function authenticateCustomerWithVerifiedOtp(input: {
  phone10: string;
  mode: 'LOGIN' | 'REGISTER';
  name?: string;
  email?: string;
  password?: string;
  previousSid?: string | null;
}): Promise<
  | { ok: true; customer: PublicCustomerProfile; sessionToken: string; expiresAt: number }
  | { ok: false; status: number; code: string; message: string }
> {
  if (input.password) {
    const pwErr = validatePasswordStrength(input.password, [input.phone10, 'looktop']);
    if (pwErr) {
      return { ok: false, status: 400, code: 'WEAK_PASSWORD', message: pwErr };
    }
  }

  const emailClean = input.email?.trim().toLowerCase() || null;
  if (emailClean && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailClean)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_EMAIL',
      message: 'Please enter a valid email address.',
    };
  }

  return await withCustomerAuthLock((store) => {
    const nowIso = new Date().toISOString();
    let account = store.accounts.find((a) => a.phone === input.phone10);

    if (account && input.mode === 'REGISTER') {
      return {
        ok: false as const,
        status: 409,
        code: 'ACCOUNT_EXISTS',
        message: 'An account with this mobile number already exists. Sign in with OTP or password.',
      };
    }

    if (!account) {
      account = {
        id: `cust_${crypto.randomBytes(8).toString('hex')}`,
        phone: input.phone10,
        phoneVerified: true,
        email: emailClean,
        name:
          input.name?.trim().slice(0, 80) ||
          `Customer ••${input.phone10.slice(-4)}`,
        passwordHash: input.password ? hashPasswordScrypt(input.password) : null,
        failedPasswordAttempts: 0,
        passwordCooldownUntil: null,
        createdAt: nowIso,
        updatedAt: nowIso,
        lastLoginAt: nowIso,
      };
      store.accounts.unshift(account);
    } else {
      account.phoneVerified = true;
      account.failedPasswordAttempts = 0;
      account.passwordCooldownUntil = null;
      if (input.name?.trim()) account.name = input.name.trim().slice(0, 80);
      if (emailClean) account.email = emailClean;
      if (input.password) account.passwordHash = hashPasswordScrypt(input.password);
      account.lastLoginAt = nowIso;
      account.updatedAt = nowIso;
    }

    const { sessionToken, expiresAt } = createRotatedSession(
      store,
      account,
      input.previousSid
    );

    return {
      ok: true as const,
      customer: toPublicProfile(account),
      sessionToken,
      expiresAt,
    };
  });
}

export async function authenticateCustomerWithPassword(input: {
  phoneRaw: string;
  password: string;
  previousSid?: string | null;
}): Promise<
  | { ok: true; customer: PublicCustomerProfile; sessionToken: string; expiresAt: number }
  | { ok: false; status: number; code: string; message: string; retryAfterSeconds?: number }
> {
  const parsed = parseCanonicalIndianMobile(input.phoneRaw);
  if (!parsed.ok) {
    return { ok: false, status: 400, code: parsed.code, message: parsed.message };
  }

  if (!input.password) {
    return {
      ok: false,
      status: 400,
      code: 'PASSWORD_REQUIRED',
      message: 'Please enter your mobile number and password.',
    };
  }

  const genericInvalid = {
    ok: false as const,
    status: 401,
    code: 'INVALID_CREDENTIALS',
    message: 'Invalid mobile number or password.',
  };

  return await withCustomerAuthLock((store) => {
    const now = Date.now();
    const account = store.accounts.find((a) => a.phone === parsed.mobile10);
    if (!account || !account.passwordHash) {
      return genericInvalid;
    }

    if (account.passwordCooldownUntil && account.passwordCooldownUntil > now) {
      const retryAfterSeconds = Math.max(
        30,
        Math.ceil((account.passwordCooldownUntil - now) / 1000)
      );
      return {
        ok: false as const,
        status: 429,
        code: 'LOGIN_COOLDOWN',
        message: `Too many incorrect sign-in attempts. Wait ${Math.ceil(retryAfterSeconds / 60)} minute(s) or use Mobile + OTP.`,
        retryAfterSeconds,
      };
    }

    if (!verifyPasswordScrypt(input.password, account.passwordHash)) {
      account.failedPasswordAttempts = (account.failedPasswordAttempts || 0) + 1;
      if (account.failedPasswordAttempts >= MAX_PASSWORD_FAILURES) {
        account.passwordCooldownUntil = now + PASSWORD_COOLDOWN_MS;
        account.failedPasswordAttempts = 0;
      }
      account.updatedAt = new Date(now).toISOString();
      return genericInvalid;
    }

    account.failedPasswordAttempts = 0;
    account.passwordCooldownUntil = null;
    account.lastLoginAt = new Date(now).toISOString();
    account.updatedAt = account.lastLoginAt;

    const { sessionToken, expiresAt } = createRotatedSession(
      store,
      account,
      input.previousSid
    );

    return {
      ok: true as const,
      customer: toPublicProfile(account),
      sessionToken,
      expiresAt,
    };
  });
}

export async function resetCustomerPasswordWithVerifiedPhone(input: {
  phone10: string;
  newPassword: string;
}): Promise<
  | { ok: true; customer: PublicCustomerProfile; sessionToken: string; expiresAt: number }
  | { ok: false; status: number; code: string; message: string }
> {
  const pwErr = validatePasswordStrength(input.newPassword, [input.phone10, 'looktop']);
  if (pwErr) {
    return { ok: false, status: 400, code: 'WEAK_PASSWORD', message: pwErr };
  }

  return await withCustomerAuthLock((store) => {
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    let account = store.accounts.find((a) => a.phone === input.phone10);

    if (!account) {
      account = {
        id: `cust_${crypto.randomBytes(8).toString('hex')}`,
        phone: input.phone10,
        phoneVerified: true,
        email: null,
        name: `Customer ••${input.phone10.slice(-4)}`,
        passwordHash: hashPasswordScrypt(input.newPassword),
        failedPasswordAttempts: 0,
        passwordCooldownUntil: null,
        createdAt: nowIso,
        updatedAt: nowIso,
        lastLoginAt: nowIso,
      };
      store.accounts.unshift(account);
    } else {
      account.phoneVerified = true;
      account.passwordHash = hashPasswordScrypt(input.newPassword);
      account.failedPasswordAttempts = 0;
      account.passwordCooldownUntil = null;
      account.updatedAt = nowIso;
      account.lastLoginAt = nowIso;
    }

    // Revoke ALL existing sessions on password reset
    for (const s of store.sessions) {
      if (s.customerId === account.id && !s.revokedAt) {
        s.revokedAt = now;
      }
    }

    const { sessionToken, expiresAt } = createRotatedSession(store, account, null);
    return {
      ok: true as const,
      customer: toPublicProfile(account),
      sessionToken,
      expiresAt,
    };
  });
}

export async function resolveCustomerFromSessionToken(
  token: string | undefined
): Promise<{ sessionId: string; customer: PublicCustomerProfile } | null> {
  const verified = verifyCustomerSessionSid(token);
  if (!verified) return null;

  return await withCustomerAuthLock((store) => {
    const now = Date.now();
    const session = store.sessions.find((s) => s.id === verified.sid);
    if (!session || session.revokedAt !== null || session.expiresAt <= now) {
      return null;
    }
    const account = store.accounts.find((a) => a.id === session.customerId);
    if (!account) {
      session.revokedAt = now;
      return null;
    }
    session.lastActiveAt = now;
    return {
      sessionId: session.id,
      customer: toPublicProfile(account),
    };
  });
}

export async function revokeCustomerSessionToken(token: string | undefined): Promise<void> {
  const verified = verifyCustomerSessionSid(token);
  if (!verified) return;

  await withCustomerAuthLock((store) => {
    const session = store.sessions.find((s) => s.id === verified.sid);
    if (session && session.revokedAt === null) {
      session.revokedAt = Date.now();
    }
  });
}
