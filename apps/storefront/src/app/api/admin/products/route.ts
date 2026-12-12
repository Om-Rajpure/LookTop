import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { authorizeAdminRequest, extractClientIp } from '@/lib/admin-auth';
import {
  createCmsProduct,
  listCatalogProductsAdmin,
  type UpsertProductPayload,
} from '@/lib/catalog-store';

export async function GET(request: Request) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'catalog:read',
    requireCsrf: false,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const { searchParams } = new URL(request.url);
  const minPriceParam = searchParams.get('minPrice');
  const maxPriceParam = searchParams.get('maxPrice');

  const data = await listCatalogProductsAdmin({
    search: searchParams.get('search') ?? undefined,
    category: searchParams.get('category') ?? undefined,
    status: searchParams.get('status') ?? undefined,
    stockFilter: searchParams.get('stockFilter') ?? undefined,
    minPrice: minPriceParam ? Number(minPriceParam) : undefined,
    maxPrice: maxPriceParam ? Number(maxPriceParam) : undefined,
  });

  return NextResponse.json(data);
}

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

  let body: UpsertProductPayload;
  try {
    body = (await request.json()) as UpsertProductPayload;
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Invalid product payload.' } },
      { status: 400 }
    );
  }

  const res = await createCmsProduct(body, {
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
  return NextResponse.json({ product: res.product }, { status: 201 });
}
