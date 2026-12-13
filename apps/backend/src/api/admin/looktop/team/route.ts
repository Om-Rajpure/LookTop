import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { StaffRole } from '@looktop/config';
import { hasVerifiedInternalBffAccess } from '../../../../lib/internal-auth';
import { SEED_STAFF_USERS } from '../../../../scripts/seed';

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  if (!hasVerifiedInternalBffAccess(req)) {
    return res.status(401).json({
      error: { code: 'ADMIN_AUTH_REQUIRED', message: 'Verified admin session required.' },
    });
  }

  const emailHeader = (req.headers['x-staff-email'] as string)?.trim().toLowerCase() || '';
  const caller = SEED_STAFF_USERS.find((u) => u.email.toLowerCase() === emailHeader);

  if (!caller || caller.activeRole !== 'ADMIN' || !caller.assignedRoles.includes('ADMIN')) {
    return res.status(403).json({
      error: {
        code: 'ADMIN_ROLE_REQUIRED',
        message: 'Access to Team & Role Access is strictly restricted to Admin context.',
      },
    });
  }

  return res.status(200).json({
    team: SEED_STAFF_USERS.map((u) => ({
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      assignedRoles: u.assignedRoles,
      activeRole: u.activeRole,
      mfaEnabled: u.mfaEnabled,
    })),
  });
};

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  if (!hasVerifiedInternalBffAccess(req)) {
    return res.status(401).json({
      error: { code: 'ADMIN_AUTH_REQUIRED', message: 'Verified admin session required.' },
    });
  }

  const { staff_id, assigned_roles } = req.body as {
    staff_id?: string;
    assigned_roles?: StaffRole[];
  };
  const emailHeader = (req.headers['x-staff-email'] as string)?.trim().toLowerCase() || '';
  const caller = SEED_STAFF_USERS.find((u) => u.email.toLowerCase() === emailHeader);

  if (!caller || caller.activeRole !== 'ADMIN' || !caller.assignedRoles.includes('ADMIN')) {
    return res.status(403).json({
      error: {
        code: 'ADMIN_ROLE_REQUIRED',
        message: 'Modifying team roles is strictly restricted to active Admin context.',
      },
    });
  }

  if (!staff_id || !assigned_roles || !Array.isArray(assigned_roles) || assigned_roles.length === 0) {
    return res.status(400).json({
      error: {
        code: 'INVALID_ROLE_ASSIGNMENT',
        message: 'Staff ID and at least one assigned role must be specified.',
      },
    });
  }

  const target = SEED_STAFF_USERS.find((u) => u.id === staff_id);
  if (!target) {
    return res.status(404).json({
      error: { code: 'STAFF_NOT_FOUND', message: 'Target staff member was not found.' },
    });
  }

  target.assignedRoles = assigned_roles;
  if (!target.assignedRoles.includes(target.activeRole)) {
    target.activeRole = target.assignedRoles[0];
  }

  return res.status(200).json({
    message: `Roles for ${target.fullName} successfully updated.`,
    staff: target,
  });
};
