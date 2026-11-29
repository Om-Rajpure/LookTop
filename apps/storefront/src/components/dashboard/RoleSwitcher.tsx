'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useDashboard } from '@/context/DashboardContext';
import { StaffRole, ROLE_DETAILS } from '@looktop/config';
import { ChevronDown, Check, Shield, Layers } from 'lucide-react';

export default function RoleSwitcher() {
  const { currentStaff, activeRole, assignedRoles, switchActiveRole, roleSwitchError, clearError } =
    useDashboard();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentRoleDetails = ROLE_DETAILS[activeRole];

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Role Switcher Trigger Button (Document v1.2: "Working as: Role ▼") */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          clearError();
        }}
        className="flex items-center space-x-2 px-3 py-1.5 rounded-lg border border-looktop-stone bg-looktop-white hover:border-looktop-champagne transition-all shadow-sm min-h-[44px]"
        aria-label="Switch active work role"
      >
        <span className="text-xs text-looktop-slate font-medium hidden sm:inline">
          Working as:
        </span>
        <span
          className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded text-looktop-white"
          style={{ backgroundColor: currentRoleDetails.badgeColor }}
        >
          {currentRoleDetails.label}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-looktop-slate transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Role Switcher Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 bg-looktop-white border border-looktop-stone rounded-xl shadow-xl z-50 p-2 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="px-3 py-2 border-b border-looktop-stone/60 mb-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-looktop-slate">
              Switch Workspace Context
            </p>
            <p className="text-xs text-looktop-slate mt-0.5">
              Available roles assigned to {currentStaff.fullName}
            </p>
          </div>

          <div className="space-y-1">
            {assignedRoles.map((role) => {
              const details = ROLE_DETAILS[role];
              const isCurrent = role === activeRole;

              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    switchActiveRole(role);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-start p-2.5 rounded-lg text-left transition-colors min-h-[44px] ${
                    isCurrent
                      ? 'bg-looktop-stone/40 border border-looktop-stone'
                      : 'hover:bg-looktop-ivory'
                  }`}
                >
                  <div
                    className="w-3 h-3 rounded-full mt-1 mr-2.5 flex-shrink-0"
                    style={{ backgroundColor: details.badgeColor }}
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-looktop-black uppercase">
                        {details.label} Workspace
                      </span>
                      {isCurrent && <Check className="w-3.5 h-3.5 text-looktop-black" />}
                    </div>
                    <p className="text-[11px] text-looktop-slate mt-0.5 leading-snug">
                      {details.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Security Note */}
          <div className="mt-2 pt-2 border-t border-looktop-stone/60 px-3 py-1 flex items-center space-x-1.5 text-[10px] text-looktop-slate">
            <Shield className="w-3 h-3 text-looktop-champagne flex-shrink-0" />
            <span>Switching role changes context. Does not grant new permissions.</span>
          </div>
        </div>
      )}
    </div>
  );
}
