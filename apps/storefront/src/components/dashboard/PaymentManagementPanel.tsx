'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { adminFetch } from '@/lib/admin-client';
import type { AdminRole } from '@/lib/admin-rbac';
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
} from 'lucide-react';

interface PaymentManagementPanelProps {
  staffEmail: string;
  staffRole: AdminRole;
  onRequireStepUp?: () => void;
}

interface AdminPaymentsData {
  orders: LookTopOrder[];
  paymentRequests: LookTopPaymentRequest[];
  ledger: PaymentLedgerEntry[];
  auditEvents: PaymentAuditEvent[];
  codPolicy: CodPolicyConfig;
}

export default function PaymentManagementPanel({
  staffEmail,
  staffRole,
  onRequireStepUp,
}: PaymentManagementPanelProps) {
  const [data, setData] = useState<AdminPaymentsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [previewScreenshot, setPreviewScreenshot] = useState<string | null>(null);

  // Per-action inputs
  const [verifyAmount, setVerifyAmount] = useState('');
  const [verifyUtr, setVerifyUtr] = useState('');
  const [verifySource, setVerifySource] = useState<
    'ADMIN_MANUAL' | 'STATEMENT_RECONCILIATION'
  >('ADMIN_MANUAL');
  const [allowPartialVerify, setAllowPartialVerify] = useState(false);
  const [actionInFlight, setActionInFlight] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [codCollectAmount, setCodCollectAmount] = useState('');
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

  const canAccessPayments =
    staffRole === 'ADMIN' ||
    staffRole === 'OPERATIONS' ||
    staffRole === 'DELIVERY_MANAGER';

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
        setErrorMsg(
          payload?.error?.message || 'Unable to load payment management records.'
        );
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
          customerUnavailableHandling:
            payload.codPolicy.customerUnavailableHandling || '',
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
        headers: {
          'Idempotency-Key': idempKey,
        },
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
    } catch {
      setErrorMsg('Network error executing payment action.');
    } finally {
      setActionInFlight(false);
    }
  };

  if (!canAccessPayments) {
    return (
      <div className="bg-amber-950/35 border border-amber-700/60 rounded-2xl p-5 text-xs text-amber-200 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-looktop-orange shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-white">Payment Administration Restricted</p>
          <p className="mt-1">
            The active role (<strong>{staffRole}</strong>) is not permitted to view or modify
            financial payment records. Only authorized <strong>Admin</strong> (for verification,
            refunds &amp; policy) or <strong>Operations / Delivery Manager</strong> (for delivery
            COD collection) roles may access payment controls.
          </p>
        </div>
      </div>
    );
  }

  const selectedOrder = data?.orders.find((o) => o.id === selectedOrderId) ?? null;
  const selectedPaymentReq = selectedOrder
    ? data?.paymentRequests.find((r) => r.orderId === selectedOrder.id) ?? null
    : null;
  const selectedLedger = selectedOrder
    ? data?.ledger.filter((l) => l.orderId === selectedOrder.id) ?? []
    : [];
  const selectedAudits = selectedOrder
    ? data?.auditEvents.filter((a) => a.orderId === selectedOrder.id) ?? []
    : [];

  return (
    <div className="space-y-6 text-black">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-black">
            Payments, Direct UPI &amp; ₹100 COD Verification Console
          </h2>
          <p className="text-xs text-stone-600">
            Verify incoming UPI/Bank credits, reconcile UTRs, track ₹100 COD advances, and
            configure COD cancellation/refund policies.
          </p>
        </div>

        <button
          type="button"
          onClick={loadPayments}
          className="px-3.5 py-2 rounded-xl border border-stone-300 hover:border-black text-xs font-bold flex items-center gap-1.5 bg-white"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Ledger</span>
        </button>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs font-medium">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 text-xs font-semibold">
          {statusMsg}
        </div>
      )}

      {/* Orders & Payments Table */}
      <div className="border border-stone-200 rounded-2xl overflow-hidden bg-white">
        <div className="px-4 py-3 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
          <span className="text-xs font-bold text-black">
            Orders &amp; Payment Requests ({data?.orders.length ?? 0})
          </span>
          <span className="text-[11px] text-stone-500">
            Active Role: <strong>{staffRole}</strong> ({staffEmail})
          </span>
        </div>

        {!data || data.orders.length === 0 ? (
          <div className="p-8 text-center text-xs text-stone-500">
            No checkout payment orders recorded yet. Orders placed via Checkout will appear here
            for verification and reconciliation.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-stone-600">
                  <th className="p-3 font-bold">Order ID</th>
                  <th className="p-3 font-bold">Customer</th>
                  <th className="p-3 font-bold">Method</th>
                  <th className="p-3 font-bold">Amounts (INR)</th>
                  <th className="p-3 font-bold">UTR / Source</th>
                  <th className="p-3 font-bold">Payment / Order Status</th>
                  <th className="p-3 font-bold text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {data.orders.map((order) => {
                  const req = data.paymentRequests.find((r) => r.orderId === order.id);
                  const received =
                    typeof order.amountPaidInr === 'number'
                      ? order.amountPaidInr
                      : order.paymentMethod === 'COD_ADVANCE'
                      ? order.codAdvancePaidInr + order.codCollectedAtDeliveryInr
                      : order.paymentStatus === 'PAID'
                      ? order.totalAmountInr
                      : Number(req?.verifiedAmountInr ?? 0);
                  const remaining =
                    typeof order.amountRemainingInr === 'number'
                      ? order.amountRemainingInr
                      : order.paymentMethod === 'COD_ADVANCE'
                      ? order.codRemainingDueInr
                      : Math.max(0, order.totalAmountInr - received);

                  return (
                    <tr
                      key={order.id}
                      className={`hover:bg-stone-50/70 ${
                        selectedOrderId === order.id ? 'bg-orange-50/40' : ''
                      }`}
                    >
                      <td className="p-3">
                        <p className="font-mono font-bold text-black">{order.orderNumber}</p>
                        <p className="text-[10px] text-stone-500">
                          {new Date(order.createdAt).toLocaleString('en-IN')}
                        </p>
                      </td>
                      <td className="p-3">
                        <p className="font-semibold text-black">{order.customerName}</p>
                        <p className="text-[11px] text-stone-500">{order.customerPhone}</p>
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded bg-stone-100 font-bold text-[10px] text-black">
                          {order.paymentMethod}
                        </span>
                      </td>
                      <td className="p-3 space-y-0.5">
                        <p>
                          Order Total:{' '}
                          <strong>₹{order.totalAmountInr.toLocaleString('en-IN')}</strong>
                        </p>
                        {order.paymentMethod === 'COD_ADVANCE' ? (
                          <>
                            <p className="text-emerald-700">
                              Advance Received: <strong>₹{order.codAdvancePaidInr}</strong>
                            </p>
                            <p className="text-looktop-orange font-bold">
                              COD Amount Due: ₹{order.codRemainingDueInr.toLocaleString('en-IN')}
                            </p>
                          </>
                        ) : (
                          <p className="text-stone-600">
                            Received: ₹{received.toLocaleString('en-IN')} • Due: ₹
                            {remaining.toLocaleString('en-IN')}
                          </p>
                        )}
                      </td>
                      <td className="p-3">
                        <p className="font-mono font-semibold text-black">
                          {req?.verifiedUtr || req?.submittedUtr || '—'}
                        </p>
                        <p className="text-[10px] text-stone-500">
                          {req?.verificationSource || 'Awaiting verification'}
                        </p>
                      </td>
                      <td className="p-3 space-y-1">
                        <span className="block w-fit px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-black">
                          Pay: {order.paymentStatus}
                        </span>
                        <span className="block w-fit px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-looktop-orange">
                          Order: {order.orderStatus}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrderId(order.id);
                            const remainingOnReq = req
                              ? Math.max(
                                  0,
                                  req.expectedAmountInr -
                                    (req.status === 'PARTIALLY_PAID'
                                      ? Number(req.verifiedAmountInr ?? 0)
                                      : 0)
                                )
                              : order.totalAmountInr;
                            setVerifyAmount(String(remainingOnReq));
                            setVerifyUtr(
                              req?.status === 'PARTIALLY_PAID' ? '' : (req?.submittedUtr ?? '')
                            );
                            setAllowPartialVerify(false);
                            setCodCollectAmount(String(order.codRemainingDueInr));
                            setRefundAmount(
                              String(order.advanceRefundDueInr || order.codAdvancePaidInr || 0)
                            );
                          }}
                          className="px-3 py-1.5 rounded-lg bg-black hover:bg-looktop-orange text-white text-[11px] font-bold transition-colors"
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
      </div>

      {/* Selected Order Payment Actions & Audit Inspector */}
      {selectedOrder && selectedPaymentReq && (
        <div className="border border-orange-200 bg-[#FFFDFB] rounded-2xl p-4 sm:p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-black">
                Order {selectedOrder.orderNumber} — Payment &amp; Reconciliation
              </h3>
              <p className="text-xs text-stone-600">
                Order Total: ₹{selectedOrder.totalAmountInr.toLocaleString('en-IN')} •
                Received: ₹{(selectedOrder.amountPaidInr ?? 0).toLocaleString('en-IN')} •
                Remaining: ₹{(selectedOrder.amountRemainingInr ?? selectedOrder.totalAmountInr).toLocaleString('en-IN')}
                {selectedOrder.paymentMethod === 'COD_ADVANCE' &&
                  ` • Advance Paid: ₹${selectedOrder.codAdvancePaidInr} • COD Due: ₹${selectedOrder.codRemainingDueInr.toLocaleString('en-IN')}`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {selectedPaymentReq.screenshotRef && (
                <button
                  type="button"
                  onClick={() => setPreviewScreenshot(selectedPaymentReq.screenshotRef)}
                  className="px-3 py-1.5 rounded-lg border border-stone-300 hover:border-black text-xs font-bold flex items-center gap-1"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-looktop-orange" />
                  <span>View Screenshot</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="p-1.5 text-stone-500 hover:text-black"
                aria-label="Close inspector"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Admin-only Verification, Rejection, Additional Info & Refund Controls */}
          {staffRole === 'ADMIN' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Verify Payment */}
              <div className="bg-white border border-stone-200 rounded-xl p-3.5 space-y-2.5">
                <p className="font-bold text-black flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Verify Incoming Bank Credit</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={verifyUtr}
                    onChange={(e) => setVerifyUtr(e.target.value.toUpperCase())}
                    placeholder="Verified UTR"
                    className="border border-stone-300 rounded-lg px-2.5 py-2 font-mono text-xs"
                  />
                  <input
                    type="number"
                    value={verifyAmount}
                    onChange={(e) => setVerifyAmount(e.target.value)}
                    placeholder="Exact ₹ Amount"
                    className="border border-stone-300 rounded-lg px-2.5 py-2 text-xs"
                  />
                </div>
                <select
                  value={verifySource}
                  onChange={(e) =>
                    setVerifySource(
                      e.target.value as 'ADMIN_MANUAL' | 'STATEMENT_RECONCILIATION'
                    )
                  }
                  className="w-full border border-stone-300 rounded-lg px-2.5 py-2 text-xs"
                >
                  <option value="ADMIN_MANUAL">Manual Bank Verification</option>
                  <option value="STATEMENT_RECONCILIATION">Bank Statement Reconciliation</option>
                </select>
                <label className="flex items-center gap-2 text-[11px] text-stone-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allowPartialVerify}
                    onChange={(e) => setAllowPartialVerify(e.target.checked)}
                    className="rounded border-stone-300 text-looktop-orange focus:ring-looktop-orange"
                  />
                  <span>
                    Allow partial credit (keeps order PENDING until full ₹
                    {selectedPaymentReq.expectedAmountInr.toLocaleString('en-IN')} is reconciled)
                  </span>
                </label>
                <button
                  type="button"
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
                  className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {selectedPaymentReq.status === 'PAID'
                    ? 'Payment Already Verified'
                    : actionInFlight
                    ? 'Verifying...'
                    : 'Verify Payment'}
                </button>
              </div>

              {/* Reject / Request Info */}
              <div className="bg-white border border-stone-200 rounded-xl p-3.5 space-y-2.5">
                <p className="font-bold text-black flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 text-red-600" />
                  <span>Reject or Request Additional Info</span>
                </p>
                <input
                  type="text"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Rejection reason (e.g. UTR not found in bank statement)"
                  className="w-full border border-stone-300 rounded-lg px-2.5 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    runAction(
                      `/api/admin/looktop/payments/${selectedPaymentReq.id}/reject`,
                      'POST',
                      { reason: rejectReason },
                      `Payment rejected for ${selectedOrder.orderNumber}.`
                    )
                  }
                  className="w-full py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold"
                >
                  Reject Payment
                </button>

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={infoMessage}
                    onChange={(e) => setInfoMessage(e.target.value)}
                    placeholder="Ask customer for clearer UTR/proof"
                    className="flex-1 border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        `/api/admin/looktop/payments/${selectedPaymentReq.id}/request-info`,
                        'POST',
                        { message: infoMessage },
                        'Requested additional payment details from customer.'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-stone-900 text-white font-bold flex items-center gap-1 shrink-0"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>Request Info</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* COD Delivery Collection & Cancellation/Refund Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {selectedOrder.paymentMethod === 'COD_ADVANCE' && (
              <div className="bg-white border border-stone-200 rounded-xl p-3.5 space-y-2.5">
                <p className="font-bold text-black flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-looktop-orange" />
                  <span>Record COD Collection at Delivery</span>
                </p>
                <input
                  type="number"
                  value={codCollectAmount}
                  onChange={(e) => setCodCollectAmount(e.target.value)}
                  placeholder="Remaining COD amount ₹"
                  className="w-full border border-stone-300 rounded-lg px-2.5 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    runAction(
                      `/api/admin/looktop/payments/orders/${selectedOrder.id}/cod-collect`,
                      'POST',
                      { collected_amount_inr: Number(codCollectAmount) },
                      `COD balance collected and order ${selectedOrder.orderNumber} marked DELIVERED & PAID.`
                    )
                  }
                  className="w-full py-2 rounded-lg bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold"
                >
                  Confirm Delivery &amp; COD Collection
                </button>
              </div>
            )}

            {staffRole === 'ADMIN' && (
              <div className="bg-white border border-stone-200 rounded-xl p-3.5 space-y-2.5">
                <p className="font-bold text-black flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4 text-sky-600" />
                  <span>Cancel / Failed Delivery / Confirm Refund</span>
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={outcomeReason}
                    onChange={(e) => setOutcomeReason(e.target.value)}
                    placeholder="Reason for cancellation or failed delivery"
                    className="flex-1 border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        `/api/admin/looktop/payments/orders/${selectedOrder.id}/outcome`,
                        'POST',
                        { outcome: 'FAILED_DELIVERY', reason: outcomeReason },
                        'Recorded failed delivery and flagged advance refund status.'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-stone-300 hover:border-black font-bold shrink-0"
                  >
                    Failed Delivery
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <input
                    type="number"
                    value={refundAmount}
                    onChange={(e) => setRefundAmount(e.target.value)}
                    placeholder="Refund ₹"
                    className="border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={refundUtr}
                    onChange={(e) => setRefundUtr(e.target.value.toUpperCase())}
                    placeholder="Refund UTR"
                    className="border border-stone-300 rounded-lg px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    runAction(
                      `/api/admin/looktop/payments/orders/${selectedOrder.id}/refund`,
                      'POST',
                      {
                        refund_amount_inr: Number(refundAmount),
                        refund_utr: refundUtr,
                        reason: outcomeReason || 'Admin confirmed refund',
                      },
                      'Refund confirmed and recorded in payment ledger.'
                    )
                  }
                  className="w-full py-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-bold"
                >
                  Confirm Refund
                </button>
              </div>
            )}
          </div>

          {/* Payment Ledger & Audit Trail */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="bg-white border border-stone-200 rounded-xl p-3.5 space-y-2">
              <p className="font-bold text-black flex items-center gap-1.5">
                <IndianRupee className="w-4 h-4 text-looktop-orange" />
                <span>Immutable Payment Ledger ({selectedLedger.length})</span>
              </p>
              {selectedLedger.length === 0 ? (
                <p className="text-stone-500">No ledger entries recorded yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {selectedLedger.map((entry) => (
                    <li
                      key={entry.id}
                      className="p-2 rounded-lg bg-stone-50 border border-stone-200 flex justify-between gap-2"
                    >
                      <div>
                        <span className="font-bold text-black">{entry.entryType}</span>
                        <p className="text-[11px] text-stone-600">{entry.note}</p>
                      </div>
                      <span
                        className={`font-bold shrink-0 ${
                          entry.direction === 'CREDIT' ? 'text-emerald-700' : 'text-red-600'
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

            <div className="bg-white border border-stone-200 rounded-xl p-3.5 space-y-2">
              <p className="font-bold text-black flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-looktop-orange" />
                <span>Audit Trail ({selectedAudits.length})</span>
              </p>
              <ul className="space-y-1.5 max-h-48 overflow-y-auto">
                {selectedAudits.map((ev) => (
                  <li
                    key={ev.id}
                    className="p-2 rounded-lg bg-stone-50 border border-stone-200 text-[11px]"
                  >
                    <p className="font-bold text-black">
                      {ev.action}{' '}
                      <span className="font-normal text-stone-500">
                        ({ev.staffRole} • {ev.staffId})
                      </span>
                    </p>
                    {ev.reason && <p className="text-stone-600">{ev.reason}</p>}
                    <p className="text-[10px] text-stone-400">
                      {new Date(ev.occurredAt).toLocaleString('en-IN')}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Admin-Configurable COD Refund & Cancellation Policy */}
      {staffRole === 'ADMIN' && (
        <div className="border border-stone-200 rounded-2xl p-4 sm:p-5 bg-stone-50/70 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-black">
                COD ₹100 Advance Refund &amp; Cancellation Policy Configuration
              </h3>
              <p className="text-xs text-stone-600">
                Configure published COD advance refund rules displayed to customers before
                payment.
              </p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white border border-stone-200">
              {data?.codPolicy.configured ? 'Policy Configured' : 'Unconfigured'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="sm:col-span-2 flex items-center gap-2 font-semibold text-black">
              <input
                type="checkbox"
                checked={policyForm.advanceRefundable}
                onChange={(e) =>
                  setPolicyForm((p) => ({ ...p, advanceRefundable: e.target.checked }))
                }
                className="w-4 h-4 accent-looktop-orange"
              />
              <span>₹100 COD Advance is refundable under configured conditions</span>
            </label>

            <input
              type="text"
              value={policyForm.refundConditions}
              onChange={(e) =>
                setPolicyForm((p) => ({ ...p, refundConditions: e.target.value }))
              }
              placeholder="Refund conditions (e.g. Refunded within 3–5 business days if cancelled pre-dispatch)"
              className="border border-stone-300 rounded-xl px-3 py-2 bg-white"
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
              className="border border-stone-300 rounded-xl px-3 py-2 bg-white"
            />
            <input
              type="text"
              value={policyForm.sellerCancellationPolicy}
              onChange={(e) =>
                setPolicyForm((p) => ({ ...p, sellerCancellationPolicy: e.target.value }))
              }
              placeholder="Seller cancellation policy (full ₹100 refund)"
              className="border border-stone-300 rounded-xl px-3 py-2 bg-white"
            />
            <input
              type="text"
              value={policyForm.failedDeliveryHandling}
              onChange={(e) =>
                setPolicyForm((p) => ({ ...p, failedDeliveryHandling: e.target.value }))
              }
              placeholder="Failed delivery & customer unavailable handling"
              className="border border-stone-300 rounded-xl px-3 py-2 bg-white"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              runAction(
                '/api/admin/looktop/payments/cod-policy',
                'PUT',
                policyForm,
                'Saved COD ₹100 advance refund & cancellation policy.'
              )
            }
            className="px-5 py-2.5 rounded-full bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs font-bold transition-colors"
          >
            Save COD Policy
          </button>
        </div>
      )}

      {/* Screenshot Preview Modal */}
      {previewScreenshot && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewScreenshot(null)}
        >
          <div
            className="bg-white rounded-2xl p-3 max-w-md w-full space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-black">Customer Payment Proof</span>
              <button
                type="button"
                onClick={() => setPreviewScreenshot(null)}
                className="p-1 text-stone-500 hover:text-black"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewScreenshot}
              alt="Customer payment screenshot"
              className="w-full max-h-[70vh] object-contain rounded-xl border border-stone-200"
            />
          </div>
        </div>
      )}
    </div>
  );
}
