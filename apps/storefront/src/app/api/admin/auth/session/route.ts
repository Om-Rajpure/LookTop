import { NextResponse } from 'next/server';
import { authorizeAdminRequest } from '@/lib/admin-auth';
import { ROLE_PERMISSIONS } from '@/lib/admin-rbac';

export async function GET(request: Request) {
  const auth = await authorizeAdminRequest(request, { requireCsrf: false });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const c = auth.context;
  return NextResponse.json({
    authenticated: true,
    staff: {
      staffId: c.staffId,
      email: c.email,
      fullName: c.fullName,
      assignedRoles: c.assignedRoles,
      activeRole: c.activeRole,
      permissions: ROLE_PERMISSIONS[c.activeRole] ?? [],
      isOwnerAllowlisted: c.isOwnerAllowlisted,
      mfaEnabled: c.mfaEnabled,
      stepUpActive: c.stepUpActive,
      stepUpExpiresAt: c.stepUpExpiresAt,
      sessionExpiresAt: c.sessionExpiresAt,
    },
  });
}
