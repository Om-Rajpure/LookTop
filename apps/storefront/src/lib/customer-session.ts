import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export interface CustomerSession {
  customerId: string;
  email: string;
  name: string;
  verifiedPhone?: string | null;
  exp: number;
}

export const CUSTOMER_SESSION_COOKIE = 'looktop_customer_session';

const SESSION_SECRET =
  process.env.CUSTOMER_SESSION_SECRET ||
  process.env.JWT_SECRET ||
  'looktop_dev_customer_session_secret_change_in_prod';

export function deriveCustomerIdFromEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  const digest = crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 16);
  return `cust_${digest}`;
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
}

export function createSignedSessionToken(session: Omit<CustomerSession, 'exp'>): string {
  const payload: CustomerSession = {
    ...session,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySignedSessionToken(token: string | undefined): CustomerSession | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature) return null;

  const expectedSignature = signPayload(encoded);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expectedSignature, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as CustomerSession;
    if (!parsed.customerId || !parsed.email || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getAuthenticatedCustomerSession(): Promise<CustomerSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value;
  return verifySignedSessionToken(token);
}
