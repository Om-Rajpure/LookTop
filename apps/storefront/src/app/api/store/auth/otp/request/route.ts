import { NextResponse } from 'next/server';
import { issueOtpChallenge, type OtpPurpose } from '@/lib/otp-service';
import { extractClientIp, validateSameOriginMutation } from '@/lib/security-utils';

const ALLOWED_PURPOSES: OtpPurpose[] = [
  'CUSTOMER_LOGIN',
  'CUSTOMER_REGISTER',
  'PASSWORD_RESET',
];

export async function POST(request: Request) {
  const originCheck = validateSameOriginMutation(request);
  if (!originCheck.valid) {
    return NextResponse.json(
      { error: { code: originCheck.code, message: originCheck.message } },
      { status: 403 }
    );
  }

  let body: { phone?: string; purpose?: OtpPurpose };
  try {
    body = (await request.json()) as { phone?: string; purpose?: OtpPurpose };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid OTP request payload.' } },
      { status: 400 }
    );
  }

  const purpose: OtpPurpose =
    body.purpose && ALLOWED_PURPOSES.includes(body.purpose)
      ? body.purpose
      : 'CUSTOMER_LOGIN';

  const res = await issueOtpChallenge({
    phoneRaw: body.phone ?? '',
    purpose,
    ipAddress: extractClientIp(request),
  });

  if (!res.ok) {
    const errRes = NextResponse.json(
      { error: { code: res.code, message: res.message } },
      { status: res.status, headers: { 'Cache-Control': 'no-store' } }
    );
    if (res.retryAfterSeconds) {
      errRes.headers.set('Retry-After', String(res.retryAfterSeconds));
    }
    return errRes;
  }

  return NextResponse.json(
    {
      ok: true,
      maskedPhone: res.maskedPhone,
      expiresInSeconds: res.expiresInSeconds,
      expiresInMinutes: res.expiresInMinutes,
      retryAfterSeconds: res.retryAfterSeconds,
      message: `A 6-digit verification OTP has been sent to ${res.maskedPhone} (valid for ${res.expiresInMinutes} minutes).`,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
