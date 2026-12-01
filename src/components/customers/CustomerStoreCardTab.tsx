import { Link } from 'react-router-dom';
import { CreditCard, History, SlidersHorizontal } from 'lucide-react';
import Card from '@/components/ui/Card.tsx';
import Button from '@/components/ui/Button.tsx';
import CustomerBonusControl from '@/components/voucher/CustomerBonusControl.tsx';
import { CrmDailyTotals } from '@/components/customers/CrmDailyTotals.tsx';
import { formatNaira, formatDate } from '@/lib/format';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import type { BusinessRole, Customer, CustomerCard } from '@/types/index.ts';

export interface CustomerStoreCardTabProps {
  businessId: string;
  businessName: string;
  businessDefaultBonusPct?: number;
  myRole?: BusinessRole | string;
  isManagerOrOwner: boolean;
  customer: Customer;
  card: CustomerCard | null;
  onTopUp: () => void;
  onAdjust: () => void;
  onHistory: () => void;
  onBonusSaved: () => void;
}

export default function CustomerStoreCardTab({
  businessId,
  businessName,
  businessDefaultBonusPct,
  myRole,
  isManagerOrOwner,
  customer,
  card,
  onTopUp,
  onAdjust,
  onHistory,
  onBonusSaved,
}: CustomerStoreCardTabProps) {
  useDisplayCurrency();

  return (
    <div className="space-y-6">
      {(myRole === 'manager' || myRole === 'owner') && businessId ? (
        <CrmDailyTotals businessId={businessId} />
      ) : null}

      {card && isManagerOrOwner && (
        <div className="flex items-center justify-end gap-2 flex-wrap pb-2 border-b border-gray-100">
          <Button
            variant="secondary"
            size="sm"
            onClick={onTopUp}
            className="text-xs py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
          >
            + Top Up Voucher
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onAdjust}
            className="text-xs py-1.5 px-3 text-purple-700 hover:text-purple-800 hover:bg-purple-50"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 mr-1.5 text-purple-600" />
            Adjust Balance
          </Button>
          <Button
            variant="secondary"
            size="sm"
            subscriptionExempt={true}
            onClick={onHistory}
            className="text-xs py-1.5 px-3 text-gray-700 hover:text-gray-900"
          >
            <History className="h-3.5 w-3.5 mr-1.5 text-gray-500" />
            View Full Voucher Statement
          </Button>
        </div>
      )}

      {card ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Virtual Card Preview */}
          <div className="rounded-2xl p-6 bg-gradient-to-tr from-gray-900 via-gray-800 to-primary-950 text-white shadow-xl relative overflow-hidden flex flex-col justify-between h-56">
            <div className="absolute top-0 right-0 -mt-8 -mr-8 w-40 h-40 bg-primary-500/20 rounded-full blur-2xl" />
            <div className="flex justify-between items-start z-10">
              <div>
                <p className="text-xs uppercase tracking-widest text-primary-300 font-semibold">
                  Store Card
                </p>
                <p className="text-sm font-bold mt-1 text-gray-200">{businessName}</p>
              </div>
              <CreditCard className="h-6 w-6 text-primary-400" />
            </div>
            <div className="z-10">
              <p className="text-xs text-gray-400 font-mono tracking-wider">Card Code</p>
              <p className="text-xl font-mono tracking-widest font-bold text-gray-100">
                {card.cardCode}
              </p>
            </div>
            <div className="flex justify-between items-end z-10 pt-2 border-t border-white/10">
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider">Customer</p>
                <p className="text-sm font-semibold">{customer.name}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-gray-400 uppercase tracking-wider">Balance</p>
                <p className="text-lg font-bold font-mono text-emerald-400">
                  {formatNaira(card.balance)}
                </p>
              </div>
            </div>
          </div>

          {/* Card Details & Actions */}
          <Card className="p-6 border border-gray-200/80 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-gray-900">Virtual Card Privileges</h3>
            <div className="space-y-2 text-sm text-gray-600">
              <div className="flex justify-between py-1.5 border-b border-gray-100">
                <span className="text-gray-500">Status</span>
                <span className="font-semibold text-emerald-700">
                  {card.isActive ? 'Active' : 'Frozen'}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-500">Personal Bonus Rate</span>
                {isManagerOrOwner ? (
                  <CustomerBonusControl
                    businessId={businessId}
                    customerId={customer.id}
                    businessDefaultPct={businessDefaultBonusPct ?? 0}
                    personalPct={customer.voucherBonusPct}
                    onSaved={onBonusSaved}
                  />
                ) : (
                  <span className="font-semibold text-gray-900">
                    {customer.voucherBonusPct !== null &&
                    customer.voucherBonusPct !== undefined
                      ? `${customer.voucherBonusPct}%`
                      : `Default (${businessDefaultBonusPct ?? 0}%)`}
                  </span>
                )}
              </div>
              <div className="flex justify-between py-1.5 border-b border-gray-100">
                <span className="text-gray-500">Card Issued</span>
                <span className="font-mono text-xs text-gray-700">
                  {formatDate(card.createdAt, '—')}
                </span>
              </div>
            </div>
            <div className="pt-2">
              <Link
                to="/customers"
                className="text-xs text-primary-600 hover:underline font-medium"
              >
                Manage voucher top-ups on Customers directory →
              </Link>
            </div>
          </Card>
        </div>
      ) : (
        <Card className="p-8 text-center border-dashed border-2 border-gray-200">
          <CreditCard className="mx-auto h-10 w-10 text-gray-300" />
          <h3 className="mt-3 text-base font-bold text-gray-900">No Virtual Store Card</h3>
          <p className="mt-1 text-sm text-gray-500 max-w-sm mx-auto">
            This client does not have a virtual store card assigned yet. Virtual cards allow
            cash-change crediting and loyalty top-ups.
          </p>
        </Card>
      )}
    </div>
  );
}
