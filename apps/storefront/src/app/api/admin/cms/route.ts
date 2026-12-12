import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { authorizeAdminRequest, extractClientIp } from '@/lib/admin-auth';
import {
  getStoreCmsConfigSync,
  updateStoreCmsConfig,
  type StoreCmsConfig,
} from '@/lib/cms-store';

export async function GET(request: Request) {
  const auth = await authorizeAdminRequest(request, {
    anyPermissions: ['store:cms', 'store:settings', 'overview:read'],
    requireCsrf: false,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  return NextResponse.json({ cms: getStoreCmsConfigSync() });
}

export async function PUT(request: Request) {
  const auth = await authorizeAdminRequest(request, {
    anyPermissions: ['store:cms', 'store:settings'],
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  let body: Partial<StoreCmsConfig>;
  try {
    body = (await request.json()) as Partial<StoreCmsConfig>;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid CMS payload.' } },
      { status: 400 }
    );
  }

  const updated = await updateStoreCmsConfig(body, {
    staffId: auth.context.staffId,
    email: auth.context.email,
    activeRole: auth.context.activeRole,
    ipAddress: extractClientIp(request),
  });

  revalidatePath('/', 'layout');
  return NextResponse.json({ cms: updated });
}
