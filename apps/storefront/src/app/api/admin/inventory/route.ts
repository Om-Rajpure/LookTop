import { NextResponse } from 'next/server';
import { authorizeAdminRequest } from '@/lib/admin-auth';
import { listCatalogProductsAdmin } from '@/lib/catalog-store';
import { getActiveReservedStockSummary } from '@/lib/payment-engine';

export async function GET(request: Request) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'inventory:read',
    requireCsrf: false,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const [catalogData, reservedByVariant] = await Promise.all([
    listCatalogProductsAdmin(),
    getActiveReservedStockSummary(),
  ]);

  const rows = catalogData.products.flatMap((p) =>
    p.variants.map((v) => {
      const reservedQty = reservedByVariant[v.id] ?? 0;
      const sellableQty = Math.max(0, v.inventoryQuantity - reservedQty);
      return {
        productId: p.id,
        productTitle: p.title,
        productHandle: p.handle,
        category: p.category,
        productStatus: p.status,
        variantId: v.id,
        variantTitle: v.title,
        sku: v.sku,
        rawStock: v.inventoryQuantity,
        reservedStock: reservedQty,
        sellableStock: sellableQty,
        lowStockThreshold: p.lowStockThreshold ?? 5,
        costPriceInr: p.costPriceInr ?? Math.round(v.price * 0.55),
        sellingPriceInr: v.price,
      };
    })
  );

  return NextResponse.json({
    rows,
    movements: catalogData.inventoryMovements,
  });
}
