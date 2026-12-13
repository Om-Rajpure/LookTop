'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '@looktop/config';
import { adminFetch } from '@/lib/admin-client';
import { roleHasPermission, type AdminRole } from '@/lib/admin-rbac';
import type {
  CodPolicyConfig,
  LookTopOrder,
  LookTopPaymentRequest,
  PaymentAuditEvent,
  PaymentLedgerEntry,
} from '@/lib/payment-engine';
import {
  CheckCircle2,
  XCircle,
  MessageSquarePlus,
  RefreshCw,
  FileText,
  IndianRupee,
  ShieldAlert,
  Image as ImageIcon,
  RotateCcw,
  Truck,
  X,
  Search,
  Settings,
  AlertTriangle,
  Clock,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';

export type PaymentTabId =
  | 'all'
  | 'upi'
  | 'bank'
  | 'verification'
  | 'cod_advances'
  | 'cod_collections'
  | 'refunds'
  | 'reconciliation';

export const PAYMENT_TABS: Array<{ id: PaymentTabId; label: string }> = [
  { id: 'all', label: 'All Payments' },
  { id: 'upi', label: 'UPI' },
  { id: 'bank', label: 'Bank Transfers' },
  { id: 'verification', label: 'Verification Queue' },
  { id: 'cod_advances', label: 'COD Advances' },
  { id: 'cod_collections', label: 'COD Collections' },
  { id: 'refunds', label: 'Refunds' },
  { id: 'reconciliation', label: 'Reconciliation' },
];

interface PaymentManagementPanelProps {
  staffEmail: string;
  staffRole: AdminRole;
  initialTab?: PaymentTabId;
  initialPaymentStatus?: string;
  initialSortBy?: 'newest' | 'oldest' | 'amount_desc' | 'amount_asc' | 'remaining_desc';
  filterSyncKey?: number;
  onTabChange?: (tab: PaymentTabId) => void;
  onRequireStepUp?: () => void;
  onPaymentsUpdated?: () => void;
}

interface AdminPaymentsData {
  orders: LookTopOrder[];
  paymentRequests: LookTopPaymentRequest[];
  ledger: PaymentLedgerEntry[];
  auditEvents: PaymentAuditEvent[];
  codPolicy: CodPolicyConfig;
}

interface TransactionRow {
  order: LookTopOrder;
  req: LookTopPaymentRequest | null;
  expectedOnline: number;
  amountReceived: number;
  remainingAmount: number;
  reconciliationDiff: number;
  utr: string | null;
  reconciliationStatus: 'MATCHED' | 'PENDING' | 'PARTIAL_REVIEW' | 'DISCREPANCY' | 'DUPLICATE_UTR' | 'REFUND_DUE';
}

function paymentStatusBadgeClass(status: string): string {
  switch (status) {
    case 'PAID':
      return 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300';
    case 'PARTIALLY_PAID':
      return 'bg-sky-950/60 border-sky-700/60 text-sky-300';
    case 'UNDER_VERIFICATION':
    case 'PAYMENT_SUBMITTED':
      return 'bg-amber-950/60 border-amber-700/60 text-amber-300';
    case 'PAYMENT_FAILED':
    case 'EXPIRED':
      return 'bg-red-950/60 border-red-700/60 text-red-300';
    case 'REFUND_PENDING':
    case 'PARTIALLY_REFUNDED':
      return 'bg-purple-950/60 border-purple-700/60 text-purple-300';
    case 'REFUNDED':
      return 'bg-stone-800 border-stone-600 text-stone-200';
    default:
      return 'bg-stone-900 border-stone-700 text-stone-300';
  }
}

export default function PaymentManagementPanel({
  staffEmail,
  staffRole,
  initialTab = 'all',
  initialPaymentStatus = 'ALL',
  initialSortBy = 'newest',
  filterSyncKey = 0,
  onTabChange,
  onRequireStepUp,
  onPaymentsUpdated,
}: PaymentManagementPanelProps) {
  const [data, setData] = useState<AdminPaymentsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<PaymentTabId>(initialTab);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);

  // Filters, search, sorting & pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRangePreset, setDateRangePreset] = useState<'all' | 'today' | '7d' | '30d' | 'custom'>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>(initialPaymentStatus);
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'amount_desc' | 'amount_asc' | 'remaining_desc'>(initialSortBy);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Contextual Inspect drawer & modal
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [previewScreenshot, setPreviewScreenshot] = useState<string | null>(null);

  // Action inputs
  const [verifyAmount, setVerifyAmount] = useState('');
  const [verifyUtr, setVerifyUtr] = useState('');
  const [verifySource, setVerifySource] = useState<'ADMIN_MANUAL' | 'STATEMENT_RECONCILIATION'>('ADMIN_MANUAL');
  const [allowPartialVerify, setAllowPartialVerify] = useState(false);
  const [actionInFlight, setActionInFlight] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [codCollectAmount, setCodCollectAmount] = useState('');
  const [codCollectionRef, setCodCollectionRef] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundUtr, setRefundUtr] = useState('');
  const [outcomeReason, setOutcomeReason] = useState('');

  // COD Policy form state
  const [policyForm, setPolicyForm] = useState({
    advanceRefundable: true,
    refundConditions: '',
    customerCancellationPolicy: '',
    sellerCancellationPolicy: '',
    failedDeliveryHandling: '',
    customerUnavailableHandling: '',
    returnedShipmentHandling: '',
  });

  useEffect(() => {
    setActiveTab(initialTab);
    setPaymentStatusFilter(initialPaymentStatus);
    setSortBy(initialSortBy);
    setPage(1);
  }, [initialTab, initialPaymentStatus, initialSortBy, filterSyncKey]);

  // Role permissions enforced consistently with backend
  const canAccessPayments = roleHasPermission(staffRole, 'payments:read');
  const canVerifyPayments = roleHasPermission(staffRole, 'payments:verify');
  const canRequestInfo =
    roleHasPermission(staffRole, 'payments:request_info') ||
    roleHasPermission(staffRole, 'payments:verify');
  const canCollectCod = roleHasPermission(staffRole, 'payments:cod_collect');
  const canManageRefunds = roleHasPermission(staffRole, 'payments:refund');
  const canManagePolicy = roleHasPermission(staffRole, 'payments:policy');
  const canViewPii = roleHasPermission(staffRole, 'customers:pii');

  const loadPayments = useCallback(async () => {
    if (!canAccessPayments) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await adminFetch('/api/admin/looktop/payments');
      const payload = await res.json();
      if (!res.ok) {
        setErrorMsg(payload?.error?.message || 'Unable to load payment management records.');
        setData(null);
        return;
      }
      setData(payload as AdminPaymentsData);
      if (payload.codPolicy) {
        setPolicyForm({
          advanceRefundable: Boolean(payload.codPolicy.advanceRefundable ?? true),
          refundConditions: payload.codPolicy.refundConditions || '',
          customerCancellationPolicy: payload.codPolicy.customerCancellationPolicy || '',
          sellerCancellationPolicy: payload.codPolicy.sellerCancellationPolicy || '',
          failedDeliveryHandling: payload.codPolicy.failedDeliveryHandling || '',
          customerUnavailableHandling: payload.codPolicy.customerUnavailableHandling || '',
          returnedShipmentHandling: payload.codPolicy.returnedShipmentHandling || '',
        });
      }
    } catch {
      setErrorMsg('Network error loading payment management data.');
    } finally {
      setLoading(false);
    }
  }, [canAccessPayments]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleSelectTab = (tab: PaymentTabId) => {
    setActiveTab(tab);
    setPage(1);
    onTabChange?.(tab);
  };

  const runAction = async (
    url: string,
    method: 'POST' | 'PUT',
    body: Record<string, unknown>,
    successText: string
  ) => {
    if (actionInFlight) return;
    setActionInFlight(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const idempKey =
        typeof body.idempotency_key === 'string' && body.idempotency_key
          ? body.idempotency_key
          : `adm_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      const res = await adminFetch(url, {
        method,
        headers: { 'Idempotency-Key': idempKey },
        body: JSON.stringify({ ...body, idempotency_key: idempKey }),
      });
      const payload = await res.json();
      if (!res.ok) {
        if (payload?.error?.code === 'STEP_UP_REQUIRED' && onRequireStepUp) {
          onRequireStepUp();
        }
        setErrorMsg(payload?.error?.message || 'Action failed.');
        return;
      }
      setStatusMsg(payload?.message || successText);
      await loadPayments();
      onPaymentsUpdated?.();
    } catch {
      setErrorMsg('Network error executing payment action.');
    } finally {
      setActionInFlight(false);
    }
  };

  // Detect duplicate UTR submissions/verifications across distinct orders
  const duplicateUtrSet = useMemo(() => {
    const counts = new Map<string, Set<string>>();
    for (const r of data?.paymentRequests ?? []) {
      const utr = (r.verifiedUtr || r.submittedUtr || '').trim().toUpperCase();
      if (!utr) continue;
      const set = counts.get(utr) ?? new Set<string>();
      set.add(r.orderId);
      counts.set(utr, set);
    }
    const dups = new Set<string>();
    for (const [utr, ordSet] of counts.entries()) {
      if (ordSet.size > 1) dups.add(utr);
    }
    return dups;
  }, [data]);

  // Normalized rows derived directly from backend orders & paymentRequests
  const allRows = useMemo<TransactionRow[]>(() => {
    if (!data) return [];
    return data.orders.map((order) => {
      const req =
        data.paymentRequests.find(
          (r) => r.orderId === order.id && r.purpose !== 'COD_BALANCE'
        ) ??
        data.paymentRequests.find((r) => r.orderId === order.id) ??
        null;

      const amountReceived =
        typeof order.amountPaidInr === 'number'
          ? order.amountPaidInr
          : order.paymentMethod === 'COD_ADVANCE'
          ? order.codAdvancePaidInr + order.codCollectedAtDeliveryInr
          : order.paymentStatus === 'PAID'
          ? order.totalAmountInr
          : Number(req?.verifiedAmountInr ?? 0);

      const remainingAmount =
        typeof order.amountRemainingInr === 'number'
          ? order.amountRemainingInr
          : order.paymentMethod === 'COD_ADVANCE'
          ? order.codRemainingDueInr
          : Math.max(0, order.totalAmountInr - amountReceived);

      const expectedOnline = req?.expectedAmountInr ?? order.totalAmountInr;
      const utr = req?.verifiedUtr || req?.submittedUtr || order.verifiedUtr || null;
      const reconciliationDiff = Number((order.totalAmountInr - amountReceived).toFixed(2));

      let reconciliationStatus: TransactionRow['reconciliationStatus'] = 'PENDING';
      if (utr && duplicateUtrSet.has(utr.trim().toUpperCase())) {
        reconciliationStatus = 'DUPLICATE_UTR';
      } else if (
        order.paymentStatus === 'REFUND_PENDING' ||
        order.advanceRefundDueInr > 0
      ) {
        reconciliationStatus = 'REFUND_DUE';
      } else if (order.requiresPaymentReview) {
        reconciliationStatus = 'PARTIAL_REVIEW';
      } else if (
        order.paymentStatus === 'PAID' &&
        reconciliationDiff === 0
      ) {
        reconciliationStatus = 'MATCHED';
      } else if (
        order.paymentMethod === 'COD_ADVANCE' &&
        order.codAdvancePaidInr > 0 &&
        order.codRemainingDueInr > 0
      ) {
        reconciliationStatus = 'PENDING';
      } else if (
        order.paymentStatus === 'PAYMENT_FAILED' ||
        (order.paymentStatus === 'PARTIALLY_PAID' && order.paymentMethod !== 'COD_ADVANCE')
      ) {
        reconciliationStatus = 'DISCREPANCY';
      }

      return {
        order,
        req,
        expectedOnline,
        amountReceived,
        remainingAmount,
        reconciliationDiff,
        utr,
        reconciliationStatus,
      };
    });
  }, [data, duplicateUtrSet]);

  // Real backend KPI metrics
  const kpis = useMemo(() => {
    const totalPayments = allRows.length;
    const verifiedRevenue = allRows.reduce((acc, r) => acc + r.amountReceived, 0);
    const awaitingVerification = allRows.filter(
      (r) =>
        r.order.paymentStatus === 'UNDER_VERIFICATION' ||
        r.order.paymentStatus === 'PAYMENT_SUBMITTED' ||
        r.req?.status === 'UNDER_VERIFICATION' ||
        r.order.requiresPaymentReview
    ).length;

    const codAdvanceRows = allRows.filter(
      (r) => r.order.paymentMethod === 'COD_ADVANCE' && r.order.codAdvancePaidInr > 0
    );
    const codAdvancesReceived = codAdvanceRows.reduce(
      (acc, r) => acc + r.order.codAdvancePaidInr,
      0
    );

    const codPendingRows = allRows.filter(
      (r) =>
        r.order.paymentMethod === 'COD_ADVANCE' &&
        r.order.codRemainingDueInr > 0 &&
        r.order.orderStatus !== 'CANCELLED' &&
        r.order.orderStatus !== 'RETURNED'
    );
    const codAmountPending = codPendingRows.reduce(
      (acc, r) => acc + r.order.codRemainingDueInr,
      0
    );

    const refundRows = allRows.filter(
      (r) =>
        r.order.paymentStatus === 'REFUND_PENDING' ||
        r.order.advanceRefundDueInr > 0
    );
    const refundsPendingAmount = refundRows.reduce(
      (acc, r) => acc + (r.order.advanceRefundDueInr || 0),
      0
    );

    return {
      totalPayments,
      verifiedRevenue,
      awaitingVerification,
      codAdvancesReceived,
      codAdvancesCount: codAdvanceRows.length,
      codAmountPending,
      codPendingCount: codPendingRows.length,
      refundsPendingCount: refundRows.length,
      refundsPendingAmount,
    };
  }, [allRows]);

  // Apply tab filter, search, date range, payment status, order status, and sorting
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const nowMs = Date.now();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const filtered = allRows.filter((row) => {
      const { order, req, reconciliationStatus } = row;

      // 1. Tab filter
      if (activeTab === 'upi' && order.paymentMethod !== 'UPI_FULL') return false;
      if (activeTab === 'bank' && order.paymentMethod !== 'BANK_TRANSFER') return false;
      if (
        activeTab === 'verification' &&
        order.paymentStatus !== 'UNDER_VERIFICATION' &&
        order.paymentStatus !== 'PAYMENT_SUBMITTED' &&
        order.paymentStatus !== 'PENDING_PAYMENT' &&
        !order.requiresPaymentReview
      ) {
        return false;
      }
      if (activeTab === 'cod_advances' && order.paymentMethod !== 'COD_ADVANCE') return false;
      if (
        activeTab === 'cod_collections' &&
        (order.paymentMethod !== 'COD_ADVANCE' ||
          (order.codAdvancePaidInr === 0 && order.codCollectedAtDeliveryInr === 0))
      ) {
        return false;
      }
      if (
        activeTab === 'refunds' &&
        order.paymentStatus !== 'REFUND_PENDING' &&
        order.paymentStatus !== 'PARTIALLY_REFUNDED' &&
        order.paymentStatus !== 'REFUNDED' &&
        order.advanceRefundDueInr <= 0 &&
        order.advanceRefundedInr <= 0
      ) {
        return false;
      }
      if (
        activeTab === 'reconciliation' &&
        reconciliationStatus === 'PENDING' &&
        order.paymentStatus === 'PENDING_PAYMENT'
      ) {
        // Show discrepancies, duplicate UTRs, partial reviews, refunds, or verified/submitted credits
        return false;
      }

      // 2. Payment status filter
      if (paymentStatusFilter === 'VERIFIED_ONLY') {
        if (row.amountReceived <= 0) return false;
      } else if (
        paymentStatusFilter !== 'ALL' &&
        order.paymentStatus !== paymentStatusFilter
      ) {
        return false;
      }

      // 3. Order status filter
      if (orderStatusFilter !== 'ALL' && order.orderStatus !== orderStatusFilter) {
        return false;
      }

      // 4. Date range filter
      const createdMs = Date.parse(order.createdAt);
      if (!Number.isNaN(createdMs)) {
        if (dateRangePreset === 'today' && createdMs < todayStart.getTime()) return false;
        if (dateRangePreset === '7d' && createdMs < nowMs - 7 * 24 * 60 * 60 * 1000) return false;
        if (dateRangePreset === '30d' && createdMs < nowMs - 30 * 24 * 60 * 60 * 1000) return false;
        if (dateRangePreset === 'custom') {
          if (customFrom) {
            const fromMs = Date.parse(`${customFrom}T00:00:00`);
            if (!Number.isNaN(fromMs) && createdMs < fromMs) return false;
          }
          if (customTo) {
            const toMs = Date.parse(`${customTo}T23:59:59.999`);
            if (!Number.isNaN(toMs) && createdMs > toMs) return false;
          }
        }
      }

      // 5. Text search
      if (q) {
        const matches =
          order.orderNumber.toLowerCase().includes(q) ||
          order.customerName.toLowerCase().includes(q) ||
          order.customerPhone.toLowerCase().includes(q) ||
          (req?.submittedUtr || '').toLowerCase().includes(q) ||
          (req?.verifiedUtr || '').toLowerCase().includes(q) ||
          (order.verifiedUtr || '').toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'oldest') {
        return Date.parse(a.order.createdAt) - Date.parse(b.order.createdAt);
      }
      if (sortBy === 'amount_desc') {
        return b.order.totalAmountInr - a.order.totalAmountInr;
      }
      if (sortBy === 'amount_asc') {
        return a.order.totalAmountInr - b.order.totalAmountInr;
      }
      if (sortBy === 'remaining_desc') {
        return b.remainingAmount - a.remainingAmount;
      }
      return Date.parse(b.order.createdAt) - Date.parse(a.order.createdAt);
    });

    return sorted;
  }, [
    allRows,
    activeTab,
    paymentStatusFilter,
    orderStatusFilter,
    dateRangePreset,
    customFrom,
    customTo,
    searchQuery,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredRows, safePage]
  );

  const selectedRow = useMemo(
    () => allRows.find((r) => r.order.id === selectedOrderId) ?? null,
    [allRows, selectedOrderId]
  );
  const selectedOrder = selectedRow?.order ?? null;
  const selectedPaymentReq = selectedRow?.req ?? null;
  const selectedLedger = selectedOrder
    ? data?.ledger.filter((l) => l.orderId === selectedOrder.id) ?? []
    : [];
  const selectedAudits = selectedOrder
    ? data?.auditEvents.filter((a) => a.orderId === selectedOrder.id) ?? []
    : [];

  const openInspector = (row: TransactionRow) => {
    const { order, req } = row;
    setSelectedOrderId(order.id);
    const remainingOnReq = req
      ? Math.max(
          0,
          req.expectedAmountInr -
            (req.status === 'PARTIALLY_PAID' ? Number(req.verifiedAmountInr ?? 0) : 0)
        )
      : order.totalAmountInr;
    setVerifyAmount(String(remainingOnReq));
    setVerifyUtr(req?.status === 'PARTIALLY_PAID' ? '' : req?.submittedUtr ?? '');
    setAllowPartialVerify(false);
    setRejectReason('');
    setInfoMessage('');
    setCodCollectAmount(String(order.codRemainingDueInr));
    setCodCollectionRef('');
    setRefundAmount(
      String(
        order.advanceRefundDueInr ||
          (order.paymentMethod === 'COD_ADVANCE'
            ? order.codAdvancePaidInr + order.codCollectedAtDeliveryInr
            : row.amountReceived)
      )
    );
    setRefundUtr('');
    setOutcomeReason('');
  };

  if (!canAccessPayments) {
    return (
      <div className="bg-amber-950/35 border border-amber-700/60 rounded-2xl p-5 text-xs text-amber-200 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-looktop-orange shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-white">Payments Management Restricted</p>
          <p className="mt-1">
            The active role (<strong>{staffRole}</strong>) is not permitted to inspect or modify
            financial payment records. Switch to an authorized role or contact an administrator.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-white">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-looktop-orange" />
            <span>Payments Management</span>
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Unified UPI, Bank Transfer, ₹100 COD Advance, Delivery Collection, Refunds &amp;
            Reconciliation • Active Role: <strong className="text-stone-200">{staffRole}</strong> (
            {staffEmail})
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canManagePolicy && (
            <button
              type="button"
              data-testid="payments-settings-toggle-btn"
              onClick={() => setShowSettingsPanel((v) => !v)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                showSettingsPanel
                  ? 'bg-looktop-orange border-looktop-orange text-white'
                  : 'bg-[#111114] border-stone-800 hover:border-looktop-orange text-stone-200'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Settings</span>
            </button>
          )}
          <button
            type="button"
            onClick={loadPayments}
            data-testid="payments-refresh-btn"
            className="px-3.5 py-2 rounded-xl border border-stone-800 bg-[#111114] hover:border-looktop-orange text-xs font-bold text-white flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Feedback Alerts */}
      {errorMsg && (
        <div
          role="alert"
          className="bg-red-950/50 border border-red-700/70 text-red-200 rounded-xl p-3 text-xs font-medium flex items-center justify-between gap-2"
        >
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="text-red-300 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {statusMsg && (
        <div
          role="status"
          className="bg-emerald-950/50 border border-emerald-700/70 text-emerald-200 rounded-xl p-3 text-xs font-semibold flex items-center justify-between gap-2"
        >
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} className="text-emerald-300 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Optional COD Policy Settings Section (Payments Management -> Settings) */}
      {showSettingsPanel && canManagePolicy && (
        <div
          data-testid="payments-settings-panel"
          className="bg-[#111114] border border-looktop-orange/50 rounded-2xl p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Payments Management → COD ₹100 Advance &amp; Refund Policy Settings
              </h3>
              <p className="text-xs text-stone-400">
                Fixed COD Advance: <strong className="text-looktop-orange">₹100</strong> per order •
                Configure refundability, cancellation rules, and customer policy disclosures.
              </p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-black border border-stone-700 text-stone-200">
              {data?.codPolicy.configured ? 'Policy Configured' : 'Not Configured Yet'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="sm:col-span-2 flex items-center gap-2.5 font-semibold text-stone-200 cursor-pointer">
              <input
                type="checkbox"
                checked={policyForm.advanceRefundable}
                onChange={(e) =>
                  setPolicyForm((p) => ({ ...p, advanceRefundable: e.target.checked }))
                }
                className="w-4 h-4 accent-looktop-orange"
              />
              <span>₹100 COD Advance is refundable under configured cancellation conditions</span>
            </label>

            <input
              type="text"
              value={policyForm.refundConditions}
              onChange={(e) =>
                setPolicyForm((p) => ({ ...p, refundConditions: e.target.value }))
              }
              placeholder="Refund processing & eligibility conditions"
              className="bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-white focus:outline-none"
            />
            <input
              type="text"
              value={policyForm.customerCancellationPolicy}
              onChange={(e) =>
                setPolicyForm((p) => ({
                  ...p,
                  customerCancellationPolicy: e.target.value,
                }))
              }
              placeholder="Customer cancellation policy"
              className="bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-white focus:outline-none"
            />
            <input
              type="text"
              value={policyForm.sellerCancellationPolicy}
              onChange={(e) =>
                setPolicyForm((p) => ({ ...p, sellerCancellationPolicy: e.target.value }))
              }
              placeholder="Seller cancellation policy (full ₹100 refund)"
              className="bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-white focus:outline-none"
            />
            <input
              type="text"
              value={policyForm.failedDeliveryHandling}
              onChange={(e) =>
                setPolicyForm((p) => ({ ...p, failedDeliveryHandling: e.target.value }))
              }
              placeholder="Failed delivery & customer unavailable handling"
              className="bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowSettingsPanel(false)}
              className="px-4 py-2 rounded-full border border-stone-700 text-xs font-bold text-stone-300 hover:text-white"
            >
              Close Settings
            </button>
            <button
              type="button"
              disabled={actionInFlight}
              onClick={() =>
                runAction(
                  '/api/admin/looktop/payments/cod-policy',
                  'PUT',
                  policyForm,
                  'Saved COD ₹100 advance refund & cancellation policy.'
                )
              }
              className="px-5 py-2 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs font-bold transition-colors disabled:opacity-50"
            >
              Save COD Policy
            </button>
          </div>
        </div>
      )}

      {/* 6 Compact Clickable KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        <button
          type="button"
          data-testid="kpi-total-payments"
          onClick={() => {
            handleSelectTab('all');
            setPaymentStatusFilter('ALL');
          }}
          className={`text-left bg-[#111114] border rounded-2xl p-3.5 transition-colors ${
            activeTab === 'all' && paymentStatusFilter === 'ALL'
              ? 'border-looktop-orange'
              : 'border-stone-800 hover:border-stone-600'
          }`}
        >
          <p className="text-[11px] font-semibold text-stone-400">Total Payments</p>
          <p className="text-lg sm:text-xl font-extrabold text-white mt-1">
            {kpis.totalPayments}
          </p>
          <p className="text-[10px] text-stone-500 mt-0.5">All payment orders</p>
        </button>

        <button
          type="button"
          data-testid="kpi-verified-revenue"
          onClick={() => {
            handleSelectTab('all');
            setPaymentStatusFilter('VERIFIED_ONLY');
          }}
          className={`text-left bg-[#111114] border rounded-2xl p-3.5 transition-colors ${
            paymentStatusFilter === 'VERIFIED_ONLY'
              ? 'border-looktop-orange'
              : 'border-stone-800 hover:border-stone-600'
          }`}
        >
          <p className="text-[11px] font-semibold text-stone-400">Verified Revenue</p>
          <p className="text-lg sm:text-xl font-extrabold text-emerald-400 mt-1">
            ₹{kpis.verifiedRevenue.toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] text-stone-500 mt-0.5">Confirmed bank credits</p>
        </button>

        <button
          type="button"
          data-testid="kpi-awaiting-verification"
          onClick={() => {
            handleSelectTab('verification');
            setPaymentStatusFilter('ALL');
          }}
          className={`text-left bg-[#111114] border rounded-2xl p-3.5 transition-colors ${
            activeTab === 'verification'
              ? 'border-looktop-orange'
              : 'border-stone-800 hover:border-stone-600'
          }`}
        >
          <p className="text-[11px] font-semibold text-stone-400">Awaiting Verification</p>
          <p className="text-lg sm:text-xl font-extrabold text-amber-300 mt-1">
            {kpis.awaitingVerification}
          </p>
          <p className="text-[10px] text-stone-500 mt-0.5">UTR / proof review</p>
        </button>

        <button
          type="button"
          data-testid="kpi-cod-advances"
          onClick={() => {
            handleSelectTab('cod_advances');
            setPaymentStatusFilter('ALL');
          }}
          className={`text-left bg-[#111114] border rounded-2xl p-3.5 transition-colors ${
            activeTab === 'cod_advances'
              ? 'border-looktop-orange'
              : 'border-stone-800 hover:border-stone-600'
          }`}
        >
          <p className="text-[11px] font-semibold text-stone-400">COD Advances Received</p>
          <p className="text-lg sm:text-xl font-extrabold text-white mt-1">
            ₹{kpis.codAdvancesReceived.toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] text-stone-500 mt-0.5">
            {kpis.codAdvancesCount} advance(s) paid
          </p>
        </button>

        <button
          type="button"
          data-testid="kpi-cod-pending"
          onClick={() => {
            handleSelectTab('cod_collections');
            setPaymentStatusFilter('ALL');
          }}
          className={`text-left bg-[#111114] border rounded-2xl p-3.5 transition-colors ${
            activeTab === 'cod_collections'
              ? 'border-looktop-orange'
              : 'border-stone-800 hover:border-stone-600'
          }`}
        >
          <p className="text-[11px] font-semibold text-stone-400">COD Amount Pending</p>
          <p className="text-lg sm:text-xl font-extrabold text-looktop-orange mt-1">
            ₹{kpis.codAmountPending.toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] text-stone-500 mt-0.5">
            {kpis.codPendingCount} delivery collection(s)
          </p>
        </button>

        <button
          type="button"
          data-testid="kpi-refunds-pending"
          onClick={() => {
            handleSelectTab('refunds');
            setPaymentStatusFilter('ALL');
          }}
          className={`text-left bg-[#111114] border rounded-2xl p-3.5 transition-colors ${
            activeTab === 'refunds'
              ? 'border-looktop-orange'
              : 'border-stone-800 hover:border-stone-600'
          }`}
        >
          <p className="text-[11px] font-semibold text-stone-400">Refunds Pending</p>
          <p className="text-lg sm:text-xl font-extrabold text-purple-300 mt-1">
            ₹{kpis.refundsPendingAmount.toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] text-stone-500 mt-0.5">
            {kpis.refundsPendingCount} request(s) queued
          </p>
        </button>
      </div>

      {/* Horizontal Tab Navigation */}
      <div
        role="tablist"
        aria-label="Payment workspace views"
        className="flex gap-1.5 overflow-x-auto pb-1 border-b border-stone-800 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {PAYMENT_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-testid={`payment-tab-${tab.id}`}
              onClick={() => handleSelectTab(tab.id)}
              className={`shrink-0 px-3.5 py-2 rounded-t-xl text-xs font-bold border-b-2 transition-colors ${
                isActive
                  ? 'border-looktop-orange bg-looktop-orange/15 text-looktop-orange'
                  : 'border-transparent text-stone-400 hover:text-white hover:bg-white/[0.03]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search, Date Range, Status Filters & Sorting */}
      <div className="bg-[#111114] border border-stone-800 rounded-2xl p-3 sm:p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              data-testid="payments-search-input"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search order ref, customer, phone, or UTR..."
              className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl pl-8 pr-3 py-2 text-white placeholder:text-stone-500 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by date range"
            data-testid="payments-date-filter"
            value={dateRangePreset}
            onChange={(e) => {
              setDateRangePreset(e.target.value as typeof dateRangePreset);
              setPage(1);
            }}
            className="bg-black border border-stone-800 rounded-xl px-3 py-2 text-white focus:border-looktop-orange focus:outline-none"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="custom">Custom Date Range</option>
          </select>

          <select
            aria-label="Filter by payment status"
            data-testid="payments-status-filter"
            value={paymentStatusFilter}
            onChange={(e) => {
              setPaymentStatusFilter(e.target.value);
              setPage(1);
            }}
            className="bg-black border border-stone-800 rounded-xl px-3 py-2 text-white focus:border-looktop-orange focus:outline-none"
          >
            <option value="ALL">All Payment Statuses</option>
            <option value="VERIFIED_ONLY">Verified / Credited (&gt; ₹0)</option>
            {PAYMENT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              aria-label="Filter by order status"
              data-testid="payments-order-status-filter"
              value={orderStatusFilter}
              onChange={(e) => {
                setOrderStatusFilter(e.target.value);
                setPage(1);
              }}
              className="flex-1 bg-black border border-stone-800 rounded-xl px-2.5 py-2 text-white focus:border-looktop-orange focus:outline-none"
            >
              <option value="ALL">All Order Statuses</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort transactions"
              data-testid="payments-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="flex-1 bg-black border border-stone-800 rounded-xl px-2.5 py-2 text-white focus:border-looktop-orange focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="amount_desc">Amount High–Low</option>
              <option value="amount_asc">Amount Low–High</option>
              <option value="remaining_desc">Highest Due First</option>
            </select>
          </div>
        </div>

        {dateRangePreset === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
            <span className="text-stone-400 flex items-center gap-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-looktop-orange" />
              <span>Custom Range:</span>
            </span>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => {
                setCustomFrom(e.target.value);
                setPage(1);
              }}
              className="bg-black border border-stone-800 rounded-lg px-2.5 py-1.5 text-white"
            />
            <span className="text-stone-500">to</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => {
                setCustomTo(e.target.value);
                setPage(1);
              }}
              className="bg-black border border-stone-800 rounded-lg px-2.5 py-1.5 text-white"
            />
          </div>
        )}
      </div>

      {/* Unified Contextual Transaction Table */}
      <div className="bg-[#111114] border border-stone-800 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 bg-[#18181b] border-b border-stone-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-white">
            {PAYMENT_TABS.find((t) => t.id === activeTab)?.label} ({filteredRows.length})
          </span>
          <span className="text-[11px] text-stone-400">
            Page {safePage} of {totalPages}
          </span>
        </div>

        {loading && !data ? (
          <div className="p-8 text-center text-xs text-stone-400">
            Loading unified payment records...
          </div>
        ) : pagedRows.length === 0 ? (
          <div className="p-8 text-center text-xs text-stone-400">
            No transactions match the current tab and filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table
              data-testid="payments-unified-table"
              className="w-full text-left text-xs border-collapse min-w-[780px]"
            >
              <thead>
                <tr className="bg-[#18181b] border-b border-stone-800 text-stone-400">
                  <th className="p-3 font-bold">Order Reference</th>
                  <th className="p-3 font-bold">Customer &amp; Phone</th>

                  {activeTab === 'upi' && (
                    <>
                      <th className="p-3 font-bold">UPI UTR</th>
                      <th className="p-3 font-bold">Order Amount</th>
                      <th className="p-3 font-bold">Amount Received</th>
                      <th className="p-3 font-bold">Verification Status</th>
                    </>
                  )}

                  {activeTab === 'bank' && (
                    <>
                      <th className="p-3 font-bold">Bank Reference</th>
                      <th className="p-3 font-bold">Transfer Amount</th>
                      <th className="p-3 font-bold">Verification Source</th>
                      <th className="p-3 font-bold">Status</th>
                    </>
                  )}

                  {activeTab === 'cod_advances' && (
                    <>
                      <th className="p-3 font-bold">Order Total</th>
                      <th className="p-3 font-bold">₹100 Advance Status</th>
                      <th className="p-3 font-bold">Remaining COD Amount</th>
                      <th className="p-3 font-bold">Order Status</th>
                    </>
                  )}

                  {activeTab === 'cod_collections' && (
                    <>
                      <th className="p-3 font-bold">Expected Cash</th>
                      <th className="p-3 font-bold">Cash Received</th>
                      <th className="p-3 font-bold">Delivery Status</th>
                      <th className="p-3 font-bold">Reconciliation</th>
                    </>
                  )}

                  {activeTab === 'refunds' && (
                    <>
                      <th className="p-3 font-bold">Refund Amount</th>
                      <th className="p-3 font-bold">Refund Reference</th>
                      <th className="p-3 font-bold">Refund Status</th>
                      <th className="p-3 font-bold">Order Status</th>
                    </>
                  )}

                  {activeTab === 'reconciliation' && (
                    <>
                      <th className="p-3 font-bold">Expected</th>
                      <th className="p-3 font-bold">Received</th>
                      <th className="p-3 font-bold">Difference</th>
                      <th className="p-3 font-bold">Reconciliation Status</th>
                    </>
                  )}

                  {(activeTab === 'all' || activeTab === 'verification') && (
                    <>
                      <th className="p-3 font-bold">Method</th>
                      <th className="p-3 font-bold">Amounts (INR)</th>
                      <th className="p-3 font-bold">UTR / Reference</th>
                      <th className="p-3 font-bold">Payment Status</th>
                      <th className="p-3 font-bold">Order Status</th>
                    </>
                  )}

                  <th className="p-3 font-bold">Date</th>
                  <th className="p-3 font-bold text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-stone-800/80">
                {pagedRows.map((row) => {
                  const { order, req, amountReceived, remainingAmount, reconciliationDiff, utr, reconciliationStatus } = row;
                  return (
                    <tr
                      key={order.id}
                      data-testid={`payment-row-${order.orderNumber}`}
                      className={`hover:bg-white/[0.02] ${
                        selectedOrderId === order.id ? 'bg-looktop-orange/10' : ''
                      }`}
                    >
                      <td className="p-3">
                        <p className="font-mono font-bold text-white">{order.orderNumber}</p>
                        <p className="text-[10px] text-stone-400">
                          {order.items.reduce((a, i) => a + i.quantity, 0)} item(s)
                        </p>
                      </td>
                      <td className="p-3">
                        <p className="font-semibold text-white">{order.customerName}</p>
                        <p className="text-[11px] text-stone-400 font-mono">{order.customerPhone}</p>
                      </td>

                      {activeTab === 'upi' && (
                        <>
                          <td className="p-3 font-mono text-stone-200">{utr || '—'}</td>
                          <td className="p-3 font-bold text-white">
                            ₹{order.totalAmountInr.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3 font-bold text-emerald-400">
                            ₹{amountReceived.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3">
                            <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${paymentStatusBadgeClass(order.paymentStatus)}`}>
                              {order.paymentStatus}
                            </span>
                          </td>
                        </>
                      )}

                      {activeTab === 'bank' && (
                        <>
                          <td className="p-3 font-mono text-stone-200">{utr || '—'}</td>
                          <td className="p-3 font-bold text-white">
                            ₹{order.totalAmountInr.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3 text-stone-300">
                            {req?.verificationSource || 'Awaiting verification'}
                          </td>
                          <td className="p-3">
                            <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${paymentStatusBadgeClass(order.paymentStatus)}`}>
                              {order.paymentStatus}
                            </span>
                          </td>
                        </>
                      )}

                      {activeTab === 'cod_advances' && (
                        <>
                          <td className="p-3 font-bold text-white">
                            ₹{order.totalAmountInr.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3">
                            <span className="font-bold text-emerald-400">
                              ₹{order.codAdvancePaidInr} / ₹{order.codAdvanceRequiredInr}
                            </span>
                            <span className="block text-[10px] text-stone-400">
                              {order.codAdvancePaidInr > 0 ? 'Advance Verified' : order.paymentStatus}
                            </span>
                          </td>
                          <td className="p-3 font-bold text-looktop-orange">
                            ₹{order.codRemainingDueInr.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3">
                            <span className="inline-block px-2 py-0.5 rounded-full border border-stone-700 bg-black text-[10px] font-bold text-stone-200">
                              {order.orderStatus}
                            </span>
                          </td>
                        </>
                      )}

                      {activeTab === 'cod_collections' && (
                        <>
                          <td className="p-3 font-bold text-looktop-orange">
                            ₹{order.codRemainingDueInr.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3 font-bold text-emerald-400">
                            ₹{order.codCollectedAtDeliveryInr.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3">
                            <span className="inline-block px-2 py-0.5 rounded-full border border-stone-700 bg-black text-[10px] font-bold text-stone-200">
                              {order.orderStatus}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                              order.codRemainingDueInr === 0 && order.codCollectedAtDeliveryInr > 0
                                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                                : 'bg-amber-950/60 border-amber-700/60 text-amber-300'
                            }`}>
                              {order.codRemainingDueInr === 0 ? 'COLLECTED & SETTLED' : 'PENDING COLLECTION'}
                            </span>
                          </td>
                        </>
                      )}

                      {activeTab === 'refunds' && (
                        <>
                          <td className="p-3">
                            <p className="font-bold text-purple-300">
                              Due: ₹{order.advanceRefundDueInr.toLocaleString('en-IN')}
                            </p>
                            <p className="text-[10px] text-stone-400">
                              Refunded: ₹{order.advanceRefundedInr.toLocaleString('en-IN')}
                            </p>
                          </td>
                          <td className="p-3 font-mono text-stone-300">
                            {data?.ledger.find((l) => l.orderId === order.id && l.entryType === 'REFUND_COMPLETED')?.utrReference || '—'}
                          </td>
                          <td className="p-3">
                            <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${paymentStatusBadgeClass(order.paymentStatus)}`}>
                              {order.paymentStatus}
                            </span>
                          </td>
                          <td className="p-3 text-stone-300">{order.orderStatus}</td>
                        </>
                      )}

                      {activeTab === 'reconciliation' && (
                        <>
                          <td className="p-3 font-bold text-white">
                            ₹{order.totalAmountInr.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3 font-bold text-emerald-400">
                            ₹{amountReceived.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3 font-bold text-looktop-orange">
                            ₹{reconciliationDiff.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3">
                            <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                              reconciliationStatus === 'MATCHED'
                                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                                : reconciliationStatus === 'DUPLICATE_UTR' || reconciliationStatus === 'DISCREPANCY'
                                ? 'bg-red-950/60 border-red-700/60 text-red-300'
                                : 'bg-amber-950/60 border-amber-700/60 text-amber-300'
                            }`}>
                              {reconciliationStatus}
                            </span>
                          </td>
                        </>
                      )}

                      {(activeTab === 'all' || activeTab === 'verification') && (
                        <>
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded bg-black border border-stone-800 font-bold text-[10px] text-stone-200">
                              {order.paymentMethod}
                            </span>
                          </td>
                          <td className="p-3 space-y-0.5">
                            <p className="text-white font-bold">
                              ₹{order.totalAmountInr.toLocaleString('en-IN')}
                            </p>
                            <p className="text-[11px] text-stone-400">
                              Paid: <span className="text-emerald-400">₹{amountReceived.toLocaleString('en-IN')}</span> • Due:{' '}
                              <span className="text-looktop-orange">₹{remainingAmount.toLocaleString('en-IN')}</span>
                            </p>
                          </td>
                          <td className="p-3">
                            <p className="font-mono text-stone-200">{utr || '—'}</p>
                            <p className="text-[10px] text-stone-500">
                              {req?.verificationSource || 'Awaiting verification'}
                            </p>
                            {order.paymentConfirmedAt && (
                              <p className="text-[10px] text-emerald-400 font-mono">
                                Verified: {new Date(order.paymentConfirmedAt).toLocaleString('en-IN')}
                              </p>
                            )}
                          </td>
                          <td className="p-3">
                            <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${paymentStatusBadgeClass(order.paymentStatus)}`}>
                              {order.paymentStatus}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className="inline-block px-2 py-0.5 rounded-full border border-looktop-orange/40 bg-looktop-orange/15 text-looktop-orange text-[10px] font-bold">
                              {order.orderStatus}
                            </span>
                          </td>
                        </>
                      )}

                      <td className="p-3 text-[11px] text-stone-400 whitespace-nowrap">
                        {new Date(order.createdAt).toLocaleString('en-IN')}
                      </td>

                      <td className="p-3 text-right">
                        <button
                          type="button"
                          data-testid={`inspect-payment-${order.orderNumber}`}
                          onClick={() => openInspector(row)}
                          className="px-3 py-1.5 rounded-xl bg-black border border-stone-700 hover:border-looktop-orange hover:text-looktop-orange text-white text-[11px] font-bold transition-colors"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-stone-800 flex items-center justify-between text-xs text-stone-400">
            <span>
              Showing {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filteredRows.length)} of {filteredRows.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1.5 rounded-lg bg-black border border-stone-800 disabled:opacity-40 flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1.5 rounded-lg bg-black border border-stone-800 disabled:opacity-40 flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Contextual Side Drawer (Inspect Panel — Never leaves unified workspace) */}
      {selectedRow && selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          data-testid="payment-inspect-drawer"
        >
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-xs"
            onClick={() => setSelectedOrderId(null)}
          />

          <aside className="relative z-10 w-full max-w-xl bg-[#111114] border-l border-stone-800 h-full overflow-y-auto p-4 sm:p-6 space-y-5 shadow-2xl">
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-3 border-b border-stone-800 pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-looktop-orange font-bold">
                  Transaction Inspector
                </p>
                <h3 className="text-base sm:text-lg font-extrabold text-white font-mono mt-0.5">
                  {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  {selectedOrder.paymentMethod} • Placed{' '}
                  {new Date(selectedOrder.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {selectedPaymentReq?.screenshotRef && (
                  <button
                    type="button"
                    onClick={() => setPreviewScreenshot(selectedPaymentReq.screenshotRef)}
                    className="px-3 py-1.5 rounded-xl bg-black border border-stone-700 hover:border-looktop-orange text-xs font-bold text-white flex items-center gap-1"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-looktop-orange" />
                    <span>Proof</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedOrderId(null)}
                  data-testid="close-inspect-drawer-btn"
                  className="p-2 rounded-xl bg-black border border-stone-800 text-stone-300 hover:text-white"
                  aria-label="Close transaction inspector"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 1. Order Information & 2. Payment Information */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-black border border-stone-800 rounded-xl p-3.5 space-y-1.5">
                <p className="text-[10px] uppercase tracking-wider font-bold text-stone-400">
                  Order Information
                </p>
                <p className="font-bold text-white">{selectedOrder.customerName}</p>
                <p className="text-stone-400 font-mono">{selectedOrder.customerPhone}</p>
                <p className="text-stone-400">
                  {canViewPii
                    ? `${selectedOrder.shippingAddress.addressLine}, ${selectedOrder.shippingAddress.city}, ${selectedOrder.shippingAddress.state} - ${selectedOrder.shippingAddress.pincode}`
                    : `${selectedOrder.shippingAddress.city}, ${selectedOrder.shippingAddress.state} - ${selectedOrder.shippingAddress.pincode}`}
                </p>
                <div className="border-t border-stone-800 pt-2 mt-2 space-y-1">
                  {selectedOrder.items.map((item, i) => (
                    <p key={i} className="text-stone-300 truncate">
                      {item.title} × {item.quantity} (₹{item.lineTotal.toLocaleString('en-IN')})
                    </p>
                  ))}
                  <p className="font-extrabold text-white pt-1">
                    Order Total: ₹{selectedOrder.totalAmountInr.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              <div className="bg-black border border-stone-800 rounded-xl p-3.5 space-y-1.5">
                <p className="text-[10px] uppercase tracking-wider font-bold text-stone-400">
                  Payment Information
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${paymentStatusBadgeClass(selectedOrder.paymentStatus)}`}>
                    {selectedOrder.paymentStatus}
                  </span>
                  <span className="px-2 py-0.5 rounded-full border border-looktop-orange/40 bg-looktop-orange/15 text-looktop-orange text-[10px] font-bold">
                    {selectedOrder.orderStatus}
                  </span>
                </div>
                <p className="text-stone-300 pt-1">
                  Expected Online:{' '}
                  <strong className="text-white">
                    ₹{selectedRow.expectedOnline.toLocaleString('en-IN')}
                  </strong>
                </p>
                <p className="text-emerald-400">
                  Amount Received:{' '}
                  <strong>₹{selectedRow.amountReceived.toLocaleString('en-IN')}</strong>
                </p>
                <p className="text-looktop-orange font-bold">
                  Remaining Due: ₹{selectedRow.remainingAmount.toLocaleString('en-IN')}
                </p>
                <p className="text-stone-300 font-mono">
                  UTR: {selectedRow.utr || 'Not submitted'}
                </p>
                <p className="text-[11px] text-stone-400">
                  Source: {selectedPaymentReq?.verificationSource || 'Pending'}
                </p>
                {selectedOrder.paymentConfirmedAt && (
                  <p className="text-[11px] text-stone-400">
                    Confirmed: {new Date(selectedOrder.paymentConfirmedAt).toLocaleString('en-IN')}
                  </p>
                )}
              </div>
            </div>

            {/* 3. Reconciliation Summary & Ledger */}
            <div className="bg-black border border-stone-800 rounded-xl p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase tracking-wider font-bold text-stone-400 flex items-center gap-1.5">
                  <IndianRupee className="w-3.5 h-3.5 text-looktop-orange" />
                  <span>Reconciliation &amp; Ledger ({selectedLedger.length})</span>
                </p>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-900 border border-stone-700 text-stone-200">
                  {selectedRow.reconciliationStatus}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 bg-[#111114] border border-stone-800 rounded-lg p-2.5 text-center">
                <div>
                  <span className="text-[10px] text-stone-500 block">Expected</span>
                  <span className="font-bold text-white">
                    ₹{selectedOrder.totalAmountInr.toLocaleString('en-IN')}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-stone-500 block">Received</span>
                  <span className="font-bold text-emerald-400">
                    ₹{selectedRow.amountReceived.toLocaleString('en-IN')}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-stone-500 block">Difference</span>
                  <span className="font-bold text-looktop-orange">
                    ₹{selectedRow.reconciliationDiff.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {selectedLedger.length === 0 ? (
                <p className="text-stone-500">No verified credit or refund ledger entries yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {selectedLedger.map((entry) => (
                    <li
                      key={entry.id}
                      className="p-2 rounded-lg bg-[#111114] border border-stone-800 flex justify-between gap-2"
                    >
                      <div>
                        <span className="font-bold text-white">{entry.entryType}</span>
                        <p className="text-[11px] text-stone-400">{entry.note}</p>
                      </div>
                      <span
                        className={`font-bold shrink-0 ${
                          entry.direction === 'CREDIT' ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {entry.direction === 'CREDIT' ? '+' : '-'}₹
                        {entry.amountInr.toLocaleString('en-IN')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Contextual RBAC Actions */}
            <div className="space-y-3 text-xs">
              {canVerifyPayments && selectedPaymentReq && (
                <div className="bg-black border border-stone-800 rounded-xl p-3.5 space-y-2.5">
                  <p className="font-bold text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Verify Incoming Bank Credit</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={verifyUtr}
                      onChange={(e) => setVerifyUtr(e.target.value.toUpperCase())}
                      placeholder="Verified UTR"
                      className="bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-2 font-mono text-white focus:border-looktop-orange focus:outline-none"
                    />
                    <input
                      type="number"
                      value={verifyAmount}
                      onChange={(e) => setVerifyAmount(e.target.value)}
                      placeholder="Exact ₹ Amount"
                      className="bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-2 text-white focus:border-looktop-orange focus:outline-none"
                    />
                  </div>
                  <select
                    value={verifySource}
                    onChange={(e) =>
                      setVerifySource(e.target.value as 'ADMIN_MANUAL' | 'STATEMENT_RECONCILIATION')
                    }
                    className="w-full bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-2 text-white"
                  >
                    <option value="ADMIN_MANUAL">Manual Bank Verification</option>
                    <option value="STATEMENT_RECONCILIATION">Bank Statement Reconciliation</option>
                  </select>
                  <label className="flex items-center gap-2 text-[11px] text-stone-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowPartialVerify}
                      onChange={(e) => setAllowPartialVerify(e.target.checked)}
                      className="accent-looktop-orange"
                    />
                    <span>
                      Allow partial credit (retains PENDING order until full ₹
                      {selectedPaymentReq.expectedAmountInr.toLocaleString('en-IN')} is settled)
                    </span>
                  </label>
                  <button
                    type="button"
                    data-testid="drawer-verify-payment-btn"
                    disabled={actionInFlight || selectedPaymentReq.status === 'PAID'}
                    onClick={() =>
                      runAction(
                        `/api/admin/looktop/payments/${selectedPaymentReq.id}/verify`,
                        'POST',
                        {
                          utr: verifyUtr,
                          amount_inr: Number(verifyAmount),
                          source: verifySource,
                          allow_partial: allowPartialVerify,
                        },
                        `Payment verified for ${selectedOrder.orderNumber}.`
                      )
                    }
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-45"
                  >
                    {selectedPaymentReq.status === 'PAID'
                      ? 'Payment Already Verified'
                      : actionInFlight
                      ? 'Verifying...'
                      : 'Verify Payment'}
                  </button>

                  {selectedPaymentReq.status !== 'PAID' && (
                    <div className="pt-2 border-t border-stone-800 space-y-2">
                      <input
                        type="text"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Rejection reason (if UTR invalid/uncredited)"
                        className="w-full bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-1.5 text-white"
                      />
                      <button
                        type="button"
                        disabled={actionInFlight}
                        onClick={() =>
                          runAction(
                            `/api/admin/looktop/payments/${selectedPaymentReq.id}/reject`,
                            'POST',
                            { reason: rejectReason },
                            `Payment rejected for ${selectedOrder.orderNumber}.`
                          )
                        }
                        className="w-full py-2 rounded-xl bg-red-950/70 hover:bg-red-900 border border-red-700/60 text-red-200 font-bold flex items-center justify-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject Payment</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {canRequestInfo && selectedPaymentReq && selectedPaymentReq.status !== 'PAID' && (
                <div className="bg-black border border-stone-800 rounded-xl p-3.5 space-y-2">
                  <p className="font-bold text-white flex items-center gap-1.5">
                    <MessageSquarePlus className="w-4 h-4 text-looktop-orange" />
                    <span>Request Customer Payment Information</span>
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={infoMessage}
                      onChange={(e) => setInfoMessage(e.target.value)}
                      placeholder="Ask customer for clearer UTR or screenshot"
                      className="flex-1 bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-1.5 text-white"
                    />
                    <button
                      type="button"
                      disabled={actionInFlight}
                      data-testid="drawer-request-info-btn"
                      onClick={() =>
                        runAction(
                          `/api/admin/looktop/payments/${selectedPaymentReq.id}/request-info`,
                          'POST',
                          { message: infoMessage },
                          'Requested additional payment details from customer.'
                        )
                      }
                      className="px-3.5 py-1.5 rounded-lg bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold shrink-0"
                    >
                      Request Info
                    </button>
                  </div>
                </div>
              )}

              {canCollectCod &&
                selectedOrder.paymentMethod === 'COD_ADVANCE' &&
                selectedOrder.codAdvancePaidInr > 0 &&
                selectedOrder.codRemainingDueInr > 0 && (
                  <div className="bg-black border border-stone-800 rounded-xl p-3.5 space-y-2.5">
                    <p className="font-bold text-white flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-looktop-orange" />
                      <span>Record COD Delivery Collection</span>
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        value={codCollectAmount}
                        onChange={(e) => setCodCollectAmount(e.target.value)}
                        placeholder="Remaining COD ₹"
                        className="bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-2 text-white"
                      />
                      <input
                        type="text"
                        value={codCollectionRef}
                        onChange={(e) => setCodCollectionRef(e.target.value)}
                        placeholder="Collection ref (optional)"
                        className="bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-2 font-mono text-white"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={actionInFlight}
                      data-testid="drawer-cod-collect-btn"
                      onClick={() =>
                        runAction(
                          `/api/admin/looktop/payments/orders/${selectedOrder.id}/cod-collect`,
                          'POST',
                          {
                            collected_amount_inr: Number(codCollectAmount),
                            collection_ref: codCollectionRef || undefined,
                          },
                          `COD balance collected for ${selectedOrder.orderNumber}.`
                        )
                      }
                      className="w-full py-2.5 rounded-xl bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold"
                    >
                      Confirm Delivery &amp; COD Collection
                    </button>
                  </div>
                )}

              {canManageRefunds && (
                <div className="bg-black border border-stone-800 rounded-xl p-3.5 space-y-2.5">
                  <p className="font-bold text-white flex items-center gap-1.5">
                    <RotateCcw className="w-4 h-4 text-purple-400" />
                    <span>Refund Initiation &amp; Completion</span>
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={outcomeReason}
                      onChange={(e) => setOutcomeReason(e.target.value)}
                      placeholder="Cancellation / failed delivery reason"
                      className="flex-1 bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-1.5 text-white"
                    />
                    <button
                      type="button"
                      disabled={actionInFlight}
                      onClick={() =>
                        runAction(
                          `/api/admin/looktop/payments/orders/${selectedOrder.id}/outcome`,
                          'POST',
                          { outcome: 'FAILED_DELIVERY', reason: outcomeReason },
                          'Marked REFUND_PENDING (not auto-completed).'
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#18181b] border border-stone-700 hover:border-purple-400 text-stone-200 font-bold shrink-0"
                    >
                      Initiate Refund
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <input
                      type="number"
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(e.target.value)}
                      placeholder="Refund ₹"
                      className="bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-1.5 text-white"
                    />
                    <input
                      type="text"
                      value={refundUtr}
                      onChange={(e) => setRefundUtr(e.target.value.toUpperCase())}
                      placeholder="Refund Bank UTR"
                      className="bg-[#111114] border border-stone-800 rounded-lg px-2.5 py-1.5 font-mono text-white"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={actionInFlight}
                    data-testid="drawer-confirm-refund-btn"
                    onClick={() =>
                      runAction(
                        `/api/admin/looktop/payments/orders/${selectedOrder.id}/refund`,
                        'POST',
                        {
                          refund_amount_inr: Number(refundAmount),
                          refund_utr: refundUtr,
                          reason: outcomeReason || 'Admin confirmed refund transfer',
                        },
                        'Refund completion recorded in ledger.'
                      )
                    }
                    className="w-full py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold"
                  >
                    Record Refund Completion
                  </button>
                </div>
              )}

              {!canVerifyPayments && !canManageRefunds && (
                <div className="bg-amber-950/30 border border-amber-800/50 rounded-xl p-3 text-[11px] text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-looktop-orange shrink-0 mt-0.5" />
                  <span>
                    Role boundary: <strong>{staffRole}</strong> cannot approve UPI/bank credits or
                    issue refunds. Backend enforces permission boundaries on every mutation.
                  </span>
                </div>
              )}
            </div>

            {/* 4. Audit Information */}
            <div className="bg-black border border-stone-800 rounded-xl p-3.5 space-y-2 text-xs">
              <p className="text-[10px] uppercase tracking-wider font-bold text-stone-400 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-looktop-orange" />
                <span>Audit Information ({selectedAudits.length})</span>
              </p>
              {selectedOrder.verifiedByStaffId && (
                <p className="text-[11px] text-stone-300">
                  Verified By: <span className="font-mono text-white">{selectedOrder.verifiedByStaffId}</span>
                </p>
              )}
              {selectedAudits.length === 0 ? (
                <p className="text-stone-500">No audit entries logged yet.</p>
              ) : (
                <ul className="space-y-1.5 max-h-52 overflow-y-auto">
                  {selectedAudits.map((ev) => (
                    <li
                      key={ev.id}
                      className="p-2 rounded-lg bg-[#111114] border border-stone-800 text-[11px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">{ev.action}</span>
                        <span className="text-[10px] text-stone-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(ev.occurredAt).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <p className="text-stone-400">
                        Actor: {ev.staffRole} ({ev.staffId})
                        {ev.previousStatus || ev.newStatus
                          ? ` • ${ev.previousStatus || '—'} → ${ev.newStatus || '—'}`
                          : ''}
                      </p>
                      {ev.reason && <p className="text-stone-300 mt-0.5">{ev.reason}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Customer Screenshot Proof Modal */}
      {previewScreenshot && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setPreviewScreenshot(null)}
        >
          <div
            className="bg-[#111114] border border-stone-800 rounded-2xl p-3 max-w-md w-full space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Customer Payment Proof</span>
              <button
                type="button"
                onClick={() => setPreviewScreenshot(null)}
                className="p-1 text-stone-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewScreenshot}
              alt="Customer payment screenshot"
              className="w-full max-h-[70vh] object-contain rounded-xl border border-stone-800 bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}
