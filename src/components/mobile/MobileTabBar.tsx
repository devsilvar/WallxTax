import { NavLink, useLocation } from 'react-router-dom';
import {
  Bot,
  Calculator,
  FileText,
  Landmark,
  LayoutDashboard,
  LayoutGrid,
  LifeBuoy,
  Plus,
  Receipt,
  Settings,
  Wallet,
  Crown,
  type LucideIcon,
} from 'lucide-react';
import { hasPerm } from '@/components/auth/PermissionGate.tsx';
import { prefetchRoute } from '@/lib/routeChunks.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import type { Business } from '@/types/index.ts';

type TabDestination = {
  to: string;
  label: string;
  icon: LucideIcon;
};

type MobileTabBarProps = {
  moreOpen: boolean;
  onOpenMore: () => void;
  onOpenQuickActions: () => void;
};

function resolveFirstSlot(
  business: Business | null,
  userId?: string,
): TabDestination {
  if (hasPerm('dashboard.read', business, userId)) {
    return { to: '/dashboard', label: 'Home', icon: LayoutDashboard };
  }
  if (hasPerm('expenses.read', business, userId)) {
    return { to: '/expenses', label: 'Expenses', icon: Wallet };
  }
  return { to: '/settings', label: 'Settings', icon: Settings };
}

function resolveSecondSlot(
  business: Business | null,
  userId?: string,
): TabDestination {
  if (hasPerm('sales.read', business, userId)) {
    return { to: '/sales', label: 'Sales', icon: Receipt };
  }
  if (hasPerm('invoices.read', business, userId)) {
    return { to: '/invoices', label: 'Invoices', icon: FileText };
  }
  if (hasPerm('tax.read', business, userId)) {
    return { to: '/tax', label: 'Tax', icon: Calculator };
  }
  return { to: '/disputes', label: 'Support', icon: LifeBuoy };
}

function resolveFourthSlot(
  business: Business | null,
  userId?: string,
): TabDestination {
  if (hasPerm('ai.use', business, userId)) {
    return { to: '/ai', label: 'Ask AI', icon: Bot };
  }
  if (hasPerm('wallet.read', business, userId)) {
    return { to: '/account', label: 'Wallet', icon: Landmark };
  }
  if (hasPerm('tax.read', business, userId)) {
    return { to: '/tax', label: 'Tax', icon: Calculator };
  }
  return { to: '/subscription', label: 'Plans', icon: Crown };
}

function isRouteMatched(pathname: string, targetPath: string): boolean {
  return pathname === targetPath || pathname.startsWith(`${targetPath}/`);
}

export function MobileTabBar({
  moreOpen,
  onOpenMore,
  onOpenQuickActions,
}: MobileTabBarProps) {
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const activeBusiness = useBusinessStore((s) => s.activeBusiness);

  const slotOne = resolveFirstSlot(activeBusiness, user?.id);
  const slotTwo = resolveSecondSlot(activeBusiness, user?.id);
  const slotFour = resolveFourthSlot(activeBusiness, user?.id);

  const primaryPaths = [slotOne.to, slotTwo.to, slotFour.to];
  const isMoreRoute = !primaryPaths.some((p) =>
    isRouteMatched(location.pathname, p),
  );
  const isMoreActive = moreOpen || isMoreRoute;

  return (
    <nav
      aria-label='Mobile navigation'
      className='fixed inset-x-0 bottom-0 z-40 border-t border-gray-200/90 bg-white/95 backdrop-blur-md pb-safe lg:hidden'
    >
      <div className='mx-auto grid h-14 max-w-lg grid-cols-5 items-center px-1'>
        <TabLink item={slotOne} />
        <TabLink item={slotTwo} />

        {/* Center Quick Action button */}
        <div className='flex items-center justify-center'>
          <button
            type='button'
            onClick={onOpenQuickActions}
            aria-label='Quick actions'
            className='flex h-11 w-11 items-center justify-center rounded-full bg-primary-600 text-white shadow-md shadow-primary-500/30 transition-transform hover:bg-primary-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2'
          >
            <Plus className='h-5 w-5' strokeWidth={2.5} />
          </button>
        </div>

        <TabLink item={slotFour} />

        {/* More / Workspace sheet button */}
        <button
          type='button'
          onClick={onOpenMore}
          aria-label='More navigation'
          aria-expanded={moreOpen}
          className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
            isMoreActive
              ? 'text-primary-600'
              : 'text-gray-500 hover:text-gray-800 active:bg-gray-100'
          }`}
        >
          {isMoreActive && (
            <span
              aria-hidden='true'
              className='absolute top-0 h-0.5 w-6 rounded-full bg-primary-600'
            />
          )}
          <LayoutGrid
            className='h-5 w-5'
            strokeWidth={isMoreActive ? 2.2 : 1.8}
          />
          <span className='text-[11px] font-medium leading-none'>More</span>
        </button>
      </div>
    </nav>
  );
}

function TabLink({ item }: { item: TabDestination }) {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.to}
      onTouchStart={() => void prefetchRoute(item.to)}
      className={({ isActive }) =>
        `relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
          isActive
            ? 'text-primary-600'
            : 'text-gray-500 hover:text-gray-800 active:bg-gray-100'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              aria-hidden='true'
              className='absolute top-0 h-0.5 w-6 rounded-full bg-primary-600'
            />
          )}
          <Icon className='h-5 w-5' strokeWidth={isActive ? 2.2 : 1.8} />
          <span className='truncate text-[11px] font-medium leading-none'>
            {item.label}
          </span>
        </>
      )}
    </NavLink>
  );
}
