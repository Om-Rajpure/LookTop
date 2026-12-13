import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { StaffRole, ROLE_DETAILS } from '@looktop/config';
import { hasVerifiedInternalBffAccess } from '../../../../../lib/internal-auth';
import { SEED_STAFF_USERS } from '../../../../../scripts/seed';

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  if (!hasVerifiedInternalBffAccess(req)) {
    return res.status(401).json({
      error: {
        code: 'ADMIN_AUTH_REQUIRED',
        message: 'Verified staff authentication required.',
      },
    });
  }

  const { role } = req.body as { role?: StaffRole };
  const emailHeader = (req.headers['x-staff-email'] as string)?.trim().toLowerCase() || '';

  if (!role || !['SUPPORT', 'OPERATIONS', 'ADMIN'].includes(role)) {
    return res.status(400).json({
      error: {
        code: 'INVALID_ROLE',
        message: 'A valid role (SUPPORT, OPERATIONS, or ADMIN) must be specified.',
      },
    });
  }

  const staff = SEED_STAFF_USERS.find((u) => u.email.toLowerCase() === emailHeader);
  if (!staff) {
    return res.status(404).json({
      error: { code: 'STAFF_NOT_FOUND', message: 'Staff account not found.' },
    });
  }

  if (!staff.assignedRoles.includes(role)) {
    return res.status(403).json({
      error: {
        code: 'ROLE_NOT_ASSIGNED',
        message: `Role '${role}' is not assigned to account '${staff.email}'.`,
      },
    });
  }

  staff.activeRole = role;

  return res.status(200).json({
    message: `Active working context successfully switched to ${role}.`,
    staff: {
      id: staff.id,
      email: staff.email,
      fullName: staff.fullName,
      assignedRoles: staff.assignedRoles,
      activeRole: staff.activeRole,
      mfaEnabled: staff.mfaEnabled,
    },
    workspace: {
      role,
      defaultHome: ROLE_DETAILS[role].defaultHome,
      description: ROLE_DETAILS[role].description,
    },
  });
};
