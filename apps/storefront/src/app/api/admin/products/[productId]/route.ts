import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { authorizeAdminRequest, extractClientIp } from '@/lib/admin-auth';
import {
  archiveOrDeleteCmsProduct,
  updateCmsProduct,
  type UpsertProductPayload,
} from '@/lib/catalog-store';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ productId: string }> }
) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'catalog:write',
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const { productId } = await context.params;
  let body: Partial<UpsertProductPayload>;
  try {
    body = (await request.json()) as Partial<UpsertProductPayload>;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid product update payload.' } },
      { status: 400 }
    );
  }

  const res = await updateCmsProduct(productId, body, {
    staffId: auth.context.staffId,
    email: auth.context.email,
    activeRole: auth.context.activeRole,
    ipAddress: extractClientIp(request),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: { code: res.code, message: res.message } },
      { status: res.status }
    );
  }

  revalidatePath('/', 'layout');
  return NextResponse.json({ product: res.product });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ productId: string }> }
) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'catalog:delete',
    requireStepUp: true,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const { productId } = await context.params;
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('mode') === 'archive' ? 'archive' : 'delete';

  const res = await archiveOrDeleteCmsProduct(productId, mode, {
    staffId: auth.context.staffId,
    email: auth.context.email,
    activeRole: auth.context.activeRole,
    ipAddress: extractClientIp(request),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: { code: res.code, message: res.message } },
      { status: res.status }
    );
  }

  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true, mode: res.mode });
}
