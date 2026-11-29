import { CATEGORIES, POLICIES, StaffRole } from '@looktop/config';

export interface SeedStaffUser {
  id: string;
  email: string;
  fullName: string;
  assignedRoles: StaffRole[];
  activeRole: StaffRole;
  mfaEnabled: boolean;
}

export const SEED_STAFF_USERS: SeedStaffUser[] = [
  {
    id: 'usr_support_01',
    email: 'support@looktop.in',
    fullName: 'Aarav Sharma',
    assignedRoles: ['SUPPORT'],
    activeRole: 'SUPPORT',
    mfaEnabled: true,
  },
  {
    id: 'usr_ops_01',
    email: 'ops@looktop.in',
    fullName: 'Vikram Verma',
    assignedRoles: ['OPERATIONS'],
    activeRole: 'OPERATIONS',
    mfaEnabled: true,
  },
  {
    id: 'usr_priya_multi',
    email: 'priya@looktop.in',
    fullName: 'Priya Nair',
    assignedRoles: ['SUPPORT', 'OPERATIONS'],
    activeRole: 'SUPPORT',
    mfaEnabled: true,
  },
  {
    id: 'usr_admin_01',
    email: 'admin@looktop.in',
    fullName: 'Rohan Mehta',
    assignedRoles: ['ADMIN'],
    activeRole: 'ADMIN',
    mfaEnabled: true,
  },
  {
    id: 'usr_founder_all',
    email: 'founder@looktop.in',
    fullName: 'LookTop Founder',
    assignedRoles: ['ADMIN', 'SUPPORT', 'OPERATIONS'],
    activeRole: 'ADMIN',
    mfaEnabled: true,
  },
];

export async function runSeed() {
  console.log('[Seed] Starting LookTop Commerce & Staff Seed...');
  console.log('[Seed] Region: India (INR, GST 18%, Default Policies)');
  console.log(`[Seed] COD Fee: ₹${POLICIES.cashOnDelivery.convenienceFee}, Free Shipping: ₹${POLICIES.shipping.freeShippingThreshold}`);
  console.log(`[Seed] Seeded ${CATEGORIES.length} official product categories:`);
  for (const cat of CATEGORIES) {
    console.log(`  - ${cat.name} (HSN: ${cat.hsnCode}, ${cat.attributes.length} attributes)`);
  }

  console.log(`[Seed] Seeded ${SEED_STAFF_USERS.length} test staff personas (Document v1.2):`);
  for (const u of SEED_STAFF_USERS) {
    console.log(`  - ${u.fullName} <${u.email}>: [${u.assignedRoles.join(', ')}] (Active: ${u.activeRole})`);
  }
  console.log('[Seed] Seed completed successfully.');
}

if (process.argv[1]?.includes('seed')) {
  runSeed().catch(console.error);
}
