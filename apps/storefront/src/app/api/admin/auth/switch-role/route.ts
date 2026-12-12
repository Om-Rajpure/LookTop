import { NextResponse } from 'next/server';
import {
  authorizeAdminRequest,
  extractClientIp,
  switchAdminActiveRole,
} from '@/lib/admin-auth';
import { ROLE_PERMISSIONS, type AdminRole } from '@/lib/admin-rbac';

export async function POST(request: Request) {
  const auth = await authorizeAdminRequest(request);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  let body: { role?: AdminRole };
  try {
    body = (await request.json()) as { role?: AdminRole };
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid role switch payload.' } },
      { status: 400 }
    );
  }

  const res = await switchAdminActiveRole({
    sessionId: auth.context.sessionId,
    targetRole: body.role as AdminRole,
    ipAddress: extractClientIp(request),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: { code: res.code, message: res.message } },
      { status: res.status }
    );
  }

  return NextResponse.json({
    ok: true,
    activeRole: res.activeRole,
    permissions: ROLE_PERMISSIONS[res.activeRole] ?? [],
  });
}
