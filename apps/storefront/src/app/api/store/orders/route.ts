import { NextResponse } from 'next/server';
import type { PaymentMethod } from '@looktop/config';
import { getAuthenticatedCustomerSession } from '@/lib/customer-session';
import {
  GUEST_ORDERS_COOKIE,
  buildUpdatedGuestOrdersToken,
  getAuthorizedGuestOrderRefs,
  getVerifiedGuestTrackingPhone,
} from '@/lib/guest-order-session';
import {
  createOrderWithPaymentRequest,
  listAuthorizedOrdersForCaller,
  type ShippingAddressInput,
} from '@/lib/payment-engine';
import { checkSlidingWindowRateLimit } from '@/lib/rate-limit';
import {
  extractClientIp,
  isHttpsRequest,
  parseCanonicalIndianMobile,
  validateSameOriginMutation,
} from '@/lib/security-utils';

export async function GET() {
  const [session, verifiedGuestPhone, guestOrderRefs] = await Promise.all([
    getAuthenticatedCustomerSession(),
    getVerifiedGuestTrackingPhone(),
    getAuthorizedGuestOrderRefs(),
  ]);

  if (!session && !verifiedGuestPhone && guestOrderRefs.length === 0) {
    return NextResponse.json(
      {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Sign in or verify your mobile number to view your LookTop order history.',
        },
      },
      {
        status: 401,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  }

  const orders = await listAuthorizedOrdersForCaller({
    customerId: session?.customerId ?? null,
    customerEmail: session?.email ?? null,
    verifiedCustomerPhone: session?.verifiedPhone ?? null,
    verifiedGuestPhone,
    guestOrderRefs,
  });

  return NextResponse.json(
    { orders },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

interface CreateOrderBody {
  idempotency_key?: string;
  delivery_speed?: 'standard' | 'express';
  payment_method?: PaymentMethod;
  shipping_address?: ShippingAddressInput;
  items?: Array<{ product_id: string; variant_id: string; quantity: number }>;
}

export async function POST(request: Request) {
  const originCheck = validateSameOriginMutation(request);
  if (!originCheck.valid) {
    return NextResponse.json(
      { error: { code: originCheck.code, message: originCheck.message } },
      { status: 403 }
    );
  }

  const rl = checkSlidingWindowRateLimit(
    `create_order:${extractClientIp(request)}`,
    20,
    60 * 1000
  );
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMITED', message: 'Too many order attempts. Please wait a minute.' } },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  let body: CreateOrderBody;
  try {
    body = (await request.json()) as CreateOrderBody;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid order payload.' } },
      { status: 400 }
    );
  }

  const method = body.payment_method;
  if (method !== 'UPI_FULL' && method !== 'BANK_TRANSFER' && method !== 'COD_ADVANCE') {
    return NextResponse.json(
      {
        error: {
          code: 'UNSUPPORTED_PAYMENT_METHOD',
          message: 'Select UPI Full Payment, Bank Transfer, or Cash on Delivery (₹100 Advance).',
        },
      },
      { status: 400 }
    );
  }

  const headerIdemp = request.headers.get('idempotency-key')?.trim();
  const idempotencyKey =
    headerIdemp ||
    body.idempotency_key?.trim() ||
    `lt_ord_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

  const parsedPhone = parseCanonicalIndianMobile(body.shipping_address?.phone ?? '');
  if (!parsedPhone.ok) {
    return NextResponse.json(
      { error: { code: parsedPhone.code, message: parsedPhone.message } },
      { status: 400 }
    );
  }

  const session = await getAuthenticatedCustomerSession();
  const result = await createOrderWithPaymentRequest({
    idempotencyKey,
    customerId: session?.customerId ?? null,
    customerEmail: session?.email ?? null,
    shippingAddress: {
      fullName: body.shipping_address?.fullName ?? '',
      phone: parsedPhone.mobile10,
      addressLine: body.shipping_address?.addressLine ?? '',
      city: body.shipping_address?.city ?? '',
      state: body.shipping_address?.state ?? '',
      pincode: body.shipping_address?.pincode ?? '',
    },
    items: body.items ?? [],
    deliverySpeed: body.delivery_speed === 'express' ? 'express' : 'standard',
    paymentMethod: method,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: { code: result.code, message: result.message } },
      { status: result.status }
    );
  }

  const guestToken = await buildUpdatedGuestOrdersToken([
    result.order.id,
    result.order.orderNumber,
  ]);

  const response = NextResponse.json({
    order: result.order,
    paymentRequest: result.paymentRequest,
    codPolicy: result.codPolicy,
    beneficiary: result.beneficiary,
    deduplicated: result.deduplicated,
  });

  response.cookies.set(GUEST_ORDERS_COOKIE, guestToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(request),
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });

  return response;
}
