import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { hasVerifiedInternalBffAccess } from '../../../../../lib/internal-auth';
import { SEED_STAFF_USERS } from '../../../../../scripts/seed';

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  if (!hasVerifiedInternalBffAccess(req)) {
    return res.status(401).json({
      error: {
        code: 'ADMIN_AUTH_REQUIRED',
        message: 'Verified staff authentication required.',
      },
    });
  }

  const emailHeader = (req.headers['x-staff-email'] as string)?.trim().toLowerCase() || '';
  const staff = SEED_STAFF_USERS.find((u) => u.email.toLowerCase() === emailHeader);
  if (!staff) {
    return res.status(404).json({
      error: { code: 'STAFF_NOT_FOUND', message: 'Staff account not found.' },
    });
  }

  return res.status(200).json({
    staff: {
      id: staff.id,
      email: staff.email,
      fullName: staff.fullName,
      assignedRoles: staff.assignedRoles,
      activeRole: staff.activeRole,
      mfaEnabled: staff.mfaEnabled,
    },
  });
};
