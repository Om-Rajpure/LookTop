import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { cookies } from 'next/headers';
import {
  ADMIN_ROLES,
  roleHasAnyPermission,
  roleHasPermission,
  type AdminPermission,
  type AdminRole,
} from '@/lib/admin-rbac';

export const ADMIN_SESSION_COOKIE = 'looktop_admin_session';
export const ADMIN_CSRF_COOKIE = 'looktop_admin_csrf';

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours max lifetime
const IDLE_TIMEOUT_MS = 2 * 60 * 60 * 1000; // 2 hours idle expiry
const STEP_UP_WINDOW_MS = 15 * 60 * 1000; // 15 minutes sensitive-op elevation
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes login throttle window
const RATE_LIMIT_MAX_FAILURES = 5;

const ADMIN_STORE_FILE = path.join(os.tmpdir(), 'looktop-admin-auth-store.json');

// Runtime fallback secret only when server env does not supply LOOKTOP_ADMIN_SESSION_SECRET.
// Stored on globalThis so Next.js route workers in the same Node process share the key.
const globalWithAdminSecret = globalThis as typeof globalThis & {
  __looktopAdminRuntimeSecret?: string;
};

function getSessionSigningSecret(): string {
  const envSecret =
    process.env.LOOKTOP_ADMIN_SESSION_SECRET?.trim() ||
    process.env.JWT_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (!globalWithAdminSecret.__looktopAdminRuntimeSecret) {
    globalWithAdminSecret.__looktopAdminRuntimeSecret = crypto
      .randomBytes(32)
      .toString('hex');
  }
  return globalWithAdminSecret.__looktopAdminRuntimeSecret;
}

export function getInitialAdminEmail(): string {
  return (
    process.env.LOOKTOP_ADMIN_EMAIL?.trim().toLowerCase() || 'om@looktop.in'
  );
}

export interface StaffAccountRecord {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string | null;
  assignedRoles: AdminRole[];
  defaultRole: AdminRole;
  isOwnerAllowlisted: boolean;
  mfaEnabled: boolean;
  isActive: boolean;
  passwordUpdatedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicStaffAccount {
  id: string;
  email: string;
  fullName: string;
  assignedRoles: AdminRole[];
  defaultRole: AdminRole;
  isOwnerAllowlisted: boolean;
  mfaEnabled: boolean;
  isActive: boolean;
  hasPasswordConfigured: boolean;
  passwordUpdatedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminSessionRecord {
  id: string;
  staffId: string;
  activeRole: AdminRole;
  csrfToken: string;
  ipAddress: string;
  userAgentHash: string;
  lastStepUpAt: number | null;
  revokedAt: number | null;
  lastActiveAt: number;
  expiresAt: number;
  createdAt: number;
}

export interface LoginAttemptRecord {
  email: string;
  ipAddress: string;
  succeeded: boolean;
  reason: string | null;
  attemptedAt: number;
}

export interface AdminAuditRecord {
  id: string;
  actorStaffId: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string | null;
  previousValue: Record<string, unknown> | null;
  updatedValue: Record<string, unknown> | null;
  ipAddress: string;
  occurredAt: string;
}

interface AdminAuthStoreData {
  staffAccounts: StaffAccountRecord[];
  sessions: AdminSessionRecord[];
  loginAttempts: LoginAttemptRecord[];
  auditLogs: AdminAuditRecord[];
}

export interface AuthenticatedAdminContext {
  sessionId: string;
  staffId: string;
  email: string;
  fullName: string;
  assignedRoles: AdminRole[];
  activeRole: AdminRole;
  isOwnerAllowlisted: boolean;
  mfaEnabled: boolean;
  csrfToken: string;
  stepUpActive: boolean;
  stepUpExpiresAt: number | null;
  sessionExpiresAt: number;
}

export function hashAdminPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyAdminPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, saltHex, hashHex] = parts;
  if (!saltHex || !hashHex) return false;
  try {
    const derived = crypto.scryptSync(password, saltHex, 64);
    const expected = Buffer.from(hashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function validateStrongPassword(password: string): string | null {
  if (typeof password !== 'string' || password.length < 10) {
    return 'Password must be at least 10 characters long.';
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include uppercase, lowercase, and numeric characters.';
  }
  return null;
}

function getConfiguredEnvOwnerHash(): string | null {
  const rawHash = process.env.LOOKTOP_ADMIN_PASSWORD_HASH?.trim();
  if (rawHash && rawHash.startsWith('scrypt:')) {
    return rawHash;
  }
  const rawPlain = process.env.LOOKTOP_ADMIN_PASSWORD?.trim();
  if (rawPlain && rawPlain.length > 0) {
    return hashAdminPassword(rawPlain);
  }
  return null;
}

function createInitialStore(): AdminAuthStoreData {
  const ownerEmail = getInitialAdminEmail();
  const nowIso = new Date().toISOString();
  return {
    staffAccounts: [
      {
        id: 'usr_owner_om',
        email: ownerEmail,
        fullName: 'Om Rajpure',
        passwordHash: null, // Verified dynamically against stored passwordHash or server env hash
        assignedRoles: ['ADMIN', 'OPERATIONS', 'SUPPORT', 'INVENTORY_MANAGER', 'DELIVERY_MANAGER'],
        defaultRole: 'ADMIN',
        isOwnerAllowlisted: true,
        mfaEnabled: false,
        isActive: true,
        passwordUpdatedAt: null,
        lastLoginAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'usr_ops_vikram',
        email: 'ops@looktop.in',
        fullName: 'Vikram Verma',
        passwordHash: null,
        assignedRoles: ['OPERATIONS'],
        defaultRole: 'OPERATIONS',
        isOwnerAllowlisted: false,
        mfaEnabled: false,
        isActive: true,
        passwordUpdatedAt: null,
        lastLoginAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'usr_support_aarav',
        email: 'support@looktop.in',
        fullName: 'Aarav Sharma',
        passwordHash: null,
        assignedRoles: ['SUPPORT'],
        defaultRole: 'SUPPORT',
        isOwnerAllowlisted: false,
        mfaEnabled: false,
        isActive: true,
        passwordUpdatedAt: null,
        lastLoginAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'usr_inventory_priya',
        email: 'inventory@looktop.in',
        fullName: 'Priya Nair',
        passwordHash: null,
        assignedRoles: ['INVENTORY_MANAGER'],
        defaultRole: 'INVENTORY_MANAGER',
        isOwnerAllowlisted: false,
        mfaEnabled: false,
        isActive: true,
        passwordUpdatedAt: null,
        lastLoginAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'usr_delivery_kabir',
        email: 'delivery@looktop.in',
        fullName: 'Kabir Deshmukh',
        passwordHash: null,
        assignedRoles: ['DELIVERY_MANAGER'],
        defaultRole: 'DELIVERY_MANAGER',
        isOwnerAllowlisted: false,
        mfaEnabled: false,
        isActive: true,
        passwordUpdatedAt: null,
        lastLoginAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
    sessions: [],
    loginAttempts: [],
    auditLogs: [],
  };
}

let adminStoreQueue: Promise<unknown> = Promise.resolve();

async function withAdminStoreLock<T>(
  fn: (store: AdminAuthStoreData) => Promise<T> | T
): Promise<T> {
  const next = adminStoreQueue.then(async () => {
    let store: AdminAuthStoreData;
    try {
      const raw = await fs.readFile(ADMIN_STORE_FILE, 'utf8');
      store = JSON.parse(raw) as AdminAuthStoreData;
      if (!Array.isArray(store.staffAccounts)) {
        store = createInitialStore();
      }
      store.sessions = Array.isArray(store.sessions) ? store.sessions : [];
      store.loginAttempts = Array.isArray(store.loginAttempts) ? store.loginAttempts : [];
      store.auditLogs = Array.isArray(store.auditLogs) ? store.auditLogs : [];
    } catch {
      store = createInitialStore();
    }

    // Ensure configured owner allowlist account always exists & retains ADMIN role
    const ownerEmail = getInitialAdminEmail();
    let owner = store.staffAccounts.find(
      (s) => s.email.toLowerCase() === ownerEmail || s.isOwnerAllowlisted
    );
    if (!owner) {
      owner = createInitialStore().staffAccounts[0];
      store.staffAccounts.unshift(owner);
    } else if (owner.email.toLowerCase() !== ownerEmail) {
      owner.email = ownerEmail;
    }

    // Prune expired sessions older than 24h
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    store.sessions = store.sessions.filter((s) => s.expiresAt > cutoff);

    const result = await fn(store);

    const tmpFile = `${ADMIN_STORE_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(store, null, 2), 'utf8');
    await fs.rename(tmpFile, ADMIN_STORE_FILE);
    return result;
  });

  adminStoreQueue = next.catch(() => undefined);
  return next;
}

function appendAudit(
  store: AdminAuthStoreData,
  entry: Omit<AdminAuditRecord, 'id' | 'occurredAt'>
) {
  store.auditLogs.unshift({
    ...entry,
    id: crypto.randomUUID(),
    occurredAt: new Date().toISOString(),
  });
  if (store.auditLogs.length > 1000) {
    store.auditLogs = store.auditLogs.slice(0, 1000);
  }
}

export async function recordAdminAuditEvent(
  entry: Omit<AdminAuditRecord, 'id' | 'occurredAt'>
): Promise<void> {
  await withAdminStoreLock((store) => {
    appendAudit(store, entry);
  });
}

function signSessionToken(sid: string, exp: number): string {
  const payload = Buffer.from(JSON.stringify({ sid, exp }), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSigningSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySignedToken(token: string | undefined): { sid: string; exp: number } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSigningSecret())
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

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

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return request.headers.get('x-real-ip')?.trim() || '127.0.0.1';
}

function hashUserAgent(request: Request): string {
  const ua = request.headers.get('user-agent') || 'unknown';
  return crypto.createHash('sha256').update(ua).digest('hex').slice(0, 24);
}

export function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0]?.trim() === 'https';
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

function parseCookieValue(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return undefined;
}

function resolveAccountPasswordHash(staff: StaffAccountRecord): string | null {
  if (staff.passwordHash) {
    return staff.passwordHash;
  }
  if (staff.isOwnerAllowlisted || staff.email.toLowerCase() === getInitialAdminEmail()) {
    return getConfiguredEnvOwnerHash();
  }
  return null;
}

export async function authenticateAdminLogin(input: {
  email: string;
  password: string;
  request: Request;
}): Promise<
  | {
      ok: true;
      sessionToken: string;
      csrfToken: string;
      expiresAt: number;
      context: AuthenticatedAdminContext;
    }
  | {
      ok: false;
      status: number;
      code: string;
      message: string;
      retryAfterSeconds?: number;
    }
> {
  const emailNorm = input.email.trim().toLowerCase();
  const ipAddress = extractClientIp(input.request);

  if (!emailNorm || !input.password) {
    return {
      ok: false,
      status: 400,
      code: 'CREDENTIALS_REQUIRED',
      message: 'Email and password are required.',
    };
  }

  return await withAdminStoreLock((store) => {
    const now = Date.now();
    const windowStart = now - RATE_LIMIT_WINDOW_MS;
    store.loginAttempts = store.loginAttempts.filter((a) => a.attemptedAt > windowStart);

    const recentFailures = store.loginAttempts.filter(
      (a) =>
        !a.succeeded &&
        a.attemptedAt > windowStart &&
        (a.email === emailNorm || a.ipAddress === ipAddress)
    );

    if (recentFailures.length >= RATE_LIMIT_MAX_FAILURES) {
      const oldestRecent = recentFailures[0]?.attemptedAt ?? now;
      const retryAfterSeconds = Math.max(
        60,
        Math.ceil((oldestRecent + RATE_LIMIT_WINDOW_MS - now) / 1000)
      );
      appendAudit(store, {
        actorStaffId: 'anonymous',
        actorEmail: emailNorm,
        actorRole: 'UNAUTHENTICATED',
        action: 'LOGIN_RATE_LIMITED',
        targetType: 'AUTH_SESSION',
        targetId: emailNorm,
        previousValue: null,
        updatedValue: { recentFailures: recentFailures.length, retryAfterSeconds },
        ipAddress,
      });
      return {
        ok: false,
        status: 429,
        code: 'TOO_MANY_ATTEMPTS',
        message: 'Too many failed sign-in attempts. Please wait before trying again.',
        retryAfterSeconds,
      };
    }

    const staff = store.staffAccounts.find(
      (s) => s.email.toLowerCase() === emailNorm && s.isActive
    );

    if (!staff) {
      store.loginAttempts.push({
        email: emailNorm,
        ipAddress,
        succeeded: false,
        reason: 'ACCOUNT_NOT_FOUND_OR_INACTIVE',
        attemptedAt: now,
      });
      appendAudit(store, {
        actorStaffId: 'anonymous',
        actorEmail: emailNorm,
        actorRole: 'UNAUTHENTICATED',
        action: 'LOGIN_FAILED',
        targetType: 'AUTH_SESSION',
        targetId: emailNorm,
        previousValue: null,
        updatedValue: { reason: 'UNKNOWN_OR_INACTIVE_ACCOUNT' },
        ipAddress,
      });
      return {
        ok: false,
        status: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid administrator credentials.',
      };
    }

    const activeHash = resolveAccountPasswordHash(staff);
    if (!activeHash) {
      return {
        ok: false,
        status: 503,
        code: 'ADMIN_CREDENTIALS_NOT_CONFIGURED',
        message:
          'Server credentials are not configured for this account. Configure LOOKTOP_ADMIN_PASSWORD_HASH or reset via Staff Management.',
      };
    }

    const passwordValid = verifyAdminPassword(input.password, activeHash);
    if (!passwordValid) {
      store.loginAttempts.push({
        email: emailNorm,
        ipAddress,
        succeeded: false,
        reason: 'INVALID_PASSWORD',
        attemptedAt: now,
      });
      appendAudit(store, {
        actorStaffId: staff.id,
        actorEmail: staff.email,
        actorRole: staff.defaultRole,
        action: 'LOGIN_FAILED',
        targetType: 'AUTH_SESSION',
        targetId: staff.id,
        previousValue: null,
        updatedValue: { reason: 'INVALID_PASSWORD' },
        ipAddress,
      });
      return {
        ok: false,
        status: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid administrator credentials.',
      };
    }

    // Clear failed attempts for this user on success
    store.loginAttempts = store.loginAttempts.filter(
      (a) => !(a.email === emailNorm && !a.succeeded)
    );

    const activeRole = staff.assignedRoles.includes(staff.defaultRole)
      ? staff.defaultRole
      : staff.assignedRoles[0] ?? 'SUPPORT';

    const sid = crypto.randomUUID();
    const csrfToken = crypto.randomBytes(24).toString('base64url');
    const expiresAt = now + SESSION_TTL_MS;
    const session: AdminSessionRecord = {
      id: sid,
      staffId: staff.id,
      activeRole,
      csrfToken,
      ipAddress,
      userAgentHash: hashUserAgent(input.request),
      lastStepUpAt: now, // Fresh password verification counts as initial step-up window
      revokedAt: null,
      lastActiveAt: now,
      expiresAt,
      createdAt: now,
    };
    store.sessions.unshift(session);

    staff.lastLoginAt = new Date(now).toISOString();
    staff.updatedAt = staff.lastLoginAt;

    appendAudit(store, {
      actorStaffId: staff.id,
      actorEmail: staff.email,
      actorRole: activeRole,
      action: 'LOGIN_SUCCESS',
      targetType: 'AUTH_SESSION',
      targetId: sid,
      previousValue: null,
      updatedValue: { activeRole, assignedRoles: staff.assignedRoles },
      ipAddress,
    });

    const context: AuthenticatedAdminContext = {
      sessionId: sid,
      staffId: staff.id,
      email: staff.email,
      fullName: staff.fullName,
      assignedRoles: staff.assignedRoles,
      activeRole,
      isOwnerAllowlisted: staff.isOwnerAllowlisted,
      mfaEnabled: staff.mfaEnabled,
      csrfToken,
      stepUpActive: true,
      stepUpExpiresAt: now + STEP_UP_WINDOW_MS,
      sessionExpiresAt: expiresAt,
    };

    return {
      ok: true,
      sessionToken: signSessionToken(sid, expiresAt),
      csrfToken,
      expiresAt,
      context,
    };
  });
}

async function resolveContextFromToken(
  token: string | undefined,
  touchActivity: boolean
): Promise<AuthenticatedAdminContext | null> {
  const verified = verifySignedToken(token);
  if (!verified) return null;

  return await withAdminStoreLock((store) => {
    const now = Date.now();
    const session = store.sessions.find((s) => s.id === verified.sid);
    if (!session || session.revokedAt !== null) return null;
    if (now > session.expiresAt || now - session.lastActiveAt > IDLE_TIMEOUT_MS) {
      session.revokedAt = now;
      return null;
    }

    const staff = store.staffAccounts.find(
      (u) => u.id === session.staffId && u.isActive
    );
    if (!staff) {
      session.revokedAt = now;
      return null;
    }

    if (!staff.assignedRoles.includes(session.activeRole)) {
      session.activeRole = staff.assignedRoles[0] ?? 'SUPPORT';
    }

    if (touchActivity) {
      session.lastActiveAt = now;
    }

    const stepUpActive =
      typeof session.lastStepUpAt === 'number' &&
      now - session.lastStepUpAt <= STEP_UP_WINDOW_MS;

    return {
      sessionId: session.id,
      staffId: staff.id,
      email: staff.email,
      fullName: staff.fullName,
      assignedRoles: staff.assignedRoles,
      activeRole: session.activeRole,
      isOwnerAllowlisted: staff.isOwnerAllowlisted,
      mfaEnabled: staff.mfaEnabled,
      csrfToken: session.csrfToken,
      stepUpActive,
      stepUpExpiresAt: stepUpActive && session.lastStepUpAt
        ? session.lastStepUpAt + STEP_UP_WINDOW_MS
        : null,
      sessionExpiresAt: session.expiresAt,
    };
  });
}

export async function getAuthenticatedAdminSession(): Promise<AuthenticatedAdminContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return resolveContextFromToken(token, false);
}

function validateMutationOriginAndCsrf(
  request: Request,
  expectedCsrfToken: string
): { valid: boolean; code: string; message: string } {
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

  const headerCsrf = request.headers.get('x-looktop-csrf')?.trim();
  const cookieCsrf = parseCookieValue(request.headers.get('cookie'), ADMIN_CSRF_COOKIE);
  if (
    !headerCsrf ||
    !cookieCsrf ||
    headerCsrf !== expectedCsrfToken ||
    cookieCsrf !== expectedCsrfToken
  ) {
    return {
      valid: false,
      code: 'CSRF_TOKEN_INVALID',
      message: 'Missing or invalid CSRF security token. Refresh the page and retry.',
    };
  }

  return { valid: true, code: '', message: '' };
}

export async function authorizeAdminRequest(
  request: Request,
  options?: {
    requiredPermission?: AdminPermission;
    anyPermissions?: AdminPermission[];
    allowedRoles?: AdminRole[];
    requireCsrf?: boolean;
    requireStepUp?: boolean;
    confirmPassword?: string;
  }
): Promise<
  | {
      authorized: true;
      context: AuthenticatedAdminContext;
    }
  | {
      authorized: false;
      status: number;
      code: string;
      message: string;
    }
> {
  const cookieToken = parseCookieValue(
    request.headers.get('cookie'),
    ADMIN_SESSION_COOKIE
  );
  const context = await resolveContextFromToken(cookieToken, true);

  if (!context) {
    return {
      authorized: false,
      status: 401,
      code: 'ADMIN_AUTH_REQUIRED',
      message: 'Authentication required. Please sign in to the LookTop Admin Panel.',
    };
  }

  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(
    request.method.toUpperCase()
  );
  const enforceCsrf = options?.requireCsrf ?? isMutation;
  if (enforceCsrf) {
    const csrfCheck = validateMutationOriginAndCsrf(request, context.csrfToken);
    if (!csrfCheck.valid) {
      return {
        authorized: false,
        status: 403,
        code: csrfCheck.code,
        message: csrfCheck.message,
      };
    }
  }

  if (options?.allowedRoles && !options.allowedRoles.includes(context.activeRole)) {
    return {
      authorized: false,
      status: 403,
      code: 'INSUFFICIENT_ROLE_PERMISSIONS',
      message: `Action requires ${options.allowedRoles.join(' or ')} role; active role is ${context.activeRole}.`,
    };
  }

  if (
    options?.requiredPermission &&
    !roleHasPermission(context.activeRole, options.requiredPermission)
  ) {
    return {
      authorized: false,
      status: 403,
      code: 'PERMISSION_DENIED',
      message: `Active role ${context.activeRole} lacks required permission (${options.requiredPermission}).`,
    };
  }

  if (
    options?.anyPermissions &&
    !roleHasAnyPermission(context.activeRole, options.anyPermissions)
  ) {
    return {
      authorized: false,
      status: 403,
      code: 'PERMISSION_DENIED',
      message: `Active role ${context.activeRole} lacks required permissions for this operation.`,
    };
  }

  if (options?.requireStepUp && !context.stepUpActive) {
    if (options.confirmPassword) {
      const stepUpRes = await verifySessionStepUp({
        sessionId: context.sessionId,
        password: options.confirmPassword,
        ipAddress: extractClientIp(request),
      });
      if (!stepUpRes.ok) {
        return {
          authorized: false,
          status: 403,
          code: 'STEP_UP_INVALID',
          message: stepUpRes.message,
        };
      }
      context.stepUpActive = true;
      context.stepUpExpiresAt = stepUpRes.stepUpExpiresAt;
    } else {
      return {
        authorized: false,
        status: 403,
        code: 'STEP_UP_REQUIRED',
        message:
          'Sensitive operation requires recent password verification (step-up auth).',
      };
    }
  }

  return { authorized: true, context };
}

export async function logoutAdminSession(request: Request): Promise<void> {
  const cookieToken = parseCookieValue(
    request.headers.get('cookie'),
    ADMIN_SESSION_COOKIE
  );
  const verified = verifySignedToken(cookieToken);
  if (!verified) return;

  const ipAddress = extractClientIp(request);
  await withAdminStoreLock((store) => {
    const session = store.sessions.find((s) => s.id === verified.sid);
    if (!session) return;
    session.revokedAt = Date.now();
    const staff = store.staffAccounts.find((u) => u.id === session.staffId);
    appendAudit(store, {
      actorStaffId: session.staffId,
      actorEmail: staff?.email ?? 'unknown',
      actorRole: session.activeRole,
      action: 'LOGOUT',
      targetType: 'AUTH_SESSION',
      targetId: session.id,
      previousValue: null,
      updatedValue: { revoked: true },
      ipAddress,
    });
  });
}

export async function switchAdminActiveRole(input: {
  sessionId: string;
  targetRole: AdminRole;
  ipAddress: string;
}): Promise<
  | { ok: true; activeRole: AdminRole }
  | { ok: false; status: number; code: string; message: string }
> {
  if (!ADMIN_ROLES.includes(input.targetRole)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_ROLE',
      message: 'Unsupported staff role requested.',
    };
  }

  return await withAdminStoreLock((store) => {
    const session = store.sessions.find((s) => s.id === input.sessionId && !s.revokedAt);
    if (!session) {
      return {
        ok: false,
        status: 401,
        code: 'SESSION_EXPIRED',
        message: 'Session invalid or expired.',
      };
    }

    const staff = store.staffAccounts.find((u) => u.id === session.staffId && u.isActive);
    if (!staff) {
      return {
        ok: false,
        status: 401,
        code: 'UNKNOWN_STAFF',
        message: 'Staff account not active.',
      };
    }

    if (!staff.assignedRoles.includes(input.targetRole)) {
      appendAudit(store, {
        actorStaffId: staff.id,
        actorEmail: staff.email,
        actorRole: session.activeRole,
        action: 'ROLE_SWITCH_DENIED',
        targetType: 'AUTH_SESSION',
        targetId: session.id,
        previousValue: { activeRole: session.activeRole },
        updatedValue: { attemptedRole: input.targetRole },
        ipAddress: input.ipAddress,
      });
      return {
        ok: false,
        status: 403,
        code: 'ROLE_NOT_ASSIGNED',
        message: `Role ${input.targetRole} is not assigned to ${staff.email}.`,
      };
    }

    const prevRole = session.activeRole;
    session.activeRole = input.targetRole;
    staff.defaultRole = input.targetRole;
    staff.updatedAt = new Date().toISOString();

    appendAudit(store, {
      actorStaffId: staff.id,
      actorEmail: staff.email,
      actorRole: input.targetRole,
      action: 'ROLE_SWITCH',
      targetType: 'AUTH_SESSION',
      targetId: session.id,
      previousValue: { activeRole: prevRole },
      updatedValue: { activeRole: input.targetRole },
      ipAddress: input.ipAddress,
    });

    return { ok: true, activeRole: input.targetRole };
  });
}

export async function verifySessionStepUp(input: {
  sessionId: string;
  password: string;
  ipAddress: string;
}): Promise<
  | { ok: true; stepUpExpiresAt: number }
  | { ok: false; status: number; message: string }
> {
  return await withAdminStoreLock((store) => {
    const now = Date.now();
    const session = store.sessions.find((s) => s.id === input.sessionId && !s.revokedAt);
    if (!session) {
      return { ok: false, status: 401, message: 'Active session required.' };
    }
    const staff = store.staffAccounts.find((u) => u.id === session.staffId && u.isActive);
    if (!staff) {
      return { ok: false, status: 401, message: 'Staff account inactive.' };
    }
    const activeHash = resolveAccountPasswordHash(staff);
    if (!activeHash || !verifyAdminPassword(input.password, activeHash)) {
      appendAudit(store, {
        actorStaffId: staff.id,
        actorEmail: staff.email,
        actorRole: session.activeRole,
        action: 'STEP_UP_FAILED',
        targetType: 'AUTH_SESSION',
        targetId: session.id,
        previousValue: null,
        updatedValue: null,
        ipAddress: input.ipAddress,
      });
      return {
        ok: false,
        status: 403,
        message: 'Current password verification failed.',
      };
    }

    session.lastStepUpAt = now;
    appendAudit(store, {
      actorStaffId: staff.id,
      actorEmail: staff.email,
      actorRole: session.activeRole,
      action: 'STEP_UP_VERIFIED',
      targetType: 'AUTH_SESSION',
      targetId: session.id,
      previousValue: null,
      updatedValue: { validMinutes: 15 },
      ipAddress: input.ipAddress,
    });
    return { ok: true, stepUpExpiresAt: now + STEP_UP_WINDOW_MS };
  });
}

export async function changeAdminPassword(input: {
  context: AuthenticatedAdminContext;
  currentPassword: string;
  newPassword: string;
  ipAddress: string;
}): Promise<
  | { ok: true; newSessionToken: string; expiresAt: number }
  | { ok: false; status: number; code: string; message: string }
> {
  const policyError = validateStrongPassword(input.newPassword);
  if (policyError) {
    return {
      ok: false,
      status: 400,
      code: 'WEAK_PASSWORD',
      message: policyError,
    };
  }

  return await withAdminStoreLock((store) => {
    const now = Date.now();
    const staff = store.staffAccounts.find(
      (u) => u.id === input.context.staffId && u.isActive
    );
    if (!staff) {
      return {
        ok: false,
        status: 401,
        code: 'UNKNOWN_STAFF',
        message: 'Account not found.',
      };
    }

    const activeHash = resolveAccountPasswordHash(staff);
    if (!activeHash || !verifyAdminPassword(input.currentPassword, activeHash)) {
      return {
        ok: false,
        status: 403,
        code: 'INVALID_CURRENT_PASSWORD',
        message: 'Current password is incorrect.',
      };
    }

    staff.passwordHash = hashAdminPassword(input.newPassword);
    staff.passwordUpdatedAt = new Date(now).toISOString();
    staff.updatedAt = staff.passwordUpdatedAt;

    // Revoke all other active sessions for this user and extend current session
    let currentSession: AdminSessionRecord | undefined;
    for (const s of store.sessions) {
      if (s.staffId === staff.id && !s.revokedAt) {
        if (s.id === input.context.sessionId) {
          currentSession = s;
          s.lastStepUpAt = now;
        } else {
          s.revokedAt = now;
        }
      }
    }

    const expiresAt = currentSession?.expiresAt ?? now + SESSION_TTL_MS;
    const newSessionToken = signSessionToken(input.context.sessionId, expiresAt);

    appendAudit(store, {
      actorStaffId: staff.id,
      actorEmail: staff.email,
      actorRole: input.context.activeRole,
      action: 'PASSWORD_CHANGED',
      targetType: 'STAFF_ACCOUNT',
      targetId: staff.id,
      previousValue: null,
      updatedValue: { sessionsRotated: true },
      ipAddress: input.ipAddress,
    });

    return { ok: true, newSessionToken, expiresAt };
  });
}

function toPublicStaff(s: StaffAccountRecord): PublicStaffAccount {
  return {
    id: s.id,
    email: s.email,
    fullName: s.fullName,
    assignedRoles: s.assignedRoles,
    defaultRole: s.defaultRole,
    isOwnerAllowlisted: s.isOwnerAllowlisted,
    mfaEnabled: s.mfaEnabled,
    isActive: s.isActive,
    hasPasswordConfigured: Boolean(resolveAccountPasswordHash(s)),
    passwordUpdatedAt: s.passwordUpdatedAt,
    lastLoginAt: s.lastLoginAt,
    createdAt: s.createdAt,
  };
}

export async function listStaffDirectory(): Promise<PublicStaffAccount[]> {
  return await withAdminStoreLock((store) =>
    store.staffAccounts.map(toPublicStaff)
  );
}

export async function createStaffMember(input: {
  actor: AuthenticatedAdminContext;
  email: string;
  fullName: string;
  assignedRoles: AdminRole[];
  initialPassword: string;
  ipAddress: string;
}): Promise<
  | { ok: true; staff: PublicStaffAccount }
  | { ok: false; status: number; code: string; message: string }
> {
  const emailNorm = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@looktop\.in$/i.test(emailNorm) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_EMAIL',
      message: 'Valid staff email address is required.',
    };
  }

  const validRoles = input.assignedRoles.filter((r) => ADMIN_ROLES.includes(r));
  if (validRoles.length === 0) {
    return {
      ok: false,
      status: 400,
      code: 'ROLE_REQUIRED',
      message: 'Select at least one valid role.',
    };
  }

  const pwError = validateStrongPassword(input.initialPassword);
  if (pwError) {
    return { ok: false, status: 400, code: 'WEAK_PASSWORD', message: pwError };
  }

  return await withAdminStoreLock((store) => {
    if (store.staffAccounts.some((s) => s.email.toLowerCase() === emailNorm)) {
      return {
        ok: false,
        status: 409,
        code: 'DUPLICATE_STAFF_EMAIL',
        message: 'A staff account with this email already exists.',
      };
    }

    const nowIso = new Date().toISOString();
    const record: StaffAccountRecord = {
      id: `usr_${crypto.randomBytes(5).toString('hex')}`,
      email: emailNorm,
      fullName: input.fullName.trim() || emailNorm.split('@')[0],
      passwordHash: hashAdminPassword(input.initialPassword),
      assignedRoles: validRoles,
      defaultRole: validRoles[0],
      isOwnerAllowlisted: false,
      mfaEnabled: false,
      isActive: true,
      passwordUpdatedAt: nowIso,
      lastLoginAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    store.staffAccounts.push(record);
    appendAudit(store, {
      actorStaffId: input.actor.staffId,
      actorEmail: input.actor.email,
      actorRole: input.actor.activeRole,
      action: 'STAFF_CREATED',
      targetType: 'STAFF_ACCOUNT',
      targetId: record.id,
      previousValue: null,
      updatedValue: { email: record.email, assignedRoles: record.assignedRoles },
      ipAddress: input.ipAddress,
    });

    return { ok: true, staff: toPublicStaff(record) };
  });
}

export async function updateStaffMemberRoles(input: {
  actor: AuthenticatedAdminContext;
  staffId: string;
  assignedRoles?: AdminRole[];
  isActive?: boolean;
  newPassword?: string;
  ipAddress: string;
}): Promise<
  | { ok: true; staff: PublicStaffAccount }
  | { ok: false; status: number; code: string; message: string }
> {
  if (input.newPassword) {
    const pwError = validateStrongPassword(input.newPassword);
    if (pwError) {
      return { ok: false, status: 400, code: 'WEAK_PASSWORD', message: pwError };
    }
  }

  return await withAdminStoreLock((store) => {
    const staff = store.staffAccounts.find((s) => s.id === input.staffId);
    if (!staff) {
      return {
        ok: false,
        status: 404,
        code: 'STAFF_NOT_FOUND',
        message: 'Staff account not found.',
      };
    }

    const prev = {
      assignedRoles: [...staff.assignedRoles],
      isActive: staff.isActive,
    };

    if (input.assignedRoles) {
      const validRoles = input.assignedRoles.filter((r) => ADMIN_ROLES.includes(r));
      if (validRoles.length === 0) {
        return {
          ok: false,
          status: 400,
          code: 'ROLE_REQUIRED',
          message: 'Account must retain at least one valid role.',
        };
      }
      if (staff.isOwnerAllowlisted && !validRoles.includes('ADMIN')) {
        return {
          ok: false,
          status: 400,
          code: 'OWNER_ADMIN_PROTECTED',
          message: 'Primary business owner account cannot lose the ADMIN role.',
        };
      }
      staff.assignedRoles = validRoles;
      if (!validRoles.includes(staff.defaultRole)) {
        staff.defaultRole = validRoles[0];
      }
    }

    if (typeof input.isActive === 'boolean') {
      if (staff.isOwnerAllowlisted && !input.isActive) {
        return {
          ok: false,
          status: 400,
          code: 'OWNER_ACTIVE_PROTECTED',
          message: 'Primary business owner account cannot be deactivated.',
        };
      }
      staff.isActive = input.isActive;
      if (!input.isActive) {
        const now = Date.now();
        for (const s of store.sessions) {
          if (s.staffId === staff.id && !s.revokedAt) {
            s.revokedAt = now;
          }
        }
      }
    }

    if (input.newPassword) {
      staff.passwordHash = hashAdminPassword(input.newPassword);
      staff.passwordUpdatedAt = new Date().toISOString();
    }

    staff.updatedAt = new Date().toISOString();

    appendAudit(store, {
      actorStaffId: input.actor.staffId,
      actorEmail: input.actor.email,
      actorRole: input.actor.activeRole,
      action: 'STAFF_UPDATED',
      targetType: 'STAFF_ACCOUNT',
      targetId: staff.id,
      previousValue: prev,
      updatedValue: {
        assignedRoles: staff.assignedRoles,
        isActive: staff.isActive,
        passwordReset: Boolean(input.newPassword),
      },
      ipAddress: input.ipAddress,
    });

    return { ok: true, staff: toPublicStaff(staff) };
  });
}

export async function listAdminAuditLogs(limit = 150): Promise<AdminAuditRecord[]> {
  return await withAdminStoreLock((store) => store.auditLogs.slice(0, limit));
}
