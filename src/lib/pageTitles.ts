const isSimulatorEnabled = import.meta.env.VITE_ENABLE_TRANSFER_SIMULATOR === 'true';

export const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
 '/business-health': 'Business Health',
  '/sales': 'Sales',
  '/sales/unverified': 'Unverified Transactions',
  ...(isSimulatorEnabled ? { '/test/transfer-simulator': 'Test Transfer Simulator' } : {}),
  '/expenses': 'Expenses',
  '/invoices': 'Invoices',
  '/debtors': 'Debtors',
  '/customers': 'Customers',
  '/inventory': 'Inventory & Marketplace',
  '/tax': 'Tax Reports',
  '/payments': 'Payments',
  '/account': 'Banking & Wallet',
  '/subscription': 'Subscription',
  '/disputes': 'Disputes & Support',
  '/settings': 'Settings',
  '/transactions': 'Transactions',
  '/settlement': 'Settlement',
  '/ai': 'AI Assistant',
  '/cac': 'Apply for CAC',
  '/cac/search': 'Register Business Name',
  '/cac/info': 'Company Information',
  '/cac/track': 'CAC Application Tracker',
};

const PREFIX_ROUTES = ['/invoices', '/debtors', '/sales', '/customers', '/cac'] as const;

export function resolvePageTitle(pathname: string): string {
  if (pageTitles[pathname]) {
    return pageTitles[pathname];
  }

  for (const prefix of PREFIX_ROUTES) {
    if (pathname.startsWith(prefix + '/') || pathname === prefix) {
      return pageTitles[prefix] || '';
    }
  }

  return '';
}
