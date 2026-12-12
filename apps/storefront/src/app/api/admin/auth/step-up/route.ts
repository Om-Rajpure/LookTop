import { NextResponse } from 'next/server';
import {
  authorizeAdminRequest,
  extractClientIp,
  verifySessionStepUp,
} from '@/lib/admin-auth';

export async function POST(request: Request) {
  const auth = await authorizeAdminRequest(request);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  let body: { password?: string };
  try {
    body = (await request.json()) as { password?: string };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid step-up payload.' } },
      { status: 400 }
    );
  }

  const res = await verifySessionStepUp({
    sessionId: auth.context.sessionId,
    password: body.password ?? '',
    ipAddress: extractClientIp(request),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: { code: 'STEP_UP_FAILED', message: res.message } },
      { status: res.status }
    );
  }

  return NextResponse.json({
    ok: true,
    stepUpActive: true,
    stepUpExpiresAt: res.stepUpExpiresAt,
  });
}
