/**
 * LookTop Unified Dashboard & Multi-Role Switching Specification Types
 * Source: LookTop Document v1.2 — Unified Dashboard, Multi-Role Switching & Access Specification
 */

export type StaffRole = 'SUPPORT' | 'OPERATIONS' | 'ADMIN';

export interface StaffPermission {
  resource:
    | 'orders'
    | 'products'
    | 'inventory'
    | 'fulfillment'
    | 'tickets'
    | 'customers'
    | 'reports'
    | 'marketing'
    | 'team'
    | 'settings'
    | 'audit';
  action: 'read' | 'create' | 'update' | 'delete' | 'approve' | 'export';
  scope?: 'assigned' | 'warehouse' | 'all';
}

export interface StaffProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  assignedRoles: StaffRole[];
  activeRole: StaffRole;
  mfaEnabled: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface NavItem {
  id: string;
  title: string;
  href: string;
  iconName: string;
  badge?: string;
  requiredRole?: StaffRole[];
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

/**
 * Shared Dashboard Sidebar Navigation Structure per Active Role
 * Source: Document v1.2 Section 5
 */
export const ROLE_NAVIGATION: Record<StaffRole, NavGroup[]> = {
  SUPPORT: [
    {
      title: 'Overview',
      items: [
        { id: 'support-overview', title: 'Support Overview', href: '/dashboard/support', iconName: 'LayoutDashboard' },
      ],
    },
    {
      title: 'Support Desk',
      items: [
        { id: 'tickets', title: 'Tickets & Conversations', href: '/dashboard/support/tickets', iconName: 'MessageSquare', badge: '5 Open' },
        { id: 'escalations', title: 'Escalations', href: '/dashboard/support/escalations', iconName: 'AlertTriangle' },
        { id: 'templates', title: 'Response Templates', href: '/dashboard/support/templates', iconName: 'FileText' },
      ],
    },
    {
      title: 'Customer Service',
      items: [
        { id: 'customer-lookup', title: 'Customer Lookup', href: '/dashboard/support/customers', iconName: 'Users' },
        { id: 'order-lookup', title: 'Order Lookup', href: '/dashboard/support/orders', iconName: 'ShoppingBag' },
        { id: 'returns-intake', title: 'Returns Intake', href: '/dashboard/support/returns', iconName: 'RotateCcw' },
      ],
    },
    {
      title: 'Reports',
      items: [
        { id: 'support-reports', title: 'Support Workload', href: '/dashboard/support/reports', iconName: 'BarChart2' },
      ],
    },
  ],

  OPERATIONS: [
    {
      title: 'Overview',
      items: [
        { id: 'ops-overview', title: 'Operations Overview', href: '/dashboard/operations', iconName: 'LayoutDashboard' },
      ],
    },
    {
      title: 'Fulfilment Queue',
      items: [
        { id: 'order-processing', title: 'Orders Queue', href: '/dashboard/operations/orders', iconName: 'ShoppingBag', badge: '12 Due' },
        { id: 'pick-pack', title: 'Picking & Packing', href: '/dashboard/operations/pick-pack', iconName: 'PackageCheck' },
        { id: 'shipments', title: 'Shipments & Tracking', href: '/dashboard/operations/shipments', iconName: 'Truck' },
        { id: 'ndr-rto', title: 'NDR & RTO Handling', href: '/dashboard/operations/ndr-rto', iconName: 'AlertCircle', badge: '3 Actions' },
      ],
    },
    {
      title: 'Inventory Control',
      items: [
        { id: 'inventory-stock', title: 'Inventory Levels', href: '/dashboard/operations/inventory', iconName: 'Boxes' },
        { id: 'stock-adjustments', title: 'Stock Adjustments', href: '/dashboard/operations/adjustments', iconName: 'Sliders' },
        { id: 'returns-inspection', title: 'Returns Inspection', href: '/dashboard/operations/returns', iconName: 'RotateCcw' },
        { id: 'goods-receipt', title: 'Goods Receipt & POs', href: '/dashboard/operations/goods-receipt', iconName: 'ClipboardList' },
      ],
    },
    {
      title: 'Reports',
      items: [
        { id: 'ops-reports', title: 'Operations Reports', href: '/dashboard/operations/reports', iconName: 'BarChart2' },
      ],
    },
  ],

  ADMIN: [
    {
      title: 'Executive',
      items: [
        { id: 'business-overview', title: 'Business Overview', href: '/dashboard/admin', iconName: 'TrendingUp' },
      ],
    },
    {
      title: 'Catalog & Merchandising',
      items: [
        { id: 'catalog-products', title: 'Products & Variants', href: '/dashboard/admin/products', iconName: 'Tag' },
        { id: 'media-library', title: 'Media & Image Library', href: '/dashboard/admin/media', iconName: 'Image' },
        { id: 'pricing-discounts', title: 'Pricing & Discounts', href: '/dashboard/admin/pricing', iconName: 'Percent' },
        { id: 'marketing-campaigns', title: 'Banners & Campaigns', href: '/dashboard/admin/marketing', iconName: 'Megaphone' },
      ],
    },
    {
      title: 'Commerce & Orders',
      items: [
        { id: 'admin-orders', title: 'All Orders & Payments', href: '/dashboard/admin/orders', iconName: 'CreditCard' },
        { id: 'inventory-purchasing', title: 'Inventory & Purchasing', href: '/dashboard/admin/inventory', iconName: 'Warehouse' },
        { id: 'customers-admin', title: 'Customers & Privacy', href: '/dashboard/admin/customers', iconName: 'Users' },
        { id: 'support-oversight', title: 'Support Oversight', href: '/dashboard/admin/support-oversight', iconName: 'Headphones' },
      ],
    },
    {
      title: 'Management & Control',
      items: [
        { id: 'reports-analytics', title: 'Reports & Analytics', href: '/dashboard/admin/reports', iconName: 'PieChart' },
        { id: 'team-access', title: 'Team & Role Access', href: '/dashboard/admin/team', iconName: 'ShieldAlert' },
        { id: 'settings-integrations', title: 'Settings & Integrations', href: '/dashboard/admin/settings', iconName: 'Settings' },
        { id: 'audit-security', title: 'Audit Logs & Security', href: '/dashboard/admin/audit', iconName: 'Lock' },
      ],
    },
  ],
};

export const ROLE_DETAILS: Record<
  StaffRole,
  { label: string; description: string; badgeColor: string; defaultHome: string }
> = {
  SUPPORT: {
    label: 'Support',
    description: 'Customer inquiries, order status lookup, ticket resolution and returns intake.',
    badgeColor: '#0288D1',
    defaultHome: '/dashboard/support',
  },
  OPERATIONS: {
    label: 'Operations',
    description: 'Picking, packing, stock movements, shipments, tracking, and NDR/RTO management.',
    badgeColor: '#ED6C02',
    defaultHome: '/dashboard/operations',
  },
  ADMIN: {
    label: 'Admin',
    description: 'Full business management, catalog, pricing, media, team roles, and system settings.',
    badgeColor: '#171717',
    defaultHome: '/dashboard/admin',
  },
};
