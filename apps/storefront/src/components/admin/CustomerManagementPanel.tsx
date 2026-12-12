'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { adminFetch } from '@/lib/admin-client';
import type { LookTopOrder } from '@/lib/payment-engine';
import {
  Users,
  Search,
  RefreshCw,
  ShieldCheck,
  Heart,
  ShoppingBag,
  MapPin,
  AlertCircle,
} from 'lucide-react';

interface CustomerRecord {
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
  orders: LookTopOrder[];
  wishlistProducts: Array<{ productId: string; title: string; price: number; addedAt: string }>;
  refundHistory: Array<{ orderId: string; amountInr: number; occurredAt: string; note: string }>;
}

export default function CustomerManagementPanel({
  mode = 'all',
}: {
  mode?: 'all' | 'profiles';
}) {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [piiAuthorized, setPiiAuthorized] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await adminFetch('/api/admin/customers');
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message || 'Unable to load customer records.');
        return;
      }
      setCustomers(data.customers ?? []);
      setPiiAuthorized(Boolean(data.piiAuthorized));
      if (!selectedKey && data.customers?.length > 0 && mode === 'profiles') {
        setSelectedKey(data.customers[0].key);
      }
    } catch {
      setErrorMsg('Network error loading customers.');
    } finally {
      setLoading(false);
    }
  }, [mode, selectedKey]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers.filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      );
    });
  }, [customers, searchQuery]);

  const selected = customers.find((c) => c.key === selectedKey) ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-looktop-orange" />
            <span>Customer Management &amp; Profiles ({filtered.length})</span>
          </h2>
          <p className="text-xs text-stone-400 mt-0.5 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-looktop-orange shrink-0" />
            <span>
              {piiAuthorized
                ? 'Full PII visibility authorized for your active role.'
                : 'DPDP PII Masking active — personal phone/street details restricted for non-Admin roles.'}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, phone..."
              className="bg-[#111114] border border-stone-800 rounded-xl pl-8 pr-3 py-2 text-xs text-white"
            />
          </div>
          <button
            type="button"
            onClick={loadCustomers}
            className="px-3 py-2 rounded-xl border border-stone-800 bg-[#18181b] text-xs font-semibold text-stone-200 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-950/50 border border-red-700/60 text-red-200 rounded-xl p-3 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="bg-[#111114] border border-stone-800 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-stone-400">
            No customer records recorded yet. Customers appear automatically as orders or
            authenticated wishlists are created.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[740px]">
              <thead>
                <tr className="bg-[#18181b] border-b border-stone-800 text-stone-400">
                  <th className="p-3.5 font-bold">Customer</th>
                  <th className="p-3.5 font-bold">Contact</th>
                  <th className="p-3.5 font-bold">Orders</th>
                  <th className="p-3.5 font-bold">Total Spend / AOV</th>
                  <th className="p-3.5 font-bold">Saved Wishlist</th>
                  <th className="p-3.5 font-bold">Last Activity</th>
                  <th className="p-3.5 font-bold text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/80">
                {filtered.map((cust) => (
                  <tr
                    key={cust.key}
                    className={`hover:bg-white/[0.02] ${
                      selectedKey === cust.key ? 'bg-looktop-orange/5' : ''
                    }`}
                  >
                    <td className="p-3.5">
                      <p className="font-bold text-white">{cust.name}</p>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-stone-900 text-stone-400">
                        {cust.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-stone-300">
                      <p>{cust.phone}</p>
                      {cust.email && <p className="text-[11px] text-stone-400">{cust.email}</p>}
                    </td>
                    <td className="p-3.5 font-bold text-white">{cust.totalOrders}</td>
                    <td className="p-3.5">
                      <p className="font-bold text-looktop-orange">
                        ₹{cust.totalSpendInr.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[10px] text-stone-400">
                        AOV: ₹{cust.avgOrderValueInr.toLocaleString('en-IN')}
                      </p>
                    </td>
                    <td className="p-3.5 text-stone-300">
                      {cust.wishlistProducts.length} item(s)
                    </td>
                    <td className="p-3.5 text-[11px] text-stone-400">
                      {new Date(cust.lastPurchaseAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedKey(cust.key)}
                        className="px-3 py-1.5 rounded-xl bg-black border border-stone-700 hover:border-looktop-orange font-bold text-white"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer 360 Detail Card */}
      {selected && (
        <div className="bg-[#111114] border border-looktop-orange/50 rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-stone-800 pb-3">
            <div>
              <h3 className="text-base font-bold text-white">{selected.name}</h3>
              <p className="text-xs text-stone-400">
                First seen: {new Date(selected.firstSeenAt).toLocaleDateString('en-IN')} • Total
                Spend: ₹{selected.totalSpendInr.toLocaleString('en-IN')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedKey(null)}
              className="text-xs text-stone-400 hover:text-white"
            >
              Close ✕
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-black border border-stone-800 rounded-xl p-3.5 space-y-2">
              <p className="font-bold text-white flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-looktop-orange" />
                <span>Saved Addresses</span>
              </p>
              {selected.addresses.length === 0 ? (
                <p className="text-stone-400">No shipping addresses recorded.</p>
              ) : (
                selected.addresses.map((a, i) => (
                  <p key={i} className="text-stone-300">
                    {a.addressLine}, {a.city}, {a.state} - {a.pincode}
                  </p>
                ))
              )}
            </div>

            <div className="bg-black border border-stone-800 rounded-xl p-3.5 space-y-2">
              <p className="font-bold text-white flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-looktop-orange" />
                <span>Saved Wishlist ({selected.wishlistProducts.length})</span>
              </p>
              {selected.wishlistProducts.length === 0 ? (
                <p className="text-stone-400">No saved wishlist items.</p>
              ) : (
                selected.wishlistProducts.map((w) => (
                  <p key={w.productId} className="text-stone-300">
                    {w.title} (₹{w.price})
                  </p>
                ))
              )}
            </div>

            <div className="bg-black border border-stone-800 rounded-xl p-3.5 space-y-2">
              <p className="font-bold text-white flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-looktop-orange" />
                <span>Order &amp; Refund History ({selected.orders.length})</span>
              </p>
              {selected.orders.length === 0 ? (
                <p className="text-stone-400">No orders placed yet.</p>
              ) : (
                selected.orders.map((o) => (
                  <p key={o.id} className="text-stone-300">
                    <span className="font-mono text-white">{o.orderNumber}</span> • ₹
                    {o.totalAmountInr} ({o.orderStatus} / {o.paymentStatus})
                  </p>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
