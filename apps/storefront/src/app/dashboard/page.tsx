'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CATEGORIES } from '@looktop/config';
import PaymentManagementPanel from '@/components/dashboard/PaymentManagementPanel';
import {
  Menu,
  Search,
  Bell,
  Crown,
  Package,
  Headphones,
  Boxes,
  Truck,
  ArrowRight,
  Info,
  ChevronDown,
  ChevronRight,
  ShoppingCart,
  Users,
  Grid,
  TrendingUp,
  Settings,
  ShieldCheck,
  Check,
  Minus,
  Plus,
  Lock,
  LayoutDashboard,
  Shield,
  FileText,
} from 'lucide-react';

export default function StaffAdminDashboard() {
  const [activeView, setActiveView] = useState<'dashboard' | 'payments' | 'switch-role' | 'matrix'>('dashboard');
  const [selectedRole, setSelectedRole] = useState('admin');

  const activeStaffEmail =
    selectedRole === 'support'
      ? 'support@looktop.in'
      : selectedRole === 'operations' || selectedRole === 'inventory' || selectedRole === 'delivery'
      ? 'ops@looktop.in'
      : 'admin@looktop.in';
  const activeStaffApiRole: 'ADMIN' | 'OPERATIONS' | 'SUPPORT' =
    selectedRole === 'support'
      ? 'SUPPORT'
      : selectedRole === 'operations' || selectedRole === 'inventory' || selectedRole === 'delivery'
      ? 'OPERATIONS'
      : 'ADMIN';
  const [showCatalogManager, setShowCatalogManager] = useState(false);
  const [newProductTitle, setNewProductTitle] = useState('');
  const [assignedCategoryId, setAssignedCategoryId] = useState(CATEGORIES[0]?.id || 'cat_watches');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const roles = [
    {
      id: 'admin',
      name: 'Admin (Business Owner)',
      desc: 'Full control over the platform, users, roles, products, pricing and business settings.',
      icon: Crown,
      avatar: '/images/extracted/role-admin.png',
      badgeColor: 'text-amber-500',
    },
    {
      id: 'operations',
      name: 'Operations',
      desc: 'Manage orders, inventory, stock, picking, packing, shipping and supplier purchases.',
      icon: Package,
      avatar: '/images/extracted/role-ops.png',
      badgeColor: 'text-orange-500',
    },
    {
      id: 'support',
      name: 'Support',
      desc: 'Handle customer queries, tickets, returns, exchanges and issue resolution.',
      icon: Headphones,
      avatar: '/images/extracted/role-sup.png',
      badgeColor: 'text-blue-500',
    },
    {
      id: 'inventory',
      name: 'Inventory Manager',
      desc: 'Manage product stock, inventory updates, stock audit and warehouse operations.',
      icon: Boxes,
      avatar: '/images/extracted/role-inv.png',
      badgeColor: 'text-purple-500',
    },
    {
      id: 'delivery',
      name: 'Delivery Manager',
      desc: 'Track shipments, manage delivery partners and update order delivery status.',
      icon: Truck,
      avatar: '/images/extracted/role-del.png',
      badgeColor: 'text-pink-500',
    },
  ];

  const matrixFeatures = [
    { feature: 'Browse Products & Categories', admin: 'full', ops: 'none', sup: 'none', cust: 'full' },
    { feature: 'Place Orders & Payments', admin: 'full', ops: 'none', sup: 'none', cust: 'full' },
    { feature: 'Track Own Orders', admin: 'full', ops: 'full', sup: 'full', cust: 'full' },
    { feature: 'Raise Return / Exchange Request', admin: 'full', ops: 'full', sup: 'full', cust: 'full' },
    { feature: 'Manage Customer Queries / Tickets', admin: 'full', ops: 'limited', sup: 'full', cust: 'none' },
    { feature: 'Process Orders (Pick, Pack, Ship)', admin: 'full', ops: 'full', sup: 'none', cust: 'none' },
    { feature: 'Manage Inventory / Stock', admin: 'full', ops: 'full', sup: 'none', cust: 'none' },
    { feature: 'Add / Edit Products & Categories', admin: 'full', ops: 'limited', sup: 'none', cust: 'none' },
    { feature: 'Pricing, Discounts & Campaigns', admin: 'full', ops: 'none', sup: 'limited', cust: 'none' },
    { feature: 'User & Role Management', admin: 'full', ops: 'none', sup: 'none', cust: 'none' },
    { feature: 'Reports & Business Analytics', admin: 'full', ops: 'limited', sup: 'full', cust: 'none' },
    { feature: 'Platform Settings & Integrations', admin: 'full', ops: 'none', sup: 'none', cust: 'none' },
  ];

  return (
    <div className="min-h-screen bg-black text-white pb-28 md:pb-20 max-w-4xl mx-auto px-3 sm:px-6 space-y-4">
      
      {/* Top Header Row */}
      <div className="pt-2 sm:pt-4 flex items-center justify-between">
        <Link
          href="/"
          className="p-1.5 text-white hover:text-looktop-orange transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center -ml-1"
          aria-label="Home"
        >
          <Menu className="w-6 h-6" />
        </Link>

        <div className="relative h-7 w-36 flex items-center justify-center">
          <Image
            src="/images/logo/looktop-header-dark.png"
            alt="LookTop Official Logo"
            fill
            className="object-contain"
            priority
          />
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            className="p-1.5 text-white hover:text-looktop-orange min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            type="button"
            className="p-1.5 text-white hover:text-looktop-orange relative min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-looktop-orange" />
          </button>
        </div>
      </div>

      {/* View Switcher Pills */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto py-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveView('dashboard')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 ${
              activeView === 'dashboard'
                ? 'bg-looktop-orange text-white shadow-md'
                : 'bg-stone-900 text-stone-300 hover:text-white border border-stone-800'
            }`}
          >
            Admin Dashboard
          </button>

          <button
            type="button"
            onClick={() => setActiveView('payments')}
            data-testid="dashboard-payments-tab"
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 ${
              activeView === 'payments'
                ? 'bg-looktop-orange text-white shadow-md'
                : 'bg-stone-900 text-stone-300 hover:text-white border border-stone-800'
            }`}
          >
            Payments &amp; COD
          </button>

          <button
            type="button"
            onClick={() => setActiveView('switch-role')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 ${
              activeView === 'switch-role'
                ? 'bg-looktop-orange text-white shadow-md'
                : 'bg-stone-900 text-stone-300 hover:text-white border border-stone-800'
            }`}
          >
            Switch Role
          </button>

          <button
            type="button"
            onClick={() => setActiveView('matrix')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
              activeView === 'matrix'
                ? 'bg-looktop-orange text-white shadow-md'
                : 'bg-stone-900 text-stone-300 hover:text-white border border-stone-800'
            }`}
          >
            Access Matrix
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 bg-stone-900 border border-stone-800 px-3 py-1 rounded-full text-xs text-amber-400 font-bold">
          <Crown className="w-3.5 h-3.5" />
          <span>Admin</span>
        </div>
      </div>

      {/* 1. ADMIN DASHBOARD VIEW (Matching admin 1.jpeg right screen) */}
      {activeView === 'dashboard' && (
        <div className="bg-white rounded-3xl p-4 sm:p-6 text-black space-y-5 shadow-2xl">
          
          {/* Welcome Om Banner */}
          <div className="bg-[#FFF8F2] border border-orange-200/80 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center space-x-3.5">
              <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-looktop-orange shrink-0">
                <Image
                  src="/images/extracted/avatar-om.png"
                  alt="Om Rajpure"
                  fill
                  className="object-cover"
                />
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-extrabold text-black">
                  Welcome, Om!
                </h1>
                <p className="text-[11px] text-stone-600">
                  You are logged in as Admin (Business Owner)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveView('switch-role')}
              className="bg-white border border-stone-300 hover:border-black rounded-full px-3 py-1.5 text-xs font-bold text-black flex items-center gap-1"
            >
              <Crown className="w-3.5 h-3.5 text-looktop-orange" />
              <span>Admin</span>
              <ChevronDown className="w-3.5 h-3.5 text-stone-500" />
            </button>
          </div>

          {/* 4 Stat Cards with +% Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Total Sales */}
            <div className="border border-stone-200 rounded-2xl p-3.5 bg-stone-50/50 space-y-1">
              <div className="flex items-center justify-between">
                <ShoppingCart className="w-5 h-5 text-looktop-orange" />
                <span className="text-[10px] font-bold text-emerald-600">
                  ▲ +12.5%
                </span>
              </div>
              <p className="text-lg sm:text-xl font-extrabold text-black pt-1">
                ₹4,82,360
              </p>
              <p className="text-[11px] text-stone-500 font-medium">Total Sales</p>
            </div>

            {/* Total Orders */}
            <div className="border border-stone-200 rounded-2xl p-3.5 bg-stone-50/50 space-y-1">
              <div className="flex items-center justify-between">
                <Package className="w-5 h-5 text-looktop-orange" />
                <span className="text-[10px] font-bold text-emerald-600">
                  ▲ +8.9%
                </span>
              </div>
              <p className="text-lg sm:text-xl font-extrabold text-black pt-1">
                238
              </p>
              <p className="text-[11px] text-stone-500 font-medium">Total Orders</p>
            </div>

            {/* Total Users */}
            <div className="border border-stone-200 rounded-2xl p-3.5 bg-stone-50/50 space-y-1">
              <div className="flex items-center justify-between">
                <Users className="w-5 h-5 text-looktop-orange" />
                <span className="text-[10px] font-bold text-emerald-600">
                  ▲ +15.2%
                </span>
              </div>
              <p className="text-lg sm:text-xl font-extrabold text-black pt-1">
                1,426
              </p>
              <p className="text-[11px] text-stone-500 font-medium">Total Users</p>
            </div>

            {/* Total Products */}
            <div className="border border-stone-200 rounded-2xl p-3.5 bg-stone-50/50 space-y-1">
              <div className="flex items-center justify-between">
                <Boxes className="w-5 h-5 text-looktop-orange" />
                <span className="text-[10px] font-bold text-emerald-600">
                  ▲ +6.4%
                </span>
              </div>
              <p className="text-lg sm:text-xl font-extrabold text-black pt-1">
                320
              </p>
              <p className="text-[11px] text-stone-500 font-medium">Total Products</p>
            </div>
          </div>

          {/* Role Access Overview */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs sm:text-sm font-bold text-black tracking-tight">
                Role Access Overview
              </h2>
              <button
                type="button"
                onClick={() => setActiveView('matrix')}
                className="text-xs font-semibold text-stone-600 hover:text-black flex items-center gap-0.5"
              >
                <span>View Matrix</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="border border-stone-200 rounded-2xl divide-y divide-stone-100 overflow-hidden">
              <div className="p-3 flex items-center justify-between hover:bg-stone-50 transition-colors">
                <div className="flex items-center space-x-2.5">
                  <Crown className="w-4 h-4 text-amber-500" />
                  <span className="text-xs font-bold text-black">Admin</span>
                </div>
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Full Access
                </span>
              </div>

              <div className="p-3 flex items-center justify-between hover:bg-stone-50 transition-colors">
                <div className="flex items-center space-x-2.5">
                  <Package className="w-4 h-4 text-orange-500" />
                  <span className="text-xs font-bold text-black">Operations</span>
                </div>
                <span className="bg-orange-100 text-orange-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Operational Access
                </span>
              </div>

              <div className="p-3 flex items-center justify-between hover:bg-stone-50 transition-colors">
                <div className="flex items-center space-x-2.5">
                  <Headphones className="w-4 h-4 text-blue-500" />
                  <span className="text-xs font-bold text-black">Support</span>
                </div>
                <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Support Access
                </span>
              </div>

              <div className="p-3 flex items-center justify-between hover:bg-stone-50 transition-colors">
                <div className="flex items-center space-x-2.5">
                  <Boxes className="w-4 h-4 text-purple-500" />
                  <span className="text-xs font-bold text-black">Inventory Manager</span>
                </div>
                <span className="bg-purple-100 text-purple-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Inventory Access
                </span>
              </div>

              <div className="p-3 flex items-center justify-between hover:bg-stone-50 transition-colors">
                <div className="flex items-center space-x-2.5">
                  <Truck className="w-4 h-4 text-pink-500" />
                  <span className="text-xs font-bold text-black">Delivery Manager</span>
                </div>
                <span className="bg-pink-100 text-pink-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  Delivery Access
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions Grid (6 Tiles) */}
          <div className="space-y-2.5">
            <h2 className="text-xs sm:text-sm font-bold text-black tracking-tight">
              Quick Actions
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setShowCatalogManager((prev) => !prev)}
                className={`border rounded-2xl p-3 bg-stone-50/50 hover:border-looktop-orange transition-colors cursor-pointer flex items-center justify-between text-left ${
                  showCatalogManager ? 'border-looktop-orange bg-orange-50/40' : 'border-stone-200'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Package className="w-4 h-4 text-looktop-orange" />
                  <span className="text-xs font-bold text-black">Manage Products</span>
                </div>
                <ChevronRight className={`w-3.5 h-3.5 text-stone-400 transition-transform ${showCatalogManager ? 'rotate-90 text-looktop-orange' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => setActiveView('payments')}
                className="border border-stone-200 rounded-2xl p-3 bg-stone-50/50 hover:border-looktop-orange transition-colors cursor-pointer flex items-center justify-between text-left"
              >
                <div className="flex items-center space-x-2.5">
                  <FileText className="w-4 h-4 text-looktop-orange" />
                  <span className="text-xs font-bold text-black">Payments &amp; COD</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
              </button>

              <div className="border border-stone-200 rounded-2xl p-3 bg-stone-50/50 hover:border-looktop-orange transition-colors cursor-pointer flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <Users className="w-4 h-4 text-looktop-orange" />
                  <span className="text-xs font-bold text-black">Users & Roles</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
              </div>

              <div className="border border-stone-200 rounded-2xl p-3 bg-stone-50/50 hover:border-looktop-orange transition-colors cursor-pointer flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <Boxes className="w-4 h-4 text-looktop-orange" />
                  <span className="text-xs font-bold text-black">Inventory & Stock</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
              </div>

              <div className="border border-stone-200 rounded-2xl p-3 bg-stone-50/50 hover:border-looktop-orange transition-colors cursor-pointer flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <TrendingUp className="w-4 h-4 text-looktop-orange" />
                  <span className="text-xs font-bold text-black">Reports & Analytics</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
              </div>

              <div className="border border-stone-200 rounded-2xl p-3 bg-stone-50/50 hover:border-looktop-orange transition-colors cursor-pointer flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <Settings className="w-4 h-4 text-looktop-orange" />
                  <span className="text-xs font-bold text-black">Platform Settings</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
              </div>
            </div>
          </div>

          {/* Official 6-Category Catalog & Product Assignment Panel */}
          {showCatalogManager && (
            <div className="border border-stone-200 rounded-2xl p-4 bg-stone-50/70 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-black">
                    Catalog &amp; Category Assignment ({CATEGORIES.length} Official Categories)
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    Assign products to LookTop&apos;s six standardized categories (Admin / Operations).
                  </p>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-looktop-orange">
                  Role: {selectedRole.toUpperCase()}
                </span>
              </div>

              {(selectedRole === 'admin' || selectedRole === 'operations') ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={newProductTitle}
                    onChange={(e) => setNewProductTitle(e.target.value)}
                    placeholder="Product title (e.g. Obsidian 750ml Bottle)"
                    aria-label="Product title"
                    className="sm:col-span-1 px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs text-black focus:outline-none focus:border-looktop-orange"
                  />
                  <select
                    value={assignedCategoryId}
                    onChange={(e) => setAssignedCategoryId(e.target.value)}
                    aria-label="Assign product category"
                    className="px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs font-medium text-black focus:outline-none focus:border-looktop-orange"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name} (HSN {cat.hsnCode} • GST {cat.defaultGSTRate}%)
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = CATEGORIES.find((c) => c.id === assignedCategoryId);
                      const label = newProductTitle.trim() || 'Draft SKU';
                      setSavedNotice(`Assigned "${label}" to ${chosen?.name ?? 'Category'}.`);
                      setNewProductTitle('');
                    }}
                    className="px-4 py-2 rounded-xl bg-looktop-orange hover:bg-looktop-orange-hover text-white text-xs font-bold transition-colors"
                  >
                    Assign Category
                  </button>
                </div>
              ) : (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                  Category assignment requires Admin or Operations role.
                </p>
              )}

              {savedNotice && (
                <p className="text-xs font-semibold text-emerald-700">{savedNotice}</p>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                {CATEGORIES.map((cat) => (
                  <div
                    key={cat.id}
                    className="bg-white border border-stone-200 rounded-xl p-2.5 text-xs flex flex-col justify-between"
                  >
                    <span className="font-bold text-black">{cat.name}</span>
                    <span className="text-[10px] text-stone-500">
                      /{cat.handle} • HSN {cat.hsnCode}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

      {/* 1B. PAYMENTS & ₹100 COD RECONCILIATION VIEW */}
      {activeView === 'payments' && (
        <div className="bg-white rounded-3xl p-4 sm:p-6 text-black shadow-2xl">
          <PaymentManagementPanel
            staffEmail={activeStaffEmail}
            staffRole={activeStaffApiRole}
          />
        </div>
      )}

      {/* 2. SWITCH ROLE VIEW (Matching admin 1.jpeg left screen) */}
      {activeView === 'switch-role' && (
        <div className="space-y-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Switch Role
            </h1>
            <p className="text-xs sm:text-sm text-stone-400">
              Choose your workspace to continue
            </p>
          </div>

          <div className="space-y-2.5">
            {roles.map((r) => {
              const isSelected = selectedRole === r.id;
              const Icon = r.icon;
              return (
                <div
                  key={r.id}
                  onClick={() => setSelectedRole(r.id)}
                  className={`rounded-2xl p-4 flex items-center justify-between cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-white text-black border-2 border-looktop-orange shadow-lg'
                      : 'bg-[#141416] text-white border border-stone-800 hover:border-stone-600'
                  }`}
                >
                  <div className="flex items-center space-x-3.5">
                    <div className="relative w-12 h-12 rounded-full overflow-hidden border border-stone-700 shrink-0">
                      <Image
                        src={r.avatar}
                        alt={r.name}
                        fill
                        className="object-cover"
                      />
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <Icon className={`w-4 h-4 ${r.badgeColor}`} />
                        <h2 className="text-xs sm:text-sm font-bold">{r.name}</h2>
                      </div>
                      <p className={`text-[11px] leading-snug max-w-sm ${isSelected ? 'text-stone-600' : 'text-stone-400'}`}>
                        {r.desc}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ml-2 ${
                      isSelected
                        ? 'border-looktop-orange'
                        : 'border-stone-600'
                    }`}
                  >
                    {isSelected && (
                      <div className="w-2.5 h-2.5 rounded-full bg-looktop-orange" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action Button */}
          <button
            type="button"
            onClick={() => setActiveView('dashboard')}
            className="w-full bg-looktop-orange hover:bg-looktop-orange-hover text-white font-bold py-3.5 px-6 rounded-full text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-98"
          >
            <span>Continue as {roles.find((r) => r.id === selectedRole)?.name.split(' ')[0]} →</span>
          </button>

          {/* Note Box */}
          <div className="bg-[#121214] border border-stone-800 rounded-2xl p-3 flex items-start space-x-2.5 text-xs text-stone-400">
            <Info className="w-4 h-4 text-looktop-orange shrink-0 mt-0.5" />
            <p>
              <strong className="text-white">Note:</strong> You can switch between assigned roles anytime from your account.
            </p>
          </div>
        </div>
      )}

      {/* 3. ACCESS CONTROL & ROLE MATRIX (Matching admin 2.jpeg) */}
      {activeView === 'matrix' && (
        <div className="bg-white rounded-3xl p-4 sm:p-6 text-black space-y-6 shadow-2xl">
          
          {/* Header Banner */}
          <div className="flex items-center justify-between border-b border-stone-200 pb-3">
            <div>
              <h1 className="text-base sm:text-lg font-bold text-black tracking-tight">
                Role & Access Matrix
              </h1>
              <p className="text-[11px] text-stone-500">
                Feature-wise permissions for each role
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('dashboard')}
              className="text-xs font-bold text-looktop-orange hover:underline"
            >
              ← Back to Dashboard
            </button>
          </div>

          {/* Feature Matrix Table */}
          <div className="overflow-x-auto border border-stone-200 rounded-2xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-stone-700">
                  <th className="p-3 font-bold">Feature / Module</th>
                  <th className="p-3 font-bold text-center">👑 Admin</th>
                  <th className="p-3 font-bold text-center">📦 Operations</th>
                  <th className="p-3 font-bold text-center">🎧 Support</th>
                  <th className="p-3 font-bold text-center">🛒 Customer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {matrixFeatures.map((row, idx) => (
                  <tr key={idx} className="hover:bg-stone-50/80 transition-colors">
                    <td className="p-3 font-semibold text-stone-800">{row.feature}</td>
                    
                    <td className="p-3 text-center">
                      {row.admin === 'full' ? (
                        <span className="inline-flex w-5 h-5 rounded-full bg-emerald-500 text-white items-center justify-center text-[10px]">✓</span>
                      ) : (
                        <span className="text-stone-300">-</span>
                      )}
                    </td>

                    <td className="p-3 text-center">
                      {row.ops === 'full' ? (
                        <span className="inline-flex w-5 h-5 rounded-full bg-emerald-500 text-white items-center justify-center text-[10px]">✓</span>
                      ) : row.ops === 'limited' ? (
                        <span className="bg-orange-100 text-orange-700 text-[10px] font-bold px-2 py-0.5 rounded-full">Limited</span>
                      ) : (
                        <span className="text-stone-400">-</span>
                      )}
                    </td>

                    <td className="p-3 text-center">
                      {row.sup === 'full' ? (
                        <span className="inline-flex w-5 h-5 rounded-full bg-emerald-500 text-white items-center justify-center text-[10px]">✓</span>
                      ) : row.sup === 'limited' ? (
                        <span className="bg-orange-100 text-orange-700 text-[10px] font-bold px-2 py-0.5 rounded-full">Limited</span>
                      ) : (
                        <span className="text-stone-400">-</span>
                      )}
                    </td>

                    <td className="p-3 text-center">
                      {row.cust === 'full' ? (
                        <span className="inline-flex w-5 h-5 rounded-full bg-emerald-500 text-white items-center justify-center text-[10px]">✓</span>
                      ) : (
                        <span className="text-stone-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center gap-4 text-[11px] text-stone-600 border-t border-stone-100 pt-3">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex w-4 h-4 rounded-full bg-emerald-500 text-white items-center justify-center text-[9px]">✓</span>
              <span>= Full Access</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="bg-orange-100 text-orange-700 text-[9px] font-bold px-1.5 py-0.5 rounded-full">Limited</span>
              <span>= Limited Access (View / Specific Actions)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-stone-400 font-bold">-</span>
              <span>= No Access</span>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
