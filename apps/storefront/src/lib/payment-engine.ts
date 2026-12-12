import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import QRCode from 'qrcode';
import {
  POLICIES,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
} from '@looktop/config';
import { validateCartItemsServerSide, type ValidatedLineItem } from '@/lib/catalog';
import { getAllCatalogProductsSync } from '@/lib/catalog-store';
import {
  getCentralizedPaymentConfig,
  getPublicBeneficiarySummaryFromConfig,
  type CentralizedPaymentConfig,
} from '@/lib/payment-config';
import { authorizeAdminRequest } from '@/lib/admin-auth';
import type { AdminPermission, AdminRole } from '@/lib/admin-rbac';

export type VerificationSource =
  | 'WEBHOOK'
  | 'STATEMENT_RECONCILIATION'
  | 'ADMIN_MANUAL'
  | 'DELIVERY_COLLECTION';

export interface ShippingAddressInput {
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
}

export interface LookTopOrder {
  id: string;
  orderNumber: string;
  idempotencyKey: string;
  customerId: string | null;
  customerEmail: string | null;
  customerName: string;
  customerPhone: string;
  shippingAddress: ShippingAddressInput;
  items: ValidatedLineItem[];
  deliverySpeed: 'standard' | 'express';
  subtotalInr: number;
  shippingFeeInr: number;
  discountInr: number;
  totalAmountInr: number;
  paymentMethod: PaymentMethod;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  codAdvanceRequiredInr: number;
  codAdvancePaidInr: number;
  codRemainingDueInr: number;
  codCollectedAtDeliveryInr: number;
  advanceRefundDueInr: number;
  advanceRefundedInr: number;
  courierPartner?: string | null;
  trackingNumber?: string | null;
  reservationExpiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface LookTopPaymentRequest {
  id: string;
  orderId: string;
  purpose: 'FULL_ORDER' | 'COD_ADVANCE' | 'COD_BALANCE';
  method: PaymentMethod;
  providerMode: 'personal_direct' | 'merchant_gateway';
  expectedAmountInr: number;
  beneficiaryRef: string | null;
  upiUri: string | null;
  qrDataUrl: string | null;
  staticQrUrl: string | null;
  status: PaymentStatus;
  submittedUtr: string | null;
  screenshotRef: string | null;
  submittedAt: string | null;
  verifiedAmountInr: number | null;
  verifiedUtr: string | null;
  verificationSource: VerificationSource | null;
  verifiedByStaffId: string | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
  additionalInfoRequested: string | null;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentLedgerEntry {
  id: string;
  orderId: string;
  paymentRequestId: string | null;
  entryType:
    | 'ADVANCE_COLLECTED'
    | 'FULL_PAYMENT_COLLECTED'
    | 'COD_BALANCE_COLLECTED'
    | 'REFUND_DUE'
    | 'REFUND_COMPLETED'
    | 'ADJUSTMENT';
  direction: 'CREDIT' | 'DEBIT';
  amountInr: number;
  utrReference: string | null;
  verificationSource: VerificationSource | null;
  actorId: string;
  note: string;
  createdAt: string;
}

export interface PaymentAuditEvent {
  id: string;
  orderId: string;
  paymentRequestId: string | null;
  staffId: string;
  staffRole: string;
  action: string;
  previousStatus: string | null;
  newStatus: string | null;
  transactionReference: string | null;
  reason: string | null;
  occurredAt: string;
}

export interface CodPolicyConfig {
  configured: boolean;
  advanceAmountInr: number;
  advanceRefundable: boolean | null;
  refundConditions: string;
  customerCancellationPolicy: string;
  sellerCancellationPolicy: string;
  failedDeliveryHandling: string;
  customerUnavailableHandling: string;
  returnedShipmentHandling: string;
  updatedByStaffId: string | null;
  updatedAt: string;
}

export type BeneficiaryConfig = CentralizedPaymentConfig;

interface PaymentsStoreData {
  orders: LookTopOrder[];
  paymentRequests: LookTopPaymentRequest[];
  ledger: PaymentLedgerEntry[];
  auditEvents: PaymentAuditEvent[];
  processedWebhookIds: string[];
  codPolicy: CodPolicyConfig;
}

const STORE_FILE = path.join(os.tmpdir(), 'looktop-payments-store.json');

function defaultCodPolicy(): CodPolicyConfig {
  return {
    configured: false,
    advanceAmountInr: POLICIES.cashOnDelivery.advanceAmount,
    advanceRefundable: null,
    refundConditions: '',
    customerCancellationPolicy: '',
    sellerCancellationPolicy: '',
    failedDeliveryHandling: '',
    customerUnavailableHandling: '',
    returnedShipmentHandling: '',
    updatedByStaffId: null,
    updatedAt: new Date().toISOString(),
  };
}

function emptyStore(): PaymentsStoreData {
  return {
    orders: [],
    paymentRequests: [],
    ledger: [],
    auditEvents: [],
    processedWebhookIds: [],
    codPolicy: defaultCodPolicy(),
  };
}

let writeQueue: Promise<void> = Promise.resolve();

async function readStore(): Promise<PaymentsStoreData> {
  try {
    const raw = await fs.readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PaymentsStoreData>;
    return {
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      paymentRequests: Array.isArray(parsed.paymentRequests) ? parsed.paymentRequests : [],
      ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
      auditEvents: Array.isArray(parsed.auditEvents) ? parsed.auditEvents : [],
      processedWebhookIds: Array.isArray(parsed.processedWebhookIds)
        ? parsed.processedWebhookIds
        : [],
      codPolicy: parsed.codPolicy ?? defaultCodPolicy(),
    };
  } catch {
    return emptyStore();
  }
}

async function writeStore(data: PaymentsStoreData): Promise<void> {
  const tmpFile = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpFile, STORE_FILE);
}

async function withStoreLock<T>(fn: (store: PaymentsStoreData) => Promise<T>): Promise<T> {
  let result!: T;
  const run = writeQueue.then(async () => {
    const store = await readStore();
    expireAbandonedReservations(store);
    result = await fn(store);
    await writeStore(store);
  });
  writeQueue = run.then(
    () => undefined,
    () => undefined
  );
  await run;
  return result;
}

export function getBeneficiaryConfig(): BeneficiaryConfig {
  return getCentralizedPaymentConfig();
}

export function getPublicBeneficiarySummary() {
  return getPublicBeneficiarySummaryFromConfig();
}

export function calculatePaymentBreakdown(
  subtotalInr: number,
  deliverySpeed: 'standard' | 'express',
  paymentMethod: PaymentMethod
) {
  const baseShipping =
    subtotalInr >= POLICIES.shipping.freeShippingThreshold
      ? 0
      : POLICIES.shipping.flatShippingFee;
  const expressShipping = deliverySpeed === 'express' ? 99 : 0;
  const shippingFeeInr = baseShipping + expressShipping;
  const totalAmountInr = subtotalInr + shippingFeeInr;

  if (paymentMethod === 'COD_ADVANCE') {
    const codAdvanceRequiredInr = Math.min(
      totalAmountInr,
      POLICIES.cashOnDelivery.advanceAmount
    );
    const codRemainingDueInr = Math.max(0, totalAmountInr - codAdvanceRequiredInr);
    return {
      shippingFeeInr,
      totalAmountInr,
      payableNowInr: codAdvanceRequiredInr,
      codAdvanceRequiredInr,
      codRemainingDueInr,
    };
  }

  return {
    shippingFeeInr,
    totalAmountInr,
    payableNowInr: totalAmountInr,
    codAdvanceRequiredInr: 0,
    codRemainingDueInr: 0,
  };
}

export async function generateUpiQrPayload(params: {
  vpa: string | null;
  payeeName: string | null;
  amountInr: number;
  currency?: string;
  orderNumber: string;
  paymentRequestId: string;
}): Promise<{ upiUri: string | null; qrDataUrl: string | null }> {
  if (!params.vpa || !params.payeeName) {
    return { upiUri: null, qrDataUrl: null };
  }

  const currency = (params.currency || POLICIES.currency || 'INR').toUpperCase();
  const formattedAmount = params.amountInr.toFixed(2);
  // NPCI UPI payment URI: preserve literal '@' in pa and '%20' spaces via encodeURIComponent
  const upiUri =
    `upi://pay?pa=${params.vpa}` +
    `&pn=${encodeURIComponent(params.payeeName)}` +
    `&am=${formattedAmount}` +
    `&cu=${encodeURIComponent(currency)}` +
    `&tn=${encodeURIComponent(params.orderNumber)}`;

  const qrDataUrl = await QRCode.toDataURL(upiUri, {
    width: 360,
    margin: 4,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#111114',
      light: '#FFFFFF',
    },
  });

  return { upiUri, qrDataUrl };
}

function expireAbandonedReservations(store: PaymentsStoreData): void {
  const now = Date.now();
  for (const order of store.orders) {
    if (order.orderStatus !== 'PENDING') continue;
    if (order.paymentStatus !== 'PENDING_PAYMENT' && order.paymentStatus !== 'CREATED') {
      // Do NOT expire or release inventory while a submitted payment is UNDER_VERIFICATION
      continue;
    }
    const expMs = Date.parse(order.reservationExpiresAt);
    if (!Number.isNaN(expMs) && expMs <= now) {
      order.paymentStatus = 'EXPIRED';
      order.orderStatus = 'CANCELLED';
      order.updatedAt = new Date(now).toISOString();

      for (const req of store.paymentRequests) {
        if (req.orderId === order.id && req.status === 'PENDING_PAYMENT') {
          req.status = 'EXPIRED';
          req.updatedAt = order.updatedAt;
        }
      }
    }
  }
}

function getActiveReservedStockByVariant(
  store: PaymentsStoreData,
  excludeOrderId?: string
): Map<string, number> {
  const map = new Map<string, number>();
  const now = Date.now();

  for (const order of store.orders) {
    if (excludeOrderId && order.id === excludeOrderId) continue;
    if (order.orderStatus === 'CANCELLED' || order.orderStatus === 'RETURNED') continue;
    if (
      order.paymentStatus === 'EXPIRED' ||
      order.paymentStatus === 'PAYMENT_FAILED' ||
      order.paymentStatus === 'REFUNDED'
    ) {
      continue;
    }

    const isPendingUnverified =
      order.paymentStatus === 'PENDING_PAYMENT' || order.paymentStatus === 'CREATED';
    if (isPendingUnverified) {
      const expMs = Date.parse(order.reservationExpiresAt);
      if (!Number.isNaN(expMs) && expMs <= now) continue;
    }

    for (const item of order.items) {
      map.set(item.variantId, (map.get(item.variantId) ?? 0) + item.quantity);
    }
  }

  return map;
}

export function normalizeUtr(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidUtrFormat(utr: string): boolean {
  return /^[A-Z0-9]{10,22}$/.test(utr);
}

function isUtrUsedElsewhere(
  store: PaymentsStoreData,
  utr: string,
  currentPaymentRequestId: string
): boolean {
  const normalized = normalizeUtr(utr);
  return store.paymentRequests.some(
    (req) =>
      req.id !== currentPaymentRequestId &&
      ((req.verifiedUtr && normalizeUtr(req.verifiedUtr) === normalized) ||
        (req.submittedUtr &&
          normalizeUtr(req.submittedUtr) === normalized &&
          req.status !== 'PAYMENT_FAILED' &&
          req.status !== 'EXPIRED'))
  );
}

export async function createOrderWithPaymentRequest(input: {
  idempotencyKey: string;
  customerId?: string | null;
  customerEmail?: string | null;
  shippingAddress: ShippingAddressInput;
  items: Array<{ product_id: string; variant_id: string; quantity: number }>;
  deliverySpeed: 'standard' | 'express';
  paymentMethod: PaymentMethod;
}): Promise<{
  ok: true;
  order: LookTopOrder;
  paymentRequest: LookTopPaymentRequest;
  codPolicy: CodPolicyConfig;
  beneficiary: ReturnType<typeof getPublicBeneficiarySummary>;
  deduplicated: boolean;
} | {
  ok: false;
  status: number;
  code: string;
  message: string;
}> {
  // Validate address fields
  const addr = input.shippingAddress;
  if (
    !addr.fullName?.trim() ||
    !/^[6-9][0-9]{9}$/.test(addr.phone?.trim() ?? '') ||
    !addr.addressLine?.trim() ||
    !addr.city?.trim() ||
    !addr.state?.trim() ||
    !/^[1-9][0-9]{5}$/.test(addr.pincode?.trim() ?? '')
  ) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_SHIPPING_ADDRESS',
      message: 'Please provide a valid Indian delivery address, 10-digit mobile number, and 6-digit PIN code.',
    };
  }

  if (/^9[0-9]/.test(addr.pincode.trim())) {
    return {
      ok: false,
      status: 400,
      code: 'PINCODE_UNSERVICEABLE',
      message: 'Delivery is currently unavailable for APO/FPO or restricted postal codes.',
    };
  }

  // Authoritative catalog & price validation
  const validation = validateCartItemsServerSide(input.items, getAllCatalogProductsSync());
  if (!validation.valid) {
    const status =
      validation.errorCode === 'OUT_OF_STOCK' ||
      validation.errorCode === 'INSUFFICIENT_INVENTORY'
        ? 409
        : 400;
    return {
      ok: false,
      status,
      code: validation.errorCode ?? 'INVALID_ITEMS',
      message: validation.errorMessage ?? 'Unable to validate cart items.',
    };
  }

  const totals = calculatePaymentBreakdown(
    validation.subtotal,
    input.deliverySpeed,
    input.paymentMethod
  );

  if (
    input.paymentMethod === 'COD_ADVANCE' &&
    validation.subtotal < POLICIES.cashOnDelivery.minCartValue
  ) {
    return {
      ok: false,
      status: 400,
      code: 'COD_MINIMUM_NOT_MET',
      message: `Cash on Delivery is available on orders of ₹${POLICIES.cashOnDelivery.minCartValue} or above.`,
    };
  }

  const beneficiaryCfg = getBeneficiaryConfig();

  return await withStoreLock(async (store) => {
    // Idempotency guard: prevent duplicate orders from double clicks or retries
    const existingOrder = store.orders.find(
      (o) => o.idempotencyKey === input.idempotencyKey
    );
    if (existingOrder) {
      const existingReq = store.paymentRequests.find(
        (r) => r.orderId === existingOrder.id
      );
      if (existingReq) {
        return {
          ok: true,
          order: existingOrder,
          paymentRequest: existingReq,
          codPolicy: store.codPolicy,
          beneficiary: getPublicBeneficiarySummary(),
          deduplicated: true,
        };
      }
    }

    // Check available stock subtracting active reservations
    const reservedMap = getActiveReservedStockByVariant(store);
    for (const item of validation.items) {
      const reservedQty = reservedMap.get(item.variantId) ?? 0;
      const availableAfterRes = Math.max(0, item.availableStock - reservedQty);
      if (item.quantity > availableAfterRes) {
        return {
          ok: false,
          status: 409,
          code: 'INSUFFICIENT_AVAILABLE_STOCK',
          message:
            availableAfterRes === 0
              ? `${item.title} (${item.variantTitle}) is currently reserved by another checkout in progress.`
              : `Only ${availableAfterRes} unit(s) currently available for ${item.title} (${item.variantTitle}).`,
        };
      }
    }

    const now = new Date();
    const ttlMs = POLICIES.checkout.inventoryReservationTTLMinutes * 60 * 1000;
    const expiresAt = new Date(now.getTime() + ttlMs).toISOString();
    const orderId = crypto.randomUUID();
    const paymentRequestId = crypto.randomUUID();
    const orderNumber = `LT-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const isQrMethod =
      input.paymentMethod === 'UPI_FULL' || input.paymentMethod === 'COD_ADVANCE';
    const { upiUri, qrDataUrl } = isQrMethod
      ? await generateUpiQrPayload({
          vpa: beneficiaryCfg.upiVpa,
          payeeName: beneficiaryCfg.upiPayeeName,
          amountInr: totals.payableNowInr,
          currency: beneficiaryCfg.currency,
          orderNumber,
          paymentRequestId,
        })
      : { upiUri: null, qrDataUrl: null };

    const order: LookTopOrder = {
      id: orderId,
      orderNumber,
      idempotencyKey: input.idempotencyKey,
      customerId: input.customerId ?? null,
      customerEmail: input.customerEmail ?? null,
      customerName: addr.fullName.trim(),
      customerPhone: addr.phone.trim(),
      shippingAddress: {
        fullName: addr.fullName.trim(),
        phone: addr.phone.trim(),
        addressLine: addr.addressLine.trim(),
        city: addr.city.trim(),
        state: addr.state.trim(),
        pincode: addr.pincode.trim(),
      },
      items: validation.items,
      deliverySpeed: input.deliverySpeed,
      subtotalInr: validation.subtotal,
      shippingFeeInr: totals.shippingFeeInr,
      discountInr: validation.discountTotal,
      totalAmountInr: totals.totalAmountInr,
      paymentMethod: input.paymentMethod,
      orderStatus: 'PENDING',
      paymentStatus: 'PENDING_PAYMENT',
      codAdvanceRequiredInr: totals.codAdvanceRequiredInr,
      codAdvancePaidInr: 0,
      codRemainingDueInr: totals.codRemainingDueInr,
      codCollectedAtDeliveryInr: 0,
      advanceRefundDueInr: 0,
      advanceRefundedInr: 0,
      reservationExpiresAt: expiresAt,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    const paymentRequest: LookTopPaymentRequest = {
      id: paymentRequestId,
      orderId: order.id,
      purpose: input.paymentMethod === 'COD_ADVANCE' ? 'COD_ADVANCE' : 'FULL_ORDER',
      method: input.paymentMethod,
      providerMode: beneficiaryCfg.providerMode,
      expectedAmountInr: totals.payableNowInr,
      beneficiaryRef:
        input.paymentMethod === 'BANK_TRANSFER'
          ? beneficiaryCfg.bankAccountNumber
          : beneficiaryCfg.upiVpa,
      upiUri,
      qrDataUrl,
      staticQrUrl: isQrMethod ? beneficiaryCfg.staticQrUrl : null,
      status: 'PENDING_PAYMENT',
      submittedUtr: null,
      screenshotRef: null,
      submittedAt: null,
      verifiedAmountInr: null,
      verifiedUtr: null,
      verificationSource: null,
      verifiedByStaffId: null,
      verifiedAt: null,
      rejectionReason: null,
      additionalInfoRequested: null,
      expiresAt,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    store.orders.unshift(order);
    store.paymentRequests.unshift(paymentRequest);
    store.auditEvents.unshift({
      id: crypto.randomUUID(),
      orderId: order.id,
      paymentRequestId: paymentRequest.id,
      staffId: input.customerId ?? 'guest_customer',
      staffRole: 'CUSTOMER',
      action: 'ORDER_AND_PAYMENT_REQUEST_CREATED',
      previousStatus: 'CREATED',
      newStatus: 'PENDING_PAYMENT',
      transactionReference: null,
      reason: `Payment method ${input.paymentMethod}; expected online ₹${totals.payableNowInr}`,
      occurredAt: now.toISOString(),
    });

    return {
      ok: true,
      order,
      paymentRequest,
      codPolicy: store.codPolicy,
      beneficiary: getPublicBeneficiarySummary(),
      deduplicated: false,
    };
  });
}

export async function getOrderPaymentSnapshot(orderId: string) {
  return await withStoreLock(async (store) => {
    const order = store.orders.find(
      (o) => o.id === orderId || o.orderNumber === orderId
    );
    if (!order) return null;

    const paymentRequests = store.paymentRequests.filter((r) => r.orderId === order.id);
    const ledger = store.ledger.filter((l) => l.orderId === order.id);
    const auditEvents = store.auditEvents.filter((a) => a.orderId === order.id);

    return {
      order,
      paymentRequests,
      ledger,
      auditEvents,
      codPolicy: store.codPolicy,
      beneficiary: getPublicBeneficiarySummary(),
    };
  });
}

export async function submitCustomerPaymentProof(input: {
  paymentRequestId: string;
  utr: string;
  screenshotDataUrl?: string | null;
}) {
  const utr = normalizeUtr(input.utr || '');
  if (!isValidUtrFormat(utr)) {
    return {
      ok: false as const,
      status: 400,
      code: 'INVALID_UTR',
      message: 'Please enter a valid 10 to 22 character alphanumeric UTR / transaction reference.',
    };
  }

  let screenshotRef: string | null = null;
  if (input.screenshotDataUrl) {
    if (
      !/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(
        input.screenshotDataUrl
      ) ||
      input.screenshotDataUrl.length > 2_800_000
    ) {
      return {
        ok: false as const,
        status: 400,
        code: 'INVALID_SCREENSHOT',
        message: 'Screenshot must be a valid PNG, JPG, or WebP image under 2 MB.',
      };
    }
    screenshotRef = input.screenshotDataUrl;
  }

  return await withStoreLock(async (store) => {
    const req = store.paymentRequests.find((r) => r.id === input.paymentRequestId);
    if (!req) {
      return {
        ok: false as const,
        status: 404,
        code: 'PAYMENT_REQUEST_NOT_FOUND',
        message: 'Payment request not found.',
      };
    }

    const order = store.orders.find((o) => o.id === req.orderId);
    if (!order) {
      return {
        ok: false as const,
        status: 404,
        code: 'ORDER_NOT_FOUND',
        message: 'Associated order not found.',
      };
    }

    if (req.status === 'PAID' || order.paymentStatus === 'PAID' || order.paymentStatus === 'PARTIALLY_PAID') {
      return {
        ok: false as const,
        status: 409,
        code: 'ALREADY_VERIFIED',
        message: 'This payment has already been verified. Duplicate payment submission is blocked.',
      };
    }

    if (req.status === 'UNDER_VERIFICATION') {
      return {
        ok: false as const,
        status: 409,
        code: 'ALREADY_UNDER_VERIFICATION',
        message: 'Your transaction reference is already under verification. Please do not pay twice.',
      };
    }

    if (isUtrUsedElsewhere(store, utr, req.id)) {
      return {
        ok: false as const,
        status: 409,
        code: 'DUPLICATE_UTR',
        message: 'This UTR/reference number has already been submitted for another order.',
      };
    }

    const now = new Date().toISOString();
    const prevStatus = req.status;

    // If order expired right before customer submitted UTR, check stock before accepting under verification
    if (req.status === 'EXPIRED' || order.orderStatus === 'CANCELLED') {
      const reservedMap = getActiveReservedStockByVariant(store, order.id);
      const stockCheck = validateCartItemsServerSide(
        order.items.map((item) => ({
          product_id: item.productId,
          variant_id: item.variantId,
          quantity: item.quantity,
        }))
      );
      const hasStock =
        stockCheck.valid &&
        stockCheck.items.every(
          (item) => item.quantity <= Math.max(0, item.availableStock - (reservedMap.get(item.variantId) ?? 0))
        );

      if (!hasStock) {
        return {
          ok: false as const,
          status: 409,
          code: 'RESERVATION_EXPIRED_OUT_OF_STOCK',
          message:
            'Your 15-minute checkout reservation expired and stock is no longer available. Please contact support@looktop.in if money was debited.',
        };
      }
      order.orderStatus = 'PENDING';
    }

    req.submittedUtr = utr;
    req.screenshotRef = screenshotRef ?? req.screenshotRef;
    req.submittedAt = now;
    req.status = 'UNDER_VERIFICATION';
    req.rejectionReason = null;
    req.updatedAt = now;

    order.paymentStatus = 'UNDER_VERIFICATION';
    // Extend reservation hold by 24h while staff/reconciliation verifies bank credit
    order.reservationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    order.updatedAt = now;

    store.auditEvents.unshift({
      id: crypto.randomUUID(),
      orderId: order.id,
      paymentRequestId: req.id,
      staffId: order.customerId ?? 'guest_customer',
      staffRole: 'CUSTOMER',
      action: 'CUSTOMER_SUBMITTED_UTR',
      previousStatus: prevStatus,
      newStatus: 'UNDER_VERIFICATION',
      transactionReference: utr,
      reason: screenshotRef ? 'UTR + screenshot proof submitted (pending verification)' : 'UTR submitted (pending verification)',
      occurredAt: now,
    });

    return {
      ok: true as const,
      order,
      paymentRequest: req,
    };
  });
}

export async function verifyPaymentAuthoritatively(input: {
  paymentRequestId?: string;
  orderId?: string;
  utr: string;
  amountInr: number;
  beneficiaryRef?: string | null;
  direction: 'CREDIT' | 'DEBIT';
  status: 'SUCCESS' | 'FAILED';
  source: Exclude<VerificationSource, 'DELIVERY_COLLECTION'>;
  actorId: string;
  actorRole: string;
  webhookEventId?: string | null;
  note?: string | null;
}) {
  const utr = normalizeUtr(input.utr || '');
  if (!isValidUtrFormat(utr)) {
    return {
      ok: false as const,
      status: 400,
      code: 'INVALID_UTR',
      message: 'Valid 10 to 22 character UTR / transaction reference is required for verification.',
    };
  }

  return await withStoreLock(async (store) => {
    // 1. Webhook replay / duplicate notification guard
    if (input.webhookEventId) {
      if (store.processedWebhookIds.includes(input.webhookEventId)) {
        const existingReq = store.paymentRequests.find(
          (r) =>
            r.id === input.paymentRequestId ||
            (input.orderId && r.orderId === input.orderId) ||
            r.verifiedUtr === utr
        );
        const existingOrder = existingReq
          ? store.orders.find((o) => o.id === existingReq.orderId) ?? null
          : null;
        return {
          ok: true as const,
          deduplicated: true,
          order: existingOrder,
          paymentRequest: existingReq ?? null,
          message: 'Duplicate webhook notification safely ignored.',
        };
      }
      store.processedWebhookIds.push(input.webhookEventId);
    }

    const req =
      (input.paymentRequestId
        ? store.paymentRequests.find((r) => r.id === input.paymentRequestId)
        : undefined) ??
      (input.orderId
        ? store.paymentRequests.find(
            (r) => r.orderId === input.orderId && r.purpose !== 'COD_BALANCE'
          )
        : undefined);

    if (!req) {
      return {
        ok: false as const,
        status: 404,
        code: 'PAYMENT_REQUEST_NOT_FOUND',
        message: 'Payment request could not be found.',
      };
    }

    const order = store.orders.find((o) => o.id === req.orderId);
    if (!order) {
      return {
        ok: false as const,
        status: 404,
        code: 'ORDER_NOT_FOUND',
        message: 'Order could not be found.',
      };
    }

    // Duplicate credit prevention if already verified
    if (req.status === 'PAID') {
      return {
        ok: true as const,
        deduplicated: true,
        order,
        paymentRequest: req,
        message: 'Payment request was already verified.',
      };
    }

    // 2. Validate direction & status
    if (input.status !== 'SUCCESS' || input.direction !== 'CREDIT') {
      const now = new Date().toISOString();
      const prevStatus = req.status;
      req.status = 'PAYMENT_FAILED';
      req.rejectionReason = input.note || 'Transaction not credited or failed.';
      req.updatedAt = now;
      order.paymentStatus = 'PAYMENT_FAILED';
      order.updatedAt = now;

      store.auditEvents.unshift({
        id: crypto.randomUUID(),
        orderId: order.id,
        paymentRequestId: req.id,
        staffId: input.actorId,
        staffRole: input.actorRole,
        action: 'PAYMENT_VERIFICATION_FAILED',
        previousStatus: prevStatus,
        newStatus: 'PAYMENT_FAILED',
        transactionReference: utr,
        reason: req.rejectionReason,
        occurredAt: now,
      });

      return {
        ok: false as const,
        status: 422,
        code: 'TRANSACTION_NOT_CREDITED',
        message: 'Transaction did not report SUCCESS CREDIT.',
      };
    }

    // 3. Validate beneficiary match when configured and provided
    const configuredBeneficiary = req.beneficiaryRef;
    if (
      configuredBeneficiary &&
      input.beneficiaryRef &&
      input.beneficiaryRef.trim().toLowerCase() !== configuredBeneficiary.trim().toLowerCase()
    ) {
      return {
        ok: false as const,
        status: 422,
        code: 'BENEFICIARY_MISMATCH',
        message: 'Transaction beneficiary does not match the configured LookTop account.',
      };
    }

    // 4. Validate exact amount match (never verify on approximate/partial mismatch)
    if (Math.round(Number(input.amountInr) * 100) !== Math.round(req.expectedAmountInr * 100)) {
      return {
        ok: false as const,
        status: 422,
        code: 'AMOUNT_MISMATCH',
        message: `Expected ₹${req.expectedAmountInr}, but received transaction amount ₹${input.amountInr}.`,
      };
    }

    // 5. Enforce unique UTR across all orders
    if (isUtrUsedElsewhere(store, utr, req.id)) {
      return {
        ok: false as const,
        status: 409,
        code: 'DUPLICATE_UTR',
        message: `UTR ${utr} is already bound to another order and cannot be reused.`,
      };
    }

    const now = new Date().toISOString();
    const prevReqStatus = req.status;
    const prevOrderStatus = order.orderStatus;

    // 6. Late payment check if reservation expired & order cancelled
    if (order.orderStatus === 'CANCELLED' || req.status === 'EXPIRED') {
      const reservedMap = getActiveReservedStockByVariant(store, order.id);
      const stockCheck = validateCartItemsServerSide(
        order.items.map((item) => ({
          product_id: item.productId,
          variant_id: item.variantId,
          quantity: item.quantity,
        }))
      );
      const hasStock =
        stockCheck.valid &&
        stockCheck.items.every(
          (item) => item.quantity <= Math.max(0, item.availableStock - (reservedMap.get(item.variantId) ?? 0))
        );

      if (!hasStock) {
        // Record funds collected then immediately mark REFUND_PENDING
        req.status = 'REFUND_PENDING';
        req.verifiedAmountInr = input.amountInr;
        req.verifiedUtr = utr;
        req.verificationSource = input.source;
        req.verifiedByStaffId = input.actorId;
        req.verifiedAt = now;
        req.updatedAt = now;

        order.paymentStatus = 'REFUND_PENDING';
        order.advanceRefundDueInr = input.amountInr;
        order.updatedAt = now;

        store.ledger.push(
          {
            id: crypto.randomUUID(),
            orderId: order.id,
            paymentRequestId: req.id,
            entryType:
              req.purpose === 'COD_ADVANCE' ? 'ADVANCE_COLLECTED' : 'FULL_PAYMENT_COLLECTED',
            direction: 'CREDIT',
            amountInr: input.amountInr,
            utrReference: utr,
            verificationSource: input.source,
            actorId: input.actorId,
            note: 'Late payment received after reservation expiry',
            createdAt: now,
          },
          {
            id: crypto.randomUUID(),
            orderId: order.id,
            paymentRequestId: req.id,
            entryType: 'REFUND_DUE',
            direction: 'DEBIT',
            amountInr: input.amountInr,
            utrReference: utr,
            verificationSource: input.source,
            actorId: input.actorId,
            note: 'Refund due because inventory sold out after reservation expiry',
            createdAt: now,
          }
        );

        store.auditEvents.unshift({
          id: crypto.randomUUID(),
          orderId: order.id,
          paymentRequestId: req.id,
          staffId: input.actorId,
          staffRole: input.actorRole,
          action: 'LATE_PAYMENT_REFUND_DUE',
          previousStatus: prevReqStatus,
          newStatus: 'REFUND_PENDING',
          transactionReference: utr,
          reason: 'Late payment received after inventory sold out; flagged for refund.',
          occurredAt: now,
        });

        return {
          ok: true as const,
          deduplicated: false,
          latePaymentOutOfStock: true,
          order,
          paymentRequest: req,
          message: 'Late payment reconciled; inventory unavailable so order marked REFUND_PENDING.',
        };
      }
    }

    // 7. Mark verified and update separate Payment vs Order states
    req.status = 'PAID';
    req.submittedUtr = req.submittedUtr ?? utr;
    req.verifiedAmountInr = input.amountInr;
    req.verifiedUtr = utr;
    req.verificationSource = input.source;
    req.verifiedByStaffId = input.actorId;
    req.verifiedAt = now;
    req.rejectionReason = null;
    req.updatedAt = now;

    if (req.purpose === 'COD_ADVANCE') {
      order.codAdvancePaidInr = input.amountInr;
      order.codRemainingDueInr = Math.max(0, order.totalAmountInr - order.codAdvancePaidInr);
      order.paymentStatus =
        order.codRemainingDueInr === 0 ? 'PAID' : 'PARTIALLY_PAID';
      order.orderStatus = 'CONFIRMED';
    } else {
      order.paymentStatus = 'PAID';
      order.orderStatus = 'CONFIRMED';
    }
    order.updatedAt = now;

    store.ledger.push({
      id: crypto.randomUUID(),
      orderId: order.id,
      paymentRequestId: req.id,
      entryType:
        req.purpose === 'COD_ADVANCE' ? 'ADVANCE_COLLECTED' : 'FULL_PAYMENT_COLLECTED',
      direction: 'CREDIT',
      amountInr: input.amountInr,
      utrReference: utr,
      verificationSource: input.source,
      actorId: input.actorId,
      note:
        input.note ||
        (req.purpose === 'COD_ADVANCE'
          ? `₹${input.amountInr} COD advance verified; ₹${order.codRemainingDueInr} payable on delivery`
          : `Full order payment ₹${input.amountInr} verified`),
      createdAt: now,
    });

    store.auditEvents.unshift({
      id: crypto.randomUUID(),
      orderId: order.id,
      paymentRequestId: req.id,
      staffId: input.actorId,
      staffRole: input.actorRole,
      action:
        req.purpose === 'COD_ADVANCE'
          ? 'COD_ADVANCE_VERIFIED'
          : 'FULL_PAYMENT_VERIFIED',
      previousStatus: `${prevOrderStatus}/${prevReqStatus}`,
      newStatus: `${order.orderStatus}/${order.paymentStatus}`,
      transactionReference: utr,
      reason: input.note || `Verified via ${input.source}`,
      occurredAt: now,
    });

    return {
      ok: true as const,
      deduplicated: false,
      order,
      paymentRequest: req,
      message:
        req.purpose === 'COD_ADVANCE'
          ? `COD advance ₹${input.amountInr} verified. Order confirmed with ₹${order.codRemainingDueInr} remaining on delivery.`
          : `Payment ₹${input.amountInr} verified. Order confirmed.`,
    };
  });
}

export async function rejectPaymentByAdmin(input: {
  paymentRequestId: string;
  reason: string;
  actorId: string;
  actorRole: string;
}) {
  if (!input.reason?.trim()) {
    return {
      ok: false as const,
      status: 400,
      code: 'REASON_REQUIRED',
      message: 'A rejection reason is required for the audit trail.',
    };
  }

  return await withStoreLock(async (store) => {
    const req = store.paymentRequests.find((r) => r.id === input.paymentRequestId);
    if (!req) {
      return {
        ok: false as const,
        status: 404,
        code: 'PAYMENT_REQUEST_NOT_FOUND',
        message: 'Payment request not found.',
      };
    }
    const order = store.orders.find((o) => o.id === req.orderId);
    if (!order) {
      return {
        ok: false as const,
        status: 404,
        code: 'ORDER_NOT_FOUND',
        message: 'Order not found.',
      };
    }

    if (req.status === 'PAID') {
      return {
        ok: false as const,
        status: 409,
        code: 'CANNOT_REJECT_VERIFIED_PAYMENT',
        message: 'Verified payments cannot be rejected directly; use refund workflow instead.',
      };
    }

    const now = new Date().toISOString();
    const prev = req.status;
    req.status = 'PAYMENT_FAILED';
    req.rejectionReason = input.reason.trim();
    req.updatedAt = now;

    order.paymentStatus = 'PAYMENT_FAILED';
    order.updatedAt = now;

    store.auditEvents.unshift({
      id: crypto.randomUUID(),
      orderId: order.id,
      paymentRequestId: req.id,
      staffId: input.actorId,
      staffRole: input.actorRole,
      action: 'ADMIN_REJECTED_PAYMENT',
      previousStatus: prev,
      newStatus: 'PAYMENT_FAILED',
      transactionReference: req.submittedUtr,
      reason: input.reason.trim(),
      occurredAt: now,
    });

    return { ok: true as const, order, paymentRequest: req };
  });
}

export async function requestPaymentInfoByAdmin(input: {
  paymentRequestId: string;
  message: string;
  actorId: string;
  actorRole: string;
}) {
  if (!input.message?.trim()) {
    return {
      ok: false as const,
      status: 400,
      code: 'MESSAGE_REQUIRED',
      message: 'Please specify what additional payment information is required.',
    };
  }

  return await withStoreLock(async (store) => {
    const req = store.paymentRequests.find((r) => r.id === input.paymentRequestId);
    if (!req) {
      return {
        ok: false as const,
        status: 404,
        code: 'PAYMENT_REQUEST_NOT_FOUND',
        message: 'Payment request not found.',
      };
    }
    const order = store.orders.find((o) => o.id === req.orderId);
    if (!order) {
      return {
        ok: false as const,
        status: 404,
        code: 'ORDER_NOT_FOUND',
        message: 'Order not found.',
      };
    }

    const now = new Date().toISOString();
    const prev = req.status;
    req.additionalInfoRequested = input.message.trim();
    req.status = 'PENDING_PAYMENT';
    req.updatedAt = now;
    order.paymentStatus = 'PENDING_PAYMENT';
    order.updatedAt = now;

    store.auditEvents.unshift({
      id: crypto.randomUUID(),
      orderId: order.id,
      paymentRequestId: req.id,
      staffId: input.actorId,
      staffRole: input.actorRole,
      action: 'ADMIN_REQUESTED_ADDITIONAL_INFO',
      previousStatus: prev,
      newStatus: 'PENDING_PAYMENT',
      transactionReference: req.submittedUtr,
      reason: input.message.trim(),
      occurredAt: now,
    });

    return { ok: true as const, order, paymentRequest: req };
  });
}

export async function recordCodDeliveryCollection(input: {
  orderId: string;
  collectedAmountInr: number;
  collectionRef?: string | null;
  actorId: string;
  actorRole: string;
}) {
  return await withStoreLock(async (store) => {
    const order = store.orders.find((o) => o.id === input.orderId);
    if (!order) {
      return {
        ok: false as const,
        status: 404,
        code: 'ORDER_NOT_FOUND',
        message: 'Order not found.',
      };
    }

    if (order.paymentMethod !== 'COD_ADVANCE') {
      return {
        ok: false as const,
        status: 400,
        code: 'NOT_A_COD_ORDER',
        message: 'COD delivery collection applies only to Cash on Delivery orders.',
      };
    }

    if (order.orderStatus === 'PENDING' || order.paymentStatus === 'PENDING_PAYMENT') {
      return {
        ok: false as const,
        status: 409,
        code: 'ADVANCE_NOT_VERIFIED',
        message: 'Cannot collect COD balance before the ₹100 advance has been verified.',
      };
    }

    if (order.paymentStatus === 'PAID' && order.codRemainingDueInr === 0) {
      return {
        ok: false as const,
        status: 409,
        code: 'ALREADY_COLLECTED',
        message: 'COD balance has already been collected and settled.',
      };
    }

    if (
      Math.round(Number(input.collectedAmountInr) * 100) !==
      Math.round(order.codRemainingDueInr * 100)
    ) {
      return {
        ok: false as const,
        status: 422,
        code: 'COD_AMOUNT_MISMATCH',
        message: `Expected COD balance ₹${order.codRemainingDueInr} (₹${order.totalAmountInr} total minus ₹${order.codAdvancePaidInr} advance), got ₹${input.collectedAmountInr}.`,
      };
    }

    const now = new Date().toISOString();
    const prevOrderStatus = order.orderStatus;
    const prevPayStatus = order.paymentStatus;

    order.codCollectedAtDeliveryInr = input.collectedAmountInr;
    order.codRemainingDueInr = 0;
    order.orderStatus = 'DELIVERED';
    order.paymentStatus = 'PAID';
    order.updatedAt = now;

    store.ledger.push({
      id: crypto.randomUUID(),
      orderId: order.id,
      paymentRequestId: null,
      entryType: 'COD_BALANCE_COLLECTED',
      direction: 'CREDIT',
      amountInr: input.collectedAmountInr,
      utrReference: input.collectionRef?.trim() || null,
      verificationSource: 'DELIVERY_COLLECTION',
      actorId: input.actorId,
      note: `COD balance ₹${input.collectedAmountInr} collected at delivery (total ₹${order.totalAmountInr} settled)`,
      createdAt: now,
    });

    store.auditEvents.unshift({
      id: crypto.randomUUID(),
      orderId: order.id,
      paymentRequestId: null,
      staffId: input.actorId,
      staffRole: input.actorRole,
      action: 'COD_DELIVERY_BALANCE_COLLECTED',
      previousStatus: `${prevOrderStatus}/${prevPayStatus}`,
      newStatus: 'DELIVERED/PAID',
      transactionReference: input.collectionRef?.trim() || null,
      reason: `Collected remaining ₹${input.collectedAmountInr} upon delivery.`,
      occurredAt: now,
    });

    return { ok: true as const, order };
  });
}

export async function handleOrderCancellationOrReturn(input: {
  orderId: string;
  outcome: 'CANCELLED' | 'RETURNED' | 'FAILED_DELIVERY';
  reason: string;
  actorId: string;
  actorRole: string;
}) {
  if (!input.reason?.trim()) {
    return {
      ok: false as const,
      status: 400,
      code: 'REASON_REQUIRED',
      message: 'A reason is required when cancelling or recording a failed delivery/return.',
    };
  }

  return await withStoreLock(async (store) => {
    const order = store.orders.find((o) => o.id === input.orderId);
    if (!order) {
      return {
        ok: false as const,
        status: 404,
        code: 'ORDER_NOT_FOUND',
        message: 'Order not found.',
      };
    }

    const now = new Date().toISOString();
    const prevStatus = `${order.orderStatus}/${order.paymentStatus}`;
    order.orderStatus = input.outcome === 'RETURNED' ? 'RETURNED' : 'CANCELLED';

    const paidOnline =
      order.paymentMethod === 'COD_ADVANCE'
        ? order.codAdvancePaidInr
        : order.paymentStatus === 'PAID'
        ? order.totalAmountInr
        : 0;

    // Never silently forfeit an advance: mark REFUND_PENDING unless admin policy explicitly marked non-refundable for this scenario
    const refundable =
      order.paymentMethod !== 'COD_ADVANCE' ||
      store.codPolicy.advanceRefundable !== false;

    if (paidOnline > 0 && refundable) {
      order.advanceRefundDueInr = paidOnline;
      order.paymentStatus = 'REFUND_PENDING';
      store.ledger.push({
        id: crypto.randomUUID(),
        orderId: order.id,
        paymentRequestId: null,
        entryType: 'REFUND_DUE',
        direction: 'DEBIT',
        amountInr: paidOnline,
        utrReference: null,
        verificationSource: 'ADMIN_MANUAL',
        actorId: input.actorId,
        note: `Refund due (${input.outcome}): ${input.reason.trim()}`,
        createdAt: now,
      });
    }

    order.updatedAt = now;
    store.auditEvents.unshift({
      id: crypto.randomUUID(),
      orderId: order.id,
      paymentRequestId: null,
      staffId: input.actorId,
      staffRole: input.actorRole,
      action: `ORDER_${input.outcome}`,
      previousStatus: prevStatus,
      newStatus: `${order.orderStatus}/${order.paymentStatus}`,
      transactionReference: null,
      reason: input.reason.trim(),
      occurredAt: now,
    });

    return { ok: true as const, order };
  });
}

export async function confirmRefundByAdmin(input: {
  orderId: string;
  refundAmountInr: number;
  refundUtr: string;
  reason: string;
  actorId: string;
  actorRole: string;
}) {
  const utr = normalizeUtr(input.refundUtr || '');
  if (!isValidUtrFormat(utr)) {
    return {
      ok: false as const,
      status: 400,
      code: 'INVALID_REFUND_UTR',
      message: 'Valid refund UTR / transaction reference is required.',
    };
  }

  return await withStoreLock(async (store) => {
    const order = store.orders.find((o) => o.id === input.orderId);
    if (!order) {
      return {
        ok: false as const,
        status: 404,
        code: 'ORDER_NOT_FOUND',
        message: 'Order not found.',
      };
    }

    const totalCollected =
      order.paymentMethod === 'COD_ADVANCE'
        ? order.codAdvancePaidInr + order.codCollectedAtDeliveryInr
        : order.paymentStatus === 'PAID' || order.paymentStatus === 'REFUND_PENDING'
        ? order.totalAmountInr
        : 0;

    if (input.refundAmountInr <= 0 || order.advanceRefundedInr + input.refundAmountInr > totalCollected) {
      return {
        ok: false as const,
        status: 422,
        code: 'INVALID_REFUND_AMOUNT',
        message: `Refund amount cannot exceed total collected (₹${totalCollected}).`,
      };
    }

    const now = new Date().toISOString();
    const prevPayStatus = order.paymentStatus;
    order.advanceRefundedInr += input.refundAmountInr;
    order.advanceRefundDueInr = Math.max(0, order.advanceRefundDueInr - input.refundAmountInr);
    order.paymentStatus =
      order.advanceRefundedInr >= totalCollected ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
    order.updatedAt = now;

    store.ledger.push({
      id: crypto.randomUUID(),
      orderId: order.id,
      paymentRequestId: null,
      entryType: 'REFUND_COMPLETED',
      direction: 'DEBIT',
      amountInr: input.refundAmountInr,
      utrReference: utr,
      verificationSource: 'ADMIN_MANUAL',
      actorId: input.actorId,
      note: input.reason?.trim() || 'Refund processed by Admin',
      createdAt: now,
    });

    store.auditEvents.unshift({
      id: crypto.randomUUID(),
      orderId: order.id,
      paymentRequestId: null,
      staffId: input.actorId,
      staffRole: input.actorRole,
      action: 'ADMIN_CONFIRMED_REFUND',
      previousStatus: prevPayStatus,
      newStatus: order.paymentStatus,
      transactionReference: utr,
      reason: input.reason?.trim() || `Refunded ₹${input.refundAmountInr}`,
      occurredAt: now,
    });

    return { ok: true as const, order };
  });
}

export async function getCodPolicyConfig(): Promise<CodPolicyConfig> {
  const store = await readStore();
  return store.codPolicy;
}

export async function updateCodPolicyConfig(
  patch: Partial<Omit<CodPolicyConfig, 'updatedByStaffId' | 'updatedAt' | 'advanceAmountInr'>>,
  actorId: string,
  actorRole: string
): Promise<CodPolicyConfig> {
  return await withStoreLock(async (store) => {
    const now = new Date().toISOString();
    store.codPolicy = {
      ...store.codPolicy,
      ...patch,
      configured: true,
      advanceAmountInr: POLICIES.cashOnDelivery.advanceAmount,
      updatedByStaffId: actorId,
      updatedAt: now,
    };

    const dummyOrderId = store.orders[0]?.id ?? '00000000-0000-0000-0000-000000000000';
    store.auditEvents.unshift({
      id: crypto.randomUUID(),
      orderId: dummyOrderId,
      paymentRequestId: null,
      staffId: actorId,
      staffRole: actorRole,
      action: 'ADMIN_UPDATED_COD_POLICY',
      previousStatus: null,
      newStatus: store.codPolicy.advanceRefundable ? 'REFUNDABLE' : 'CONDITIONAL',
      transactionReference: null,
      reason: 'Updated COD advance refund and cancellation policy settings.',
      occurredAt: now,
    });

    return store.codPolicy;
  });
}

export async function listAllAdminPaymentRecords() {
  return await withStoreLock(async (store) => ({
    orders: store.orders,
    paymentRequests: store.paymentRequests,
    ledger: store.ledger,
    auditEvents: store.auditEvents,
    codPolicy: store.codPolicy,
    beneficiary: getPublicBeneficiarySummary(),
  }));
}

export async function authorizeStaffRequest(
  request: Request,
  options:
    | AdminRole[]
    | {
        allowedRoles?: AdminRole[];
        requiredPermission?: AdminPermission;
        requireStepUp?: boolean;
        confirmPassword?: string;
      }
): Promise<
  | {
      authorized: true;
      staffId: string;
      staffEmail: string;
      activeRole: AdminRole;
    }
  | {
      authorized: false;
      status: number;
      code: string;
      message: string;
    }
> {
  const opts = Array.isArray(options) ? { allowedRoles: options } : options;
  const auth = await authorizeAdminRequest(request, opts);
  if (!auth.authorized) {
    return auth;
  }

  return {
    authorized: true,
    staffId: auth.context.staffId,
    staffEmail: auth.context.email,
    activeRole: auth.context.activeRole,
  };
}

export function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.LOOKTOP_PAYMENT_WEBHOOK_SECRET?.trim();
  if (!secret || !signatureHeader) return false;

  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const provided = signatureHeader.trim().replace(/^sha256=/i, '');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function getActiveReservedStockSummary(): Promise<Record<string, number>> {
  return await withStoreLock(async (store) => {
    const map = getActiveReservedStockByVariant(store);
    return Object.fromEntries(map.entries());
  });
}

export async function updateOrderFulfilmentStatus(input: {
  orderId: string;
  nextStatus: OrderStatus;
  courierPartner?: string;
  trackingNumber?: string;
  note?: string;
  actorId: string;
  actorRole: string;
}): Promise<
  | { ok: true; order: LookTopOrder }
  | { ok: false; status: number; code: string; message: string }
> {
  return await withStoreLock(async (store) => {
    const order = store.orders.find(
      (o) => o.id === input.orderId || o.orderNumber === input.orderId
    );
    if (!order) {
      return {
        ok: false,
        status: 404,
        code: 'ORDER_NOT_FOUND',
        message: 'Order not found.',
      };
    }

    if (order.orderStatus === 'CANCELLED' || order.orderStatus === 'RETURNED') {
      return {
        ok: false,
        status: 409,
        code: 'ORDER_CLOSED',
        message: `Cannot move a ${order.orderStatus} order into fulfilment.`,
      };
    }

    if (
      order.paymentStatus !== 'PAID' &&
      order.paymentStatus !== 'PARTIALLY_PAID'
    ) {
      return {
        ok: false,
        status: 409,
        code: 'PAYMENT_NOT_VERIFIED',
        message:
          'Verify the full payment or ₹100 COD advance before processing/dispatching this order.',
      };
    }

    const prevStatus = order.orderStatus;
    order.orderStatus = input.nextStatus;
    if (input.courierPartner?.trim()) {
      order.courierPartner = input.courierPartner.trim();
    }
    if (input.trackingNumber?.trim()) {
      order.trackingNumber = input.trackingNumber.trim();
    }
    order.updatedAt = new Date().toISOString();

    store.auditEvents.unshift({
      id: crypto.randomUUID(),
      orderId: order.id,
      paymentRequestId: null,
      staffId: input.actorId,
      staffRole: input.actorRole,
      action: 'ORDER_FULFILMENT_UPDATED',
      previousStatus: prevStatus,
      newStatus: order.orderStatus,
      transactionReference: order.trackingNumber ?? null,
      reason: input.note?.trim() || `Moved order to ${order.orderStatus}`,
      occurredAt: order.updatedAt,
    });

    return { ok: true, order };
  });
}
