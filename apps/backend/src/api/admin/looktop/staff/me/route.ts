import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { SEED_STAFF_USERS } from '../../../../../scripts/seed.js';

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  // In development/test, identify staff from Authorization header or default to Priya (multi-role)
  const authHeader = req.headers['authorization'] || '';
  const emailHeader = (req.headers['x-staff-email'] as string) || '';

  const staff =
    SEED_STAFF_USERS.find((u) => u.email === emailHeader) ||
    SEED_STAFF_USERS.find((u) => u.id === 'usr_priya_multi') ||
    SEED_STAFF_USERS[2];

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
