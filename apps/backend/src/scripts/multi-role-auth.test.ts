import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_STAFF_USERS } from './seed.js';
import { StaffRole } from '@looktop/config';

// Mock helper simulating the server-authoritative role switcher logic
function handleRoleSwitch(userEmail: string, requestedRole: StaffRole) {
  const staff = SEED_STAFF_USERS.find((u) => u.email === userEmail);
  if (!staff) {
    return { status: 404, error: 'STAFF_NOT_FOUND' };
  }

  // Security gate: Role must be assigned to this staff account
  if (!staff.assignedRoles.includes(requestedRole)) {
    return {
      status: 403,
      error: 'ROLE_NOT_ASSIGNED',
      message: `Role ${requestedRole} is not assigned to account ${staff.email}`,
    };
  }

  const previousRole = staff.activeRole;
  staff.activeRole = requestedRole;

  return {
    status: 200,
    success: true,
    previousRole,
    activeRole: requestedRole,
    staff,
  };
}

// Mock helper simulating protected endpoint RBAC authorization
function authorizeAction(userEmail: string, activeContextRole: StaffRole, requiredRole: StaffRole) {
  const staff = SEED_STAFF_USERS.find((u) => u.email === userEmail);
  if (!staff) return { authorized: false, reason: 'USER_NOT_FOUND' };

  // 1. Verify active context matches an assigned role
  if (!staff.assignedRoles.includes(activeContextRole)) {
    return { authorized: false, reason: 'ACTIVE_ROLE_NOT_ASSIGNED' };
  }

  // 2. Check if active context role satisfies the required role
  if (activeContextRole !== requiredRole && requiredRole === 'ADMIN') {
    return { authorized: false, reason: 'ADMIN_CONTEXT_REQUIRED' };
  }

  return { authorized: true, staff };
}

test('Scenario 1: Support-only user cannot switch to Operations or Admin', () => {
  const supportUser = SEED_STAFF_USERS.find((u) => u.email === 'support@looktop.in')!;
  assert.deepEqual(supportUser.assignedRoles, ['SUPPORT']);

  // Attempting to switch to OPERATIONS
  const opsAttempt = handleRoleSwitch(supportUser.email, 'OPERATIONS');
  assert.equal(opsAttempt.status, 403);
  assert.equal(opsAttempt.error, 'ROLE_NOT_ASSIGNED');

  // Attempting to switch to ADMIN
  const adminAttempt = handleRoleSwitch(supportUser.email, 'ADMIN');
  assert.equal(adminAttempt.status, 403);
  assert.equal(adminAttempt.error, 'ROLE_NOT_ASSIGNED');

  // Active role remains SUPPORT
  assert.equal(supportUser.activeRole, 'SUPPORT');
});

test('Scenario 2: Multi-role user (Priya) can switch between Support and Operations', () => {
  const priya = SEED_STAFF_USERS.find((u) => u.email === 'priya@looktop.in')!;
  assert.deepEqual(priya.assignedRoles, ['SUPPORT', 'OPERATIONS']);

  // Switch to Operations
  const switchOps = handleRoleSwitch(priya.email, 'OPERATIONS');
  assert.equal(switchOps.status, 200);
  assert.equal(priya.activeRole, 'OPERATIONS');

  // Switch back to Support
  const switchSupport = handleRoleSwitch(priya.email, 'SUPPORT');
  assert.equal(switchSupport.status, 200);
  assert.equal(priya.activeRole, 'SUPPORT');

  // Priya cannot switch to ADMIN
  const switchAdmin = handleRoleSwitch(priya.email, 'ADMIN');
  assert.equal(switchAdmin.status, 403);
  assert.equal(priya.activeRole, 'SUPPORT');
});

test('Scenario 3: Founder has all 3 roles and can switch freely among all contexts', () => {
  const founder = SEED_STAFF_USERS.find((u) => u.email === 'founder@looktop.in')!;
  assert.deepEqual(founder.assignedRoles, ['ADMIN', 'SUPPORT', 'OPERATIONS']);

  assert.equal(handleRoleSwitch(founder.email, 'SUPPORT').status, 200);
  assert.equal(founder.activeRole, 'SUPPORT');

  assert.equal(handleRoleSwitch(founder.email, 'OPERATIONS').status, 200);
  assert.equal(founder.activeRole, 'OPERATIONS');

  assert.equal(handleRoleSwitch(founder.email, 'ADMIN').status, 200);
  assert.equal(founder.activeRole, 'ADMIN');
});

test('Scenario 4: Backend RBAC denies Admin access when acting under Support context', () => {
  const priya = 'priya@looktop.in';

  // Attempting Admin-only action with SUPPORT active role
  const check = authorizeAction(priya, 'SUPPORT', 'ADMIN');
  assert.equal(check.authorized, false);
  assert.equal(check.reason, 'ADMIN_CONTEXT_REQUIRED');
});
