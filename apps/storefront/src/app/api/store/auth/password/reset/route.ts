import { NextResponse } from 'next/server';
import { resetCustomerPasswordWithVerifiedPhone } from '@/lib/customer-auth';
import { CUSTOMER_SESSION_COOKIE } from '@/lib/customer-session';
import { verifyOtpChallenge } from '@/lib/otp-service';
import { isHttpsRequest, validateSameOriginMutation } from '@/lib/security-utils';

export async function POST(request: Request) {
  const originCheck = validateSameOriginMutation(request);
  if (!originCheck.valid) {
    return NextResponse.json(
      { error: { code: originCheck.code, message: originCheck.message } },
      { status: 403 }
    );
  }

  let body: { phone?: string; otp?: string; newPassword?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid password reset payload.' } },
      { status: 400 }
    );
  }

  const otpCheck = await verifyOtpChallenge({
    phoneRaw: body.phone ?? '',
    purpose: 'PASSWORD_RESET',
    otp: body.otp ?? '',
  });

  if (!otpCheck.ok) {
    return NextResponse.json(
      { error: { code: otpCheck.code, message: otpCheck.message } },
      { status: otpCheck.status, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const resetRes = await resetCustomerPasswordWithVerifiedPhone({
    phone10: otpCheck.phone10,
    newPassword: body.newPassword ?? '',
  });

  if (!resetRes.ok) {
    return NextResponse.json(
      { error: { code: resetRes.code, message: resetRes.message } },
      { status: resetRes.status, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const secure = isHttpsRequest(request);
  const response = NextResponse.json(
    {
      ok: true,
      customer: resetRes.customer,
      message: 'Password updated and previous sessions invalidated.',
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );

  response.cookies.set(CUSTOMER_SESSION_COOKIE, resetRes.sessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });

  return response;
}
