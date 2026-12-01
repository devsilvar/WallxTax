export interface RoleInfo {
  label: string;
  desc: string;
  color: string;
  bg: string;
  border: string;
}

export const ROLE_LABELS: Record<string, RoleInfo> = {
  manager: {
    label: 'Manager',
    desc: 'Full operational access to record transactions, manage invoices, view tax reports, and invite team members.',
    color: 'text-blue-700',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
  },
  sales_staff: {
    label: 'Sales Staff',
    desc: 'Record counter sales, issue invoices to customers, and verify counter bank transfers.',
    color: 'text-emerald-700',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
  },
  accountant: {
    label: 'Accountant',
    desc: 'Log deductible business expenses, reconcile invoices and debtor payments, and calculate tax reports.',
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
  },
  viewer: {
    label: 'Viewer',
    desc: 'Read-only access to view business performance, statements, tax reports, and transaction history.',
    color: 'text-gray-700',
    bg: 'bg-gray-50',
    border: 'border-gray-200',
  },
};

export function getRoleInfo(role?: string | null): RoleInfo {
  return ROLE_LABELS[role || 'viewer'] || ROLE_LABELS.viewer;
}
