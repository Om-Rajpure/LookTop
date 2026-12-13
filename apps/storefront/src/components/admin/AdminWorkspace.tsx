'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { adminFetch } from '@/lib/admin-client';
import {
  ADMIN_NAV_GROUPS,
  ADMIN_ROLES,
  ROLE_META,
  roleHasAnyPermission,
  roleHasPermission,
  type AdminRole,
} from '@/lib/admin-rbac';
import PaymentManagementPanel, {
  type PaymentTabId,
} from '@/components/dashboard/PaymentManagementPanel';
import ProductManagementPanel from '@/components/admin/ProductManagementPanel';
import StoreManagementPanel from '@/components/admin/StoreManagementPanel';
import OrdersManagementPanel from '@/components/admin/OrdersManagementPanel';
import InventoryManagementPanel from '@/components/admin/InventoryManagementPanel';
import SalesAnalyticsPanel from '@/components/admin/SalesAnalyticsPanel';
import BehaviourAnalyticsPanel from '@/components/admin/BehaviourAnalyticsPanel';
import CustomerManagementPanel from '@/components/admin/CustomerManagementPanel';
import {
  AuditLogsPanel,
  RoleAccessMatrixPanel,
  SecuritySettingsPanel,
  StaffManagementPanel,
} from '@/components/admin/AdminSystemPanels';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  CreditCard,
  Boxes,
  Users,
  TrendingUp,
  Store,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  LogOut,
  Lock,
  Search,
  ExternalLink,
  AlertCircle,
  Bell,
  Clock,
  ArrowUpRight,
  Crown,
  type LucideIcon,
} from 'lucide-react';

const GROUP_ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  Package,
  ShoppingBag,
  CreditCard,
  Boxes,
  Users,
  TrendingUp,
  Store,
  ShieldCheck,
};

export interface AdminSessionStaff {
  staffId: string;
  email: string;
  fullName: string;
  assignedRoles: AdminRole[];
  activeRole: AdminRole;
  isOwnerAllowlisted: boolean;
  mfaEnabled: boolean;
  stepUpActive: boolean;
  stepUpExpiresAt: number | null;
  sessionExpiresAt: number;
}

interface OverviewMetrics {
  catalog: {
    totalProducts: number;
    totalVariants: number;
    totalCategories: number;
    lowStockVariants: number;
    outOfStockVariants: number;
  };
  commerce: {
    totalOrders: number;
    pendingOrdersCount: number;
    pendingVerificationCount: number;
    verifiedRevenueInr: number;
    codAdvanceCollectedInr: number;
    codRemainingDueInr: number;
  } | null;
  staffCount: number | null;
}

export default function AdminWorkspace({
  initialStaff,
}: {
  initialStaff: AdminSessionStaff;
}) {
  const router = useRouter();
  const [staff, setStaff] = useState<AdminSessionStaff>(initialStaff);
  const [activeNavId, setActiveNavId] = useState<string>('overview-dashboard');
  const [paymentsTab, setPaymentsTab] = useState<PaymentTabId>('all');
  const [paymentsPayStatus, setPaymentsPayStatus] = useState<string>('ALL');
  const [paymentsSort, setPaymentsSort] = useState<'newest' | 'oldest' | 'amount_desc'>('newest');
  const [catalogueStatusFilter, setCatalogueStatusFilter] = useState<
    'ALL' | 'PUBLISHED' | 'DRAFT' | 'ARCHIVED'
  >('ALL');
  const [filterSyncKey, setFilterSyncKey] = useState<number>(0);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    overview: true,
    catalogue: true,
    sales: false,
    payments: true,
    inventory: false,
    customers: false,
    marketing: false,
    store: false,
    system: true,
  });
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [overview, setOverview] = useState<OverviewMetrics | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);

  // Step-up verification modal
  const [stepUpOpen, setStepUpOpen] = useState(false);
  const [stepUpPassword, setStepUpPassword] = useState('');
  const [stepUpError, setStepUpError] = useState<string | null>(null);
  const [stepUpSubmitting, setStepUpSubmitting] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      const res = await adminFetch('/api/admin/overview');
      if (res.status === 401) {
        router.replace('/admin/login');
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as OverviewMetrics;
        setOverview(data);
      }
    } catch {
      // Non-fatal network warning
    }
  }, [router]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview, staff.activeRole]);

  const visibleGroups = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    return ADMIN_NAV_GROUPS.map((group) => {
      const permittedItems = group.items.filter((item) =>
        roleHasAnyPermission(staff.activeRole, item.requiredPermissions)
      );
      const filtered = q
        ? permittedItems.filter(
            (i) =>
              i.label.toLowerCase().includes(q) ||
              group.label.toLowerCase().includes(q)
          )
        : permittedItems;
      return { ...group, items: filtered };
    }).filter((group) => group.items.length > 0);
  }, [staff.activeRole, sidebarSearch]);

  const activeNavMeta = useMemo(() => {
    for (const g of ADMIN_NAV_GROUPS) {
      const found = g.items.find((i) => i.id === activeNavId);
      if (found) return { group: g, item: found };
    }
    return {
      group: ADMIN_NAV_GROUPS[0],
      item: ADMIN_NAV_GROUPS[0].items[0],
    };
  }, [activeNavId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const mod = params.get('module')?.trim() || '';
    const tabParam = params.get('tab')?.trim() as PaymentTabId | null;
    const payStatusParam = params.get('payStatus')?.trim() || '';
    const sortParam = params.get('sort')?.trim() || '';
    const statusParam = params.get('status')?.trim() || '';

    const legacyPaymentTabMap: Record<string, PaymentTabId> = {
      'payments-overview': 'all',
      'payments-upi': 'upi',
      'payments-bank': 'bank',
      'payments-verification': 'verification',
      'payments-cod-advances': 'cod_advances',
      'payments-cod-collections': 'cod_collections',
      'payments-refunds': 'refunds',
      'payments-reconciliation': 'reconciliation',
      'payments-management': tabParam || 'all',
    };

    if (mod && legacyPaymentTabMap[mod]) {
      const targetTab = legacyPaymentTabMap[mod];
      setActiveNavId('payments-management');
      setPaymentsTab(targetTab);
      setPaymentsPayStatus(payStatusParam || 'ALL');
      setPaymentsSort(
        sortParam === 'oldest' || sortParam === 'amount_desc' ? sortParam : 'newest'
      );
      setFilterSyncKey((k) => k + 1);
      setOpenGroups((prev) => ({ ...prev, payments: true }));
      if (mod !== 'payments-management') {
        const nextUrl = `/admin?module=payments-management&tab=${targetTab}`;
        window.history.replaceState(null, '', nextUrl);
      }
      return;
    }

    if (mod) {
      for (const grp of ADMIN_NAV_GROUPS) {
        const found = grp.items.find((i) => i.id === mod);
        if (found && roleHasAnyPermission(staff.activeRole, found.requiredPermissions)) {
          setActiveNavId(found.id);
          if (
            found.id === 'catalogue-products' &&
            (statusParam === 'PUBLISHED' ||
              statusParam === 'DRAFT' ||
              statusParam === 'ARCHIVED' ||
              statusParam === 'ALL')
          ) {
            setCatalogueStatusFilter(statusParam);
            setFilterSyncKey((k) => k + 1);
          }
          setOpenGroups((prev) => ({ ...prev, [grp.id]: true }));
          break;
        }
      }
    }
  }, [staff.activeRole]);

  const syncUrlParams = (
    moduleId: string,
    tab?: PaymentTabId,
    extra?: { payStatus?: string; sort?: string; status?: string }
  ) => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (moduleId !== 'overview-dashboard') {
      params.set('module', moduleId);
    }
    if (moduleId === 'payments-management') {
      if (tab && tab !== 'all') {
        params.set('tab', tab);
      }
      if (extra?.payStatus && extra.payStatus !== 'ALL') {
        params.set('payStatus', extra.payStatus);
      }
      if (extra?.sort && extra.sort !== 'newest') {
        params.set('sort', extra.sort);
      }
    }
    if (moduleId === 'catalogue-products' && extra?.status && extra.status !== 'ALL') {
      params.set('status', extra.status);
    }
    const qs = params.toString();
    window.history.replaceState(null, '', qs ? `/admin?${qs}` : '/admin');
  };

  const handleSelectNav = (groupId: string, itemId: string, tab?: PaymentTabId) => {
    setActiveNavId(itemId);
    if (itemId === 'payments-management') {
      const nextTab = tab ?? 'all';
      setPaymentsTab(nextTab);
      setPaymentsPayStatus('ALL');
      setPaymentsSort('newest');
      setFilterSyncKey((k) => k + 1);
      syncUrlParams(itemId, nextTab);
    } else if (itemId === 'catalogue-products') {
      setCatalogueStatusFilter('ALL');
      setFilterSyncKey((k) => k + 1);
      syncUrlParams(itemId);
    } else {
      syncUrlParams(itemId);
    }
    setOpenGroups((prev) => ({ ...prev, [groupId]: true }));
    setMobileNavOpen(false);
  };

  const canNavigateRevenueKpi =
    Boolean(overview?.commerce) && roleHasPermission(staff.activeRole, 'payments:read');
  const canNavigateOrdersKpi =
    Boolean(overview?.commerce) && roleHasPermission(staff.activeRole, 'orders:read');
  const canNavigatePendingKpi =
    Boolean(overview?.commerce) && roleHasPermission(staff.activeRole, 'payments:read');
  const canNavigateCatalogueKpi = roleHasPermission(staff.activeRole, 'catalog:read');

  const openVerifiedRevenue = () => {
    if (!canNavigateRevenueKpi) return;
    setActiveNavId('payments-management');
    setPaymentsTab('all');
    setPaymentsPayStatus('VERIFIED_ONLY');
    setPaymentsSort('newest');
    setFilterSyncKey((k) => k + 1);
    setOpenGroups((prev) => ({ ...prev, payments: true }));
    setMobileNavOpen(false);
    syncUrlParams('payments-management', 'all', {
      payStatus: 'VERIFIED_ONLY',
      sort: 'newest',
    });
  };

  const openTotalOrders = () => {
    if (!canNavigateOrdersKpi) return;
    handleSelectNav('sales', 'sales-all');
  };

  const openPendingPaymentChecks = () => {
    if (!canNavigatePendingKpi) return;
    setActiveNavId('payments-management');
    setPaymentsTab('verification');
    setPaymentsPayStatus('ALL');
    setPaymentsSort('oldest');
    setFilterSyncKey((k) => k + 1);
    setOpenGroups((prev) => ({ ...prev, payments: true }));
    setMobileNavOpen(false);
    syncUrlParams('payments-management', 'verification', { sort: 'oldest' });
  };

  const openLiveCatalogue = () => {
    if (!canNavigateCatalogueKpi) return;
    setActiveNavId('catalogue-products');
    setCatalogueStatusFilter('PUBLISHED');
    setFilterSyncKey((k) => k + 1);
    setOpenGroups((prev) => ({ ...prev, catalogue: true }));
    setMobileNavOpen(false);
    syncUrlParams('catalogue-products', undefined, { status: 'PUBLISHED' });
  };

  const handleRoleSwitch = async (nextRole: AdminRole) => {
    setRoleError(null);
    if (nextRole === staff.activeRole) return;
    const res = await adminFetch('/api/admin/auth/switch-role', {
      method: 'POST',
      body: JSON.stringify({ role: nextRole }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      setRoleError(payload?.error?.message || 'Unable to switch active role.');
      return;
    }

    setStaff((prev) => ({ ...prev, activeRole: nextRole }));
    // If current view is unauthorized in new role, fall back to Overview Dashboard
    const currentAllowed = roleHasAnyPermission(
      nextRole,
      activeNavMeta.item.requiredPermissions
    );
    if (!currentAllowed) {
      setActiveNavId('overview-dashboard');
    }
  };

  const handleLogout = async () => {
    await adminFetch('/api/admin/auth/logout', { method: 'POST' });
    router.replace('/admin/login');
    router.refresh();
  };

  const handleStepUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStepUpError(null);
    setStepUpSubmitting(true);
    try {
      const res = await adminFetch('/api/admin/auth/step-up', {
        method: 'POST',
        body: JSON.stringify({ password: stepUpPassword }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setStepUpError(payload?.error?.message || 'Password verification failed.');
        return;
      }
      setStaff((prev) => ({
        ...prev,
        stepUpActive: true,
        stepUpExpiresAt: payload.stepUpExpiresAt ?? null,
      }));
      setStepUpPassword('');
      setStepUpOpen(false);
    } catch {
      setStepUpError('Network error during verification.');
    } finally {
      setStepUpSubmitting(false);
    }
  };

  const renderSidebarContent = (showCloseButton = false) => (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-stone-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Link href="/admin" className="relative h-6 w-28 block shrink-0">
            <Image
              src="/images/logo/looktop-header-dark.png"
              alt="LookTop Admin"
              fill
              className="object-contain object-left"
            />
          </Link>
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${
                ROLE_META[staff.activeRole].badgeStyle
              }`}
            >
              {ROLE_META[staff.activeRole].shortLabel}
            </span>
            {showCloseButton && (
              <button
                type="button"
                aria-label="Close admin menu"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={sidebarSearch}
            onChange={(e) => setSidebarSearch(e.target.value)}
            placeholder="Find module..."
            aria-label="Filter admin navigation"
            className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-stone-500 focus:outline-none"
          />
        </div>
      </div>

      <nav
        aria-label="LookTop Admin Navigation"
        className="flex-1 overflow-y-auto p-3 space-y-2"
      >
        {visibleGroups.map((group) => {
          const Icon = GROUP_ICONS[group.iconName] || LayoutDashboard;
          const isOpen = sidebarSearch.trim().length > 0 || Boolean(openGroups[group.id]);
          const hasActiveItem = group.items.some((i) => i.id === activeNavId);

          return (
            <div key={group.id} className="space-y-1">
              <button
                type="button"
                onClick={() =>
                  setOpenGroups((prev) => ({ ...prev, [group.id]: !isOpen }))
                }
                aria-expanded={isOpen}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-[11px] font-bold tracking-wider uppercase transition-colors min-h-[40px] ${
                  hasActiveItem
                    ? 'text-looktop-orange bg-looktop-orange/10'
                    : 'text-stone-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{group.label}</span>
                </span>
                {isOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="pl-3 space-y-0.5 border-l border-stone-800 ml-3">
                  {group.items.map((item) => {
                    const isSelected = activeNavId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`admin-nav-${item.id}`}
                        onClick={() => handleSelectNav(group.id, item.id)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition-colors text-left min-h-[38px] ${
                          isSelected
                            ? 'bg-looktop-orange text-white font-bold shadow-sm'
                            : 'text-stone-300 hover:text-white hover:bg-white/5 font-medium'
                        }`}
                      >
                        <span className="truncate">{item.label}</span>
                        {item.phase !== 'A' && (
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                              isSelected
                                ? 'bg-black/25 text-white'
                                : 'bg-stone-900 text-stone-500 border border-stone-800'
                            }`}
                          >
                            Ph.{item.phase}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-stone-800 space-y-2 text-xs">
        <Link
          href="/"
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-black border border-stone-800 hover:border-looktop-orange text-stone-300 hover:text-white transition-colors"
        >
          <span>View Live Storefront</span>
          <ExternalLink className="w-3.5 h-3.5 text-looktop-orange" />
        </Link>
        <button
          type="button"
          data-testid="admin-logout-btn"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-stone-900 hover:bg-red-950/60 border border-stone-800 hover:border-red-700/60 text-stone-200 hover:text-red-200 font-semibold transition-colors min-h-[40px]"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  const isPaymentsRoute = activeNavId.startsWith('payments-');

  return (
    <div className="min-h-screen bg-black text-white flex">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 bg-[#111114] border-r border-stone-800 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#111114] border-r border-stone-800 h-full z-10 flex flex-col">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile & Tablet Navigation Strip (hidden on desktop so layout starts cleanly) */}
        <div className="lg:hidden sticky top-0 z-30 bg-[#111114]/95 backdrop-blur-md border-b border-stone-800 px-3 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin navigation"
              data-testid="admin-mobile-menu-btn"
              className="p-2 rounded-xl bg-black border border-stone-800 text-white min-h-[40px] min-w-[40px] flex items-center justify-center shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-bold text-white truncate">
              {activeNavMeta.item.label}
            </span>
          </div>
          <span className="text-[11px] font-extrabold tracking-wide text-looktop-orange shrink-0">
            LOOKTOP
          </span>
        </div>

        <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {roleError && (
            <div className="bg-red-950/50 border border-red-700/60 text-red-200 rounded-xl p-3 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{roleError}</span>
            </div>
          )}

          {/* 1. OVERVIEW DASHBOARD */}
          {activeNavId === 'overview-dashboard' && (
            <div className="space-y-6">
              {/* Welcome Executive Banner */}
              <div className="bg-[#111114] border border-stone-800 rounded-2xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-looktop-orange shrink-0 bg-stone-900">
                    <Image
                      src="/images/extracted/avatar-om.png"
                      alt={staff.fullName}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-base sm:text-lg font-extrabold text-white">
                        Welcome, {staff.fullName}
                      </h1>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${
                          ROLE_META[staff.activeRole].badgeStyle
                        }`}
                      >
                        {ROLE_META[staff.activeRole].label}
                      </span>
                    </div>
                    <p className="text-xs text-stone-400 mt-0.5 break-words">
                      Signed in as <span className="font-mono text-stone-200">{staff.email}</span>{' '}
                      · LookTop Command Center
                    </p>
                  </div>
                </div>

                {/* Role Switcher (interactive only when user holds multiple server-assigned roles) */}
                <div className="flex items-center shrink-0">
                  {staff.assignedRoles.length > 1 ? (
                    <label className="inline-flex items-center gap-2 bg-black border border-stone-800 hover:border-looktop-orange/70 transition-colors rounded-xl px-3 min-h-[44px] sm:min-h-0 sm:py-2 cursor-pointer">
                      <Crown className="w-4 h-4 text-looktop-orange shrink-0" />
                      <select
                        aria-label="Switch active staff role"
                        data-testid="admin-role-select"
                        value={staff.activeRole}
                        onChange={(e) => handleRoleSwitch(e.target.value as AdminRole)}
                        className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer pr-1 !min-h-0 h-auto py-0 leading-normal"
                      >
                        {staff.assignedRoles.map((r) => (
                          <option key={r} value={r} className="bg-[#111114] text-white">
                            {ROLE_META[r].label}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <div
                      data-testid="admin-role-static"
                      className="inline-flex items-center gap-2 bg-black border border-stone-800 rounded-xl px-3 min-h-[44px] sm:min-h-0 sm:py-2"
                    >
                      <Crown className="w-4 h-4 text-looktop-orange shrink-0" />
                      <span className="text-xs font-bold text-white">
                        {ROLE_META[staff.activeRole].label}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Authoritative Real Metrics (Zero Hardcoded Stats) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {canNavigateRevenueKpi ? (
                  <button
                    type="button"
                    data-testid="dashboard-kpi-revenue"
                    onClick={openVerifiedRevenue}
                    aria-label="Verified Revenue — Open verified payments list"
                    className="group text-left bg-[#111114] border border-stone-800 hover:border-looktop-orange hover:-translate-y-0.5 rounded-2xl p-4 space-y-1.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-looktop-orange"
                  >
                    <div className="flex items-center justify-between text-stone-400">
                      <span className="text-xs font-medium">Verified Revenue</span>
                      <div className="flex items-center gap-1">
                        <TrendingUp className="w-4 h-4 text-looktop-orange" />
                        <ArrowUpRight className="w-3.5 h-3.5 text-stone-500 group-hover:text-looktop-orange transition-colors" />
                      </div>
                    </div>
                    <p className="text-xl sm:text-2xl font-extrabold text-white">
                      {`₹${overview!.commerce!.verifiedRevenueInr.toLocaleString('en-IN')}`}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Confirmed credits &amp; COD advances only
                    </p>
                  </button>
                ) : (
                  <div
                    data-testid="dashboard-kpi-revenue-restricted"
                    className="bg-[#111114] border border-stone-800/70 rounded-2xl p-4 space-y-1.5 opacity-75"
                  >
                    <div className="flex items-center justify-between text-stone-400">
                      <span className="text-xs font-medium">Verified Revenue</span>
                      <TrendingUp className="w-4 h-4 text-stone-500" />
                    </div>
                    <p className="text-xl sm:text-2xl font-extrabold text-stone-400">Restricted</p>
                    <p className="text-[11px] text-stone-500">
                      Confirmed credits &amp; COD advances only
                    </p>
                  </div>
                )}

                {canNavigateOrdersKpi ? (
                  <button
                    type="button"
                    data-testid="dashboard-kpi-orders"
                    onClick={openTotalOrders}
                    aria-label="Total Orders — Open all customer orders"
                    className="group text-left bg-[#111114] border border-stone-800 hover:border-looktop-orange hover:-translate-y-0.5 rounded-2xl p-4 space-y-1.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-looktop-orange"
                  >
                    <div className="flex items-center justify-between text-stone-400">
                      <span className="text-xs font-medium">Total Orders</span>
                      <div className="flex items-center gap-1">
                        <ShoppingBag className="w-4 h-4 text-looktop-orange" />
                        <ArrowUpRight className="w-3.5 h-3.5 text-stone-500 group-hover:text-looktop-orange transition-colors" />
                      </div>
                    </div>
                    <p className="text-xl sm:text-2xl font-extrabold text-white">
                      {overview!.commerce!.totalOrders}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {`${overview!.commerce!.pendingOrdersCount} awaiting fulfilment`}
                    </p>
                  </button>
                ) : (
                  <div
                    data-testid="dashboard-kpi-orders-restricted"
                    className="bg-[#111114] border border-stone-800/70 rounded-2xl p-4 space-y-1.5 opacity-75"
                  >
                    <div className="flex items-center justify-between text-stone-400">
                      <span className="text-xs font-medium">Total Orders</span>
                      <ShoppingBag className="w-4 h-4 text-stone-500" />
                    </div>
                    <p className="text-xl sm:text-2xl font-extrabold text-stone-400">Restricted</p>
                    <p className="text-[11px] text-stone-500">Role limited</p>
                  </div>
                )}

                {canNavigatePendingKpi ? (
                  <button
                    type="button"
                    data-testid="dashboard-kpi-pending"
                    onClick={openPendingPaymentChecks}
                    aria-label="Pending Payment Checks — Open payment verification queue"
                    className="group text-left bg-[#111114] border border-stone-800 hover:border-looktop-orange hover:-translate-y-0.5 rounded-2xl p-4 space-y-1.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-looktop-orange"
                  >
                    <div className="flex items-start justify-between gap-2 text-stone-400">
                      <span className="text-xs font-medium">Pending Payment Checks</span>
                      <div className="flex items-center gap-1 shrink-0 pt-0.5">
                        <Clock className="w-4 h-4 text-looktop-orange" />
                        <ArrowUpRight className="w-3.5 h-3.5 text-stone-500 group-hover:text-looktop-orange transition-colors" />
                      </div>
                    </div>
                    <p className="text-xl sm:text-2xl font-extrabold text-white">
                      {overview!.commerce!.pendingVerificationCount}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      UTRs in UNDER_VERIFICATION queue
                    </p>
                  </button>
                ) : (
                  <div
                    data-testid="dashboard-kpi-pending-restricted"
                    className="bg-[#111114] border border-stone-800/70 rounded-2xl p-4 space-y-1.5 opacity-75"
                  >
                    <div className="flex items-center justify-between text-stone-400">
                      <span className="text-xs font-medium">Pending Payment Checks</span>
                      <Clock className="w-4 h-4 text-stone-500" />
                    </div>
                    <p className="text-xl sm:text-2xl font-extrabold text-stone-400">Restricted</p>
                    <p className="text-[11px] text-stone-500">
                      UTRs in UNDER_VERIFICATION queue
                    </p>
                  </div>
                )}

                {canNavigateCatalogueKpi ? (
                  <button
                    type="button"
                    data-testid="dashboard-kpi-catalogue"
                    onClick={openLiveCatalogue}
                    aria-label="Live Catalogue — Open published products catalogue"
                    className="group text-left bg-[#111114] border border-stone-800 hover:border-looktop-orange hover:-translate-y-0.5 rounded-2xl p-4 space-y-1.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-looktop-orange"
                  >
                    <div className="flex items-center justify-between text-stone-400">
                      <span className="text-xs font-medium">Live Catalogue</span>
                      <div className="flex items-center gap-1">
                        <Boxes className="w-4 h-4 text-looktop-orange" />
                        <ArrowUpRight className="w-3.5 h-3.5 text-stone-500 group-hover:text-looktop-orange transition-colors" />
                      </div>
                    </div>
                    <p className="text-xl sm:text-2xl font-extrabold text-white">
                      {overview?.catalog.totalProducts ?? '—'}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {overview
                        ? `${overview.catalog.totalVariants} SKUs across ${overview.catalog.totalCategories} categories`
                        : 'Loading catalog...'}
                    </p>
                  </button>
                ) : (
                  <div
                    data-testid="dashboard-kpi-catalogue-restricted"
                    className="bg-[#111114] border border-stone-800/70 rounded-2xl p-4 space-y-1.5 opacity-75"
                  >
                    <div className="flex items-center justify-between text-stone-400">
                      <span className="text-xs font-medium">Live Catalogue</span>
                      <Boxes className="w-4 h-4 text-stone-500" />
                    </div>
                    <p className="text-xl sm:text-2xl font-extrabold text-stone-400">Restricted</p>
                    <p className="text-[11px] text-stone-500">Role limited</p>
                  </div>
                )}
              </div>

              {/* 5-Role Overview & Quick Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-white">Role Access Overview (5 Roles)</h3>
                    <button
                      type="button"
                      onClick={() => handleSelectNav('system', 'system-matrix')}
                      className="text-xs font-bold text-looktop-orange hover:underline flex items-center gap-1 shrink-0"
                    >
                      <span>View Matrix</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="divide-y divide-stone-800/80 border border-stone-800 rounded-xl overflow-hidden">
                    {ADMIN_ROLES.map((roleKey) => {
                      const meta = ROLE_META[roleKey];
                      const isCurrent = staff.activeRole === roleKey;
                      return (
                        <div
                          key={roleKey}
                          className="p-3 flex items-center justify-between gap-3 bg-black/30"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white flex items-center gap-2">
                              <span>{meta.label}</span>
                              {isCurrent && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-looktop-orange text-white">
                                  ACTIVE
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-stone-400 truncate mt-0.5">
                              {meta.description}
                            </p>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${meta.badgeStyle}`}
                          >
                            {meta.shortLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-3.5">
                  <h3 className="text-sm font-bold text-white">Operational Quick Links</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {roleHasPermission(staff.activeRole, 'catalog:read') && (
                      <button
                        type="button"
                        onClick={() => handleSelectNav('catalogue', 'catalogue-products')}
                        className="p-3.5 rounded-xl bg-black border border-stone-800 hover:border-looktop-orange text-left transition-colors"
                      >
                        <Package className="w-4 h-4 text-looktop-orange mb-1.5" />
                        <p className="text-xs font-bold text-white">Products &amp; Variants</p>
                        <p className="text-[11px] text-stone-400 mt-0.5">
                          Add, edit, price, upload images &amp; publish
                        </p>
                      </button>
                    )}

                    {roleHasPermission(staff.activeRole, 'payments:read') && (
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectNav('payments', 'payments-management', 'verification')
                        }
                        className="p-3.5 rounded-xl bg-black border border-stone-800 hover:border-looktop-orange text-left transition-colors"
                      >
                        <CreditCard className="w-4 h-4 text-looktop-orange mb-1.5" />
                        <p className="text-xs font-bold text-white">Payments Management</p>
                        <p className="text-[11px] text-stone-400 mt-0.5">
                          UPI, Bank Transfers, ₹100 COD, Refunds &amp; Reconciliation
                        </p>
                      </button>
                    )}

                    {roleHasPermission(staff.activeRole, 'staff:read') && (
                      <button
                        type="button"
                        onClick={() => handleSelectNav('system', 'system-staff')}
                        className="p-3.5 rounded-xl bg-black border border-stone-800 hover:border-looktop-orange text-left transition-colors"
                      >
                        <Users className="w-4 h-4 text-looktop-orange mb-1.5" />
                        <p className="text-xs font-bold text-white">Staff &amp; Permissions</p>
                        <p className="text-[11px] text-stone-400 mt-0.5">
                          Manage staff accounts &amp; role assignments
                        </p>
                      </button>
                    )}

                    {roleHasPermission(staff.activeRole, 'audit:read') && (
                      <button
                        type="button"
                        onClick={() => handleSelectNav('system', 'system-audit')}
                        className="p-3.5 rounded-xl bg-black border border-stone-800 hover:border-looktop-orange text-left transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4 text-looktop-orange mb-1.5" />
                        <p className="text-xs font-bold text-white">Audit &amp; Login Logs</p>
                        <p className="text-[11px] text-stone-400 mt-0.5">
                          Inspect security events &amp; rate-limit alerts
                        </p>
                      </button>
                    )}

                    {roleHasPermission(staff.activeRole, 'security:manage') && (
                      <button
                        type="button"
                        onClick={() => handleSelectNav('system', 'system-settings')}
                        className="p-3.5 rounded-xl bg-black border border-stone-800 hover:border-looktop-orange text-left transition-colors"
                      >
                        <Lock className="w-4 h-4 text-looktop-orange mb-1.5" />
                        <p className="text-xs font-bold text-white">Security &amp; Password</p>
                        <p className="text-[11px] text-stone-400 mt-0.5">
                          Rotate admin password &amp; verify step-up
                        </p>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleSelectNav('system', 'system-matrix')}
                      className="p-3.5 rounded-xl bg-black border border-stone-800 hover:border-looktop-orange text-left transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4 text-looktop-orange mb-1.5" />
                      <p className="text-xs font-bold text-white">Role Access Matrix</p>
                      <p className="text-[11px] text-stone-400 mt-0.5">
                        Inspect API permission boundaries
                      </p>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. NOTIFICATIONS */}
          {activeNavId === 'overview-notifications' && (
            <div className="bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-looktop-orange" />
                <h2 className="text-base font-bold text-white">Operational Notifications</h2>
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="p-3.5 rounded-xl bg-black border border-stone-800 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-white">Payment Verification Queue</p>
                    <p className="text-stone-400 mt-0.5">
                      {overview?.commerce
                        ? `${overview.commerce.pendingVerificationCount} order payment(s) awaiting verification.`
                        : 'Insufficient permissions to inspect payment queue.'}
                    </p>
                  </div>
                  {(roleHasPermission(staff.activeRole, 'payments:verify') ||
                    roleHasPermission(staff.activeRole, 'payments:read')) && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectNav('payments', 'payments-management', 'verification')
                      }
                      className="px-3 py-1.5 rounded-lg bg-looktop-orange text-white font-bold shrink-0"
                    >
                      Open Queue
                    </button>
                  )}
                </div>
                <div className="p-3.5 rounded-xl bg-black border border-stone-800 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-white">Catalog Variant Stock Alerts</p>
                    <p className="text-stone-400 mt-0.5">
                      {overview
                        ? `${overview.catalog.lowStockVariants} low-stock SKU(s) and ${overview.catalog.outOfStockVariants} out-of-stock SKU(s) detected.`
                        : 'Loading stock state...'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. UNIFIED PAYMENTS MANAGEMENT WORKSPACE */}
          {isPaymentsRoute && (
            <PaymentManagementPanel
              staffEmail={staff.email}
              staffRole={staff.activeRole}
              initialTab={paymentsTab}
              initialPaymentStatus={paymentsPayStatus}
              initialSortBy={paymentsSort}
              filterSyncKey={filterSyncKey}
              onTabChange={(tab) => {
                setPaymentsTab(tab);
                setPaymentsPayStatus('ALL');
                setPaymentsSort(tab === 'verification' ? 'oldest' : 'newest');
                syncUrlParams('payments-management', tab);
              }}
              onRequireStepUp={() => setStepUpOpen(true)}
              onPaymentsUpdated={loadOverview}
            />
          )}

          {/* 4. SYSTEM: STAFF MANAGEMENT */}
          {activeNavId === 'system-staff' && (
            <StaffManagementPanel
              activeRole={staff.activeRole}
              canManage={roleHasPermission(staff.activeRole, 'staff:manage')}
              onRequireStepUp={() => setStepUpOpen(true)}
            />
          )}

          {/* 5. SYSTEM: ACCESS MATRIX */}
          {activeNavId === 'system-matrix' && (
            <RoleAccessMatrixPanel activeRole={staff.activeRole} />
          )}

          {/* 6. SYSTEM: ADMIN ACTIVITY LOGS */}
          {activeNavId === 'system-audit' && <AuditLogsPanel />}

          {/* 7. SYSTEM: SECURITY & SETTINGS */}
          {activeNavId === 'system-settings' && (
            <SecuritySettingsPanel
              staffEmail={staff.email}
              isOwnerAllowlisted={staff.isOwnerAllowlisted}
              stepUpActive={staff.stepUpActive}
              sessionExpiresAt={staff.sessionExpiresAt}
              onOpenStepUp={() => setStepUpOpen(true)}
            />
          )}

          {/* 7B. CATALOGUE MANAGEMENT (PHASE B) */}
          {activeNavId.startsWith('catalogue-') && (
            <ProductManagementPanel
              mode={
                activeNavId === 'catalogue-add'
                  ? 'create'
                  : activeNavId === 'catalogue-categories'
                  ? 'categories'
                  : activeNavId === 'catalogue-collections'
                  ? 'collections'
                  : activeNavId === 'catalogue-reviews'
                  ? 'reviews'
                  : 'list'
              }
              canWrite={roleHasPermission(staff.activeRole, 'catalog:write')}
              canDelete={roleHasPermission(staff.activeRole, 'catalog:delete')}
              initialStatusFilter={catalogueStatusFilter}
              filterSyncKey={filterSyncKey}
              onModeChange={(nextId) => setActiveNavId(nextId)}
              onCatalogMutated={loadOverview}
            />
          )}

          {/* 7C. STORE & HOMEPAGE MANAGEMENT (PHASE C) */}
          {activeNavId.startsWith('store-') && (
            <StoreManagementPanel
              section={
                activeNavId === 'store-hero'
                  ? 'hero'
                  : activeNavId === 'store-trending'
                  ? 'trending'
                  : activeNavId === 'store-new-arrivals'
                  ? 'new-arrivals'
                  : activeNavId === 'store-nav'
                  ? 'nav'
                  : activeNavId === 'store-content'
                  ? 'content'
                  : activeNavId === 'store-shipping'
                  ? 'shipping'
                  : activeNavId === 'store-returns'
                  ? 'returns'
                  : activeNavId === 'store-contact'
                  ? 'contact'
                  : 'homepage'
              }
              canWriteCms={roleHasPermission(staff.activeRole, 'store:cms')}
              canWriteSettings={roleHasPermission(staff.activeRole, 'store:settings')}
            />
          )}

          {/* 7D. ORDERS & FULFILMENT MANAGEMENT (PHASE D) */}
          {activeNavId.startsWith('sales-') && (
            <OrdersManagementPanel
              initialStatusFilter={
                activeNavId === 'sales-pending'
                  ? 'PENDING'
                  : activeNavId === 'sales-processing'
                  ? 'PROCESSING'
                  : activeNavId === 'sales-shipped'
                  ? 'SHIPPED'
                  : activeNavId === 'sales-delivered'
                  ? 'DELIVERED'
                  : activeNavId === 'sales-cancelled'
                  ? 'CANCELLED'
                  : activeNavId === 'sales-returns'
                  ? 'RETURNS'
                  : 'ALL'
              }
              canFulfil={roleHasPermission(staff.activeRole, 'orders:fulfil')}
              canDeliver={roleHasPermission(staff.activeRole, 'orders:delivery')}
              canReturns={roleHasPermission(staff.activeRole, 'orders:returns')}
              canViewPii={roleHasPermission(staff.activeRole, 'customers:pii')}
              onOrdersUpdated={loadOverview}
            />
          )}

          {/* 7E. INVENTORY MANAGEMENT (PHASE D) */}
          {activeNavId.startsWith('inventory-') && (
            <InventoryManagementPanel
              mode={
                activeNavId === 'inventory-adjustments'
                  ? 'adjustments'
                  : activeNavId === 'inventory-low'
                  ? 'low'
                  : activeNavId === 'inventory-out'
                  ? 'out'
                  : activeNavId === 'inventory-history'
                  ? 'history'
                  : 'overview'
              }
              canAdjust={roleHasPermission(staff.activeRole, 'inventory:adjust')}
              onStockChanged={loadOverview}
            />
          )}

          {/* 7F. SALES & REVENUE ANALYTICS (PHASE E) */}
          {(activeNavId === 'overview-analytics' ||
            activeNavId === 'marketing-product-perf' ||
            activeNavId === 'marketing-campaigns') && (
            <SalesAnalyticsPanel
              focusTab={
                activeNavId === 'marketing-product-perf'
                  ? 'product-perf'
                  : activeNavId === 'marketing-campaigns'
                  ? 'campaigns'
                  : 'sales'
              }
            />
          )}

          {/* 7G. CUSTOMER BEHAVIOUR, CONVERSION FUNNEL & ABANDONED CARTS (PHASE F) */}
          {(activeNavId === 'marketing-website' ||
            activeNavId === 'marketing-funnel' ||
            activeNavId === 'marketing-abandoned' ||
            activeNavId === 'marketing-traffic' ||
            activeNavId === 'customers-wishlist' ||
            activeNavId === 'customers-activity') && (
            <BehaviourAnalyticsPanel
              mode={
                activeNavId === 'marketing-funnel'
                  ? 'funnel'
                  : activeNavId === 'marketing-abandoned'
                  ? 'abandoned'
                  : activeNavId === 'marketing-traffic'
                  ? 'traffic'
                  : activeNavId === 'customers-wishlist'
                  ? 'wishlist'
                  : 'interest'
              }
            />
          )}

          {/* 7H. CUSTOMER MANAGEMENT & PROFILES (PHASE G) */}
          {(activeNavId === 'customers-all' ||
            activeNavId === 'customers-profiles') && (
            <CustomerManagementPanel
              mode={activeNavId === 'customers-profiles' ? 'profiles' : 'all'}
            />
          )}
        </main>
      </div>

      {/* Step-Up Password Confirmation Modal */}
      {stepUpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleStepUpSubmit}
            className="w-full max-w-sm bg-[#111114] border border-stone-800 rounded-2xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-looktop-orange" />
                <h3 className="text-sm font-bold text-white">
                  Confirm Password for Sensitive Actions
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setStepUpOpen(false)}
                className="text-stone-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-stone-400">
              Re-enter your current password to unlock payment verifications, refunds, staff
              edits, and security configuration for 15 minutes.
            </p>

            {stepUpError && (
              <div className="bg-red-950/50 border border-red-700/60 rounded-xl p-2.5 text-xs text-red-200">
                {stepUpError}
              </div>
            )}

            <input
              type="password"
              required
              autoFocus
              value={stepUpPassword}
              onChange={(e) => setStepUpPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full bg-black border border-stone-800 focus:border-looktop-orange rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStepUpOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-stone-700 text-xs font-semibold text-stone-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={stepUpSubmitting}
                className="px-4 py-2 rounded-xl bg-looktop-orange hover:bg-looktop-orange-hover text-xs font-bold text-white"
              >
                {stepUpSubmitting ? 'Verifying...' : 'Unlock 15 Min'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
