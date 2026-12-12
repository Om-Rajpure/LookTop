import { NextResponse } from 'next/server';
import { getAllCatalogProductsSync } from '@/lib/catalog-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const products = getAllCatalogProductsSync({ includeUnpublished: false });
  return NextResponse.json({ products });
}
