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
import {
  commitOrderInventoryOnce,
  getAllCatalogProductsSync,
  restoreOrderInventoryOnce,
} from '@/lib/catalog-store';
import {
  getCentralizedPaymentConfig,
  getPublicBeneficiarySummaryFromConfig,
  type CentralizedPaymentConfig,
} from '@/lib/payment-config';
import { authorizeAdminRequest, recordAdminAuditEvent } from '@/lib/admin-auth';
import type { AdminPermission, AdminRole } from '@/lib/admin-rbac';
import { resolveConfiguredDataPath } from '@/lib/security-utils';

export type VerificationSource =
  | 'WEBHOOK'
  | 'STATEMENT_RECONCILIATION'
  | 'ADMIN_MANUAL'
  | 'DELIVERY_COLLECTION';

export interface OrderTimelineEvent {
  id: string;
  stage:
    | 'ORDER_PLACED'
    | 'PAYMENT_SUBMITTED'
    | 'PAYMENT_PARTIALLY_VERIFIED'
    | 'PAYMENT_CONFIRMED'
    | 'PAYMENT_REJECTED'
    | 'ADDITIONAL_INFO_REQUESTED'
    | 'ORDER_CONFIRMED'
    | 'PROCESSING'
    | 'PACKED'
    | 'SHIPPED'
    | 'OUT_FOR_DELIVERY'
    | 'DELIVERED'
    | 'COD_BALANCE_COLLECTED'
    | 'CANCELLED'
    | 'RETURNED'
    | 'REFUND_PENDING'
    | 'REFUNDED';
  label: string;
  description: string;
  actorRole: string;
  occurredAt: string;
  trackingNumber?: string | null;
  courierPartner?: string | null;
}

export interface OutboxEventRecord {
  id: string;
  eventKey: string;
  aggregateType: 'ORDER' | 'PAYMENT';
  aggregateId: string;
  eventType: string;
  payload: Record<string, unknown>;
  createdAt: string;
  deliveryStatus: 'PENDING' | 'PROCESSED';
}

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
  amountPaidInr: number;
  amountRemainingInr: number;
  paymentConfirmedAt: string | null;
  verifiedUtr: string | null;
  verificationSource: VerificationSource | null;
  verifiedByStaffId: string | null;
  inventoryCommittedAt: string | null;
  inventoryRestoredAt: string | null;
  requiresPaymentReview: boolean;
  timeline: OrderTimelineEvent[];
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
    | 'PARTIAL_PAYMENT_COLLECTED'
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
  idempotencyKey?: string | null;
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

interface VerificationIdempotencyRecord {
  paymentRequestId: string;
  orderId: string;
  utr: string;
  amountInr: number;
  recordedAt: string;
}

interface PaymentsStoreData {
  orders: LookTopOrder[];
  paymentRequests: LookTopPaymentRequest[];
  ledger: PaymentLedgerEntry[];
  auditEvents: PaymentAuditEvent[];
  outboxEvents: OutboxEventRecord[];
  processedWebhookIds: string[];
  processedVerificationKeys: Record<string, VerificationIdempotencyRecord>;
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
    outboxEvents: [],
    processedWebhookIds: [],
    processedVerificationKeys: {},
    codPolicy: defaultCodPolicy(),
  };
}

function computeOrderPaidAndRemaining(
  order: Pick<
    LookTopOrder,
    | 'totalAmountInr'
    | 'paymentMethod'
    | 'paymentStatus'
    | 'codAdvancePaidInr'
    | 'codCollectedAtDeliveryInr'
    | 'codRemainingDueInr'
    | 'advanceRefundedInr'
  >,
  req?: LookTopPaymentRequest | null
): { amountPaidInr: number; amountRemainingInr: number } {
  if (order.paymentMethod === 'COD_ADVANCE') {
    const grossPaid =
      (Number(order.codAdvancePaidInr) || 0) + (Number(order.codCollectedAtDeliveryInr) || 0);
    const remaining =
      order.paymentStatus === 'PAID'
        ? 0
        : Math.max(0, order.totalAmountInr - grossPaid);
    return {
      amountPaidInr: Math.max(0, grossPaid),
      amountRemainingInr: remaining,
    };
  }

  if (order.paymentStatus === 'PAID') {
    return {
      amountPaidInr: order.totalAmountInr,
      amountRemainingInr: 0,
    };
  }

  if (order.paymentStatus === 'REFUNDED') {
    return {
      amountPaidInr: Math.max(0, order.totalAmountInr - (order.advanceRefundedInr || 0)),
      amountRemainingInr: 0,
    };
  }

  const reqPaid = Math.max(0, Number(req?.verifiedAmountInr ?? 0));
  return {
    amountPaidInr: Math.min(order.totalAmountInr, reqPaid),
    amountRemainingInr: Math.max(0, order.totalAmountInr - reqPaid),
  };
}

function appendOrderTimelineEvent(
  order: LookTopOrder,
  event: Omit<OrderTimelineEvent, 'id'>
): void {
  if (!Array.isArray(order.timeline)) {
    order.timeline = [];
  }
  const alreadyPresent = order.timeline.some(
    (entry) => entry.stage === event.stage && entry.occurredAt === event.occurredAt
  );
  if (alreadyPresent) return;
  order.timeline.push({
    id: crypto.randomUUID(),
    ...event,
  });
}

function emitOutboxEvent(
  store: PaymentsStoreData,
  input: {
    eventKey: string;
    aggregateType: 'ORDER' | 'PAYMENT';
    aggregateId: string;
    eventType: string;
    payload: Record<string, unknown>;
    occurredAt?: string;
  }
): void {
  try {
    if (!Array.isArray(store.outboxEvents)) {
      store.outboxEvents = [];
    }
    if (store.outboxEvents.some((ev) => ev.eventKey === input.eventKey)) {
      return;
    }
    store.outboxEvents.unshift({
      id: crypto.randomUUID(),
      eventKey: input.eventKey,
      aggregateType: input.aggregateType,
      aggregateId: input.aggregateId,
      eventType: input.eventType,
      payload: input.payload,
      createdAt: input.occurredAt ?? new Date().toISOString(),
      deliveryStatus: 'PENDING',
    });
  } catch {
    // Outbox persistence must never roll back verified payment transitions
  }
}

function hydrateStoreData(store: PaymentsStoreData): PaymentsStoreData {
  if (!Array.isArray(store.outboxEvents)) store.outboxEvents = [];
  if (!store.processedVerificationKeys || typeof store.processedVerificationKeys !== 'object') {
    store.processedVerificationKeys = {};
  }

  for (const order of store.orders) {
    const req =
      store.paymentRequests.find(
        (r) => r.orderId === order.id && r.purpose !== 'COD_BALANCE'
      ) ?? null;

    const { amountPaidInr, amountRemainingInr } = computeOrderPaidAndRemaining(order, req);
    if (typeof order.amountPaidInr !== 'number') order.amountPaidInr = amountPaidInr;
    if (typeof order.amountRemainingInr !== 'number') order.amountRemainingInr = amountRemainingInr;
    if (order.paymentConfirmedAt === undefined) {
      order.paymentConfirmedAt =
        order.paymentStatus === 'PAID' || order.paymentStatus === 'PARTIALLY_PAID'
          ? req?.verifiedAt ?? order.updatedAt
          : null;
    }
    if (order.verifiedUtr === undefined) order.verifiedUtr = req?.verifiedUtr ?? null;
    if (order.verificationSource === undefined) {
      order.verificationSource = req?.verificationSource ?? null;
    }
    if (order.verifiedByStaffId === undefined) {
      order.verifiedByStaffId = req?.verifiedByStaffId ?? null;
    }
    if (order.inventoryCommittedAt === undefined) {
      order.inventoryCommittedAt =
        order.orderStatus !== 'PENDING' && order.orderStatus !== 'CANCELLED'
          ? order.paymentConfirmedAt ?? order.updatedAt
          : null;
    }
    if (order.inventoryRestoredAt === undefined) order.inventoryRestoredAt = null;
    if (typeof order.requiresPaymentReview !== 'boolean') {
      order.requiresPaymentReview =
        order.paymentStatus === 'PARTIALLY_PAID' && order.paymentMethod !== 'COD_ADVANCE';
    }
    if (!Array.isArray(order.timeline) || order.timeline.length === 0) {
      order.timeline = [
        {
          id: crypto.randomUUID(),
          stage: 'ORDER_PLACED',
          label: 'Order Placed',
          description: `Order ${order.orderNumber} placed via ${order.paymentMethod}.`,
          actorRole: 'CUSTOMER',
          occurredAt: order.createdAt,
        },
      ];
      if (req?.submittedAt && req.submittedUtr) {
        appendOrderTimelineEvent(order, {
          stage: 'PAYMENT_SUBMITTED',
          label: 'Payment Proof Submitted',
          description: `UTR ${req.submittedUtr} submitted for bank verification.`,
          actorRole: 'CUSTOMER',
          occurredAt: req.submittedAt,
        });
      }
      if (order.paymentConfirmedAt && (order.paymentStatus === 'PAID' || order.paymentStatus === 'PARTIALLY_PAID')) {
        appendOrderTimelineEvent(order, {
          stage: 'PAYMENT_CONFIRMED',
          label: 'Payment Confirmed',
          description: `Received ₹${order.amountPaidInr.toLocaleString('en-IN')} verified.`,
          actorRole: 'ADMIN',
          occurredAt: order.paymentConfirmedAt,
        });
      }
    }
  }

  return store;
}

let writeQueue: Promise<void> = Promise.resolve();

async function readStore(): Promise<PaymentsStoreData> {
  const storeFile = resolveConfiguredDataPath('looktop-payments-store.json', STORE_FILE);
  try {
    const raw = await fs.readFile(storeFile, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PaymentsStoreData>;
    return hydrateStoreData({
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      paymentRequests: Array.isArray(parsed.paymentRequests) ? parsed.paymentRequests : [],
      ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
      auditEvents: Array.isArray(parsed.auditEvents) ? parsed.auditEvents : [],
      outboxEvents: Array.isArray(parsed.outboxEvents) ? parsed.outboxEvents : [],
      processedWebhookIds: Array.isArray(parsed.processedWebhookIds)
        ? parsed.processedWebhookIds
        : [],
      processedVerificationKeys:
        parsed.processedVerificationKeys && typeof parsed.processedVerificationKeys === 'object'
          ? parsed.processedVerificationKeys
          : {},
      codPolicy: parsed.codPolicy ?? defaultCodPolicy(),
    });
  } catch {
    return emptyStore();
  }
}

async function writeStore(data: PaymentsStoreData): Promise<void> {
  const storeFile = resolveConfiguredDataPath('looktop-payments-store.json', STORE_FILE);
  const tmpFile = `${storeFile}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpFile, storeFile);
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
    // Once stock is committed in catalog-store, never subtract it again as a temporary reservation
    if (order.inventoryCommittedAt) continue;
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
  const usedInReq = store.paymentRequests.some(
    (req) =>
      req.id !== currentPaymentRequestId &&
      ((req.verifiedUtr && normalizeUtr(req.verifiedUtr) === normalized) ||
        (req.submittedUtr &&
          normalizeUtr(req.submittedUtr) === normalized &&
          req.status !== 'PAYMENT_FAILED' &&
          req.status !== 'EXPIRED'))
  );
  if (usedInReq) return true;

  return store.ledger.some(
    (entry) =>
      entry.paymentRequestId &&
      entry.paymentRequestId !== currentPaymentRequestId &&
      entry.direction === 'CREDIT' &&
      entry.utrReference &&
      normalizeUtr(entry.utrReference) === normalized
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
      amountPaidInr: 0,
      amountRemainingInr: totals.totalAmountInr,
      paymentConfirmedAt: null,
      verifiedUtr: null,
      verificationSource: null,
      verifiedByStaffId: null,
      inventoryCommittedAt: null,
      inventoryRestoredAt: null,
      requiresPaymentReview: false,
      timeline: [
        {
          id: crypto.randomUUID(),
          stage: 'ORDER_PLACED',
          label: 'Order Placed',
          description:
            input.paymentMethod === 'COD_ADVANCE'
              ? `Order ${orderNumber} placed. Awaiting ₹${totals.codAdvanceRequiredInr} COD advance payment.`
              : `Order ${orderNumber} placed via ${input.paymentMethod}. Awaiting ₹${totals.payableNowInr} payment.`,
          actorRole: 'CUSTOMER',
          occurredAt: now.toISOString(),
        },
      ],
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
    emitOutboxEvent(store, {
      eventKey: `order.placed:${order.id}`,
      aggregateType: 'ORDER',
      aggregateId: order.id,
      eventType: 'order.placed',
      payload: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        paymentMethod: order.paymentMethod,
        totalAmountInr: order.totalAmountInr,
      },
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

function sanitizeOrderForCustomer(order: LookTopOrder) {
  const {
    verifiedByStaffId: _staff,
    verificationSource: _src,
    idempotencyKey: _idemp,
    ...rest
  } = order;
  return {
    ...rest,
    customerPhone:
      order.customerPhone && order.customerPhone.length >= 4
        ? `••••••${order.customerPhone.slice(-4)}`
        : '••••',
    shippingAddress: {
      ...order.shippingAddress,
      phone:
        order.shippingAddress.phone && order.shippingAddress.phone.length >= 4
          ? `••••••${order.shippingAddress.phone.slice(-4)}`
          : '••••',
    },
  };
}

function sanitizePaymentRequestForCustomer(req: LookTopPaymentRequest) {
  const { verifiedByStaffId: _staff, verificationSource: _src, ...rest } = req;
  return rest;
}

export interface CustomerTrackingStep {
  key:
    | 'ORDER_PLACED'
    | 'PAYMENT_CONFIRMED'
    | 'ORDER_CONFIRMED'
    | 'PROCESSING'
    | 'PACKED'
    | 'SHIPPED'
    | 'OUT_FOR_DELIVERY'
    | 'DELIVERED';
  label: string;
  status: 'completed' | 'active' | 'pending' | 'issue';
  occurredAt: string | null;
  description: string;
  courierPartner?: string | null;
  trackingNumber?: string | null;
}

export interface OrderAccessAuth {
  customerId?: string | null;
  customerEmail?: string | null;
  verifiedCustomerPhone?: string | null;
  verifiedGuestPhone?: string | null;
  guestOrderRefs?: string[];
}

function normalizePhoneDigits(raw: string | null | undefined): string {
  const digits = (raw || '').replace(/[^0-9]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits.slice(-10);
}

function normalizeLookupRef(raw: string | null | undefined): string {
  return (raw || '').trim().replace(/^#/, '').toUpperCase();
}

export function isOrderAccessibleByCaller(
  order: Pick<LookTopOrder, 'id' | 'orderNumber' | 'customerId' | 'customerEmail' | 'customerPhone' | 'shippingAddress'>,
  auth: OrderAccessAuth
): boolean {
  if (auth.customerId && order.customerId && order.customerId === auth.customerId) {
    return true;
  }
  const authEmail = auth.customerEmail?.trim().toLowerCase();
  if (authEmail && order.customerEmail && order.customerEmail.trim().toLowerCase() === authEmail) {
    return true;
  }
  const orderPhone = normalizePhoneDigits(order.customerPhone || order.shippingAddress?.phone);
  if (auth.verifiedCustomerPhone && orderPhone && normalizePhoneDigits(auth.verifiedCustomerPhone) === orderPhone) {
    return true;
  }
  if (auth.verifiedGuestPhone && orderPhone && normalizePhoneDigits(auth.verifiedGuestPhone) === orderPhone) {
    return true;
  }
  if (Array.isArray(auth.guestOrderRefs) && auth.guestOrderRefs.length > 0) {
    const idNorm = normalizeLookupRef(order.id);
    const numNorm = normalizeLookupRef(order.orderNumber);
    return auth.guestOrderRefs.some((ref) => {
      const n = normalizeLookupRef(ref);
      return n === idNorm || n === numNorm;
    });
  }
  return false;
}

export function buildCustomerTrackingSteps(
  order: LookTopOrder,
  req: LookTopPaymentRequest | null
): CustomerTrackingStep[] {
  const events = Array.isArray(order.timeline) ? order.timeline : [];
  const findEvent = (stage: OrderTimelineEvent['stage']) =>
    events.find((e) => e.stage === stage) ?? null;

  const isCodAdvance = order.paymentMethod === 'COD_ADVANCE';
  const paymentVerified =
    order.paymentStatus === 'PAID' ||
    (isCodAdvance && order.codAdvancePaidInr > 0);
  const paymentIssue =
    order.paymentStatus === 'PAYMENT_FAILED' ||
    order.paymentStatus === 'EXPIRED';
  const paymentSubmitted =
    order.paymentStatus === 'UNDER_VERIFICATION' ||
    order.paymentStatus === 'PAYMENT_SUBMITTED';

  const statusOrder: OrderStatus[] = [
    'PENDING',
    'CONFIRMED',
    'PROCESSING',
    'PACKED',
    'SHIPPED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
  ];
  const currentRank = statusOrder.indexOf(order.orderStatus);
  const isClosed =
    order.orderStatus === 'CANCELLED' ||
    order.orderStatus === 'RETURNED' ||
    order.orderStatus === 'CANCELLATION_REQUESTED' ||
    order.orderStatus === 'RETURN_REQUESTED';

  const confirmEv = findEvent('ORDER_CONFIRMED');
  const payEv = findEvent('PAYMENT_CONFIRMED');
  const submitEv = findEvent('PAYMENT_SUBMITTED');
  const procEv = findEvent('PROCESSING');
  const packEv = findEvent('PACKED');
  const shipEv = findEvent('SHIPPED');
  const outEv = findEvent('OUT_FOR_DELIVERY');
  const delivEv = findEvent('DELIVERED');

  const resolveStageStatus = (
    requiredRank: number,
    explicitEvent: OrderTimelineEvent | null
  ): CustomerTrackingStep['status'] => {
    if (isClosed) {
      return explicitEvent ? 'completed' : 'pending';
    }
    if (currentRank > requiredRank) return 'completed';
    if (currentRank === requiredRank) {
      return order.orderStatus === 'DELIVERED' ? 'completed' : 'active';
    }
    return 'pending';
  };

  const confirmRank = statusOrder.indexOf('CONFIRMED');
  const procRank = statusOrder.indexOf('PROCESSING');
  const packRank = statusOrder.indexOf('PACKED');
  const shipRank = statusOrder.indexOf('SHIPPED');
  const outRank = statusOrder.indexOf('OUT_FOR_DELIVERY');
  const delivRank = statusOrder.indexOf('DELIVERED');

  return [
    {
      key: 'ORDER_PLACED',
      label: 'Order Placed',
      status: 'completed',
      occurredAt: order.createdAt,
      description: `Order ${order.orderNumber} received (${order.items.reduce((a, i) => a + i.quantity, 0)} item${order.items.reduce((a, i) => a + i.quantity, 0) === 1 ? '' : 's'}, ₹${order.totalAmountInr.toLocaleString('en-IN')}).`,
    },
    {
      key: 'PAYMENT_CONFIRMED',
      label: isCodAdvance ? 'COD Advance Confirmed' : 'Payment Confirmed',
      status: paymentVerified
        ? 'completed'
        : paymentIssue
        ? 'issue'
        : paymentSubmitted
        ? 'active'
        : 'active',
      occurredAt: paymentVerified
        ? payEv?.occurredAt ?? order.paymentConfirmedAt ?? req?.verifiedAt ?? null
        : paymentSubmitted
        ? submitEv?.occurredAt ?? req?.submittedAt ?? null
        : paymentIssue
        ? req?.updatedAt ?? order.updatedAt
        : null,
      description: paymentVerified
        ? payEv?.description ??
          (isCodAdvance
            ? `₹${order.codAdvancePaidInr} COD advance verified. ₹${order.codRemainingDueInr.toLocaleString('en-IN')} payable on delivery.`
            : `₹${order.amountPaidInr.toLocaleString('en-IN')} payment confirmed.`)
        : paymentIssue
        ? order.paymentStatus === 'EXPIRED'
          ? 'Payment session expired before verification.'
          : req?.rejectionReason || 'Payment verification failed or was rejected.'
        : order.paymentStatus === 'PARTIALLY_PAID'
        ? `Partial payment ₹${order.amountPaidInr.toLocaleString('en-IN')} verified. Remaining ₹${order.amountRemainingInr.toLocaleString('en-IN')} pending.`
        : paymentSubmitted
        ? `Transaction reference ${req?.submittedUtr || ''} submitted — awaiting bank verification.`
        : 'Awaiting payment and UTR submission.',
    },
    {
      key: 'ORDER_CONFIRMED',
      label: 'Order Confirmed',
      status: resolveStageStatus(confirmRank, confirmEv),
      occurredAt:
        confirmEv?.occurredAt ??
        (!isClosed && currentRank >= confirmRank ? order.paymentConfirmedAt ?? req?.verifiedAt ?? null : null),
      description:
        confirmEv?.description ??
        (!isClosed && currentRank >= confirmRank
          ? 'Order confirmed and queued for warehouse processing.'
          : 'Awaiting payment confirmation.'),
    },
    {
      key: 'PROCESSING',
      label: 'Processing',
      status: resolveStageStatus(procRank, procEv),
      occurredAt: procEv?.occurredAt ?? null,
      description:
        procEv?.description ??
        (currentRank === procRank && !isClosed
          ? 'Quality inspection and preparation in progress.'
          : currentRank > procRank && !isClosed
          ? 'Processing completed.'
          : 'Pending.'),
    },
    {
      key: 'PACKED',
      label: 'Packed',
      status: resolveStageStatus(packRank, packEv),
      occurredAt: packEv?.occurredAt ?? null,
      description:
        packEv?.description ??
        (currentRank === packRank && !isClosed
          ? 'Order packed and awaiting courier pickup.'
          : currentRank > packRank && !isClosed
          ? 'Order packed.'
          : 'Pending.'),
    },
    {
      key: 'SHIPPED',
      label: 'Shipped',
      status: resolveStageStatus(shipRank, shipEv),
      occurredAt: shipEv?.occurredAt ?? null,
      description:
        shipEv?.description ??
        (currentRank >= shipRank && !isClosed && order.courierPartner
          ? `Dispatched via ${order.courierPartner}${order.trackingNumber ? ` (${order.trackingNumber})` : ''}.`
          : currentRank >= shipRank && !isClosed
          ? 'Dispatched from LookTop fulfilment.'
          : 'Pending dispatch.'),
      courierPartner: order.courierPartner ?? null,
      trackingNumber: order.trackingNumber ?? null,
    },
    {
      key: 'OUT_FOR_DELIVERY',
      label: 'Out for Delivery',
      status: resolveStageStatus(outRank, outEv),
      occurredAt: outEv?.occurredAt ?? null,
      description:
        outEv?.description ??
        (currentRank === outRank && !isClosed
          ? 'Courier partner is out for delivery.'
          : currentRank > outRank && !isClosed
          ? 'Out-for-delivery completed.'
          : 'Pending.'),
    },
    {
      key: 'DELIVERED',
      label: 'Delivered',
      status: resolveStageStatus(delivRank, delivEv),
      occurredAt: delivEv?.occurredAt ?? null,
      description:
        delivEv?.description ??
        (order.orderStatus === 'DELIVERED'
          ? 'Order delivered successfully.'
          : 'Not yet delivered.'),
    },
  ];
}

export async function getAuthorizedOrderSnapshot(
  orderRef: string,
  auth: OrderAccessAuth
): Promise<
  | {
      status: 'OK';
      order: ReturnType<typeof sanitizeOrderForCustomer>;
      paymentRequests: ReturnType<typeof sanitizePaymentRequestForCustomer>[];
      trackingSteps: CustomerTrackingStep[];
      codPolicy: CodPolicyConfig;
      beneficiary: ReturnType<typeof getPublicBeneficiarySummary>;
    }
  | { status: 'NOT_FOUND' }
  | { status: 'FORBIDDEN' }
> {
  return await withStoreLock(async (store) => {
    const targetNorm = normalizeLookupRef(orderRef);
    const order = store.orders.find(
      (o) =>
        normalizeLookupRef(o.id) === targetNorm ||
        normalizeLookupRef(o.orderNumber) === targetNorm
    );
    if (!order) return { status: 'NOT_FOUND' as const };

    if (!isOrderAccessibleByCaller(order, auth)) {
      return { status: 'FORBIDDEN' as const };
    }

    const paymentRequests = store.paymentRequests
      .filter((r) => r.orderId === order.id)
      .map(sanitizePaymentRequestForCustomer);
    const primaryReq =
      store.paymentRequests.find(
        (r) => r.orderId === order.id && r.purpose !== 'COD_BALANCE'
      ) ?? null;

    return {
      status: 'OK' as const,
      order: sanitizeOrderForCustomer(order),
      paymentRequests,
      trackingSteps: buildCustomerTrackingSteps(order, primaryReq),
      codPolicy: store.codPolicy,
      beneficiary: getPublicBeneficiarySummary(),
    };
  });
}

export async function listAuthorizedOrdersForCaller(auth: OrderAccessAuth) {
  return await withStoreLock(async (store) => {
    const matched = store.orders
      .filter((ord) => isOrderAccessibleByCaller(ord, auth))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    return matched.map((ord) => {
      const req =
        store.paymentRequests.find(
          (r) => r.orderId === ord.id && r.purpose !== 'COD_BALANCE'
        ) ?? null;
      return {
        order: sanitizeOrderForCustomer(ord),
        paymentRequest: req ? sanitizePaymentRequestForCustomer(req) : null,
        trackingSteps: buildCustomerTrackingSteps(ord, req),
      };
    });
  });
}

export async function findMatchingOrderForGuestOtp(
  orderRef: string,
  phone: string
): Promise<{ matched: true; orderNumber: string; phone: string } | { matched: false }> {
  const normRef = normalizeLookupRef(orderRef);
  const normPhone = normalizePhoneDigits(phone);
  if (!normRef || !/^[6-9][0-9]{9}$/.test(normPhone)) {
    return { matched: false };
  }

  return await withStoreLock(async (store) => {
    const order = store.orders.find(
      (o) =>
        normalizeLookupRef(o.id) === normRef ||
        normalizeLookupRef(o.orderNumber) === normRef
    );
    if (!order) return { matched: false as const };
    const orderPhone = normalizePhoneDigits(order.customerPhone || order.shippingAddress?.phone);
    if (orderPhone !== normPhone) {
      return { matched: false as const };
    }
    return {
      matched: true as const,
      orderNumber: order.orderNumber,
      phone: orderPhone,
    };
  });
}

export async function getOrderPaymentSnapshot(orderId: string) {
  return await withStoreLock(async (store) => {
    const order = store.orders.find(
      (o) => o.id === orderId || o.orderNumber === orderId
    );
    if (!order) return null;

    const paymentRequests = store.paymentRequests
      .filter((r) => r.orderId === order.id)
      .map(sanitizePaymentRequestForCustomer);
    const primaryReq =
      store.paymentRequests.find(
        (r) => r.orderId === order.id && r.purpose !== 'COD_BALANCE'
      ) ?? null;

    return {
      order: sanitizeOrderForCustomer(order),
      paymentRequests,
      trackingSteps: buildCustomerTrackingSteps(order, primaryReq),
      codPolicy: store.codPolicy,
      beneficiary: getPublicBeneficiarySummary(),
    };
  });
}

export async function listOrdersForCustomerSession(input: {
  customerId: string;
  customerEmail?: string | null;
  verifiedPhone?: string | null;
}) {
  return await listAuthorizedOrdersForCaller({
    customerId: input.customerId,
    customerEmail: input.customerEmail,
    verifiedCustomerPhone: input.verifiedPhone,
  });
}

export async function submitCustomerPaymentProof(input: {
  paymentRequestId: string;
  utr: string;
  screenshotDataUrl?: string | null;
  callerAuth?: OrderAccessAuth;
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

    if (input.callerAuth && !isOrderAccessibleByCaller(order, input.callerAuth)) {
      return {
        ok: false as const,
        status: 403,
        code: 'UNAUTHORIZED_PAYMENT_SUBMISSION',
        message:
          'You are not authorized to submit payment proof for this order. Sign in or verify your mobile number on Track Order.',
      };
    }

    if (
      req.status === 'PAID' ||
      order.paymentStatus === 'PAID' ||
      (order.paymentMethod === 'COD_ADVANCE' && order.codAdvancePaidInr > 0)
    ) {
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
    appendOrderTimelineEvent(order, {
      stage: 'PAYMENT_SUBMITTED',
      label: 'Payment Proof Submitted',
      description: `Transaction reference ${utr} submitted for bank verification.`,
      actorRole: 'CUSTOMER',
      occurredAt: now,
    });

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

    emitOutboxEvent(store, {
      eventKey: `payment.submitted:${req.id}:${utr}`,
      aggregateType: 'PAYMENT',
      aggregateId: req.id,
      eventType: 'payment.submitted',
      payload: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        paymentRequestId: req.id,
        utr,
      },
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
  idempotencyKey?: string | null;
  allowPartial?: boolean;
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

    // 1b. Admin verification Idempotency-Key deduplication
    const scopedIdempKey = input.idempotencyKey?.trim()
      ? `${req.id}:${input.idempotencyKey.trim()}`
      : null;
    if (scopedIdempKey && store.processedVerificationKeys[scopedIdempKey]) {
      return {
        ok: true as const,
        deduplicated: true,
        order,
        paymentRequest: req,
        message: 'Duplicate verification attempt safely ignored via idempotency key.',
      };
    }

    // Duplicate credit prevention if already fully verified
    if (req.status === 'PAID') {
      if (req.verifiedUtr && normalizeUtr(req.verifiedUtr) !== utr) {
        return {
          ok: false as const,
          status: 409,
          code: 'ALREADY_PAID',
          message: `This payment request is already verified under UTR ${req.verifiedUtr}.`,
        };
      }
      if (scopedIdempKey) {
        store.processedVerificationKeys[scopedIdempKey] = {
          paymentRequestId: req.id,
          orderId: order.id,
          utr,
          amountInr: req.verifiedAmountInr ?? req.expectedAmountInr,
          recordedAt: new Date().toISOString(),
        };
      }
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
      appendOrderTimelineEvent(order, {
        stage: 'PAYMENT_REJECTED',
        label: 'Payment Verification Failed',
        description: req.rejectionReason,
        actorRole: input.actorRole,
        occurredAt: now,
      });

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
        idempotencyKey: input.idempotencyKey?.trim() || null,
        reason: req.rejectionReason,
        occurredAt: now,
      });

      emitOutboxEvent(store, {
        eventKey: `payment.failed:${req.id}:${utr}`,
        aggregateType: 'PAYMENT',
        aggregateId: req.id,
        eventType: 'payment.rejected',
        payload: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          reason: req.rejectionReason,
        },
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

    // 4. Authoritative expected vs previously received vs received vs remaining reconciliation
    const receivedInr = Number(input.amountInr);
    if (!Number.isFinite(receivedInr) || receivedInr <= 0) {
      return {
        ok: false as const,
        status: 422,
        code: 'INVALID_AMOUNT',
        message: 'Received verification amount must be greater than ₹0.',
      };
    }

    const expectedCents = Math.round(req.expectedAmountInr * 100);
    const previouslyReceivedInr =
      req.status === 'PARTIALLY_PAID' ? Math.max(0, Number(req.verifiedAmountInr ?? 0)) : 0;
    const prevCents = Math.round(previouslyReceivedInr * 100);
    const receivedCents = Math.round(receivedInr * 100);
    const remainingCents = Math.max(0, expectedCents - prevCents);
    const remainingInr = Number((remainingCents / 100).toFixed(2));

    if (receivedCents > remainingCents) {
      return {
        ok: false as const,
        status: 422,
        code: 'OVERPAYMENT_DETECTED',
        message: `Received ₹${receivedInr} exceeds remaining expected payment ₹${remainingInr}.`,
      };
    }

    if (receivedCents < remainingCents && !input.allowPartial) {
      return {
        ok: false as const,
        status: 422,
        code: 'AMOUNT_MISMATCH',
        message: `Expected ₹${remainingInr} remaining (request total ₹${req.expectedAmountInr}, previously received ₹${previouslyReceivedInr}), but received ₹${receivedInr}.`,
      };
    }

    // 5. Enforce global unique UTR across all ledger credits & active payment requests
    const utrAlreadyCreditedInLedger = store.ledger.some(
      (entry) =>
        entry.direction === 'CREDIT' &&
        entry.utrReference &&
        normalizeUtr(entry.utrReference) === utr
    );
    if (utrAlreadyCreditedInLedger || isUtrUsedElsewhere(store, utr, req.id)) {
      return {
        ok: false as const,
        status: 409,
        code: 'DUPLICATE_UTR',
        message: `UTR ${utr} is already credited/bound to an order and cannot be reused.`,
      };
    }

    const now = new Date().toISOString();
    const prevReqStatus = req.status;
    const prevOrderStatus = order.orderStatus;
    const prevOrderPayStatus = order.paymentStatus;

    // 5b. Partial payment reconciliation path (retains PARTIALLY_PAID + requires admin review; never auto-confirms order)
    if (receivedCents < remainingCents && input.allowPartial) {
      const cumulativePaidInr = Number(((prevCents + receivedCents) / 100).toFixed(2));
      const newRemainingInr = Math.max(
        0,
        Number(((expectedCents - prevCents - receivedCents) / 100).toFixed(2))
      );

      req.status = 'PARTIALLY_PAID';
      req.submittedUtr = req.submittedUtr ?? utr;
      req.verifiedAmountInr = cumulativePaidInr;
      req.verifiedUtr = utr;
      req.verificationSource = input.source;
      req.verifiedByStaffId = input.actorId;
      req.verifiedAt = now;
      req.rejectionReason = null;
      req.additionalInfoRequested = `Partial credit ₹${receivedInr} verified (UTR ${utr}). Remaining balance ₹${newRemainingInr} pending verification.`;
      req.updatedAt = now;

      if (req.purpose === 'COD_ADVANCE') {
        order.codAdvancePaidInr = cumulativePaidInr;
        order.codRemainingDueInr = Math.max(0, order.totalAmountInr - cumulativePaidInr);
      }
      order.paymentStatus = 'PARTIALLY_PAID';
      order.amountPaidInr = cumulativePaidInr;
      order.amountRemainingInr = Math.max(0, order.totalAmountInr - cumulativePaidInr);
      order.verifiedUtr = utr;
      order.verificationSource = input.source;
      order.verifiedByStaffId = input.actorId;
      order.requiresPaymentReview = true;
      order.reservationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      order.updatedAt = now;

      appendOrderTimelineEvent(order, {
        stage: 'PAYMENT_PARTIALLY_VERIFIED',
        label: 'Partial Payment Received',
        description: `Verified partial credit ₹${receivedInr} (UTR ${utr}). Remaining ₹${newRemainingInr} awaits verification.`,
        actorRole: input.actorRole,
        occurredAt: now,
      });

      store.ledger.push({
        id: crypto.randomUUID(),
        orderId: order.id,
        paymentRequestId: req.id,
        entryType: 'PARTIAL_PAYMENT_COLLECTED',
        direction: 'CREDIT',
        amountInr: receivedInr,
        utrReference: utr,
        verificationSource: input.source,
        actorId: input.actorId,
        note: input.note || `Partial payment ₹${receivedInr} verified; remaining request due ₹${newRemainingInr}`,
        createdAt: now,
      });

      store.auditEvents.unshift({
        id: crypto.randomUUID(),
        orderId: order.id,
        paymentRequestId: req.id,
        staffId: input.actorId,
        staffRole: input.actorRole,
        action: 'PARTIAL_PAYMENT_VERIFIED',
        previousStatus: `${prevOrderStatus}/${prevReqStatus}`,
        newStatus: `${order.orderStatus}/${order.paymentStatus}`,
        transactionReference: utr,
        idempotencyKey: input.idempotencyKey?.trim() || null,
        reason: input.note || `Partial payment ₹${receivedInr} reconciled; ₹${newRemainingInr} remaining`,
        occurredAt: now,
      });

      emitOutboxEvent(store, {
        eventKey: `payment.partially_verified:${req.id}:${utr}`,
        aggregateType: 'PAYMENT',
        aggregateId: req.id,
        eventType: 'payment.partially_verified',
        payload: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          receivedInr,
          cumulativePaidInr,
          remainingInr: newRemainingInr,
          utr,
        },
        occurredAt: now,
      });

      if (scopedIdempKey) {
        store.processedVerificationKeys[scopedIdempKey] = {
          paymentRequestId: req.id,
          orderId: order.id,
          utr,
          amountInr: receivedInr,
          recordedAt: now,
        };
      }

      try {
        await recordAdminAuditEvent({
          actorStaffId: input.actorId,
          actorEmail: input.actorId,
          actorRole: input.actorRole,
          action: 'PARTIAL_PAYMENT_VERIFIED',
          targetType: 'PAYMENT_REQUEST',
          targetId: req.id,
          previousValue: { orderStatus: prevOrderStatus, paymentStatus: prevOrderPayStatus },
          updatedValue: {
            orderStatus: order.orderStatus,
            paymentStatus: order.paymentStatus,
            amountPaidInr: order.amountPaidInr,
            amountRemainingInr: order.amountRemainingInr,
            utr,
          },
          ipAddress: 'server',
        });
      } catch {
        // Admin audit sync failure must not roll back verified credit
      }

      return {
        ok: true as const,
        deduplicated: false,
        partial: true,
        order,
        paymentRequest: req,
        message: `Partial credit ₹${receivedInr} verified. Order stays PENDING review with ₹${newRemainingInr} remaining on payment request.`,
      };
    }

    // 6. Exact remaining amount received -> commit inventory once (or handle late expired/exhausted stock cleanly)
    let stockCommittedOk = Boolean(order.inventoryCommittedAt);
    let lateOutOfStockReason: string | null = null;

    if (!stockCommittedOk) {
      const commitRes = await commitOrderInventoryOnce({
        orderNumber: order.orderNumber,
        items: order.items,
        actorId: input.actorId,
      });
      if (commitRes.ok) {
        stockCommittedOk = true;
        order.inventoryCommittedAt = now;
      } else {
        lateOutOfStockReason = commitRes.message;
      }
    }

    if (!stockCommittedOk) {
      req.status = 'REFUND_PENDING';
      req.verifiedAmountInr = req.expectedAmountInr;
      req.verifiedUtr = utr;
      req.verificationSource = input.source;
      req.verifiedByStaffId = input.actorId;
      req.verifiedAt = now;
      req.updatedAt = now;

      order.paymentStatus = 'REFUND_PENDING';
      order.amountPaidInr = req.expectedAmountInr;
      order.amountRemainingInr = 0;
      order.paymentConfirmedAt = now;
      order.verifiedUtr = utr;
      order.verificationSource = input.source;
      order.verifiedByStaffId = input.actorId;
      order.advanceRefundDueInr = req.expectedAmountInr;
      order.updatedAt = now;

      appendOrderTimelineEvent(order, {
        stage: 'REFUND_PENDING',
        label: 'Refund Due (Stock Exhausted)',
        description:
          lateOutOfStockReason ||
          'Payment arrived after stock sold out. Refund queued.',
        actorRole: input.actorRole,
        occurredAt: now,
      });

      store.ledger.push(
        {
          id: crypto.randomUUID(),
          orderId: order.id,
          paymentRequestId: req.id,
          entryType:
            req.purpose === 'COD_ADVANCE' ? 'ADVANCE_COLLECTED' : 'FULL_PAYMENT_COLLECTED',
          direction: 'CREDIT',
          amountInr: receivedInr,
          utrReference: utr,
          verificationSource: input.source,
          actorId: input.actorId,
          note: 'Late payment received after stock exhaustion',
          createdAt: now,
        },
        {
          id: crypto.randomUUID(),
          orderId: order.id,
          paymentRequestId: req.id,
          entryType: 'REFUND_DUE',
          direction: 'DEBIT',
          amountInr: req.expectedAmountInr,
          utrReference: utr,
          verificationSource: input.source,
          actorId: input.actorId,
          note: lateOutOfStockReason || 'Refund due because inventory sold out after reservation expiry',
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
        idempotencyKey: input.idempotencyKey?.trim() || null,
        reason: lateOutOfStockReason || 'Late payment received after inventory sold out; flagged for refund.',
        occurredAt: now,
      });

      emitOutboxEvent(store, {
        eventKey: `refund.initiated:${order.id}:${utr}`,
        aggregateType: 'ORDER',
        aggregateId: order.id,
        eventType: 'refund.initiated',
        payload: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          amountInr: req.expectedAmountInr,
          utr,
        },
        occurredAt: now,
      });

      if (scopedIdempKey) {
        store.processedVerificationKeys[scopedIdempKey] = {
          paymentRequestId: req.id,
          orderId: order.id,
          utr,
          amountInr: receivedInr,
          recordedAt: now,
        };
      }

      return {
        ok: true as const,
        deduplicated: false,
        latePaymentOutOfStock: true,
        order,
        paymentRequest: req,
        message: 'Late payment reconciled; inventory unavailable so order marked REFUND_PENDING.',
      };
    }

    // 7. Mark verified and synchronize separate Payment vs Order states cleanly
    req.status = 'PAID';
    req.submittedUtr = req.submittedUtr ?? utr;
    req.verifiedAmountInr = req.expectedAmountInr;
    req.verifiedUtr = utr;
    req.verificationSource = input.source;
    req.verifiedByStaffId = input.actorId;
    req.verifiedAt = now;
    req.rejectionReason = null;
    req.additionalInfoRequested = null;
    req.updatedAt = now;

    if (req.purpose === 'COD_ADVANCE') {
      order.codAdvancePaidInr = req.expectedAmountInr;
      order.codRemainingDueInr = Math.max(0, order.totalAmountInr - order.codAdvancePaidInr);
      order.amountPaidInr = order.codAdvancePaidInr + order.codCollectedAtDeliveryInr;
      order.amountRemainingInr = order.codRemainingDueInr;
      order.paymentStatus =
        order.codRemainingDueInr === 0 ? 'PAID' : 'PARTIALLY_PAID';
    } else {
      order.paymentStatus = 'PAID';
      order.amountPaidInr = order.totalAmountInr;
      order.amountRemainingInr = 0;
    }

    order.paymentConfirmedAt = now;
    order.verifiedUtr = utr;
    order.verificationSource = input.source;
    order.verifiedByStaffId = input.actorId;
    order.requiresPaymentReview = false;

    // Validated lifecycle transition: only confirm from PENDING or recovered CANCELLED (never regress or auto-ship)
    const transitionedToConfirmed =
      order.orderStatus === 'PENDING' || order.orderStatus === 'CANCELLED';
    if (transitionedToConfirmed) {
      order.orderStatus = 'CONFIRMED';
    }
    order.updatedAt = now;

    appendOrderTimelineEvent(order, {
      stage: 'PAYMENT_CONFIRMED',
      label: 'Payment Confirmed',
      description:
        req.purpose === 'COD_ADVANCE'
          ? `₹${order.codAdvancePaidInr.toLocaleString('en-IN')} COD advance verified (UTR ${utr}). Remaining ₹${order.codRemainingDueInr.toLocaleString('en-IN')} payable on delivery.`
          : `Full payment ₹${order.totalAmountInr.toLocaleString('en-IN')} verified (UTR ${utr}).`,
      actorRole: input.actorRole,
      occurredAt: now,
    });

    if (transitionedToConfirmed) {
      appendOrderTimelineEvent(order, {
        stage: 'ORDER_CONFIRMED',
        label: 'Order Confirmed',
        description: `Order ${order.orderNumber} confirmed and queued for LookTop packing.`,
        actorRole: input.actorRole,
        occurredAt: now,
      });
    }

    store.ledger.push({
      id: crypto.randomUUID(),
      orderId: order.id,
      paymentRequestId: req.id,
      entryType:
        req.purpose === 'COD_ADVANCE' ? 'ADVANCE_COLLECTED' : 'FULL_PAYMENT_COLLECTED',
      direction: 'CREDIT',
      amountInr: receivedInr,
      utrReference: utr,
      verificationSource: input.source,
      actorId: input.actorId,
      note:
        input.note ||
        (req.purpose === 'COD_ADVANCE'
          ? `₹${order.codAdvancePaidInr} COD advance verified; ₹${order.codRemainingDueInr} payable on delivery`
          : `Order payment ₹${order.totalAmountInr} verified`),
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
      previousStatus: `${prevOrderStatus}/${prevOrderPayStatus} (${prevReqStatus})`,
      newStatus: `${order.orderStatus}/${order.paymentStatus} (PAID)`,
      transactionReference: utr,
      idempotencyKey: input.idempotencyKey?.trim() || null,
      reason: input.note || `Verified via ${input.source}`,
      occurredAt: now,
    });

    emitOutboxEvent(store, {
      eventKey: `payment.verified:${req.id}:${utr}`,
      aggregateType: 'PAYMENT',
      aggregateId: req.id,
      eventType: 'payment.verified',
      payload: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        amountPaidInr: order.amountPaidInr,
        amountRemainingInr: order.amountRemainingInr,
        paymentStatus: order.paymentStatus,
        utr,
      },
      occurredAt: now,
    });

    if (transitionedToConfirmed) {
      emitOutboxEvent(store, {
        eventKey: `order.confirmed:${order.id}`,
        aggregateType: 'ORDER',
        aggregateId: order.id,
        eventType: 'order.confirmed',
        payload: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          orderStatus: order.orderStatus,
        },
        occurredAt: now,
      });
    }

    if (scopedIdempKey) {
      store.processedVerificationKeys[scopedIdempKey] = {
        paymentRequestId: req.id,
        orderId: order.id,
        utr,
        amountInr: receivedInr,
        recordedAt: now,
      };
    }

    try {
      await recordAdminAuditEvent({
        actorStaffId: input.actorId,
        actorEmail: input.actorId,
        actorRole: input.actorRole,
        action:
          req.purpose === 'COD_ADVANCE'
            ? 'COD_ADVANCE_VERIFIED'
            : 'FULL_PAYMENT_VERIFIED',
        targetType: 'ORDER',
        targetId: order.orderNumber,
        previousValue: { orderStatus: prevOrderStatus, paymentStatus: prevOrderPayStatus },
        updatedValue: {
          orderStatus: order.orderStatus,
          paymentStatus: order.paymentStatus,
          amountPaidInr: order.amountPaidInr,
          amountRemainingInr: order.amountRemainingInr,
          utr,
        },
        ipAddress: 'server',
      });
    } catch {
      // Admin audit mirror must never roll back a verified payment
    }

    return {
      ok: true as const,
      deduplicated: false,
      order,
      paymentRequest: req,
      message:
        req.purpose === 'COD_ADVANCE'
          ? `COD advance ₹${order.codAdvancePaidInr} verified. Order confirmed with ₹${order.codRemainingDueInr} remaining on delivery.`
          : `Payment ₹${order.totalAmountInr} verified. Order confirmed.`,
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
    appendOrderTimelineEvent(order, {
      stage: 'PAYMENT_REJECTED',
      label: 'Payment Rejected',
      description: `Payment proof rejected: ${input.reason.trim()}`,
      actorRole: input.actorRole,
      occurredAt: now,
    });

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

    emitOutboxEvent(store, {
      eventKey: `payment.rejected:${req.id}:${now}`,
      aggregateType: 'PAYMENT',
      aggregateId: req.id,
      eventType: 'payment.rejected',
      payload: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        reason: input.reason.trim(),
      },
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
    appendOrderTimelineEvent(order, {
      stage: 'ADDITIONAL_INFO_REQUESTED',
      label: 'Additional Payment Info Requested',
      description: input.message.trim(),
      actorRole: input.actorRole,
      occurredAt: now,
    });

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

    emitOutboxEvent(store, {
      eventKey: `payment.info_requested:${req.id}:${now}`,
      aggregateType: 'PAYMENT',
      aggregateId: req.id,
      eventType: 'payment.info_requested',
      payload: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        message: input.message.trim(),
      },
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
    order.amountPaidInr = order.codAdvancePaidInr + input.collectedAmountInr;
    order.amountRemainingInr = 0;
    order.orderStatus = 'DELIVERED';
    order.paymentStatus = 'PAID';
    order.updatedAt = now;

    appendOrderTimelineEvent(order, {
      stage: 'COD_BALANCE_COLLECTED',
      label: 'COD Balance Collected',
      description: `Collected remaining ₹${input.collectedAmountInr.toLocaleString('en-IN')} at delivery.`,
      actorRole: input.actorRole,
      occurredAt: now,
    });
    appendOrderTimelineEvent(order, {
      stage: 'DELIVERED',
      label: 'Delivered',
      description: `Order ${order.orderNumber} delivered and fully settled.`,
      actorRole: input.actorRole,
      occurredAt: now,
    });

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

    emitOutboxEvent(store, {
      eventKey: `order.delivered:${order.id}`,
      aggregateType: 'ORDER',
      aggregateId: order.id,
      eventType: 'order.delivered',
      payload: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        codCollectedAtDeliveryInr: input.collectedAmountInr,
      },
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
    const prevOrderStatus = order.orderStatus;
    const prevStatus = `${order.orderStatus}/${order.paymentStatus}`;
    const wasPreDispatch =
      prevOrderStatus === 'PENDING' ||
      prevOrderStatus === 'CONFIRMED' ||
      prevOrderStatus === 'PROCESSING' ||
      prevOrderStatus === 'PACKED';

    order.orderStatus = input.outcome === 'RETURNED' ? 'RETURNED' : 'CANCELLED';

    // Restore committed inventory ONLY when permitted (pre-dispatch cancellation, never already-shipped/delivered blindly)
    if (
      input.outcome === 'CANCELLED' &&
      wasPreDispatch &&
      order.inventoryCommittedAt &&
      !order.inventoryRestoredAt
    ) {
      await restoreOrderInventoryOnce({
        orderNumber: order.orderNumber,
        items: order.items,
        actorId: input.actorId,
        reason: 'Restored inventory on pre-dispatch cancellation',
      });
      order.inventoryRestoredAt = now;
    }

    const paidOnline =
      order.paymentMethod === 'COD_ADVANCE'
        ? order.codAdvancePaidInr + order.codCollectedAtDeliveryInr
        : order.amountPaidInr;

    // Never silently forfeit an advance: mark REFUND_PENDING unless admin policy explicitly marked non-refundable for this scenario
    const refundable =
      order.paymentMethod !== 'COD_ADVANCE' ||
      store.codPolicy.advanceRefundable !== false;

    if (paidOnline > 0 && refundable) {
      order.advanceRefundDueInr = Math.max(0, paidOnline - order.advanceRefundedInr);
      order.paymentStatus = 'REFUND_PENDING';
      store.ledger.push({
        id: crypto.randomUUID(),
        orderId: order.id,
        paymentRequestId: null,
        entryType: 'REFUND_DUE',
        direction: 'DEBIT',
        amountInr: order.advanceRefundDueInr,
        utrReference: null,
        verificationSource: 'ADMIN_MANUAL',
        actorId: input.actorId,
        note: `Refund due (${input.outcome}): ${input.reason.trim()}`,
        createdAt: now,
      });
    }

    order.updatedAt = now;
    appendOrderTimelineEvent(order, {
      stage: order.orderStatus === 'RETURNED' ? 'RETURNED' : 'CANCELLED',
      label: order.orderStatus === 'RETURNED' ? 'Order Returned' : 'Order Cancelled',
      description: input.reason.trim(),
      actorRole: input.actorRole,
      occurredAt: now,
    });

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

    emitOutboxEvent(store, {
      eventKey: `order.${order.orderStatus.toLowerCase()}:${order.id}:${now}`,
      aggregateType: 'ORDER',
      aggregateId: order.id,
      eventType: order.orderStatus === 'RETURNED' ? 'order.returned' : 'order.cancelled',
      payload: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        reason: input.reason.trim(),
        refundDueInr: order.advanceRefundDueInr,
      },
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
        : order.amountPaidInr;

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

    appendOrderTimelineEvent(order, {
      stage: 'REFUNDED',
      label:
        order.paymentStatus === 'REFUNDED' ? 'Refund Completed' : 'Partial Refund Completed',
      description: `Refunded ₹${input.refundAmountInr.toLocaleString('en-IN')} (Ref: ${utr}).`,
      actorRole: input.actorRole,
      occurredAt: now,
    });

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

    emitOutboxEvent(store, {
      eventKey: `refund.completed:${order.id}:${utr}`,
      aggregateType: 'ORDER',
      aggregateId: order.id,
      eventType: 'refund.completed',
      payload: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        refundAmountInr: input.refundAmountInr,
        utr,
      },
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
    outboxEvents: store.outboxEvents,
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
      !(order.paymentMethod === 'COD_ADVANCE' && order.paymentStatus === 'PARTIALLY_PAID' && order.codAdvancePaidInr > 0)
    ) {
      return {
        ok: false,
        status: 409,
        code: 'PAYMENT_NOT_VERIFIED',
        message:
          'Verify the full payment or ₹100 COD advance before processing/dispatching this order.',
      };
    }

    const FULFILMENT_ORDER: OrderStatus[] = [
      'PENDING',
      'CONFIRMED',
      'PROCESSING',
      'PACKED',
      'SHIPPED',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
    ];
    const currentIdx = FULFILMENT_ORDER.indexOf(order.orderStatus);
    const nextIdx = FULFILMENT_ORDER.indexOf(input.nextStatus);
    if (currentIdx !== -1 && nextIdx !== -1 && nextIdx < currentIdx) {
      return {
        ok: false,
        status: 409,
        code: 'INVALID_STATUS_TRANSITION',
        message: `Cannot revert order from ${order.orderStatus} back to ${input.nextStatus}.`,
      };
    }

    const prevStatus = order.orderStatus;
    const now = new Date().toISOString();
    order.orderStatus = input.nextStatus;
    if (input.courierPartner?.trim()) {
      order.courierPartner = input.courierPartner.trim();
    }
    if (input.trackingNumber?.trim()) {
      order.trackingNumber = input.trackingNumber.trim();
    }
    order.updatedAt = now;

    if (
      input.nextStatus === 'PROCESSING' ||
      input.nextStatus === 'PACKED' ||
      input.nextStatus === 'SHIPPED' ||
      input.nextStatus === 'OUT_FOR_DELIVERY' ||
      input.nextStatus === 'DELIVERED' ||
      input.nextStatus === 'CONFIRMED'
    ) {
      const stageMap: Record<string, OrderTimelineEvent['stage']> = {
        CONFIRMED: 'ORDER_CONFIRMED',
        PROCESSING: 'PROCESSING',
        PACKED: 'PACKED',
        SHIPPED: 'SHIPPED',
        OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY',
        DELIVERED: 'DELIVERED',
      };
      appendOrderTimelineEvent(order, {
        stage: stageMap[input.nextStatus],
        label: input.nextStatus.replace(/_/g, ' '),
        description: input.note?.trim() || `Order moved to ${input.nextStatus.replace(/_/g, ' ')}.`,
        actorRole: input.actorRole,
        occurredAt: now,
        trackingNumber: order.trackingNumber ?? null,
        courierPartner: order.courierPartner ?? null,
      });
    }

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
      occurredAt: now,
    });

    emitOutboxEvent(store, {
      eventKey: `order.${input.nextStatus.toLowerCase()}:${order.id}:${now}`,
      aggregateType: 'ORDER',
      aggregateId: order.id,
      eventType: `order.${input.nextStatus.toLowerCase()}`,
      payload: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        courierPartner: order.courierPartner ?? null,
        trackingNumber: order.trackingNumber ?? null,
      },
      occurredAt: now,
    });

    return { ok: true, order };
  });
}
