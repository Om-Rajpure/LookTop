'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useDashboard } from '@/context/DashboardContext';
import { ROLE_DETAILS } from '@looktop/config';
import {
  LayoutDashboard,
  MessageSquare,
  AlertTriangle,
  FileText,
  Users,
  ShoppingBag,
  RotateCcw,
  BarChart2,
  PackageCheck,
  Truck,
  AlertCircle,
  Boxes,
  Sliders,
  ClipboardList,
  TrendingUp,
  Tag,
  Image,
  Percent,
  Megaphone,
  CreditCard,
  Warehouse,
  Headphones,
  PieChart,
  ShieldAlert,
  Settings,
  Lock,
  LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  LayoutDashboard,
  MessageSquare,
  AlertTriangle,
  FileText,
  Users,
  ShoppingBag,
  RotateCcw,
  BarChart2,
  PackageCheck,
  Truck,
  AlertCircle,
  Boxes,
  Sliders,
  ClipboardList,
  TrendingUp,
  Tag,
  Image,
  Percent,
  Megaphone,
  CreditCard,
  Warehouse,
  Headphones,
  PieChart,
  ShieldAlert,
  Settings,
  Lock,
};

interface DashboardSidebarProps {
  currentTab: string;
  onSelectTab: (tabId: string) => void;
}

export default function DashboardSidebar({ currentTab, onSelectTab }: DashboardSidebarProps) {
  const { activeRole, navGroups } = useDashboard();
  const currentRoleDetails = ROLE_DETAILS[activeRole];

  return (
    <aside className="w-64 bg-looktop-white border-r border-looktop-stone flex flex-col justify-between h-[calc(100vh-4rem)] overflow-y-auto">
      {/* Navigation Groups */}
      <div className="p-4 space-y-6">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-looktop-slate mb-1">
              {group.title}
            </p>
            {group.items.map((item) => {
              const Icon = ICON_MAP[item.iconName] || LayoutDashboard;
              const isSelected = currentTab === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left min-h-[44px] ${
                    isSelected
                      ? 'bg-looktop-black text-looktop-ivory font-semibold shadow-sm'
                      : 'text-looktop-black hover:bg-looktop-ivory'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span>{item.title}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                        isSelected
                          ? 'bg-looktop-champagne text-looktop-black'
                          : 'bg-looktop-stone text-looktop-black'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Active Role Context Indicator (Document v1.2: "Working as: ...") */}
      <div className="p-4 border-t border-looktop-stone bg-looktop-ivory/60">
        <div className="flex items-center space-x-2">
          <div
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: currentRoleDetails.badgeColor }}
          />
          <span className="text-[11px] font-bold uppercase tracking-wider text-looktop-black">
            {currentRoleDetails.label} Context
          </span>
        </div>
        <p className="text-[10px] text-looktop-slate mt-1 leading-tight">
          Permissions enforced by backend. Unauthorized actions blocked.
        </p>
      </div>
    </aside>
  );
}
