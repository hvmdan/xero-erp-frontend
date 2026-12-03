import {
  ArrowDownUp,
  Banknote,
  BookOpen,
  Boxes,
  Building2,
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Factory,
  FileBarChart,
  FileText,
  KeyRound,
  Landmark,
  LayoutDashboard,
  ListTree,
  Network,
  NotebookPen,
  Package,
  PackageCheck,
  Receipt,
  ReceiptText,
  Ruler,
  ScrollText,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Tags,
  Truck,
  User,
  UserCog,
  Users,
  Wallet,
  Warehouse,
  Webhook,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  /** i18n key resolved at render time; `label` is the English fallback. */
  labelKey: string;
  path: string;
  icon: LucideIcon;
  permission?: string;
}

export interface NavGroup {
  label: string;
  labelKey: string;
  items: NavItem[];
}

export const navigation: NavGroup[] = [
  {
    label: 'Overview',
    labelKey: 'nav.groups.overview',
    items: [
      { label: 'Dashboard', labelKey: 'nav.items.dashboard', path: '/dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'Partners',
    labelKey: 'nav.groups.partners',
    items: [
      { label: 'Customers', labelKey: 'nav.items.customers', path: '/customers', icon: Building2, permission: 'customers:read' },
      { label: 'Suppliers', labelKey: 'nav.items.suppliers', path: '/suppliers', icon: Truck, permission: 'suppliers:read' },
    ],
  },
  {
    label: 'Catalog',
    labelKey: 'nav.groups.catalog',
    items: [
      { label: 'Products', labelKey: 'nav.items.products', path: '/products', icon: Package, permission: 'products:read' },
      { label: 'Categories', labelKey: 'nav.items.categories', path: '/categories', icon: Tags, permission: 'categories:read' },
      { label: 'Units of Measure', labelKey: 'nav.items.units', path: '/units', icon: Ruler, permission: 'units:read' },
    ],
  },
  {
    label: 'Inventory',
    labelKey: 'nav.groups.inventory',
    items: [
      { label: 'Warehouses', labelKey: 'nav.items.warehouses', path: '/warehouses', icon: Warehouse, permission: 'warehouses:read' },
      { label: 'Stock', labelKey: 'nav.items.stock', path: '/stock', icon: Boxes, permission: 'inventory:read' },
    ],
  },
  {
    label: 'Sales',
    labelKey: 'nav.groups.sales',
    items: [
      { label: 'Sales Orders', labelKey: 'nav.items.salesOrders', path: '/sales-orders', icon: ShoppingCart, permission: 'sales-orders:read' },
      { label: 'Deliveries', labelKey: 'nav.items.deliveries', path: '/deliveries', icon: PackageCheck, permission: 'deliveries:read' },
      { label: 'Invoices', labelKey: 'nav.items.invoices', path: '/sales-invoices', icon: FileText, permission: 'invoices:read' },
      { label: 'Payments', labelKey: 'nav.items.payments', path: '/customer-payments', icon: CreditCard, permission: 'payments:read' },
    ],
  },
  {
    label: 'Purchasing',
    labelKey: 'nav.groups.purchasing',
    items: [
      { label: 'Purchase Orders', labelKey: 'nav.items.purchaseOrders', path: '/purchase-orders', icon: ClipboardList, permission: 'purchase-orders:read' },
      { label: 'Goods Receipts', labelKey: 'nav.items.goodsReceipts', path: '/goods-receipts', icon: ClipboardCheck, permission: 'goods-receipts:read' },
      { label: 'Bills', labelKey: 'nav.items.bills', path: '/purchase-invoices', icon: ReceiptText, permission: 'purchase-invoices:read' },
      { label: 'Payments', labelKey: 'nav.items.supplierPayments', path: '/supplier-payments', icon: Banknote, permission: 'supplier-payments:read' },
    ],
  },
  {
    label: 'Finance',
    labelKey: 'nav.groups.finance',
    items: [
      { label: 'Chart of Accounts', labelKey: 'nav.items.accounts', path: '/accounts', icon: BookOpen, permission: 'accounts:read' },
      { label: 'Journals', labelKey: 'nav.items.journals', path: '/journals', icon: NotebookPen, permission: 'journals:read' },
      { label: 'Expenses', labelKey: 'nav.items.expenses', path: '/expenses', icon: Receipt, permission: 'expenses:read' },
    ],
  },
  {
    label: 'Manufacturing',
    labelKey: 'nav.groups.manufacturing',
    items: [
      { label: 'Bills of Materials', labelKey: 'nav.items.boms', path: '/boms', icon: ListTree, permission: 'boms:read' },
      { label: 'Work Orders', labelKey: 'nav.items.workOrders', path: '/work-orders', icon: Factory, permission: 'work-orders:read' },
    ],
  },
  {
    label: 'Human Resources',
    labelKey: 'nav.groups.hr',
    items: [
      { label: 'Employees', labelKey: 'nav.items.employees', path: '/employees', icon: Users, permission: 'employees:read' },
      { label: 'Attendance', labelKey: 'nav.items.attendance', path: '/attendance', icon: CalendarCheck, permission: 'attendance:read' },
      { label: 'Leave', labelKey: 'nav.items.leave', path: '/leave', icon: CalendarDays, permission: 'leave:read' },
      { label: 'Payroll', labelKey: 'nav.items.payroll', path: '/payroll', icon: Wallet, permission: 'payroll:read' },
    ],
  },
  {
    label: 'Intelligence',
    labelKey: 'nav.groups.intelligence',
    items: [
      { label: 'AI Copilot', labelKey: 'nav.items.aiCopilot', path: '/ai', icon: Sparkles, permission: 'ai:read' },
    ],
  },
  {
    label: 'Insights',
    labelKey: 'nav.groups.insights',
    items: [{ label: 'Reports', labelKey: 'nav.items.reports', path: '/reports', icon: FileBarChart, permission: 'reports:read' }],
  },
  {
    label: 'Administration',
    labelKey: 'nav.groups.administration',
    items: [
      { label: 'Companies', labelKey: 'nav.items.companies', path: '/companies', icon: Landmark, permission: 'companies:read' },
      { label: 'Currencies & FX', labelKey: 'nav.items.currencies', path: '/currencies', icon: Banknote, permission: 'currencies:read' },
      { label: 'Departments', labelKey: 'nav.items.departments', path: '/departments', icon: Network, permission: 'departments:read' },
      { label: 'Roles & Permissions', labelKey: 'nav.items.roles', path: '/roles', icon: ShieldCheck, permission: 'roles:read' },
      { label: 'Users', labelKey: 'nav.items.users', path: '/users', icon: UserCog, permission: 'users:read' },
      { label: 'Audit Logs', labelKey: 'nav.items.auditLogs', path: '/audit-logs', icon: ScrollText, permission: 'audit:read' },
    ],
  },
  {
    label: 'Developer',
    labelKey: 'nav.groups.developer',
    items: [
      { label: 'API Keys', labelKey: 'nav.items.apiKeys', path: '/api-keys', icon: KeyRound, permission: 'api-keys:read' },
      { label: 'Webhooks', labelKey: 'nav.items.webhooks', path: '/webhooks', icon: Webhook, permission: 'webhooks:read' },
      { label: 'Import / Export', labelKey: 'nav.items.importExport', path: '/data-transfer', icon: ArrowDownUp },
    ],
  },
  {
    label: 'Account',
    labelKey: 'nav.groups.account',
    items: [{ label: 'Profile', labelKey: 'nav.items.profile', path: '/profile', icon: User }],
  },
];

export const allNavItems: NavItem[] = navigation.flatMap((group) => group.items);
