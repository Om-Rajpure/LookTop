import { NextResponse } from 'next/server';
import type { PaymentMethod } from '@looktop/config';
import { getAuthenticatedCustomerSession } from '@/lib/customer-session';
import {
  createOrderWithPaymentRequest,
  type ShippingAddressInput,
} from '@/lib/payment-engine';

interface CreateOrderBody {
  idempotency_key?: string;
  delivery_speed?: 'standard' | 'express';
  payment_method?: PaymentMethod;
  shipping_address?: ShippingAddressInput;
  items?: Array<{ product_id: string; variant_id: string; quantity: number }>;
}

export async function POST(request: Request) {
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

  const session = await getAuthenticatedCustomerSession();
  const result = await createOrderWithPaymentRequest({
    idempotencyKey,
    customerId: session?.customerId ?? null,
    customerEmail: session?.email ?? null,
    shippingAddress: body.shipping_address ?? {
      fullName: '',
      phone: '',
      addressLine: '',
      city: '',
      state: '',
      pincode: '',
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

  return NextResponse.json({
    order: result.order,
    paymentRequest: result.paymentRequest,
    codPolicy: result.codPolicy,
    beneficiary: result.beneficiary,
    deduplicated: result.deduplicated,
  });
}
