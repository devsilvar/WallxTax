import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Plus,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { BottomSheet } from '@/components/mobile/BottomSheet.tsx';
import { hasPerm } from '@/components/auth/PermissionGate.tsx';
import CreateBusinessModal from '@/components/CreateBusinessModal.tsx';
import {
  buildNavSections,
  getRoleBadge,
} from '@/components/layout/navConfig.ts';
import { prefetchRoute } from '@/lib/routeChunks.ts';
import { getPlanLimits } from '@/config/subscription';
import { useSubscriptionStatus } from '@/hooks/useSubscriptionStatus';
import { useSubscriptionWriteGate } from '@/hooks/useSubscriptionWriteGate';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';

type MoreNavSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  onOpenPalette: () => void;
};

function getTierBadgeClass(tier: string): string {
  if (tier === 'free') return 'bg-gray-100 text-gray-600';
  if (tier === 'scale') return 'bg-purple-100 text-purple-700';
  if (tier === 'business') return 'bg-blue-100 text-blue-700';
  return 'bg-emerald-100 text-emerald-700';
}

export function MoreNavSheet({
  isOpen,
  onClose,
  onOpenPalette,
}: MoreNavSheetProps) {
  const { t } = useTranslation('nav');
  const location = useLocation();
  const navigate = useNavigate();

  const user = useAuthStore((s) => s.user);
  const activeBusiness = useBusinessStore((s) => s.activeBusiness);
  const businesses = useBusinessStore((s) => s.businesses);
  const setActiveBusiness = useBusinessStore((s) => s.setActiveBusiness);
  const subStatus = useSubscriptionStatus();
  const { blockIfNeeded } = useSubscriptionWriteGate();

  const [showSwitcher, setShowSwitcher] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const planLimits = getPlanLimits(subStatus.tier);
  const isBusinessOverLimit =
    planLimits.maxBusinesses !== -1 &&
    businesses.length >= planLimits.maxBusinesses;

  const isOwnerAccount =
    businesses.length > 0
      ? businesses.some((b) => b.myRole === 'owner' || b.userId === user?.id)
      : user?.isOwnerAccount !== false;

  const filteredSections = buildNavSections(t)
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) =>
          !item.permission || hasPerm(item.permission, activeBusiness, user?.id),
      ),
    }))
    .filter((section) => section.items.length > 0);

  const handleNavigate = (to: string) => {
    onClose();
    navigate(to);
  };

  const handleOpenCreateBusiness = () => {
    if (isBusinessOverLimit) {
      toast.error(
        `At plan cap of ${planLimits.maxBusinesses} businesses — upgrade or remove a business.`,
      );
      return;
    }
    if (blockIfNeeded()) return;
    setShowSwitcher(false);
    onClose();
    setShowCreateModal(true);
  };

  return (
    <>
      <BottomSheet
        isOpen={isOpen}
        onClose={onClose}
        title={t('navigation', { defaultValue: 'Workspace & Menu' })}
        subtitle={
          activeBusiness?.businessName ||
          t('business.no_business_assigned', {
            defaultValue: 'All pages and settings',
          })
        }
        maxHeightClass='max-h-[86dvh]'
      >
        <div className='space-y-5'>
          {/* Business Workspace Switcher */}
          <div>
            {activeBusiness ? (
              <div className='rounded-2xl border border-gray-200 bg-gray-50/70 p-2'>
                <button
                  type='button'
                  onClick={() => setShowSwitcher((v) => !v)}
                  aria-expanded={showSwitcher}
                  className='flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white'
                >
                  <div className='flex min-w-0 items-center gap-2.5'>
                    <div className='flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-primary-500 to-primary-700 text-xs font-bold text-white shadow-sm'>
                      {activeBusiness.logoUrl ? (
                        <img
                          src={activeBusiness.logoUrl}
                          alt={activeBusiness.businessName}
                          className='h-full w-full object-cover'
                        />
                      ) : (
                        activeBusiness.businessName.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className='min-w-0'>
                      <p className='truncate text-sm font-semibold text-gray-900'>
                        {activeBusiness.businessName}
                      </p>
                      <div className='mt-0.5 flex items-center gap-1.5'>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${getRoleBadge(activeBusiness.myRole).badgeClass}`}
                        >
                          {getRoleBadge(activeBusiness.myRole).label}
                        </span>
                        <span className='text-[11px] text-gray-500'>
                          {t('business.active_workspace')}
                        </span>
                      </div>
                    </div>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${showSwitcher ? 'rotate-180' : ''}`}
                  />
                </button>

                {showSwitcher && (
                  <div className='mt-1.5 space-y-1 border-t border-gray-200/80 pt-1.5'>
                    {businesses.map((biz) => {
                      const isCurrent = biz.id === activeBusiness.id;
                      const roleMeta = getRoleBadge(biz.myRole);
                      return (
                        <button
                          key={biz.id}
                          type='button'
                          onClick={() => {
                            setActiveBusiness(biz);
                            setShowSwitcher(false);
                          }}
                          className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-sm transition-colors ${
                            isCurrent
                              ? 'bg-primary-50 font-semibold text-primary-700'
                              : 'text-gray-700 hover:bg-white'
                          }`}
                        >
                          <div className='flex min-w-0 items-center gap-2'>
                            <span className='truncate'>{biz.businessName}</span>
                            <span
                              className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${roleMeta.badgeClass}`}
                            >
                              {roleMeta.label}
                            </span>
                          </div>
                          {isCurrent && (
                            <Check className='h-4 w-4 shrink-0 text-primary-600' />
                          )}
                        </button>
                      );
                    })}

                    {isOwnerAccount && (
                      <button
                        type='button'
                        onClick={handleOpenCreateBusiness}
                        disabled={isBusinessOverLimit}
                        className={`flex min-h-[44px] w-full items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors ${
                          isBusinessOverLimit
                            ? 'cursor-not-allowed text-gray-400 opacity-60'
                            : 'text-primary-600 hover:bg-primary-50'
                        }`}
                      >
                        <Plus className='h-4 w-4' />
                        <span>
                          {t('actions.new_business', {
                            defaultValue: 'New Business / Branch',
                          })}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : isOwnerAccount ? (
              <button
                type='button'
                onClick={handleOpenCreateBusiness}
                className='flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-primary-300 bg-primary-50/40 px-4 py-3 text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-50'
              >
                <Plus className='h-4 w-4' />
                <span>{t('actions.create_business')}</span>
              </button>
            ) : (
              <div className='rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-center text-xs font-medium text-gray-500'>
                {t('business.no_business_assigned', {
                  defaultValue: 'No business assigned',
                })}
              </div>
            )}
          </div>

          {/* Command Search shortcut */}
          <button
            type='button'
            onClick={() => {
              onClose();
              onOpenPalette();
            }}
            className='flex min-h-[46px] w-full items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:border-gray-300 hover:bg-white'
          >
            <span className='flex items-center gap-2.5'>
              <Search className='h-4 w-4 text-gray-400' />
              <span>Search pages &amp; actions…</span>
            </span>
            <ChevronRight className='h-4 w-4 text-gray-400' />
          </button>

          {/* Grouped navigation links */}
          {filteredSections.map((section) => (
            <div key={section.label}>
              <p className='mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400'>
                {section.label}
              </p>
              <div className='divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200/80 bg-white'>
                {section.items.map(({ to, label, icon: Icon }) => {
                  const isActive =
                    location.pathname === to ||
                    location.pathname.startsWith(`${to}/`);
                  const tierLabel =
                    subStatus.tier === 'scale' ? 'Scale-Up' : subStatus.tier;

                  return (
                    <button
                      key={to}
                      type='button'
                      onClick={() => handleNavigate(to)}
                      onTouchStart={() => void prefetchRoute(to)}
                      className={`flex min-h-[48px] w-full items-center gap-3 px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-primary-50/70 text-primary-700'
                          : 'text-gray-700 hover:bg-gray-50 active:bg-gray-100'
                      }`}
                    >
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 ${
                          isActive ? 'text-primary-600' : 'text-gray-500'
                        }`}
                      />
                      <span className='min-w-0 flex-1 truncate'>{label}</span>
                      {to === '/subscription' && (
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${getTierBadgeClass(subStatus.tier)}`}
                        >
                          {tierLabel}
                        </span>
                      )}
                      <ChevronRight className='h-4 w-4 shrink-0 text-gray-300' />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* External API link */}
          <a
            href='https://externalwallx.vercel.app/'
            target='_blank'
            rel='noopener noreferrer'
            onClick={onClose}
            className='flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:border-primary-200 hover:bg-primary-50/40 hover:text-primary-700'
          >
            <span className='flex items-center gap-2.5'>
              <ExternalLink className='h-[18px] w-[18px] shrink-0' />
              <span>WallX API Docs</span>
            </span>
            <ChevronRight className='h-4 w-4 shrink-0 text-gray-400' />
          </a>
        </div>
      </BottomSheet>

      {isOwnerAccount && (
        <CreateBusinessModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
        />
      )}
    </>
  );
}
