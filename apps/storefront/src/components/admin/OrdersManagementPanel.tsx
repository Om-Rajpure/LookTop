'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { adminFetch } from '@/lib/admin-client';
import type { LookTopOrder, LookTopPaymentRequest } from '@/lib/payment-engine';
import type { OrderStatus } from '@looktop/config';
import {
  ShoppingBag,
  Search,
  RefreshCw,
  Truck,
  PackageCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  MapPin,
  CreditCard,
} from 'lucide-react';

interface OrdersManagementPanelProps {
  initialStatusFilter: 'ALL' | 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'RETURNS';
  canFulfil: boolean;
  canDeliver: boolean;
  canReturns: boolean;
  canViewPii: boolean;
  onOrdersUpdated?: () => void;
}

export default function OrdersManagementPanel({
  initialStatusFilter,
  canFulfil,
  canDeliver,
  canReturns,
  canViewPii,
  onOrdersUpdated,
}: OrdersManagementPanelProps) {
  const [orders, setOrders] = useState<LookTopOrder[]>([]);
  const [paymentRequests, setPaymentRequests] = useState<LookTopPaymentRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [courierInput, setCourierInput] = useState('');
  const [trackingInput, setTrackingInput] = useState('');
  const [actionNote, setActionNote] = useState('');

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await adminFetch('/api/admin/orders');
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message || 'Unable to load customer orders.');
        return;
      }
      setOrders(data.orders ?? []);
      setPaymentRequests(data.paymentRequests ?? []);
    } catch {
      setErrorMsg('Network error loading orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders
      .filter((ord) => {
        if (statusFilter === 'RETURNS') {
          const isRet =
            ord.orderStatus === 'RETURNED' ||
            ord.paymentStatus === 'REFUND_PENDING' ||
            ord.paymentStatus === 'PARTIALLY_REFUNDED' ||
            ord.paymentStatus === 'REFUNDED';
          if (!isRet) return false;
        } else if (statusFilter !== 'ALL' && ord.orderStatus !== statusFilter) {
          return false;
        }
        if (q) {
          return (
            ord.orderNumber.toLowerCase().includes(q) ||
            ord.customerName.toLowerCase().includes(q) ||
            ord.customerPhone.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }, [orders, statusFilter, searchQuery]);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? null;
  const selectedReq = selectedOrder
    ? paymentRequests.find((r) => r.orderId === selectedOrder.id) ?? null
    : null;

  const handleFulfilmentTransition = async (orderId: string, nextStatus: OrderStatus) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await adminFetch(`/api/admin/orders/${orderId}/fulfilment`, {
      method: 'POST',
      body: JSON.stringify({
        nextStatus,
        courierPartner: courierInput.trim() || undefined,
        trackingNumber: trackingInput.trim() || undefined,
        note: actionNote.trim() || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data?.error?.message || 'Unable to update order fulfilment status.');
      return;
    }
    setStatusMsg(`Updated ${data.order.orderNumber} → ${data.order.orderStatus}.`);
    setActionNote('');
    await loadOrders();
    onOrdersUpdated?.();
  };

  const handleOutcome = async (
    orderId: string,
    outcome: 'CANCELLED' | 'RETURNED' | 'FAILED_DELIVERY'
  ) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await adminFetch(`/api/admin/looktop/payments/orders/${orderId}/outcome`, {
      method: 'POST',
      body: JSON.stringify({
        outcome,
        reason: actionNote.trim() || `Marked ${outcome} by staff`,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data?.error?.message || 'Unable to update order outcome.');
      return;
    }
    setStatusMsg(`Recorded ${outcome} outcome on order.`);
    setActionNote('');
    await loadOrders();
    onOrdersUpdated?.();
  };

  const statusTabs: Array<{ id: typeof statusFilter; label: string }> = [
    { id: 'ALL', label: 'All Orders' },
    { id: 'PENDING', label: 'Pending' },
    { id: 'PROCESSING', label: 'Processing' },
    { id: 'SHIPPED', label: 'Shipped' },
    { id: 'DELIVERED', label: 'Delivered' },
    { id: 'CANCELLED', label: 'Cancelled' },
    { id: 'RETURNS', label: 'Returns' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-looktop-orange" />
            <span>Orders &amp; Fulfilment Operations ({filteredOrders.length})</span>
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Track order verification, ₹100 COD balances, picking/packing, dispatch tracking,
            cancellations, and returns.
          </p>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          className="px-3 py-2 rounded-xl border border-stone-800 bg-[#18181b] hover:border-stone-600 text-xs font-semibold text-stone-200 flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Orders</span>
        </button>
      </div>

      {errorMsg && (
        <div className="bg-red-950/50 border border-red-700/60 text-red-200 rounded-xl p-3 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div className="bg-emerald-950/50 border border-emerald-700/60 text-emerald-200 rounded-xl p-3 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Status Filter Pills + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {statusTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatusFilter(t.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                statusFilter === t.id
                  ? 'bg-looktop-orange border-looktop-orange text-white'
                  : 'bg-[#111114] border-stone-800 text-stone-300 hover:border-stone-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[230px]">
          <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Order #, customer name or phone"
            className="w-full bg-[#111114] border border-stone-800 focus:border-looktop-orange rounded-xl pl-8 pr-3 py-2 text-xs text-white"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-[#111114] border border-stone-800 rounded-2xl overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="p-8 text-center text-xs text-stone-400">
            No orders match the selected filter ({statusFilter}).
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-[#18181b] border-b border-stone-800 text-stone-400">
                  <th className="p-3.5 font-bold">Order</th>
                  <th className="p-3.5 font-bold">Customer</th>
                  <th className="p-3.5 font-bold">Items &amp; Total</th>
                  <th className="p-3.5 font-bold">COD / Payment</th>
                  <th className="p-3.5 font-bold">Status</th>
                  <th className="p-3.5 font-bold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/80">
                {filteredOrders.map((ord) => (
                  <tr
                    key={ord.id}
                    className={`hover:bg-white/[0.02] ${
                      selectedOrderId === ord.id ? 'bg-looktop-orange/5' : ''
                    }`}
                  >
                    <td className="p-3.5">
                      <p className="font-mono font-bold text-white">{ord.orderNumber}</p>
                      <p className="text-[10px] text-stone-400">
                        {new Date(ord.createdAt).toLocaleString('en-IN')}
                      </p>
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold text-white">{ord.customerName}</p>
                      <p className="text-[11px] text-stone-400">
                        {canViewPii ? ord.customerPhone : `••••••${ord.customerPhone.slice(-4)}`} •{' '}
                        {ord.shippingAddress.city} ({ord.shippingAddress.pincode})
                      </p>
                    </td>
                    <td className="p-3.5">
                      <p className="font-bold text-white">
                        ₹{ord.totalAmountInr.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[11px] text-stone-400">
                        {ord.items.reduce((a, i) => a + i.quantity, 0)} unit(s)
                      </p>
                    </td>
                    <td className="p-3.5 text-[11px]">
                      <span className="font-bold text-stone-200 block">{ord.paymentMethod}</span>
                      {ord.paymentMethod === 'COD_ADVANCE' ? (
                        <span className="text-looktop-orange">
                          Adv: ₹{ord.codAdvancePaidInr} • Due: ₹{ord.codRemainingDueInr}
                        </span>
                      ) : (
                        <span className="text-stone-400">{ord.paymentStatus}</span>
                      )}
                    </td>
                    <td className="p-3.5 space-y-1">
                      <span className="block w-fit px-2 py-0.5 rounded-full text-[10px] font-bold bg-looktop-orange/15 border border-looktop-orange/40 text-looktop-orange">
                        {ord.orderStatus}
                      </span>
                      <span className="block w-fit px-2 py-0.5 rounded-full text-[10px] font-semibold bg-stone-900 text-stone-300">
                        {ord.paymentStatus}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        data-testid={`inspect-order-${ord.orderNumber}`}
                        onClick={() => {
                          setSelectedOrderId(ord.id);
                          setCourierInput(ord.courierPartner || '');
                          setTrackingInput(ord.trackingNumber || '');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-black border border-stone-700 hover:border-looktop-orange text-xs font-bold text-white"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Selected Order Fulfilment & Reconciliation Drawer Card */}
      {selectedOrder && (
        <div className="bg-[#111114] border border-looktop-orange/50 rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-3">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-white">
                Order {selectedOrder.orderNumber}
              </h3>
              <p className="text-[11px] text-stone-400">
                Payment: <strong className="text-white">{selectedOrder.paymentStatus}</strong> •
                Fulfilment: <strong className="text-looktop-orange">{selectedOrder.orderStatus}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedOrderId(null)}
              className="text-xs text-stone-400 hover:text-white"
            >
              Close ✕
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-black border border-stone-800 rounded-xl p-3.5 space-y-1.5">
              <p className="font-bold text-white flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-looktop-orange" />
                <span>Delivery Destination</span>
              </p>
              <p className="text-white font-semibold">{selectedOrder.customerName}</p>
              <p className="text-stone-400">
                {canViewPii
                  ? `${selectedOrder.shippingAddress.addressLine}, ${selectedOrder.shippingAddress.city}, ${selectedOrder.shippingAddress.state} - ${selectedOrder.shippingAddress.pincode}`
                  : `${selectedOrder.shippingAddress.city}, ${selectedOrder.shippingAddress.state} - ${selectedOrder.shippingAddress.pincode}`}
              </p>
              <p className="text-stone-400">
                Phone:{' '}
                {canViewPii
                  ? selectedOrder.customerPhone
                  : `••••••${selectedOrder.customerPhone.slice(-4)}`}
              </p>
            </div>

            <div className="bg-black border border-stone-800 rounded-xl p-3.5 space-y-1.5">
              <p className="font-bold text-white flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-looktop-orange" />
                <span>Payment &amp; COD Summary</span>
              </p>
              <p className="text-stone-300">
                Order Total: <strong className="text-white">₹{selectedOrder.totalAmountInr}</strong>
              </p>
              {selectedOrder.paymentMethod === 'COD_ADVANCE' && (
                <>
                  <p className="text-emerald-400">
                    Advance Received: <strong>₹{selectedOrder.codAdvancePaidInr}</strong>
                  </p>
                  <p className="text-looktop-orange font-bold">
                    COD Due at Delivery: ₹{selectedOrder.codRemainingDueInr}
                  </p>
                </>
              )}
              {selectedReq?.submittedUtr && (
                <p className="font-mono text-[11px] text-stone-400">
                  UTR: {selectedReq.verifiedUtr || selectedReq.submittedUtr}
                </p>
              )}
            </div>

            <div className="bg-black border border-stone-800 rounded-xl p-3.5 space-y-1.5">
              <p className="font-bold text-white">Purchased Items</p>
              {selectedOrder.items.map((item, i) => (
                <p key={i} className="text-stone-300">
                  {item.title} ({item.variantTitle}) × {item.quantity} — ₹{item.lineTotal}
                </p>
              ))}
            </div>
          </div>

          {/* Fulfilment Actions */}
          {(canFulfil || canDeliver || canReturns) && (
            <div className="bg-black border border-stone-800 rounded-xl p-4 space-y-3 text-xs">
              <p className="font-bold text-white flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-looktop-orange" />
                <span>Update Fulfilment &amp; Tracking</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={courierInput}
                  onChange={(e) => setCourierInput(e.target.value)}
                  placeholder="Courier Partner (e.g. Delhivery, BlueDart)"
                  className="bg-[#111114] border border-stone-800 rounded-xl px-3 py-2 text-white"
                />
                <input
                  type="text"
                  value={trackingInput}
                  onChange={(e) => setTrackingInput(e.target.value)}
                  placeholder="AWB / Tracking Number"
                  className="bg-[#111114] border border-stone-800 rounded-xl px-3 py-2 text-white font-mono"
                />
                <input
                  type="text"
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  placeholder="Optional staff note / reason"
                  className="bg-[#111114] border border-stone-800 rounded-xl px-3 py-2 text-white"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {canFulfil && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleFulfilmentTransition(selectedOrder.id, 'PROCESSING')}
                      className="px-3 py-1.5 rounded-lg bg-[#18181b] border border-stone-700 hover:border-looktop-orange font-bold text-white flex items-center gap-1"
                    >
                      <PackageCheck className="w-3.5 h-3.5 text-looktop-orange" />
                      <span>Mark Processing</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFulfilmentTransition(selectedOrder.id, 'PACKED')}
                      className="px-3 py-1.5 rounded-lg bg-[#18181b] border border-stone-700 hover:border-looktop-orange font-bold text-white"
                    >
                      Mark Packed
                    </button>
                  </>
                )}
                {canDeliver && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleFulfilmentTransition(selectedOrder.id, 'SHIPPED')}
                      className="px-3 py-1.5 rounded-lg bg-[#18181b] border border-stone-700 hover:border-looktop-orange font-bold text-white"
                    >
                      Mark Shipped
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleFulfilmentTransition(selectedOrder.id, 'OUT_FOR_DELIVERY')
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#18181b] border border-stone-700 hover:border-looktop-orange font-bold text-white"
                    >
                      Out for Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFulfilmentTransition(selectedOrder.id, 'DELIVERED')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 font-bold text-white"
                    >
                      Mark Delivered
                    </button>
                  </>
                )}
                {canReturns && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleOutcome(selectedOrder.id, 'CANCELLED')}
                      className="px-3 py-1.5 rounded-lg bg-red-950/60 border border-red-700/60 text-red-200 font-bold flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Cancel Order</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOutcome(selectedOrder.id, 'RETURNED')}
                      className="px-3 py-1.5 rounded-lg bg-amber-950/60 border border-amber-700/60 text-amber-200 font-bold"
                    >
                      Mark Returned
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
