import { NextResponse } from 'next/server';
import { CATEGORIES } from '@looktop/config';
import { getAllCatalogProductsSync } from '@/lib/catalog-store';
import { authorizeAdminRequest, listAdminAuditLogs, listStaffDirectory } from '@/lib/admin-auth';
import { ROLE_PERMISSIONS } from '@/lib/admin-rbac';
import { listAllAdminPaymentRecords } from '@/lib/payment-engine';

export async function GET(request: Request) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'overview:read',
    requireCsrf: false,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const allProducts = getAllCatalogProductsSync({ includeUnpublished: true });
  const perms = ROLE_PERMISSIONS[auth.context.activeRole] ?? [];
  const canReadPayments = perms.includes('payments:read');
  const canReadStaff = perms.includes('staff:read');
  const canReadAudit = perms.includes('audit:read');

  const [paymentData, staffList, auditLogs] = await Promise.all([
    canReadPayments ? listAllAdminPaymentRecords() : Promise.resolve(null),
    canReadStaff ? listStaffDirectory() : Promise.resolve([]),
    canReadAudit ? listAdminAuditLogs(20) : Promise.resolve([]),
  ]);

  const orders = paymentData?.orders ?? [];
  const paymentRequests = paymentData?.paymentRequests ?? [];

  const totalOrders = orders.length;
  const pendingVerificationCount = paymentRequests.filter(
    (r) => r.status === 'UNDER_VERIFICATION' || r.status === 'PAYMENT_SUBMITTED'
  ).length;
  const pendingOrdersCount = orders.filter((o) => o.orderStatus === 'PENDING').length;

  // Authoritative revenue: sum only verified paid amounts (full PAID orders, partial credits, COD ₹100 advances & collected balances)
  const verifiedRevenueInr = orders.reduce((acc, ord) => {
    if (typeof ord.amountPaidInr === 'number' && ord.amountPaidInr > 0) {
      return acc + ord.amountPaidInr;
    }
    if (ord.paymentStatus === 'PAID') {
      return acc + ord.totalAmountInr;
    }
    if (ord.paymentMethod === 'COD_ADVANCE') {
      return acc + ord.codAdvancePaidInr + ord.codCollectedAtDeliveryInr;
    }
    return acc;
  }, 0);

  const codAdvanceCollectedInr = orders.reduce(
    (acc, ord) => acc + (ord.paymentMethod === 'COD_ADVANCE' ? ord.codAdvancePaidInr : 0),
    0
  );
  const codRemainingDueInr = orders.reduce(
    (acc, ord) => acc + (ord.paymentMethod === 'COD_ADVANCE' ? ord.codRemainingDueInr : 0),
    0
  );

  const totalVariants = allProducts.reduce(
    (acc, p) => acc + p.variants.length,
    0
  );
  const lowStockVariants = allProducts.reduce(
    (acc, p) =>
      acc + p.variants.filter((v) => v.inventoryQuantity > 0 && v.inventoryQuantity <= (p.lowStockThreshold ?? 5)).length,
    0
  );
  const outOfStockVariants = allProducts.reduce(
    (acc, p) => acc + p.variants.filter((v) => v.inventoryQuantity <= 0).length,
    0
  );

  return NextResponse.json({
    catalog: {
      totalProducts: allProducts.length,
      totalVariants,
      totalCategories: CATEGORIES.length,
      lowStockVariants,
      outOfStockVariants,
    },
    commerce: canReadPayments
      ? {
          totalOrders,
          pendingOrdersCount,
          pendingVerificationCount,
          verifiedRevenueInr,
          codAdvanceCollectedInr,
          codRemainingDueInr,
        }
      : null,
    staffCount: canReadStaff ? staffList.length : null,
    recentSecurityEvents: canReadAudit ? auditLogs.slice(0, 8) : [],
  });
}
