import { NextResponse } from 'next/server';
import {
  ADMIN_CSRF_COOKIE,
  ADMIN_SESSION_COOKIE,
  authenticateAdminLogin,
  isHttpsRequest,
} from '@/lib/admin-auth';

export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid login payload.' } },
      { status: 400 }
    );
  }

  const res = await authenticateAdminLogin({
    email: body.email ?? '',
    password: body.password ?? '',
    request,
  });

  if (!res.ok) {
    const response = NextResponse.json(
      { error: { code: res.code, message: res.message } },
      { status: res.status }
    );
    if (res.retryAfterSeconds) {
      response.headers.set('Retry-After', String(res.retryAfterSeconds));
    }
    return response;
  }

  const secure = isHttpsRequest(request);
  const maxAgeSeconds = Math.max(
    60,
    Math.floor((res.expiresAt - Date.now()) / 1000)
  );

  const response = NextResponse.json({
    staff: {
      staffId: res.context.staffId,
      email: res.context.email,
      fullName: res.context.fullName,
      assignedRoles: res.context.assignedRoles,
      activeRole: res.context.activeRole,
      isOwnerAllowlisted: res.context.isOwnerAllowlisted,
      mfaEnabled: res.context.mfaEnabled,
      stepUpActive: res.context.stepUpActive,
      stepUpExpiresAt: res.context.stepUpExpiresAt,
      sessionExpiresAt: res.context.sessionExpiresAt,
    },
  });

  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: res.sessionToken,
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: maxAgeSeconds,
  });

  response.cookies.set({
    name: ADMIN_CSRF_COOKIE,
    value: res.csrfToken,
    httpOnly: false,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: maxAgeSeconds,
  });

  return response;
}
