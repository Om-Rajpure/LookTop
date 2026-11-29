import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { StaffRole, ROLE_DETAILS } from '@looktop/config';
import { SEED_STAFF_USERS } from '../../../../../scripts/seed.js';

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const { role } = req.body as { role?: StaffRole };
  const emailHeader = (req.headers['x-staff-email'] as string) || '';

  if (!role || !['SUPPORT', 'OPERATIONS', 'ADMIN'].includes(role)) {
    return res.status(400).json({
      error: {
        code: 'INVALID_ROLE',
        message: 'A valid role (SUPPORT, OPERATIONS, or ADMIN) must be specified.',
      },
    });
  }

  // Find staff identity
  const staff =
    SEED_STAFF_USERS.find((u) => u.email === emailHeader) ||
    SEED_STAFF_USERS.find((u) => u.id === 'usr_priya_multi')!;

  // SECURITY ENFORCEMENT (Document v1.2 Section 7):
  // Check whether the requested role is assigned to this staff account!
  if (!staff.assignedRoles.includes(role)) {
    return res.status(403).json({
      error: {
        code: 'ROLE_NOT_ASSIGNED',
        message: `Security Violation: Role '${role}' is not assigned to account '${staff.email}'. Permission denied.`,
      },
    });
  }

  const previousRole = staff.activeRole;
  staff.activeRole = role;

  // Audit Log Entry (Document v1.2 Section 9)
  const auditEvent = {
    eventType: 'STAFF_ROLE_SWITCH',
    actorId: staff.id,
    actorEmail: staff.email,
    previousRole,
    newRole: role,
    timestamp: new Date().toISOString(),
    sessionRef: req.headers['x-session-id'] || 'sess_dev_default',
  };

  console.log('[Audit Log - Security]', JSON.stringify(auditEvent));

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
