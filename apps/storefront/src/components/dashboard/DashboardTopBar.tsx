'use client';

import React from 'react';
import Link from 'next/link';
import { useDashboard } from '@/context/DashboardContext';
import RoleSwitcher from './RoleSwitcher';
import { ExternalLink, Bell, UserCheck, ShieldCheck, HelpCircle } from 'lucide-react';

export default function DashboardTopBar() {
  const { currentStaff, allPersonas, switchStaffPersona } = useDashboard();

  return (
    <header className="h-16 bg-looktop-white border-b border-looktop-stone px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-sm">
      {/* Brand & Context Logo */}
      <div className="flex items-center space-x-3">
        <Link href="/dashboard" className="flex items-center space-x-2">
          <div className="relative h-7 w-28 flex items-center">
            <img
              src="/images/logo/looktop-header-light.png"
              alt="LookTop Official Logo"
              className="h-6 w-auto object-contain"
            />
          </div>
          <span className="text-[10px] uppercase font-bold tracking-widest bg-looktop-orange text-white px-2 py-0.5 rounded">
            Dashboard
          </span>
        </Link>
      </div>

      {/* Center / Right Control Panel */}
      <div className="flex items-center space-x-3 sm:space-x-4">
        {/* Test Persona Selector (Allows testing single-role and multi-role staff personas) */}
        <div className="hidden lg:flex items-center space-x-2 bg-looktop-ivory px-3 py-1 rounded-lg border border-looktop-stone text-xs">
          <span className="text-looktop-slate font-medium">Logged in as:</span>
          <select
            value={currentStaff.id}
            onChange={(e) => switchStaffPersona(e.target.value)}
            className="bg-transparent font-semibold text-looktop-black focus:outline-none cursor-pointer"
            aria-label="Switch staff account persona"
          >
            {allPersonas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName} ({p.assignedRoles.join(' + ')})
              </option>
            ))}
          </select>
        </div>

        {/* The Approved Role Switcher */}
        <RoleSwitcher />

        {/* Back to Public Storefront */}
        <Link
          href="/"
          target="_blank"
          className="hidden sm:flex items-center space-x-1.5 text-xs text-looktop-slate hover:text-looktop-black transition-colors px-2.5 py-1.5 rounded border border-looktop-stone hover:bg-looktop-ivory"
          title="Open live customer storefront"
        >
          <span>Storefront</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>

        {/* Staff Profile Avatar */}
        <div className="flex items-center space-x-2 pl-2 border-l border-looktop-stone">
          <div className="w-8 h-8 rounded-full bg-looktop-stone flex items-center justify-center font-bold text-xs text-looktop-black">
            {currentStaff.fullName.charAt(0)}
          </div>
          <div className="hidden xl:block text-left">
            <p className="text-xs font-bold text-looktop-black leading-tight">
              {currentStaff.fullName}
            </p>
            <p className="text-[10px] text-looktop-slate leading-tight">
              {currentStaff.email}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
