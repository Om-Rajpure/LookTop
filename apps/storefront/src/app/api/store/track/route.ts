import { NextResponse } from 'next/server';
import { getAuthenticatedCustomerSession } from '@/lib/customer-session';
import {
  getAuthorizedGuestOrderRefs,
  getVerifiedGuestTrackingPhone,
} from '@/lib/guest-order-session';
import {
  getAuthorizedOrderSnapshot,
  listAuthorizedOrdersForCaller,
} from '@/lib/payment-engine';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const requestedOrderId =
    searchParams.get('order_id')?.trim() ||
    searchParams.get('orderId')?.trim() ||
    null;

  const [session, verifiedGuestPhone, guestOrderRefs] = await Promise.all([
    getAuthenticatedCustomerSession(),
    getVerifiedGuestTrackingPhone(),
    getAuthorizedGuestOrderRefs(),
  ]);

  const auth = {
    customerId: session?.customerId ?? null,
    customerEmail: session?.email ?? null,
    verifiedCustomerPhone: session?.verifiedPhone ?? null,
    verifiedGuestPhone,
    guestOrderRefs,
  };

  const orders = await listAuthorizedOrdersForCaller(auth);

  if (requestedOrderId) {
    const outcome = await getAuthorizedOrderSnapshot(requestedOrderId, auth);
    if (outcome.status === 'FORBIDDEN' || (outcome.status === 'NOT_FOUND' && !session && !verifiedGuestPhone && guestOrderRefs.length === 0)) {
      return NextResponse.json(
        {
          authenticated: Boolean(session),
          guestPhoneVerified: Boolean(verifiedGuestPhone),
          maskedGuestPhone: verifiedGuestPhone ? `••••••${verifiedGuestPhone.slice(-4)}` : null,
          orders,
          error: {
            code: 'UNAUTHORIZED_ORDER_ACCESS',
            message:
              'Verification required: enter this order reference and verify its registered mobile number with OTP to view tracking details.',
          },
        },
        {
          status: 403,
          headers: { 'Cache-Control': 'no-store' },
        }
      );
    }

    if (outcome.status === 'NOT_FOUND') {
      return NextResponse.json(
        {
          authenticated: Boolean(session),
          guestPhoneVerified: Boolean(verifiedGuestPhone),
          maskedGuestPhone: verifiedGuestPhone ? `••••••${verifiedGuestPhone.slice(-4)}` : null,
          orders,
          error: {
            code: 'ORDER_NOT_FOUND',
            message: `No LookTop order matched reference "${requestedOrderId}".`,
          },
        },
        {
          status: 404,
          headers: { 'Cache-Control': 'no-store' },
        }
      );
    }

    return NextResponse.json(
      {
        authenticated: Boolean(session),
        guestPhoneVerified: Boolean(verifiedGuestPhone),
        maskedGuestPhone: verifiedGuestPhone ? `••••••${verifiedGuestPhone.slice(-4)}` : null,
        orders,
        selectedOrder: outcome.order,
        selectedPaymentRequest: outcome.paymentRequests[0] ?? null,
        trackingSteps: outcome.trackingSteps,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const latest = orders[0] ?? null;

  return NextResponse.json(
    {
      authenticated: Boolean(session),
      guestPhoneVerified: Boolean(verifiedGuestPhone),
      maskedGuestPhone: verifiedGuestPhone ? `••••••${verifiedGuestPhone.slice(-4)}` : null,
      requiresVerification: orders.length === 0 && !session && !verifiedGuestPhone,
      orders,
      selectedOrder: latest?.order ?? null,
      selectedPaymentRequest: latest?.paymentRequest ?? null,
      trackingSteps: latest?.trackingSteps ?? [],
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
