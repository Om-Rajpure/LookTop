import { NextResponse } from 'next/server';
import {
  ADMIN_CSRF_COOKIE,
  ADMIN_SESSION_COOKIE,
  authorizeAdminRequest,
  changeAdminPassword,
  extractClientIp,
  isHttpsRequest,
} from '@/lib/admin-auth';

export async function POST(request: Request) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'security:manage',
    requireStepUp: true,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  let body: { currentPassword?: string; newPassword?: string };
  try {
    body = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid password payload.' } },
      { status: 400 }
    );
  }

  const res = await changeAdminPassword({
    context: auth.context,
    currentPassword: body.currentPassword ?? '',
    newPassword: body.newPassword ?? '',
    ipAddress: extractClientIp(request),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: { code: res.code, message: res.message } },
      { status: res.status }
    );
  }

  const secure = isHttpsRequest(request);
  const maxAgeSeconds = Math.max(
    60,
    Math.floor((res.expiresAt - Date.now()) / 1000)
  );

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: res.newSessionToken,
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: maxAgeSeconds,
  });
  response.cookies.set({
    name: ADMIN_CSRF_COOKIE,
    value: res.newCsrfToken,
    httpOnly: false,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: maxAgeSeconds,
  });

  return response;
}
