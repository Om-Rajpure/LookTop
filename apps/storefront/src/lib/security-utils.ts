import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export interface ParsedIndianMobile {
  ok: true;
  mobile10: string;
  e164: string;
  masked: string;
}

export interface InvalidIndianMobile {
  ok: false;
  code: string;
  message: string;
}

const COMMON_WEAK_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  'password@123',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'welcome123',
  'admin123',
  'admin1234',
  'admin@123',
  'looktop123',
  'looktop@123',
  'india1234',
  'changeme123',
  'letmein123',
  'abc12345',
]);

/**
 * Validates and normalizes an Indian mobile number into canonical 10-digit form (^[6-9][0-9]{9}$).
 * Accepts 10 digits or optional +91 / 91 prefix with optional spaces/hyphens.
 * Rejects letters, invalid prefixes (0-5), wrong country codes, and incomplete/overlong inputs.
 */
export function parseCanonicalIndianMobile(
  raw: string | null | undefined
): ParsedIndianMobile | InvalidIndianMobile {
  if (typeof raw !== 'string') {
    return {
      ok: false,
      code: 'MOBILE_REQUIRED',
      message: 'Please enter a valid 10-digit Indian mobile number.',
    };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      code: 'MOBILE_REQUIRED',
      message: 'Please enter a valid 10-digit Indian mobile number.',
    };
  }

  if (/[a-zA-Z]/.test(trimmed)) {
    return {
      ok: false,
      code: 'INVALID_MOBILE_CHARS',
      message: 'Mobile number must contain digits only (optional +91 prefix).',
    };
  }

  if (/[^0-9+\s-]/.test(trimmed)) {
    return {
      ok: false,
      code: 'INVALID_MOBILE_CHARS',
      message: 'Mobile number contains unsupported characters.',
    };
  }

  const compact = trimmed.replace(/[\s-]/g, '');
  if ((compact.match(/\+/g)?.length ?? 0) > 1 || (compact.includes('+') && !compact.startsWith('+'))) {
    return {
      ok: false,
      code: 'MALFORMED_COUNTRY_CODE',
      message: 'Use +91 followed by your 10-digit Indian mobile number.',
    };
  }

  let national10: string;
  if (compact.startsWith('+')) {
    if (!compact.startsWith('+91')) {
      return {
        ok: false,
        code: 'UNSUPPORTED_COUNTRY_CODE',
        message: 'Only Indian mobile numbers (+91) are supported.',
      };
    }
    national10 = compact.slice(3);
  } else if (compact.length === 12 && compact.startsWith('91')) {
    national10 = compact.slice(2);
  } else if (compact.length === 10) {
    national10 = compact;
  } else if (compact.length > 10 && compact.startsWith('91')) {
    return {
      ok: false,
      code: 'INVALID_MOBILE_LENGTH',
      message: 'Enter +91 followed by exactly 10 digits.',
    };
  } else if (compact.length > 10) {
    return {
      ok: false,
      code: 'UNSUPPORTED_COUNTRY_CODE',
      message: 'Only 10-digit Indian mobile numbers or +91 numbers are accepted.',
    };
  } else {
    return {
      ok: false,
      code: 'INVALID_MOBILE_LENGTH',
      message: 'Please enter a complete 10-digit Indian mobile number.',
    };
  }

  if (!/^[6-9][0-9]{9}$/.test(national10)) {
    return {
      ok: false,
      code: 'INVALID_MOBILE_PREFIX',
      message: 'Indian mobile numbers must be 10 digits starting with 6, 7, 8, or 9.',
    };
  }

  return {
    ok: true,
    mobile10: national10,
    e164: `+91${national10}`,
    masked: `••••••${national10.slice(-4)}`,
  };
}

export function normalizeStrictIndianPhone(raw: string | null | undefined): string {
  const parsed = parseCanonicalIndianMobile(raw);
  return parsed.ok ? parsed.mobile10 : '';
}

export function validatePasswordStrength(
  password: string,
  disallowedSubstrings: string[] = []
): string | null {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (password.length > 128) {
    return 'Password must not exceed 128 characters.';
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include uppercase, lowercase, and numeric characters.';
  }
  const lower = password.toLowerCase();
  if (COMMON_WEAK_PASSWORDS.has(lower)) {
    return 'This password is too common. Choose a stronger password.';
  }
  if (/^(.)\1+$/.test(password)) {
    return 'Password cannot consist of a single repeated character.';
  }
  for (const sub of disallowedSubstrings) {
    const clean = sub.trim().toLowerCase();
    if (clean.length >= 4 && lower.includes(clean)) {
      return 'Password cannot contain your mobile number or brand name.';
    }
  }
  return null;
}

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto
    .scryptSync(password, salt, 64, {
      N: 16384,
      r: 8,
      p: 1,
      maxmem: 32 * 1024 * 1024,
    })
    .toString('hex');
  return `scrypt_n16384:${salt}:${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [scheme, saltHex, hashHex] = parts;
  if (!saltHex || !hashHex) return false;

  try {
    const expected = Buffer.from(hashHex, 'hex');
    const derived =
      scheme === 'scrypt_n16384'
        ? crypto.scryptSync(password, saltHex, 64, {
            N: 16384,
            r: 8,
            p: 1,
            maxmem: 32 * 1024 * 1024,
          })
        : scheme === 'scrypt'
        ? crypto.scryptSync(password, saltHex, 64)
        : null;
    if (!derived || derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

const globalForSecrets = globalThis as typeof globalThis & {
  __looktopRuntimeSecrets?: Record<string, string>;
};

const INSECURE_PLACEHOLDER_PATTERNS = [
  'change_in_prod',
  'supersecret_looktop',
  'placeholder',
  'replace_with',
];

export function getRuntimeSecret(envVars: string[], scopeKey: string): string {
  for (const name of envVars) {
    const val = process.env[name]?.trim();
    if (!val) continue;
    const lower = val.toLowerCase();
    const isPlaceholder = INSECURE_PLACEHOLDER_PATTERNS.some((p) => lower.includes(p));
    if (process.env.NODE_ENV === 'production' && (isPlaceholder || val.length < 24)) {
      throw new Error(
        `Security configuration error: ${name} must be a strong non-placeholder secret (>=24 chars) in production.`
      );
    }
    if (!isPlaceholder && val.length >= 16) {
      return val;
    }
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      `Security configuration error: one of [${envVars.join(', ')}] must be configured in production.`
    );
  }

  if (!globalForSecrets.__looktopRuntimeSecrets) {
    globalForSecrets.__looktopRuntimeSecrets = {};
  }
  if (!globalForSecrets.__looktopRuntimeSecrets[scopeKey]) {
    globalForSecrets.__looktopRuntimeSecrets[scopeKey] = crypto
      .randomBytes(32)
      .toString('hex');
  }
  return globalForSecrets.__looktopRuntimeSecrets[scopeKey];
}

export function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get('x-forwarded-proto');
  if (proto) {
    return proto.split(',')[0]?.trim().toLowerCase() === 'https';
  }
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return process.env.NODE_ENV === 'production';
  }
}

export function extractClientIp(request: Request): string {
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp && /^[0-9a-fA-F:.]+$/.test(realIp)) {
    return realIp;
  }
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first && /^[0-9a-fA-F:.]+$/.test(first)) {
      return first;
    }
  }
  return '127.0.0.1';
}

export function validateSameOriginMutation(request: Request): {
  valid: boolean;
  code: string;
  message: string;
} {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return {
          valid: false,
          code: 'CSRF_ORIGIN_MISMATCH',
          message: 'Cross-origin mutation blocked.',
        };
      }
    } catch {
      return {
        valid: false,
        code: 'CSRF_ORIGIN_INVALID',
        message: 'Invalid request origin.',
      };
    }
  }
  return { valid: true, code: '', message: '' };
}

export function parseCookieValue(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

/**
 * Resolves a durable file path. When LOOKTOP_DATA_DIR is set, ensures the directory
 * exists and non-destructively migrates any prior os.tmpdir() store file if present.
 */
export function resolveConfiguredDataPath(filename: string, defaultTmpPath: string): string {
  const configuredDir = process.env.LOOKTOP_DATA_DIR?.trim();
  if (!configuredDir) {
    return defaultTmpPath;
  }
  try {
    fs.mkdirSync(configuredDir, { recursive: true });
    const targetPath = path.join(/* webpackIgnore: true */ configuredDir, filename);
    if (!fs.existsSync(targetPath) && fs.existsSync(defaultTmpPath)) {
      fs.copyFileSync(defaultTmpPath, targetPath);
    }
    return targetPath;
  } catch {
    return defaultTmpPath;
  }
}

export async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  const tmpFile = `${filePath}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fsp.writeFile(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  await fsp.rename(tmpFile, filePath);
}
