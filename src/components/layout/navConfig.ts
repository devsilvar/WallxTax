import {
  LayoutDashboard,
  Receipt,
  Wallet,
  FileText,
  Calculator,
  Landmark,
  Settings,
  Bot,
  BookOpen,
  Crown,
  Users,
  Package,
  LifeBuoy,
  FileCheck2,
  HeartPulse,
  type LucideIcon,
} from 'lucide-react';
import type { TFunction } from 'i18next';
import type { PermissionKey } from '@/types/index.ts';

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  permission?: PermissionKey;
};

export type NavSection = {
  label: string;
  items: NavItem[];
};

export type RoleBadgeMeta = {
  label: string;
  badgeClass: string;
};

export function getRoleBadge(role?: string): RoleBadgeMeta {
  if (!role || role === 'owner') {
    return {
      label: 'Owner',
      badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    };
  }
  if (role === 'manager') {
    return {
      label: 'Manager',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    };
  }
  if (role === 'sales_staff') {
    return {
      label: 'Sales Staff',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  if (role === 'accountant') {
    return {
      label: 'Accountant',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    };
  }
  return {
    label: 'Viewer',
    badgeClass: 'bg-gray-50 text-gray-700 border-gray-200',
  };
}

export function buildNavSections(t: TFunction<'nav'>): NavSection[] {
  return [
    {
      label: t('sections.operate'),
      items: [
        {
          to: '/dashboard',
          label: t('Dashboard'),
          icon: LayoutDashboard,
          permission: 'dashboard.read',
        },
        {
          to: '/business-health',
          label: t('Business Health', { defaultValue: 'Business Health' }),
          icon: HeartPulse,
        },
        {
          to: '/sales',
          label: t('Sales'),
          icon: Receipt,
          permission: 'sales.read',
        },
        {
          to: '/expenses',
          label: t('Expenses'),
          icon: Wallet,
          permission: 'expenses.read',
        },
        {
          to: '/invoices',
          label: t('Invoices'),
          icon: FileText,
          permission: 'invoices.read',
        },
        {
          to: '/debtors',
          label: t('Debtors', { defaultValue: 'Debtors' }),
          icon: BookOpen,
          permission: 'debtors.read',
        },
        {
          to: '/customers',
          label: t('customers', { defaultValue: 'Customer CRM' }),
          icon: Users,
          permission: 'customers.read',
        },
        {
          to: '/inventory',
          label: t('Inventory & Marketplace', {
            defaultValue: 'Inventory & Marketplace',
          }),
          icon: Package,
        },
        {
          to: '/ai',
          label: t('Ai Assistant'),
          icon: Bot,
          permission: 'ai.use',
        },
      ],
    },
    {
      label: t('sections.money'),
      items: [
        {
          to: '/tax',
          label: t('Tax Reports'),
          icon: Calculator,
          permission: 'tax.read',
        },
        {
          to: '/transactions',
          label: t('Transaction History'),
          icon: FileText,
          permission: 'wallet.read',
        },
        {
          to: '/settlement',
          label: t('settlement', { defaultValue: 'Settlement' }),
          icon: Landmark,
          permission: 'wallet.read',
        },
        {
          to: '/account',
          label: t('bank_account', { defaultValue: 'Banking & Wallet' }),
          icon: Landmark,
          permission: 'wallet.read',
        },
      ],
    },
    {
      label: t('sections.account'),
      items: [
        {
          to: '/cac',
          label: t('incorporate_your_business', { defaultValue: 'Incorporate Your Business' }),
          icon: FileCheck2,
        },
        {
          to: '/subscription',
          label: t('subscription', { defaultValue: 'Subscription' }),
          icon: Crown,
        },
        {
          to: '/disputes',
          label: t('Complaints', { defaultValue: 'Complaints' }),
          icon: LifeBuoy,
        },
        {
          to: '/settings',
          label: t('Settings'),
          icon: Settings,
        },
      ],
    },
  ];
}
