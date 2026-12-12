import { NextResponse } from 'next/server';
import {
  authorizeAdminRequest,
  extractClientIp,
  updateStaffMemberRoles,
} from '@/lib/admin-auth';
import type { AdminRole } from '@/lib/admin-rbac';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ staffId: string }> }
) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'staff:manage',
    requireStepUp: true,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const { staffId } = await context.params;
  let body: {
    assignedRoles?: AdminRole[];
    isActive?: boolean;
    newPassword?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid staff update payload.' } },
      { status: 400 }
    );
  }

  const res = await updateStaffMemberRoles({
    actor: auth.context,
    staffId,
    assignedRoles: body.assignedRoles,
    isActive: body.isActive,
    newPassword: body.newPassword,
    ipAddress: extractClientIp(request),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: { code: res.code, message: res.message } },
      { status: res.status }
    );
  }

  return NextResponse.json({ staff: res.staff });
}
