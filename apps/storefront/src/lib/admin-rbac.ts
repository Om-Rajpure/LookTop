/**
 * LookTop Admin Panel RBAC & Navigation Architecture
 * Covers 5 official staff roles, granular server-enforced permissions,
 * expandable Phase 1 navigation sections, and the Access Matrix.
 */

export type AdminRole =
  | 'ADMIN'
  | 'OPERATIONS'
  | 'SUPPORT'
  | 'INVENTORY_MANAGER'
  | 'DELIVERY_MANAGER';

export const ADMIN_ROLES: AdminRole[] = [
  'ADMIN',
  'OPERATIONS',
  'SUPPORT',
  'INVENTORY_MANAGER',
  'DELIVERY_MANAGER',
];

export type AdminPermission =
  | 'overview:read'
  | 'notifications:read'
  | 'catalog:read'
  | 'catalog:write'
  | 'catalog:publish'
  | 'catalog:delete'
  | 'reviews:moderate'
  | 'orders:read'
  | 'orders:fulfil'
  | 'orders:delivery'
  | 'orders:returns'
  | 'payments:read'
  | 'payments:verify'
  | 'payments:refund'
  | 'payments:cod_collect'
  | 'payments:policy'
  | 'inventory:read'
  | 'inventory:adjust'
  | 'customers:read'
  | 'customers:pii'
  | 'analytics:sales'
  | 'analytics:behaviour'
  | 'marketing:read'
  | 'store:cms'
  | 'store:settings'
  | 'staff:read'
  | 'staff:manage'
  | 'audit:read'
  | 'security:manage';

export const ROLE_META: Record<
  AdminRole,
  {
    id: AdminRole;
    label: string;
    shortLabel: string;
    description: string;
    badgeStyle: string;
  }
> = {
  ADMIN: {
    id: 'ADMIN',
    label: 'Admin (Business Owner)',
    shortLabel: 'Admin',
    description:
      'Complete control over products, CMS, orders, payment verification, refunds, analytics, staff roles, and security.',
    badgeStyle: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  },
  OPERATIONS: {
    id: 'OPERATIONS',
    label: 'Operations',
    shortLabel: 'Operations',
    description:
      'Process permitted orders, picking, packing, shipping coordination, returns intake, and delivery reconciliation.',
    badgeStyle: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
  },
  SUPPORT: {
    id: 'SUPPORT',
    label: 'Support',
    shortLabel: 'Support',
    description:
      'Assist customers, inspect permitted order timelines, handle returns & customer queries without accessing bank config or admin controls.',
    badgeStyle: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  },
  INVENTORY_MANAGER: {
    id: 'INVENTORY_MANAGER',
    label: 'Inventory Manager',
    shortLabel: 'Inventory',
    description:
      'Monitor stock levels, low-stock & out-of-stock queues, stock adjustments, thresholds, and movement history.',
    badgeStyle: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
  },
  DELIVERY_MANAGER: {
    id: 'DELIVERY_MANAGER',
    label: 'Delivery Manager',
    shortLabel: 'Delivery',
    description:
      'Manage shipping dispatch, out-for-delivery status updates, COD delivery balance collection, and failed delivery tracking.',
    badgeStyle: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  },
};

export const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  ADMIN: [
    'overview:read',
    'notifications:read',
    'catalog:read',
    'catalog:write',
    'catalog:publish',
    'catalog:delete',
    'reviews:moderate',
    'orders:read',
    'orders:fulfil',
    'orders:delivery',
    'orders:returns',
    'payments:read',
    'payments:verify',
    'payments:refund',
    'payments:cod_collect',
    'payments:policy',
    'inventory:read',
    'inventory:adjust',
    'customers:read',
    'customers:pii',
    'analytics:sales',
    'analytics:behaviour',
    'marketing:read',
    'store:cms',
    'store:settings',
    'staff:read',
    'staff:manage',
    'audit:read',
    'security:manage',
  ],
  OPERATIONS: [
    'overview:read',
    'notifications:read',
    'catalog:read',
    'orders:read',
    'orders:fulfil',
    'orders:delivery',
    'orders:returns',
    'payments:read',
    'payments:cod_collect',
    'inventory:read',
    'analytics:sales',
  ],
  SUPPORT: [
    'overview:read',
    'notifications:read',
    'catalog:read',
    'reviews:moderate',
    'orders:read',
    'orders:returns',
    'customers:read',
  ],
  INVENTORY_MANAGER: [
    'overview:read',
    'notifications:read',
    'catalog:read',
    'inventory:read',
    'inventory:adjust',
    'orders:read',
  ],
  DELIVERY_MANAGER: [
    'overview:read',
    'notifications:read',
    'orders:read',
    'orders:delivery',
    'orders:returns',
    'payments:read',
    'payments:cod_collect',
  ],
};

export function roleHasPermission(
  role: AdminRole,
  permission: AdminPermission
): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function roleHasAnyPermission(
  role: AdminRole,
  permissions: AdminPermission[]
): boolean {
  if (permissions.length === 0) return true;
  return permissions.some((p) => roleHasPermission(role, p));
}

export interface AdminNavItem {
  id: string;
  label: string;
  requiredPermissions: AdminPermission[];
  phase: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
}

export interface AdminNavGroup {
  id: string;
  label: string;
  iconName: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: 'overview',
    label: 'OVERVIEW',
    iconName: 'LayoutDashboard',
    items: [
      { id: 'overview-dashboard', label: 'Dashboard', requiredPermissions: ['overview:read'], phase: 'A' },
      { id: 'overview-analytics', label: 'Analytics', requiredPermissions: ['analytics:sales'], phase: 'E' },
      { id: 'overview-notifications', label: 'Notifications', requiredPermissions: ['notifications:read'], phase: 'A' },
    ],
  },
  {
    id: 'catalogue',
    label: 'CATALOGUE',
    iconName: 'Package',
    items: [
      { id: 'catalogue-products', label: 'All Products', requiredPermissions: ['catalog:read'], phase: 'A' },
      { id: 'catalogue-add', label: 'Add New Product', requiredPermissions: ['catalog:write'], phase: 'A' },
      { id: 'catalogue-categories', label: 'Categories', requiredPermissions: ['catalog:read'], phase: 'A' },
      { id: 'catalogue-collections', label: 'Collections', requiredPermissions: ['catalog:read'], phase: 'A' },
      { id: 'catalogue-reviews', label: 'Product Reviews', requiredPermissions: ['reviews:moderate'], phase: 'A' },
    ],
  },
  {
    id: 'sales',
    label: 'SALES',
    iconName: 'ShoppingBag',
    items: [
      { id: 'sales-all', label: 'All Orders', requiredPermissions: ['orders:read'], phase: 'D' },
      { id: 'sales-pending', label: 'Pending Orders', requiredPermissions: ['orders:read'], phase: 'D' },
      { id: 'sales-processing', label: 'Processing', requiredPermissions: ['orders:fulfil'], phase: 'D' },
      { id: 'sales-shipped', label: 'Shipped', requiredPermissions: ['orders:delivery'], phase: 'D' },
      { id: 'sales-delivered', label: 'Delivered', requiredPermissions: ['orders:delivery'], phase: 'D' },
      { id: 'sales-cancelled', label: 'Cancelled', requiredPermissions: ['orders:read'], phase: 'D' },
      { id: 'sales-returns', label: 'Returns', requiredPermissions: ['orders:returns'], phase: 'D' },
    ],
  },
  {
    id: 'payments',
    label: 'PAYMENTS',
    iconName: 'CreditCard',
    items: [
      { id: 'payments-overview', label: 'Payment Overview', requiredPermissions: ['payments:read'], phase: 'A' },
      { id: 'payments-upi', label: 'UPI Payments', requiredPermissions: ['payments:read'], phase: 'A' },
      { id: 'payments-bank', label: 'Bank Transfers', requiredPermissions: ['payments:read'], phase: 'A' },
      { id: 'payments-verification', label: 'Payment Verification', requiredPermissions: ['payments:verify'], phase: 'A' },
      { id: 'payments-cod-advances', label: 'COD Advances', requiredPermissions: ['payments:read'], phase: 'A' },
      { id: 'payments-cod-collections', label: 'COD Collections', requiredPermissions: ['payments:cod_collect'], phase: 'A' },
      { id: 'payments-refunds', label: 'Refunds', requiredPermissions: ['payments:refund'], phase: 'A' },
      { id: 'payments-reconciliation', label: 'Reconciliation', requiredPermissions: ['payments:verify'], phase: 'D' },
    ],
  },
  {
    id: 'inventory',
    label: 'INVENTORY',
    iconName: 'Boxes',
    items: [
      { id: 'inventory-overview', label: 'Stock Overview', requiredPermissions: ['inventory:read'], phase: 'D' },
      { id: 'inventory-adjustments', label: 'Inventory Adjustments', requiredPermissions: ['inventory:adjust'], phase: 'D' },
      { id: 'inventory-low', label: 'Low Stock', requiredPermissions: ['inventory:read'], phase: 'D' },
      { id: 'inventory-out', label: 'Out of Stock', requiredPermissions: ['inventory:read'], phase: 'D' },
      { id: 'inventory-history', label: 'Stock History', requiredPermissions: ['inventory:read'], phase: 'D' },
    ],
  },
  {
    id: 'customers',
    label: 'CUSTOMERS',
    iconName: 'Users',
    items: [
      { id: 'customers-all', label: 'All Customers', requiredPermissions: ['customers:read'], phase: 'G' },
      { id: 'customers-profiles', label: 'Customer Profiles', requiredPermissions: ['customers:pii'], phase: 'G' },
      { id: 'customers-wishlist', label: 'Wishlist Analytics', requiredPermissions: ['analytics:behaviour'], phase: 'F' },
      { id: 'customers-activity', label: 'Customer Activity', requiredPermissions: ['analytics:behaviour'], phase: 'F' },
    ],
  },
  {
    id: 'marketing',
    label: 'MARKETING & INSIGHTS',
    iconName: 'TrendingUp',
    items: [
      { id: 'marketing-website', label: 'Website Analytics', requiredPermissions: ['analytics:behaviour'], phase: 'F' },
      { id: 'marketing-product-perf', label: 'Product Performance', requiredPermissions: ['analytics:sales'], phase: 'E' },
      { id: 'marketing-funnel', label: 'Conversion Funnel', requiredPermissions: ['analytics:behaviour'], phase: 'F' },
      { id: 'marketing-abandoned', label: 'Abandoned Carts', requiredPermissions: ['analytics:behaviour'], phase: 'F' },
      { id: 'marketing-traffic', label: 'Traffic Sources', requiredPermissions: ['marketing:read'], phase: 'F' },
      { id: 'marketing-campaigns', label: 'Campaign Performance', requiredPermissions: ['marketing:read'], phase: 'E' },
    ],
  },
  {
    id: 'store',
    label: 'STORE MANAGEMENT',
    iconName: 'Store',
    items: [
      { id: 'store-homepage', label: 'Homepage Management', requiredPermissions: ['store:cms'], phase: 'A' },
      { id: 'store-hero', label: 'Hero Banners', requiredPermissions: ['store:cms'], phase: 'A' },
      { id: 'store-trending', label: 'Trending Collections', requiredPermissions: ['store:cms'], phase: 'A' },
      { id: 'store-new-arrivals', label: 'New Arrivals', requiredPermissions: ['store:cms'], phase: 'A' },
      { id: 'store-nav', label: 'Navigation Categories', requiredPermissions: ['store:cms'], phase: 'A' },
      { id: 'store-content', label: 'Store Content', requiredPermissions: ['store:cms'], phase: 'A' },
      { id: 'store-shipping', label: 'Shipping Settings', requiredPermissions: ['store:settings'], phase: 'A' },
      { id: 'store-returns', label: 'Return Policies', requiredPermissions: ['store:settings'], phase: 'A' },
      { id: 'store-contact', label: 'Contact Information', requiredPermissions: ['store:settings'], phase: 'A' },
    ],
  },
  {
    id: 'system',
    label: 'SYSTEM',
    iconName: 'ShieldCheck',
    items: [
      { id: 'system-staff', label: 'Staff Management', requiredPermissions: ['staff:read'], phase: 'A' },
      { id: 'system-matrix', label: 'Role Access Matrix', requiredPermissions: ['overview:read'], phase: 'A' },
      { id: 'system-audit', label: 'Admin Activity Logs', requiredPermissions: ['audit:read'], phase: 'A' },
      { id: 'system-settings', label: 'Settings', requiredPermissions: ['security:manage'], phase: 'A' },
    ],
  },
];

export interface AccessMatrixRow {
  capability: string;
  permission: AdminPermission;
  ADMIN: 'full' | 'limited' | 'none';
  OPERATIONS: 'full' | 'limited' | 'none';
  SUPPORT: 'full' | 'limited' | 'none';
  INVENTORY_MANAGER: 'full' | 'limited' | 'none';
  DELIVERY_MANAGER: 'full' | 'limited' | 'none';
}

export const ACCESS_MATRIX_ROWS: AccessMatrixRow[] = [
  {
    capability: 'Executive Overview & Live KPIs',
    permission: 'overview:read',
    ADMIN: 'full',
    OPERATIONS: 'limited',
    SUPPORT: 'limited',
    INVENTORY_MANAGER: 'limited',
    DELIVERY_MANAGER: 'limited',
  },
  {
    capability: 'Product Catalogue & Categories View',
    permission: 'catalog:read',
    ADMIN: 'full',
    OPERATIONS: 'full',
    SUPPORT: 'full',
    INVENTORY_MANAGER: 'full',
    DELIVERY_MANAGER: 'none',
  },
  {
    capability: 'Add, Edit, Publish & Delete Products',
    permission: 'catalog:write',
    ADMIN: 'full',
    OPERATIONS: 'none',
    SUPPORT: 'none',
    INVENTORY_MANAGER: 'none',
    DELIVERY_MANAGER: 'none',
  },
  {
    capability: 'Order Queue & Customer Assistance View',
    permission: 'orders:read',
    ADMIN: 'full',
    OPERATIONS: 'full',
    SUPPORT: 'full',
    INVENTORY_MANAGER: 'limited',
    DELIVERY_MANAGER: 'limited',
  },
  {
    capability: 'Order Fulfilment (Pick, Pack, Process)',
    permission: 'orders:fulfil',
    ADMIN: 'full',
    OPERATIONS: 'full',
    SUPPORT: 'none',
    INVENTORY_MANAGER: 'none',
    DELIVERY_MANAGER: 'none',
  },
  {
    capability: 'Dispatch & Delivery Status Updates',
    permission: 'orders:delivery',
    ADMIN: 'full',
    OPERATIONS: 'full',
    SUPPORT: 'none',
    INVENTORY_MANAGER: 'none',
    DELIVERY_MANAGER: 'full',
  },
  {
    capability: 'UPI & Bank Payment Verification / Reject',
    permission: 'payments:verify',
    ADMIN: 'full',
    OPERATIONS: 'none',
    SUPPORT: 'none',
    INVENTORY_MANAGER: 'none',
    DELIVERY_MANAGER: 'none',
  },
  {
    capability: 'COD Balance Delivery Collection',
    permission: 'payments:cod_collect',
    ADMIN: 'full',
    OPERATIONS: 'full',
    SUPPORT: 'none',
    INVENTORY_MANAGER: 'none',
    DELIVERY_MANAGER: 'full',
  },
  {
    capability: 'Refund Approval & COD Policy Config',
    permission: 'payments:refund',
    ADMIN: 'full',
    OPERATIONS: 'none',
    SUPPORT: 'none',
    INVENTORY_MANAGER: 'none',
    DELIVERY_MANAGER: 'none',
  },
  {
    capability: 'Stock Overview & Adjustments',
    permission: 'inventory:adjust',
    ADMIN: 'full',
    OPERATIONS: 'none',
    SUPPORT: 'none',
    INVENTORY_MANAGER: 'full',
    DELIVERY_MANAGER: 'none',
  },
  {
    capability: 'Customer PII & Address Oversight',
    permission: 'customers:pii',
    ADMIN: 'full',
    OPERATIONS: 'none',
    SUPPORT: 'limited',
    INVENTORY_MANAGER: 'none',
    DELIVERY_MANAGER: 'limited',
  },
  {
    capability: 'Sales Analytics & Behaviour Funnels',
    permission: 'analytics:sales',
    ADMIN: 'full',
    OPERATIONS: 'limited',
    SUPPORT: 'none',
    INVENTORY_MANAGER: 'none',
    DELIVERY_MANAGER: 'none',
  },
  {
    capability: 'Homepage CMS & Store Settings',
    permission: 'store:cms',
    ADMIN: 'full',
    OPERATIONS: 'none',
    SUPPORT: 'none',
    INVENTORY_MANAGER: 'none',
    DELIVERY_MANAGER: 'none',
  },
  {
    capability: 'Staff Accounts, Role Assignment & Security',
    permission: 'staff:manage',
    ADMIN: 'full',
    OPERATIONS: 'none',
    SUPPORT: 'none',
    INVENTORY_MANAGER: 'none',
    DELIVERY_MANAGER: 'none',
  },
  {
    capability: 'Immutable Admin & Security Audit Logs',
    permission: 'audit:read',
    ADMIN: 'full',
    OPERATIONS: 'none',
    SUPPORT: 'none',
    INVENTORY_MANAGER: 'none',
    DELIVERY_MANAGER: 'none',
  },
];
