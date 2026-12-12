import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { authorizeAdminRequest, extractClientIp } from '@/lib/admin-auth';
import {
  importCatalogProductsBatch,
  type ProductPublishStatus,
} from '@/lib/catalog-store';

export async function POST(request: Request) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'catalog:write',
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  let body: {
    rows?: Array<{
      title: string;
      categoryHandle: string;
      sku: string;
      price: number;
      originalPrice: number;
      stockQuantity: number;
      status?: ProductPublishStatus;
    }>;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid import payload.' } },
      { status: 400 }
    );
  }

  if (!Array.isArray(body.rows) || body.rows.length === 0) {
    return NextResponse.json(
      { error: { code: 'ROWS_REQUIRED', message: 'Provide parsed CSV rows to import.' } },
      { status: 400 }
    );
  }

  const res = await importCatalogProductsBatch(body.rows, {
    staffId: auth.context.staffId,
    email: auth.context.email,
    activeRole: auth.context.activeRole,
    ipAddress: extractClientIp(request),
  });

  revalidatePath('/', 'layout');
  return NextResponse.json(res, { status: 201 });
}
