'use client';

import React, { useState } from 'react';
import { DashboardProvider, useDashboard } from '@/context/DashboardContext';
import DashboardTopBar from '@/components/dashboard/DashboardTopBar';
import DashboardSidebar from '@/components/dashboard/DashboardSidebar';
import SupportOverview from '@/components/dashboard/SupportOverview';
import OperationsOverview from '@/components/dashboard/OperationsOverview';
import AdminOverview from '@/components/dashboard/AdminOverview';
import { AlertCircle, X, ShieldAlert } from 'lucide-react';

function DashboardContent() {
  const { activeRole, roleSwitchError, clearError } = useDashboard();
  const [selectedTab, setSelectedTab] = useState<string>('overview');

  // Render the appropriate workspace based on active role context
  const renderWorkspace = () => {
    switch (activeRole) {
      case 'SUPPORT':
        return <SupportOverview />;
      case 'OPERATIONS':
        return <OperationsOverview />;
      case 'ADMIN':
        return <AdminOverview />;
      default:
        return <SupportOverview />;
    }
  };

  return (
    <div className="min-h-screen bg-looktop-ivory flex flex-col">
      {/* Shared Dashboard Top Bar */}
      <DashboardTopBar />

      {/* Security Error Alert (When unauthorized role switch is attempted) */}
      {roleSwitchError && (
        <div className="bg-red-50 border-b border-red-200 px-6 py-3 flex items-center justify-between text-xs text-red-800">
          <div className="flex items-center space-x-2">
            <ShieldAlert className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span className="font-semibold">{roleSwitchError}</span>
          </div>
          <button
            type="button"
            onClick={clearError}
            className="text-red-600 hover:text-red-900 font-bold p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Layout: Dynamic Sidebar + Active Workspace */}
      <div className="flex-1 flex">
        {/* Role-Aware Sidebar */}
        <DashboardSidebar currentTab={selectedTab} onSelectTab={setSelectedTab} />

        {/* Main Active Workspace */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl">
          {renderWorkspace()}
        </main>
      </div>
    </div>
  );
}

export default function UnifiedDashboardPage() {
  return (
    <DashboardProvider>
      <DashboardContent />
    </DashboardProvider>
  );
}
