'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { adminFetch } from '@/lib/admin-client';
import {
  ACCESS_MATRIX_ROWS,
  ADMIN_ROLES,
  ROLE_META,
  type AdminRole,
} from '@/lib/admin-rbac';
import type { AdminAuditRecord, PublicStaffAccount } from '@/lib/admin-auth';
import type { PaymentAuditEvent } from '@/lib/payment-engine';
import {
  Users,
  ShieldCheck,
  Lock,
  Plus,
  RefreshCw,
  Check,
  AlertCircle,
  KeyRound,
  Activity,
} from 'lucide-react';

interface StaffManagementPanelProps {
  activeRole: AdminRole;
  canManage: boolean;
  onRequireStepUp: () => void;
}

export function StaffManagementPanel({
  activeRole,
  canManage,
  onRequireStepUp,
}: StaffManagementPanelProps) {
  const [staff, setStaff] = useState<PublicStaffAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRoles, setNewRoles] = useState<AdminRole[]>(['SUPPORT']);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await adminFetch('/api/admin/staff');
      const payload = await res.json();
      if (!res.ok) {
        setErrorMsg(payload?.error?.message || 'Unable to load staff directory.');
        return;
      }
      setStaff(payload.staff ?? []);
    } catch {
      setErrorMsg('Network error loading staff accounts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const handleToggleRole = async (member: PublicStaffAccount, role: AdminRole) => {
    if (!canManage) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const exists = member.assignedRoles.includes(role);
    const updatedRoles = exists
      ? member.assignedRoles.filter((r) => r !== role)
      : [...member.assignedRoles, role];
    if (updatedRoles.length === 0) {
      setErrorMsg('Every staff account must have at least one assigned role.');
      return;
    }

    const res = await adminFetch(`/api/admin/staff/${member.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ assignedRoles: updatedRoles }),
    });
    const payload = await res.json();
    if (!res.ok) {
      if (payload?.error?.code === 'STEP_UP_REQUIRED') onRequireStepUp();
      setErrorMsg(payload?.error?.message || 'Failed to update staff role.');
      return;
    }
    setStatusMsg(`Updated assigned roles for ${member.email}.`);
    await loadStaff();
  };

  const handleToggleActive = async (member: PublicStaffAccount) => {
    if (!canManage) return;
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await adminFetch(`/api/admin/staff/${member.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !member.isActive }),
    });
    const payload = await res.json();
    if (!res.ok) {
      if (payload?.error?.code === 'STEP_UP_REQUIRED') onRequireStepUp();
      setErrorMsg(payload?.error?.message || 'Failed to update account status.');
      return;
    }
    setStatusMsg(`${member.email} is now ${!member.isActive ? 'Active' : 'Suspended'}.`);
    await loadStaff();
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    const res = await adminFetch('/api/admin/staff', {
      method: 'POST',
      body: JSON.stringify({
        email: newEmail.trim(),
        fullName: newName.trim(),
        assignedRoles: newRoles,
        initialPassword: newPassword,
      }),
    });
    const payload = await res.json();
    if (!res.ok) {
      if (payload?.error?.code === 'STEP_UP_REQUIRED') onRequireStepUp();
      setErrorMsg(payload?.error?.message || 'Unable to create staff account.');
      return;
    }

    setNewEmail('');
    setNewName('');
    setNewPassword('');
    setNewRoles(['SUPPORT']);
    setShowCreateForm(false);
    setStatusMsg(`Created staff account ${payload.staff?.email}.`);
    await loadStaff();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-looktop-orange" />
            <span>Staff Management &amp; Role Assignment</span>
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Active Role: <strong className="text-white">{ROLE_META[activeRole].label}</strong> •
            Sensitive role edits require recent password step-up verification.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadStaff}
            className="px-3 py-2 rounded-xl border border-stone-800 bg-[#18181b] hover:border-stone-600 text-xs font-semibold text-stone-200 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => setShowCreateForm((prev) => !prev)}
              className="px-3.5 py-2 rounded-xl bg-looktop-orange hover:bg-looktop-orange-hover text-xs font-bold text-white flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Staff Member</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-950/50 border border-red-700/60 text-red-200 rounded-xl p-3 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div className="bg-emerald-950/50 border border-emerald-700/60 text-emerald-200 rounded-xl p-3 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{statusMsg}</span>
        </div>
      )}

      {showCreateForm && canManage && (
        <form
          onSubmit={handleCreateStaff}
          className="bg-[#18181b] border border-stone-800 rounded-2xl p-4 space-y-4"
        >
          <p className="text-xs font-bold text-white">Create New LookTop Staff Account</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Full Name"
              className="bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-xs text-white"
            />
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="staff@looktop.in"
              className="bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-xs text-white"
            />
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Initial Password (10+ chars, upper/lower/num)"
              className="bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-stone-400 mr-1">Assign Roles:</span>
            {ADMIN_ROLES.map((r) => {
              const checked = newRoles.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() =>
                    setNewRoles((prev) =>
                      prev.includes(r) ? prev.filter((item) => item !== r) : [...prev, r]
                    )
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                    checked
                      ? 'bg-looktop-orange border-looktop-orange text-white'
                      : 'bg-black border-stone-700 text-stone-300'
                  }`}
                >
                  {ROLE_META[r].shortLabel}
                </button>
              );
            })}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-3.5 py-2 rounded-xl border border-stone-700 text-xs font-semibold text-stone-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-looktop-orange hover:bg-looktop-orange-hover text-xs font-bold text-white"
            >
              Create Account
            </button>
          </div>
        </form>
      )}

      <div className="bg-[#111114] border border-stone-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#18181b] border-b border-stone-800 text-stone-400">
                <th className="p-3.5 font-bold">Staff Member</th>
                <th className="p-3.5 font-bold">Assigned Roles</th>
                <th className="p-3.5 font-bold">Credentials</th>
                <th className="p-3.5 font-bold">Status</th>
                {canManage && <th className="p-3.5 font-bold text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800/80">
              {staff.map((member) => (
                <tr key={member.id} className="hover:bg-white/[0.02]">
                  <td className="p-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{member.fullName}</span>
                      {member.isOwnerAllowlisted && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold">
                          Owner Allowlist
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-400 font-mono">{member.email}</p>
                  </td>
                  <td className="p-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {ADMIN_ROLES.map((role) => {
                        const assigned = member.assignedRoles.includes(role);
                        if (!canManage && !assigned) return null;
                        return (
                          <button
                            key={role}
                            type="button"
                            disabled={!canManage}
                            onClick={() => handleToggleRole(member, role)}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors ${
                              assigned
                                ? ROLE_META[role].badgeStyle
                                : 'bg-black border-stone-800 text-stone-600 hover:border-stone-600 hover:text-stone-300'
                            }`}
                          >
                            {ROLE_META[role].shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                  <td className="p-3.5 text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        member.hasPasswordConfigured
                          ? 'bg-emerald-950/60 border border-emerald-700/60 text-emerald-300'
                          : 'bg-stone-900 border border-stone-700 text-stone-400'
                      }`}
                    >
                      {member.hasPasswordConfigured ? 'Scrypt Configured' : 'Unconfigured'}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        member.isActive
                          ? 'bg-emerald-950/60 text-emerald-300'
                          : 'bg-red-950/60 text-red-300'
                      }`}
                    >
                      {member.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  {canManage && (
                    <td className="p-3.5 text-right">
                      {!member.isOwnerAllowlisted && (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(member)}
                          className="px-3 py-1 rounded-lg border border-stone-700 hover:border-looktop-orange text-[11px] font-semibold text-stone-200"
                        >
                          {member.isActive ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function RoleAccessMatrixPanel({ activeRole }: { activeRole: AdminRole }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-looktop-orange" />
          <span>Role Access Matrix (Server-Enforced RBAC)</span>
        </h2>
        <p className="text-xs text-stone-400 mt-0.5">
          Every API endpoint validates these permissions independently from the server session —
          hidden navigation never acts as the security boundary. Active Role:{' '}
          <strong className="text-looktop-orange">{ROLE_META[activeRole].label}</strong>
        </p>
      </div>

      <div className="bg-[#111114] border border-stone-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-[#18181b] border-b border-stone-800 text-stone-300">
                <th className="p-3.5 font-bold">Capability / Resource</th>
                {ADMIN_ROLES.map((r) => (
                  <th key={r} className="p-3.5 font-bold text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] border ${ROLE_META[r].badgeStyle}`}
                    >
                      {ROLE_META[r].shortLabel}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800/80">
              {ACCESS_MATRIX_ROWS.map((row) => (
                <tr key={row.permission} className="hover:bg-white/[0.02]">
                  <td className="p-3.5">
                    <p className="font-semibold text-white">{row.capability}</p>
                    <p className="text-[10px] font-mono text-stone-500">{row.permission}</p>
                  </td>
                  {ADMIN_ROLES.map((r) => {
                    const level = row[r];
                    return (
                      <td key={r} className="p-3.5 text-center">
                        {level === 'full' ? (
                          <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-700/60 text-emerald-300 text-[10px] font-bold">
                            Full
                          </span>
                        ) : level === 'limited' ? (
                          <span className="inline-flex px-2 py-0.5 rounded-full bg-amber-950/60 border border-amber-700/50 text-amber-300 text-[10px] font-bold">
                            Limited
                          </span>
                        ) : (
                          <span className="text-stone-600 font-bold">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AuditLogsPanel() {
  const [securityLogs, setSecurityLogs] = useState<AdminAuditRecord[]>([]);
  const [paymentLogs, setPaymentLogs] = useState<PaymentAuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filterQuery, setFilterQuery] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await adminFetch('/api/admin/audit');
      const payload = await res.json();
      if (!res.ok) {
        setErrorMsg(payload?.error?.message || 'Unable to load admin audit logs.');
        return;
      }
      setSecurityLogs(payload.securityLogs ?? []);
      setPaymentLogs(payload.paymentAuditEvents ?? []);
    } catch {
      setErrorMsg('Network error loading audit logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const q = filterQuery.trim().toLowerCase();
  const filteredSecurity = securityLogs.filter(
    (item) =>
      !q ||
      item.action.toLowerCase().includes(q) ||
      item.actorEmail.toLowerCase().includes(q) ||
      (item.targetId ?? '').toLowerCase().includes(q)
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-looktop-orange" />
            <span>Admin Activity &amp; Security Audit Logs</span>
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Append-only log of sign-ins, failed attempts, role switches, password changes, staff
            edits, and financial verifications.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="search"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter action or actor..."
            className="bg-[#111114] border border-stone-800 focus:border-looktop-orange rounded-xl px-3 py-2 text-xs text-white placeholder:text-stone-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={loadLogs}
            className="px-3 py-2 rounded-xl border border-stone-800 bg-[#18181b] text-xs font-semibold text-stone-200 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-950/50 border border-red-700/60 text-red-200 rounded-xl p-3 text-xs">
          {errorMsg}
        </div>
      )}

      <div className="bg-[#111114] border border-stone-800 rounded-2xl overflow-hidden">
        <div className="px-4 py-3 bg-[#18181b] border-b border-stone-800 text-xs font-bold text-white">
          Security &amp; Administration Trail ({filteredSecurity.length})
        </div>
        {filteredSecurity.length === 0 ? (
          <div className="p-6 text-center text-xs text-stone-400">
            No matching audit events recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-black/40 border-b border-stone-800 text-stone-400">
                  <th className="p-3 font-bold">Timestamp</th>
                  <th className="p-3 font-bold">Actor / Role</th>
                  <th className="p-3 font-bold">Action</th>
                  <th className="p-3 font-bold">Target &amp; Details</th>
                  <th className="p-3 font-bold">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/70">
                {filteredSecurity.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="p-3 text-[11px] text-stone-400 whitespace-nowrap">
                      {new Date(log.occurredAt).toLocaleString('en-IN')}
                    </td>
                    <td className="p-3">
                      <p className="font-mono text-white text-[11px]">{log.actorEmail}</p>
                      <span className="text-[10px] text-looktop-orange font-bold">
                        {log.actorRole}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-stone-900 border border-stone-700 font-mono text-[10px] text-white">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-3 text-[11px] text-stone-300">
                      <span className="text-stone-400">{log.targetType}</span>
                      {log.targetId ? ` (${log.targetId})` : ''}
                      {log.updatedValue && (
                        <p className="text-[10px] font-mono text-stone-400 mt-0.5 truncate max-w-xs">
                          {JSON.stringify(log.updatedValue)}
                        </p>
                      )}
                    </td>
                    <td className="p-3 font-mono text-[11px] text-stone-400">
                      {log.ipAddress}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {paymentLogs.length > 0 && (
        <div className="bg-[#111114] border border-stone-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-[#18181b] border-b border-stone-800 text-xs font-bold text-white">
            Financial &amp; Payment Verification Trail ({paymentLogs.length})
          </div>
          <div className="divide-y divide-stone-800/70">
            {paymentLogs.slice(0, 20).map((ev) => (
              <div
                key={ev.id}
                className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-white">{ev.action}</span>
                  <span className="text-stone-400 ml-2">
                    Order {ev.orderId.slice(0, 8)} • by {ev.staffId} ({ev.staffRole})
                  </span>
                </div>
                <span className="text-[11px] text-stone-500">
                  {new Date(ev.occurredAt).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface SecuritySettingsPanelProps {
  staffEmail: string;
  isOwnerAllowlisted: boolean;
  stepUpActive: boolean;
  sessionExpiresAt: number;
  onOpenStepUp: () => void;
}

export function SecuritySettingsPanel({
  staffEmail,
  isOwnerAllowlisted,
  stepUpActive,
  sessionExpiresAt,
  onOpenStepUp,
}: SecuritySettingsPanelProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (newPassword !== confirmNewPassword) {
      setErrorMsg('New password and confirmation do not match.');
      return;
    }

    setSaving(true);
    try {
      const res = await adminFetch('/api/admin/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setErrorMsg(payload?.error?.message || 'Unable to change password.');
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setSuccessMsg(
        'Password updated securely with a new salted scrypt hash. Other sessions were invalidated.'
      );
    } catch {
      setErrorMsg('Network error updating password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
          <Lock className="w-5 h-5 text-looktop-orange" />
          <span>Admin Security &amp; Session Settings</span>
        </h2>
        <p className="text-xs text-stone-400 mt-0.5">
          Manage administrator password rotation, step-up elevation, and active session security.
        </p>
      </div>

      {/* Session & Allowlist Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-4 space-y-2 text-xs">
          <p className="font-bold text-white">Authenticated Identity &amp; Session</p>
          <p className="text-stone-400">
            Email: <strong className="font-mono text-white">{staffEmail}</strong>
          </p>
          <p className="text-stone-400">
            Initial Admin Allowlist:{' '}
            <strong className="text-emerald-300">
              {isOwnerAllowlisted ? 'Verified Owner Allowlisted' : 'Standard Staff Account'}
            </strong>
          </p>
          <p className="text-stone-400">
            Session Expires:{' '}
            <span className="text-stone-200">
              {new Date(sessionExpiresAt).toLocaleString('en-IN')}
            </span>
          </p>
        </div>

        <div className="bg-[#111114] border border-stone-800 rounded-2xl p-4 space-y-3 text-xs">
          <p className="font-bold text-white">Step-Up Verification (Sensitive Operations)</p>
          <p className="text-stone-400">
            Required for payment approvals, refunds, COD policy edits, staff permissions, and
            credential rotation.
          </p>
          <div className="flex items-center justify-between gap-2">
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                stepUpActive
                  ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                  : 'bg-amber-950/50 border-amber-700/60 text-amber-300'
              }`}
            >
              {stepUpActive ? 'Elevated (15 min window)' : 'Verification Required'}
            </span>
            <button
              type="button"
              onClick={onOpenStepUp}
              className="px-3 py-1.5 rounded-xl bg-black border border-stone-700 hover:border-looktop-orange text-xs font-bold text-white"
            >
              Re-verify Password
            </button>
          </div>
        </div>
      </div>

      {/* Password Change Form */}
      <form
        onSubmit={handleChangePassword}
        className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4 max-w-xl"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-looktop-orange" />
          <h3 className="text-sm font-bold text-white">Change Administrator Password</h3>
        </div>

        {errorMsg && (
          <div className="bg-red-950/50 border border-red-700/60 rounded-xl p-3 text-xs text-red-200">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="bg-emerald-950/50 border border-emerald-700/60 rounded-xl p-3 text-xs text-emerald-200">
            {successMsg}
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-stone-300 font-semibold mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-stone-300 font-semibold mb-1">
              New Password (minimum 10 chars, uppercase + lowercase + number)
            </label>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-stone-300 font-semibold mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-white focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-looktop-orange hover:bg-looktop-orange-hover disabled:opacity-60 text-xs font-bold text-white"
        >
          {saving ? 'Updating Password...' : 'Update Password & Rotate Sessions'}
        </button>
      </form>
    </div>
  );
}
