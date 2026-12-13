import { NextResponse } from 'next/server';
import { getAuthenticatedCustomerSession } from '@/lib/customer-session';
import {
  getAuthorizedGuestOrderRefs,
  getVerifiedGuestTrackingPhone,
} from '@/lib/guest-order-session';
import { getAuthorizedOrderSnapshot } from '@/lib/payment-engine';

export async function GET(
  _request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await context.params;
  const [session, verifiedGuestPhone, guestOrderRefs] = await Promise.all([
    getAuthenticatedCustomerSession(),
    getVerifiedGuestTrackingPhone(),
    getAuthorizedGuestOrderRefs(),
  ]);

  const outcome = await getAuthorizedOrderSnapshot(orderId, {
    customerId: session?.customerId ?? null,
    customerEmail: session?.email ?? null,
    verifiedCustomerPhone: session?.verifiedPhone ?? null,
    verifiedGuestPhone,
    guestOrderRefs,
  });

  if (outcome.status === 'FORBIDDEN') {
    return NextResponse.json(
      {
        error: {
          code: 'UNAUTHORIZED_ORDER_ACCESS',
          message:
            'You are not authorized to access this order. Sign in with the purchasing account or verify your mobile number on Track Order.',
        },
      },
      {
        status: 403,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  }

  if (outcome.status === 'NOT_FOUND') {
    if (!session && !verifiedGuestPhone && guestOrderRefs.length === 0) {
      return NextResponse.json(
        {
          error: {
            code: 'UNAUTHORIZED_ORDER_ACCESS',
            message: 'Sign in or verify your mobile number on Track Order to view orders.',
          },
        },
        {
          status: 403,
          headers: { 'Cache-Control': 'no-store' },
        }
      );
    }
    return NextResponse.json(
      { error: { code: 'ORDER_NOT_FOUND', message: 'Order not found.' } },
      {
        status: 404,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  }

  return NextResponse.json(
    {
      order: outcome.order,
      paymentRequests: outcome.paymentRequests,
      trackingSteps: outcome.trackingSteps,
      codPolicy: outcome.codPolicy,
      beneficiary: outcome.beneficiary,
    },
    {
      headers: { 'Cache-Control': 'no-store' },
    }
  );
}
