import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { authorizeAdminRequest, extractClientIp } from '@/lib/admin-auth';
import { adjustVariantInventoryStock } from '@/lib/catalog-store';

export async function POST(request: Request) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'inventory:adjust',
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  let body: {
    productId?: string;
    variantId?: string;
    newQuantity?: number;
    lowStockThreshold?: number;
    reason?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid stock adjustment payload.' } },
      { status: 400 }
    );
  }

  if (!body.productId || !body.variantId || typeof body.newQuantity !== 'number') {
    return NextResponse.json(
      {
        error: {
          code: 'MISSING_FIELDS',
          message: 'productId, variantId, and numeric newQuantity are required.',
        },
      },
      { status: 400 }
    );
  }

  const res = await adjustVariantInventoryStock(
    {
      productId: body.productId,
      variantId: body.variantId,
      newQuantity: body.newQuantity,
      lowStockThreshold: body.lowStockThreshold,
      reason: body.reason ?? '',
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
      { error: { code: 'ADJUST_FAILED', message: res.message } },
      { status: res.status }
    );
  }

  revalidatePath('/', 'layout');
  return NextResponse.json({ product: res.product });
}
