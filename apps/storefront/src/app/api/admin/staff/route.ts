import { NextResponse } from 'next/server';
import {
  authorizeAdminRequest,
  createStaffMember,
  extractClientIp,
  listStaffDirectory,
} from '@/lib/admin-auth';
import type { AdminRole } from '@/lib/admin-rbac';

export async function GET(request: Request) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'staff:read',
    requireCsrf: false,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const staff = await listStaffDirectory();
  return NextResponse.json({ staff });
}

export async function POST(request: Request) {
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

  let body: {
    email?: string;
    fullName?: string;
    assignedRoles?: AdminRole[];
    initialPassword?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid staff creation payload.' } },
      { status: 400 }
    );
  }

  const res = await createStaffMember({
    actor: auth.context,
    email: body.email ?? '',
    fullName: body.fullName ?? '',
    assignedRoles: Array.isArray(body.assignedRoles) ? body.assignedRoles : [],
    initialPassword: body.initialPassword ?? '',
    ipAddress: extractClientIp(request),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: { code: res.code, message: res.message } },
      { status: res.status }
    );
  }

  return NextResponse.json({ staff: res.staff }, { status: 201 });
}
