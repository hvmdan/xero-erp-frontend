import {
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
  Tags,
  Truck,
  User,
  UserCog,
  Users,
  Wallet,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  permission?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navigation: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Partners',
    items: [
      { label: 'Customers', path: '/customers', icon: Building2, permission: 'customers:read' },
      { label: 'Suppliers', path: '/suppliers', icon: Truck, permission: 'suppliers:read' },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { label: 'Products', path: '/products', icon: Package, permission: 'products:read' },
      { label: 'Categories', path: '/categories', icon: Tags, permission: 'categories:read' },
      { label: 'Units of Measure', path: '/units', icon: Ruler, permission: 'units:read' },
    ],
  },
  {
    label: 'Inventory',
    items: [
      { label: 'Warehouses', path: '/warehouses', icon: Warehouse, permission: 'warehouses:read' },
      { label: 'Stock', path: '/stock', icon: Boxes, permission: 'inventory:read' },
    ],
  },
  {
    label: 'Sales',
    items: [
      { label: 'Sales Orders', path: '/sales-orders', icon: ShoppingCart, permission: 'sales-orders:read' },
      { label: 'Deliveries', path: '/deliveries', icon: PackageCheck, permission: 'deliveries:read' },
      { label: 'Invoices', path: '/sales-invoices', icon: FileText, permission: 'invoices:read' },
      { label: 'Payments', path: '/customer-payments', icon: CreditCard, permission: 'payments:read' },
    ],
  },
  {
    label: 'Purchasing',
    items: [
      { label: 'Purchase Orders', path: '/purchase-orders', icon: ClipboardList, permission: 'purchase-orders:read' },
      { label: 'Goods Receipts', path: '/goods-receipts', icon: ClipboardCheck, permission: 'goods-receipts:read' },
      { label: 'Bills', path: '/purchase-invoices', icon: ReceiptText, permission: 'purchase-invoices:read' },
      { label: 'Payments', path: '/supplier-payments', icon: Banknote, permission: 'supplier-payments:read' },
    ],
  },
  {
    label: 'Finance',
    items: [
      { label: 'Chart of Accounts', path: '/accounts', icon: BookOpen, permission: 'accounts:read' },
      { label: 'Journals', path: '/journals', icon: NotebookPen, permission: 'journals:read' },
      { label: 'Expenses', path: '/expenses', icon: Receipt, permission: 'expenses:read' },
    ],
  },
  {
    label: 'Manufacturing',
    items: [
      { label: 'Bills of Materials', path: '/boms', icon: ListTree, permission: 'boms:read' },
      { label: 'Work Orders', path: '/work-orders', icon: Factory, permission: 'work-orders:read' },
    ],
  },
  {
    label: 'Human Resources',
    items: [
      { label: 'Employees', path: '/employees', icon: Users, permission: 'employees:read' },
      { label: 'Attendance', path: '/attendance', icon: CalendarCheck, permission: 'attendance:read' },
      { label: 'Leave', path: '/leave', icon: CalendarDays, permission: 'leave:read' },
      { label: 'Payroll', path: '/payroll', icon: Wallet, permission: 'payroll:read' },
    ],
  },
  {
    label: 'Insights',
    items: [{ label: 'Reports', path: '/reports', icon: FileBarChart, permission: 'reports:read' }],
  },
  {
    label: 'Administration',
    items: [
      { label: 'Departments', path: '/departments', icon: Network, permission: 'departments:read' },
      { label: 'Roles & Permissions', path: '/roles', icon: ShieldCheck, permission: 'roles:read' },
      { label: 'Users', path: '/users', icon: UserCog, permission: 'users:read' },
      { label: 'Audit Logs', path: '/audit-logs', icon: ScrollText, permission: 'audit:read' },
    ],
  },
  {
    label: 'Account',
    items: [{ label: 'Profile', path: '/profile', icon: User }],
  },
];

export const allNavItems: NavItem[] = navigation.flatMap((group) => group.items);
