import type { BusinessRole, PermissionKey } from '@/types/index.ts';

export interface RoleMetadata {
  label: string;
  color: string;
  bg: string;
  border: string;
  desc: string;
  capabilities: string[];
}

export const ROLE_INFO: Record<Exclude<BusinessRole, 'owner'>, RoleMetadata> = {
  manager: {
    label: 'Manager',
    color: 'text-blue-700',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    desc: 'Full operational access. Can manage sales, expenses, invoices, tax calculations, and team members.',
    capabilities: [
      'Record sales & manage invoices',
      'Record & categorize expenses',
      'Calculate NRS tax liability',
      'Invite & manage staff and accountants',
    ],
  },
  sales_staff: {
    label: 'Sales Staff',
    color: 'text-emerald-700',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    desc: 'Counter sales & invoicing. Only sees their own recorded sales and counter bank transfers.',
    capabilities: [
      'Record new cash & counter sales',
      'Create and issue invoices',
      'Confirm customer bank transfer payments',
      'Row-scoped: cannot see company-wide expenses',
    ],
  },
  accountant: {
    label: 'Accountant',
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    desc: 'Bookkeeping & tax calculations. Manages expenses, reconciles debtors, and downloads tax statements.',
    capabilities: [
      'Log allowable business expenses',
      'Reconcile invoices and debtor payments',
      'Calculate monthly NRS tax reports',
      'Download audit-ready statements and slips',
    ],
  },
  viewer: {
    label: 'Viewer',
    color: 'text-gray-700',
    bg: 'bg-gray-50',
    border: 'border-gray-200',
    desc: 'Read-only access for external auditors, investors, or silent partners.',
    capabilities: [
      'View sales & expense analytics',
      'View debtor summaries and history',
      'Download statements and tax slips',
      'Cannot record, edit, or delete any transactions',
    ],
  },
};

export const OVERRIDABLE_PERMS: Array<{
  key: PermissionKey;
  label: string;
  category: string;
}> = [
  { key: 'sales.read', label: 'View sales transactions', category: 'Sales' },
  { key: 'sales.create', label: 'Create sales', category: 'Sales' },
  { key: 'sales.update', label: 'Edit sales', category: 'Sales' },
  { key: 'sales.delete', label: 'Delete sales', category: 'Sales' },
  { key: 'sales.import', label: 'Bulk import sales', category: 'Sales' },
  { key: 'expenses.read', label: 'View business expenses', category: 'Expenses' },
  { key: 'expenses.create', label: 'Log expenses', category: 'Expenses' },
  { key: 'expenses.update', label: 'Edit expenses', category: 'Expenses' },
  { key: 'expenses.delete', label: 'Delete expenses', category: 'Expenses' },
  { key: 'invoices.read', label: 'View customer invoices', category: 'Invoices' },
  { key: 'invoices.create', label: 'Create invoices', category: 'Invoices' },
  { key: 'invoices.send', label: 'Send invoices', category: 'Invoices' },
  { key: 'invoices.mark_paid', label: 'Mark invoices paid', category: 'Invoices' },
  { key: 'debtors.read', label: 'View debtors & credits', category: 'Debtors' },
  { key: 'debtors.manage', label: 'Manage debtors & credit', category: 'Debtors' },
  { key: 'tax.read', label: 'View tax reports & analytics', category: 'Tax' },
  { key: 'tax.calculate', label: 'Calculate taxes', category: 'Tax' },
  { key: 'tax.finalize', label: 'Finalize tax reports', category: 'Tax' },
  { key: 'payments.read', label: 'View payment history', category: 'Payments' },
  { key: 'wallet.read', label: 'View wallet balance & history', category: 'Wallet' },
  { key: 'dashboard.read', label: 'View dashboard overview', category: 'Overview' },
  { key: 'settings.read', label: 'View business settings', category: 'Settings' },
  { key: 'team.manage', label: 'Manage team members & invitations', category: 'Team' },
  { key: 'statements.download', label: 'Download tax slips & statements', category: 'Reports' },
  { key: 'reminders.read', label: 'View compliance reminders', category: 'Reminders' },
  { key: 'ai.use', label: 'Use AI tax advisor', category: 'AI' },
];

export const WRITE_IMPLIES_READ_CLIENT: Record<string, string[]> = {
  'sales.read': ['sales.create', 'sales.update', 'sales.delete', 'sales.import'],
  'expenses.read': ['expenses.create', 'expenses.update', 'expenses.delete'],
  'invoices.read': ['invoices.create', 'invoices.send', 'invoices.mark_paid'],
  'debtors.read': ['debtors.manage'],
  'tax.read': ['tax.calculate', 'tax.finalize'],
};

export function isPermImplied(permMap: Record<string, boolean>, key: string): boolean {
  const writers = WRITE_IMPLIES_READ_CLIENT[key];
  return Boolean(writers && writers.some((w) => permMap[w] === true));
}

export function updatePermWithImplications(
  permMap: Record<string, boolean>,
  key: string,
  checked: boolean,
): Record<string, boolean> {
  const next = { ...permMap, [key]: checked };
  for (const [readKey, writeKeys] of Object.entries(WRITE_IMPLIES_READ_CLIENT)) {
    if (writeKeys.includes(key) && checked) {
      next[readKey] = true;
    }
  }
  return next;
}
