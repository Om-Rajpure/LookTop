import { NextResponse } from 'next/server';
import { authorizeAdminRequest } from '@/lib/admin-auth';
import { roleHasPermission } from '@/lib/admin-rbac';
import { listCatalogProductsAdmin } from '@/lib/catalog-store';
import { listAllAdminPaymentRecords } from '@/lib/payment-engine';
import { listAllCustomerWishlistsForAdmin } from '@/lib/wishlist-store';

function maskEmail(email: string | null): string | null {
  if (!email || !email.includes('@')) return null;
  const [name, domain] = email.split('@');
  return `${name.slice(0, 2)}***@${domain}`;
}

function maskPhone(phone: string): string {
  if (!phone || phone.length < 4) return '••••';
  return `••••••${phone.slice(-4)}`;
}

export async function GET(request: Request) {
  const auth = await authorizeAdminRequest(request, {
    requiredPermission: 'customers:read',
    requireCsrf: false,
  });
  if (!auth.authorized) {
    return NextResponse.json(
      { error: { code: auth.code, message: auth.message } },
      { status: auth.status }
    );
  }

  const allowPii = roleHasPermission(auth.context.activeRole, 'customers:pii');
  const [paymentData, wishlistsMap, catalogData] = await Promise.all([
    listAllAdminPaymentRecords(),
    listAllCustomerWishlistsForAdmin(),
    listCatalogProductsAdmin(),
  ]);

  const prodById = new Map(catalogData.products.map((p) => [p.id, p]));

  interface CustomerAgg {
    key: string;
    customerId: string | null;
    name: string;
    email: string | null;
    phone: string;
    firstSeenAt: string;
    lastPurchaseAt: string;
    totalOrders: number;
    totalSpendInr: number;
    avgOrderValueInr: number;
    status: string;
    addresses: Array<{
      city: string;
      state: string;
      pincode: string;
      addressLine: string;
    }>;
    orders: typeof paymentData.orders;
    wishlistProducts: Array<{ productId: string; title: string; price: number; addedAt: string }>;
    refundHistory: Array<{ orderId: string; amountInr: number; occurredAt: string; note: string }>;
  }

  const custMap = new Map<string, CustomerAgg>();

  for (const ord of paymentData.orders) {
    const key = ord.customerId || ord.customerPhone || ord.customerEmail || ord.id;
    let agg = custMap.get(key);
    if (!agg) {
      agg = {
        key,
        customerId: ord.customerId,
        name: ord.customerName,
        email: allowPii ? ord.customerEmail : maskEmail(ord.customerEmail),
        phone: allowPii ? ord.customerPhone : maskPhone(ord.customerPhone),
        firstSeenAt: ord.createdAt,
        lastPurchaseAt: ord.createdAt,
        totalOrders: 0,
        totalSpendInr: 0,
        avgOrderValueInr: 0,
        status: 'ACTIVE',
        addresses: [],
        orders: [],
        wishlistProducts: [],
        refundHistory: [],
      };
      custMap.set(key, agg);
    }

    agg.totalOrders += 1;
    if (ord.orderStatus !== 'CANCELLED') {
      agg.totalSpendInr += ord.totalAmountInr;
    }
    if (Date.parse(ord.createdAt) < Date.parse(agg.firstSeenAt)) {
      agg.firstSeenAt = ord.createdAt;
    }
    if (Date.parse(ord.createdAt) > Date.parse(agg.lastPurchaseAt)) {
      agg.lastPurchaseAt = ord.createdAt;
    }

    const addrLine = allowPii ? ord.shippingAddress.addressLine : '[Restricted — PII gated]';
    if (!agg.addresses.some((a) => a.pincode === ord.shippingAddress.pincode && a.city === ord.shippingAddress.city)) {
      agg.addresses.push({
        city: ord.shippingAddress.city,
        state: ord.shippingAddress.state,
        pincode: ord.shippingAddress.pincode,
        addressLine: addrLine,
      });
    }

    agg.orders.push(
      allowPii
        ? ord
        : {
            ...ord,
            customerEmail: maskEmail(ord.customerEmail),
            customerPhone: maskPhone(ord.customerPhone),
            shippingAddress: {
              ...ord.shippingAddress,
              phone: maskPhone(ord.shippingAddress.phone),
              addressLine: '[Restricted]',
            },
          }
    );

    const ledgerRefunds = paymentData.ledger.filter(
      (l) =>
        l.orderId === ord.id &&
        (l.entryType === 'REFUND_COMPLETED' || l.entryType === 'REFUND_DUE')
    );
    for (const lr of ledgerRefunds) {
      agg.refundHistory.push({
        orderId: ord.orderNumber,
        amountInr: lr.amountInr,
        occurredAt: lr.createdAt,
        note: lr.note,
      });
    }
  }

  for (const [custId, records] of Object.entries(wishlistsMap)) {
    const existing = Array.from(custMap.values()).find((c) => c.customerId === custId);
    const resolvedWish = records.map((r) => {
      const p = prodById.get(r.productId);
      return {
        productId: r.productId,
        title: p?.title || r.productId,
        price: p?.price ?? 0,
        addedAt: r.addedAt,
      };
    });

    if (existing) {
      existing.wishlistProducts = resolvedWish;
    } else if (resolvedWish.length > 0) {
      custMap.set(custId, {
        key: custId,
        customerId: custId,
        name: allowPii ? `Registered Account (${custId.slice(0, 10)})` : 'Registered Customer',
        email: allowPii ? null : '•••@•••',
        phone: 'Not placed order yet',
        firstSeenAt: resolvedWish[0].addedAt,
        lastPurchaseAt: resolvedWish[0].addedAt,
        totalOrders: 0,
        totalSpendInr: 0,
        avgOrderValueInr: 0,
        status: 'WISHLIST_ONLY',
        addresses: [],
        orders: [],
        wishlistProducts: resolvedWish,
        refundHistory: [],
      });
    }
  }

  const customers = Array.from(custMap.values()).map((c) => ({
    ...c,
    avgOrderValueInr:
      c.totalOrders > 0 ? Math.round(c.totalSpendInr / c.totalOrders) : 0,
  }));

  return NextResponse.json({
    piiAuthorized: allowPii,
    customers,
  });
}
