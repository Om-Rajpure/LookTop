'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { StaffRole, StaffProfile, ROLE_DETAILS, ROLE_NAVIGATION, NavGroup } from '@looktop/config';

// 5 Test Personas as defined in Document v1.2 Section 12
export const TEST_STAFF_PERSONAS: StaffProfile[] = [
  {
    id: 'usr_support_01',
    email: 'support@looktop.in',
    fullName: 'Aarav Sharma',
    assignedRoles: ['SUPPORT'],
    activeRole: 'SUPPORT',
    mfaEnabled: true,
    isActive: true,
    createdAt: '2026-11-01',
  },
  {
    id: 'usr_ops_01',
    email: 'ops@looktop.in',
    fullName: 'Vikram Verma',
    assignedRoles: ['OPERATIONS'],
    activeRole: 'OPERATIONS',
    mfaEnabled: true,
    isActive: true,
    createdAt: '2026-11-01',
  },
  {
    id: 'usr_priya_multi',
    email: 'priya@looktop.in',
    fullName: 'Priya Nair',
    assignedRoles: ['SUPPORT', 'OPERATIONS'],
    activeRole: 'SUPPORT',
    mfaEnabled: true,
    isActive: true,
    createdAt: '2026-11-01',
  },
  {
    id: 'usr_admin_01',
    email: 'admin@looktop.in',
    fullName: 'Rohan Mehta',
    assignedRoles: ['ADMIN'],
    activeRole: 'ADMIN',
    mfaEnabled: true,
    isActive: true,
    createdAt: '2026-11-01',
  },
  {
    id: 'usr_founder_all',
    email: 'founder@looktop.in',
    fullName: 'LookTop Founder',
    assignedRoles: ['ADMIN', 'SUPPORT', 'OPERATIONS'],
    activeRole: 'ADMIN',
    mfaEnabled: true,
    isActive: true,
    createdAt: '2026-11-01',
  },
];

interface DashboardContextType {
  currentStaff: StaffProfile;
  activeRole: StaffRole;
  assignedRoles: StaffRole[];
  navGroups: NavGroup[];
  roleSwitchError: string | null;
  allPersonas: StaffProfile[];
  switchActiveRole: (role: StaffRole) => boolean;
  switchStaffPersona: (personaId: string) => void;
  updateStaffRoles: (staffId: string, newRoles: StaffRole[]) => void;
  clearError: () => void;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export const DashboardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [personas, setPersonas] = useState<StaffProfile[]>(TEST_STAFF_PERSONAS);
  // Default to Priya Nair (Support + Operations) as highlighted in Document v1.2 Example
  const [currentStaff, setCurrentStaff] = useState<StaffProfile>(TEST_STAFF_PERSONAS[2]);
  const [roleSwitchError, setRoleSwitchError] = useState<string | null>(null);

  const activeRole = currentStaff.activeRole;
  const assignedRoles = currentStaff.assignedRoles;
  const navGroups = ROLE_NAVIGATION[activeRole] || [];

  /**
   * Role Switcher implementation complying with Document v1.2 Sections 3, 6, 7:
   * - Staff can switch ONLY between roles assigned to their individual account.
   * - If an unassigned role is requested, the switch is rejected.
   */
  const switchActiveRole = (targetRole: StaffRole): boolean => {
    if (!currentStaff.assignedRoles.includes(targetRole)) {
      setRoleSwitchError(
        `Access Denied: Role '${targetRole}' is not assigned to your account (${currentStaff.email}).`
      );
      return false;
    }

    setRoleSwitchError(null);
    setCurrentStaff((prev) => ({
      ...prev,
      activeRole: targetRole,
    }));

    // Record audit event in local storage/console
    const auditRecord = {
      event: 'ROLE_SWITCH',
      staffId: currentStaff.id,
      staffEmail: currentStaff.email,
      fromRole: activeRole,
      toRole: targetRole,
      timestamp: new Date().toISOString(),
    };
    console.log('[Audit Log - Client]', auditRecord);
    return true;
  };

  const switchStaffPersona = (personaId: string) => {
    const target = personas.find((p) => p.id === personaId);
    if (target) {
      setCurrentStaff(target);
      setRoleSwitchError(null);
    }
  };

  const updateStaffRoles = (staffId: string, newRoles: StaffRole[]) => {
    setPersonas((prev) =>
      prev.map((p) => {
        if (p.id === staffId) {
          const updated = {
            ...p,
            assignedRoles: newRoles,
            activeRole: newRoles.includes(p.activeRole) ? p.activeRole : newRoles[0],
          };
          if (currentStaff.id === staffId) {
            setCurrentStaff(updated);
          }
          return updated;
        }
        return p;
      })
    );
  };

  const clearError = () => setRoleSwitchError(null);

  return (
    <DashboardContext.Provider
      value={{
        currentStaff,
        activeRole,
        assignedRoles,
        navGroups,
        roleSwitchError,
        allPersonas: personas,
        switchActiveRole,
        switchStaffPersona,
        updateStaffRoles,
        clearError,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
};

export const useDashboard = () => {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboard must be used within a DashboardProvider');
  }
  return context;
};
