import { cookies } from 'next/headers';
import {
  resolveCustomerFromSessionToken,
  revokeCustomerSessionToken,
} from '@/lib/customer-auth';

export interface CustomerSession {
  sessionId: string;
  customerId: string;
  phone: string;
  maskedPhone: string;
  email: string | null;
  name: string;
  verifiedPhone: string | null;
  phoneVerified: boolean;
  hasPassword: boolean;
}

export const CUSTOMER_SESSION_COOKIE = 'looktop_customer_session';

export async function getAuthenticatedCustomerSession(): Promise<CustomerSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value;
  const resolved = await resolveCustomerFromSessionToken(token);
  if (!resolved) return null;

  return {
    sessionId: resolved.sessionId,
    customerId: resolved.customer.id,
    phone: resolved.customer.phone,
    maskedPhone: resolved.customer.maskedPhone,
    email: resolved.customer.email,
    name: resolved.customer.name,
    verifiedPhone: resolved.customer.phoneVerified ? resolved.customer.phone : null,
    phoneVerified: resolved.customer.phoneVerified,
    hasPassword: resolved.customer.hasPassword,
  };
}

export async function revokeCurrentCustomerSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value;
  await revokeCustomerSessionToken(token);
}
