import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bot,
  Calculator,
  ChevronRight,
  FileText,
  Receipt,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { BottomSheet } from '@/components/mobile/BottomSheet.tsx';
import { hasPerm } from '@/components/auth/PermissionGate.tsx';
import { useSubscriptionWriteGate } from '@/hooks/useSubscriptionWriteGate';
import { prefetchRoute } from '@/lib/routeChunks.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import type { PermissionKey } from '@/types/index.ts';

type QuickActionItem = {
  id: string;
  title: string;
  subtitle: string;
  to: string;
  icon: LucideIcon;
  iconClass: string;
  permission: PermissionKey;
  requiresBusiness: boolean;
  writeGated: boolean;
};

type QuickActionSheetProps = {
  isOpen: boolean;
  onClose: () => void;
};

const QUICK_ACTIONS: QuickActionItem[] = [
  {
    id: 'record-sale',
    title: 'Record Sale',
    subtitle: 'Log cash, transfer, or credit revenue',
    to: '/sales?new=true',
    icon: Receipt,
    iconClass: 'bg-primary-50 text-primary-600 border-primary-100',
    permission: 'sales.create',
    requiresBusiness: true,
    writeGated: true,
  },
  {
    id: 'log-expense',
    title: 'Log Expense',
    subtitle: 'Track allowable business spending',
    to: '/expenses?new=true',
    icon: Wallet,
    iconClass: 'bg-amber-50 text-amber-600 border-amber-100',
    permission: 'expenses.create',
    requiresBusiness: true,
    writeGated: true,
  },
  {
    id: 'create-invoice',
    title: 'Create Invoice',
    subtitle: 'Send an e-invoice or payment request',
    to: '/invoices/new',
    icon: FileText,
    iconClass: 'bg-blue-50 text-blue-600 border-blue-100',
    permission: 'invoices.create',
    requiresBusiness: true,
    writeGated: true,
  },
  {
    id: 'calculate-tax',
    title: 'Calculate Tax',
    subtitle: 'Review VAT and monthly tax liabilities',
    to: '/tax',
    icon: Calculator,
    iconClass: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    permission: 'tax.calculate',
    requiresBusiness: true,
    writeGated: false,
  },
  {
    id: 'ask-ai',
    title: 'Ask Virtual CFO',
    subtitle: 'Analyze cashflow, margins, or compliance',
    to: '/ai',
    icon: Bot,
    iconClass: 'bg-violet-50 text-violet-600 border-violet-100',
    permission: 'ai.use',
    requiresBusiness: false,
    writeGated: false,
  },
];

export function QuickActionSheet({ isOpen, onClose }: QuickActionSheetProps) {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const activeBusiness = useBusinessStore((s) => s.activeBusiness);
  const { writesBlocked, blockIfNeeded } = useSubscriptionWriteGate();

  const availableActions = QUICK_ACTIONS.filter((action) =>
    hasPerm(action.permission, activeBusiness, user?.id),
  );

  const handleActionSelect = (action: QuickActionItem) => {
    if (action.requiresBusiness && !activeBusiness) {
      toast.error('Select or create a business workspace first.');
      onClose();
      return;
    }

    if (action.writeGated && blockIfNeeded()) {
      onClose();
      return;
    }

    onClose();
    navigate(action.to);
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title='Quick Actions'
      subtitle={activeBusiness?.businessName || 'Shortcuts for daily operations'}
    >
      <div className='space-y-3'>
        {writesBlocked && (
          <div className='flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900'>
            <AlertCircle className='mt-0.5 h-4 w-4 shrink-0 text-amber-600' />
            <div className='min-w-0 flex-1'>
              <p className='font-semibold'>Subscription plan expired</p>
              <p className='mt-0.5 text-amber-800'>
                New sales, expenses, and invoices are paused until you renew.
              </p>
            </div>
          </div>
        )}

        {!activeBusiness && (
          <div className='rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs text-gray-600'>
            Select or create a business in the Menu tab to record transactions.
          </div>
        )}

        {availableActions.length === 0 ? (
          <div className='rounded-2xl border border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-600'>
            No quick actions are available for your current workspace role.
          </div>
        ) : (
          <div className='space-y-2'>
            {availableActions.map((action) => {
              const Icon = action.icon;
              const basePath = action.to.split('?')[0];
              return (
                <button
                  key={action.id}
                  type='button'
                  onClick={() => handleActionSelect(action)}
                  onTouchStart={() => void prefetchRoute(basePath)}
                  className='flex min-h-[56px] w-full items-center gap-3.5 rounded-2xl border border-gray-200/90 bg-white px-3.5 py-3 text-left transition-all hover:border-primary-200 hover:bg-primary-50/25 active:scale-[0.99]'
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${action.iconClass}`}
                  >
                    <Icon className='h-5 w-5' />
                  </span>
                  <span className='min-w-0 flex-1'>
                    <span className='block text-sm font-semibold text-gray-900'>
                      {action.title}
                    </span>
                    <span className='block truncate text-xs text-gray-500'>
                      {action.subtitle}
                    </span>
                  </span>
                  <ChevronRight className='h-4 w-4 shrink-0 text-gray-400' />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
