import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { authorizeAdminRequest, extractClientIp } from '@/lib/admin-auth';
import { bulkUpdateCmsProducts } from '@/lib/catalog-store';

export async function POST(request: Request) {
  let body: {
    action?: 'publish' | 'unpublish' | 'archive' | 'set_category' | 'adjust_stock';
    productIds?: string[];
    categoryHandle?: string;
    stockDelta?: number;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid bulk action payload.' } },
      { status: 400 }
    );
  }

  if (!body.action) {
    return NextResponse.json(
      { error: { code: 'ACTION_REQUIRED', message: 'Bulk action type is required.' } },
      { status: 400 }
    );
  }

  const needsStepUp = body.action === 'archive';
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'catalog:write',
    requireStepUp: needsStepUp,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const res = await bulkUpdateCmsProducts(
    {
      action: body.action,
      productIds: body.productIds ?? [],
      categoryHandle: body.categoryHandle,
      stockDelta: body.stockDelta,
    },
    {
      staffId: auth.context.staffId,
      email: auth.context.email,
      activeRole: auth.context.activeRole,
      ipAddress: extractClientIp(request),
    }
  );

  if (!res.ok) {
    return NextResponse.json(
      { error: { code: 'BULK_ERROR', message: res.message } },
      { status: res.status }
    );
  }

  revalidatePath('/', 'layout');
  return NextResponse.json(res);
}
