import { NextResponse } from 'next/server';
import { getOrderPaymentSnapshot } from '@/lib/payment-engine';

export async function GET(
  _request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await context.params;
  const snapshot = await getOrderPaymentSnapshot(orderId);

  if (!snapshot) {
    return NextResponse.json(
      { error: { code: 'ORDER_NOT_FOUND', message: 'Order not found.' } },
      { status: 404 }
    );
  }

  return NextResponse.json(snapshot, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
