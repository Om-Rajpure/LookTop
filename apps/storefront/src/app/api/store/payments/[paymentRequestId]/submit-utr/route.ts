import { NextResponse } from 'next/server';
import { submitCustomerPaymentProof } from '@/lib/payment-engine';

export async function POST(
  request: Request,
  context: { params: Promise<{ paymentRequestId: string }> }
) {
  const { paymentRequestId } = await context.params;

  let body: { utr?: string; screenshot_data_url?: string | null };
  try {
    body = (await request.json()) as {
      utr?: string;
      screenshot_data_url?: string | null;
    };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid UTR payload.' } },
      { status: 400 }
    );
  }

  const result = await submitCustomerPaymentProof({
    paymentRequestId,
    utr: body.utr ?? '',
    screenshotDataUrl: body.screenshot_data_url ?? null,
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
    message:
      'UTR submitted. Payment is under verification and will confirm once the bank credit is matched.',
  });
}
