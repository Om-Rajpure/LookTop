'use client';

import React, { useState } from 'react';
import { useDashboard } from '@/context/DashboardContext';
import { CATEGORIES, StaffRole } from '@looktop/config';
import {
  TrendingUp,
  CreditCard,
  ShoppingBag,
  Users,
  ShieldAlert,
  Image as ImageIcon,
  Tag,
  Upload,
  Check,
  Lock,
} from 'lucide-react';

export default function AdminOverview() {
  const { allPersonas, updateStaffRoles } = useDashboard();
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {/* Workspace Banner */}
      <div className="bg-looktop-white p-6 rounded-xl border border-looktop-stone shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-looktop-black text-looktop-ivory">
              Admin Workspace
            </span>
            <span className="text-xs text-looktop-slate">
              Active Context: Business-Wide Governance & Strategy
            </span>
          </div>
          <h1 className="text-xl font-display font-bold text-looktop-black mt-2">
            Executive Business & Store Administration
          </h1>
          <p className="text-xs text-looktop-slate mt-0.5">
            Full oversight of sales, orders, catalog products, media library, team roles, and system security.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded bg-green-50 border border-green-200 text-green-800 text-xs font-semibold">
            <Lock className="w-3.5 h-3.5" />
            <span>MFA & Audit Active</span>
          </span>
        </div>
      </div>

      {/* Top Business Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-looktop-white p-5 rounded-xl border border-looktop-stone shadow-sm">
          <div className="flex justify-between items-center text-looktop-slate mb-2">
            <span className="text-xs font-medium">Gross Revenue (MTD)</span>
            <TrendingUp className="w-4 h-4 text-green-700" />
          </div>
          <p className="text-2xl font-display font-bold text-looktop-black">₹4,82,450</p>
          <p className="text-[11px] text-green-700 font-medium mt-1">+18.4% vs last month</p>
        </div>

        <div className="bg-looktop-white p-5 rounded-xl border border-looktop-stone shadow-sm">
          <div className="flex justify-between items-center text-looktop-slate mb-2">
            <span className="text-xs font-medium">Orders Count</span>
            <ShoppingBag className="w-4 h-4 text-looktop-champagne" />
          </div>
          <p className="text-2xl font-display font-bold text-looktop-black">286</p>
          <p className="text-[11px] text-looktop-slate mt-1">Average Order Value: ₹1,686</p>
        </div>

        <div className="bg-looktop-white p-5 rounded-xl border border-looktop-stone shadow-sm">
          <div className="flex justify-between items-center text-looktop-slate mb-2">
            <span className="text-xs font-medium">Prepaid Share</span>
            <CreditCard className="w-4 h-4 text-sky-700" />
          </div>
          <p className="text-2xl font-display font-bold text-looktop-black">64.2%</p>
          <p className="text-[11px] text-green-700 font-medium mt-1">Controlled COD: 35.8%</p>
        </div>

        <div className="bg-looktop-white p-5 rounded-xl border border-looktop-stone shadow-sm">
          <div className="flex justify-between items-center text-looktop-slate mb-2">
            <span className="text-xs font-medium">RTO Rate</span>
            <ShieldAlert className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-display font-bold text-looktop-black">8.4%</p>
          <p className="text-[11px] text-green-700 font-medium mt-1">Well below 25% industry norm</p>
        </div>
      </div>

      {/* Catalog & Media Quick Management */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Six Categories Overview */}
        <div className="bg-looktop-white p-6 rounded-xl border border-looktop-stone shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Tag className="w-4 h-4 text-looktop-champagne" />
              <h3 className="font-display font-bold text-sm text-looktop-black">
                Active Product Categories ({CATEGORIES.length})
              </h3>
            </div>
            <span className="text-xs font-semibold text-green-700">100% Configured</span>
          </div>
          <div className="divide-y divide-looktop-stone/50">
            {CATEGORIES.map((cat) => (
              <div key={cat.id} className="py-2.5 flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold text-looktop-black">{cat.name}</span>
                  <span className="text-looktop-slate ml-2">HSN: {cat.hsnCode} (GST {cat.defaultGSTRate}%)</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-looktop-ivory text-looktop-black font-medium">
                  {cat.attributes.length} Attributes
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Product Image & Media Management (Approved User Decision 1) */}
        <div className="bg-looktop-white p-6 rounded-xl border border-looktop-stone shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <ImageIcon className="w-4 h-4 text-looktop-champagne" />
              <h3 className="font-display font-bold text-sm text-looktop-black">
                Product Image & Media Control Center
              </h3>
            </div>
            <p className="text-xs text-looktop-slate leading-relaxed">
              In accordance with approved instructions, administrators have full control over all catalog photography: upload new images, set primary image, reorder gallery slots, and replace images directly without code changes.
            </p>
            <div className="mt-4 p-4 rounded-lg bg-looktop-ivory border border-looktop-stone/80 text-xs space-y-1.5">
              <p className="font-bold text-looktop-black">• Enforces Portrait 3:4 / 4:5 Aspect Ratio</p>
              <p className="text-looktop-slate">• Automatic AVIF/WebP image optimization</p>
              <p className="text-looktop-slate">• Multi-image gallery with zoom support on PDP</p>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-looktop-stone/60 flex items-center justify-between">
            <button
              type="button"
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-looktop-black text-looktop-ivory text-xs font-bold uppercase tracking-wider rounded hover:bg-looktop-champagne hover:text-looktop-black transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload New Product Media</span>
            </button>
            <span className="text-[11px] text-looktop-slate">Object Storage Connected</span>
          </div>
        </div>
      </div>

      {/* Team & Role Access Administration (Document v1.2 Live Demonstration) */}
      <div className="bg-looktop-white rounded-xl border border-looktop-stone shadow-sm overflow-hidden">
        <div className="p-6 border-b border-looktop-stone flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4 text-looktop-champagne" />
              <h3 className="font-display font-bold text-base text-looktop-black">
                Team & Role Access Management (Document v1.2)
              </h3>
            </div>
            <p className="text-xs text-looktop-slate mt-0.5">
              One staff account with multiple role assignments. Assign or revoke roles in real-time.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded bg-looktop-ivory border border-looktop-stone text-looktop-black">
            Total Staff: {allPersonas.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-looktop-ivory/60 border-b border-looktop-stone text-looktop-slate uppercase font-semibold">
              <tr>
                <th className="p-4">Staff Member</th>
                <th className="p-4">Assigned Roles</th>
                <th className="p-4">Active Context</th>
                <th className="p-4">MFA Status</th>
                <th className="p-4 text-right">Role Assignment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-looktop-stone/60">
              {allPersonas.map((staff) => (
                <tr key={staff.id} className="hover:bg-looktop-ivory/30 transition-colors">
                  <td className="p-4">
                    <p className="font-bold text-looktop-black">{staff.fullName}</p>
                    <p className="text-[11px] text-looktop-slate">{staff.email}</p>
                  </td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1">
                      {staff.assignedRoles.map((r) => (
                        <span
                          key={r}
                          className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-looktop-stone text-looktop-black"
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="font-semibold text-looktop-black uppercase text-[11px]">
                      {staff.activeRole}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className="inline-flex items-center space-x-1 text-green-700 font-semibold">
                      <Check className="w-3.5 h-3.5" />
                      <span>Active</span>
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    {/* Interactive Role Assignment Toggle */}
                    <div className="inline-flex items-center space-x-1 bg-looktop-ivory p-1 rounded-lg border border-looktop-stone">
                      {(['SUPPORT', 'OPERATIONS', 'ADMIN'] as StaffRole[]).map((role) => {
                        const hasRole = staff.assignedRoles.includes(role);
                        return (
                          <button
                            key={role}
                            type="button"
                            onClick={() => {
                              const newRoles = hasRole
                                ? staff.assignedRoles.filter((r) => r !== role)
                                : [...staff.assignedRoles, role];
                              if (newRoles.length > 0) {
                                updateStaffRoles(staff.id, newRoles);
                              }
                            }}
                            className={`px-2 py-1 rounded text-[10px] font-bold uppercase transition-all ${
                              hasRole
                                ? 'bg-looktop-black text-looktop-ivory shadow-xs'
                                : 'text-looktop-slate hover:text-looktop-black hover:bg-looktop-white'
                            }`}
                            title={`Toggle ${role} for ${staff.fullName}`}
                          >
                            {role}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
