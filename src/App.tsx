import { lazy, Suspense, type ComponentType } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { allNavItems } from '@/config/navigation';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { VerifyEmailPage } from '@/pages/VerifyEmailPage';
import { ForbiddenPage, NotFoundPage } from '@/pages/StatusPages';
import { useTheme } from '@/providers/ThemeProvider';

const page = <T,>(loader: () => Promise<T>, name: keyof T) =>
  lazy(() => loader().then((module) => ({ default: module[name] as ComponentType })));

const DashboardPage = page(() => import('@/pages/DashboardPage'), 'DashboardPage');
const CustomersPage = page(() => import('@/pages/partners/CustomersPage'), 'CustomersPage');
const SuppliersPage = page(() => import('@/pages/partners/SuppliersPage'), 'SuppliersPage');
const ProductsPage = page(() => import('@/pages/catalog/ProductsPage'), 'ProductsPage');
const CategoriesPage = page(() => import('@/pages/catalog/CategoriesPage'), 'CategoriesPage');
const UnitsPage = page(() => import('@/pages/catalog/UnitsPage'), 'UnitsPage');
const WarehousesPage = page(() => import('@/pages/inventory/WarehousesPage'), 'WarehousesPage');
const StockPage = page(() => import('@/pages/inventory/StockPage'), 'StockPage');
const SalesOrdersPage = page(() => import('@/pages/sales/SalesOrdersPage'), 'SalesOrdersPage');
const DeliveriesPage = page(() => import('@/pages/sales/DeliveriesPage'), 'DeliveriesPage');
const SalesInvoicesPage = page(() => import('@/pages/sales/SalesInvoicesPage'), 'SalesInvoicesPage');
const CustomerPaymentsPage = page(() => import('@/pages/sales/CustomerPaymentsPage'), 'CustomerPaymentsPage');
const PurchaseOrdersPage = page(() => import('@/pages/purchasing/PurchaseOrdersPage'), 'PurchaseOrdersPage');
const GoodsReceiptsPage = page(() => import('@/pages/purchasing/GoodsReceiptsPage'), 'GoodsReceiptsPage');
const PurchaseInvoicesPage = page(() => import('@/pages/purchasing/PurchaseInvoicesPage'), 'PurchaseInvoicesPage');
const SupplierPaymentsPage = page(() => import('@/pages/purchasing/SupplierPaymentsPage'), 'SupplierPaymentsPage');
const AccountsPage = page(() => import('@/pages/finance/AccountsPage'), 'AccountsPage');
const JournalsPage = page(() => import('@/pages/finance/JournalsPage'), 'JournalsPage');
const ExpensesPage = page(() => import('@/pages/finance/ExpensesPage'), 'ExpensesPage');
const BomsPage = page(() => import('@/pages/manufacturing/BomsPage'), 'BomsPage');
const WorkOrdersPage = page(() => import('@/pages/manufacturing/WorkOrdersPage'), 'WorkOrdersPage');
const EmployeesPage = page(() => import('@/pages/hr/EmployeesPage'), 'EmployeesPage');
const AttendancePage = page(() => import('@/pages/hr/AttendancePage'), 'AttendancePage');
const LeavePage = page(() => import('@/pages/hr/LeavePage'), 'LeavePage');
const PayrollPage = page(() => import('@/pages/hr/PayrollPage'), 'PayrollPage');
const ReportsPage = page(() => import('@/pages/reports/ReportsPage'), 'ReportsPage');
const AiCopilotPage = page(() => import('@/pages/ai/AiCopilotPage'), 'AiCopilotPage');
const DepartmentsPage = page(() => import('@/pages/admin/DepartmentsPage'), 'DepartmentsPage');
const RolesPage = page(() => import('@/pages/admin/RolesPage'), 'RolesPage');
const UsersPage = page(() => import('@/pages/admin/UsersPage'), 'UsersPage');
const AuditLogsPage = page(() => import('@/pages/admin/AuditLogsPage'), 'AuditLogsPage');
const ApiKeysPage = page(() => import('@/pages/admin/ApiKeysPage'), 'ApiKeysPage');
const WebhooksPage = page(() => import('@/pages/admin/WebhooksPage'), 'WebhooksPage');
const DataTransferPage = page(() => import('@/pages/admin/DataTransferPage'), 'DataTransferPage');
const CompaniesPage = page(() => import('@/pages/admin/CompaniesPage'), 'CompaniesPage');
const CurrenciesPage = page(() => import('@/pages/admin/CurrenciesPage'), 'CurrenciesPage');
const ProfilePage = page(() => import('@/pages/ProfilePage'), 'ProfilePage');

function renderModule(path: string) {
  switch (path) {
    case '/dashboard':
      return <DashboardPage />;
    case '/customers':
      return <CustomersPage />;
    case '/suppliers':
      return <SuppliersPage />;
    case '/products':
      return <ProductsPage />;
    case '/categories':
      return <CategoriesPage />;
    case '/units':
      return <UnitsPage />;
    case '/warehouses':
      return <WarehousesPage />;
    case '/stock':
      return <StockPage />;
    case '/sales-orders':
      return <SalesOrdersPage />;
    case '/deliveries':
      return <DeliveriesPage />;
    case '/sales-invoices':
      return <SalesInvoicesPage />;
    case '/customer-payments':
      return <CustomerPaymentsPage />;
    case '/purchase-orders':
      return <PurchaseOrdersPage />;
    case '/goods-receipts':
      return <GoodsReceiptsPage />;
    case '/purchase-invoices':
      return <PurchaseInvoicesPage />;
    case '/supplier-payments':
      return <SupplierPaymentsPage />;
    case '/accounts':
      return <AccountsPage />;
    case '/journals':
      return <JournalsPage />;
    case '/expenses':
      return <ExpensesPage />;
    case '/boms':
      return <BomsPage />;
    case '/work-orders':
      return <WorkOrdersPage />;
    case '/employees':
      return <EmployeesPage />;
    case '/attendance':
      return <AttendancePage />;
    case '/leave':
      return <LeavePage />;
    case '/payroll':
      return <PayrollPage />;
    case '/reports':
      return <ReportsPage />;
    case '/ai':
      return <AiCopilotPage />;
    case '/departments':
      return <DepartmentsPage />;
    case '/roles':
      return <RolesPage />;
    case '/users':
      return <UsersPage />;
    case '/audit-logs':
      return <AuditLogsPage />;
    case '/api-keys':
      return <ApiKeysPage />;
    case '/webhooks':
      return <WebhooksPage />;
    case '/data-transfer':
      return <DataTransferPage />;
    case '/companies':
      return <CompaniesPage />;
    case '/currencies':
      return <CurrenciesPage />;
    case '/profile':
      return <ProfilePage />;
    default:
      return null;
  }
}

export default function App() {
  const { theme } = useTheme();

  return (
    <TooltipProvider delayDuration={300}>
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
            Loading module…
          </div>
        }
      >
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forbidden" element={<ForbiddenPage />} />

          <Route
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            {allNavItems.map((item) => (
              <Route
                key={item.path}
                path={item.path}
                element={<ProtectedRoute permission={item.permission}>{renderModule(item.path)}</ProtectedRoute>}
              />
            ))}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
      <Toaster position="top-right" theme={theme} richColors closeButton />
    </TooltipProvider>
  );
}
