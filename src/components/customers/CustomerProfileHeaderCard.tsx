import {
  Mail,
  Phone,
  MapPin,
  FileText,
  Copy,
  Check,
  Coins,
} from 'lucide-react';
import Card from '@/components/ui/Card.tsx';
import CustomerBonusControl from '@/components/voucher/CustomerBonusControl.tsx';
import { formatDate } from '@/lib/format';
import { getInitials } from '@/lib/initials';
import type { Customer, CustomerKpis } from '@/types/index.ts';

export interface CustomerProfileHeaderCardProps {
  customer: Customer;
  kpis: CustomerKpis | null;
  businessId?: string;
  businessDefaultBonusPct?: number;
  isManagerOrOwner: boolean;
  copiedField: string | null;
  onCopyField: (text: string, field: string) => void;
  onBonusSaved: () => void;
}

export default function CustomerProfileHeaderCard({
  customer,
  kpis,
  businessId,
  businessDefaultBonusPct,
  isManagerOrOwner,
  copiedField,
  onCopyField,
  onBonusSaved,
}: CustomerProfileHeaderCardProps) {
  return (
    <Card className="overflow-hidden border-0 shadow-lg shadow-gray-100/50">
      <div className="relative bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 px-6 py-8">
        {/* Decorative gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mt-20 -mr-20" />

        <div className="relative flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="h-20 w-20 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white text-2xl font-bold shadow-xl flex-shrink-0">
              {getInitials(customer.name, 'CU')}
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {customer.name}
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm ${
                    customer.isActive
                      ? 'bg-emerald-500/20 text-emerald-100 border border-emerald-400/30'
                      : 'bg-gray-500/20 text-gray-100 border border-gray-400/30'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      customer.isActive ? 'bg-emerald-300' : 'bg-gray-300'
                    }`}
                  />
                  {customer.isActive ? 'Active' : 'Archived'}
                </span>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <p className="text-xs text-primary-100">
                  Member since {formatDate(customer.createdAt, '—')}
                </p>
                {kpis?.firstSeenAt && (
                  <>
                    <span className="text-primary-300">•</span>
                    <p className="text-xs text-primary-100">
                      First purchase {formatDate(kpis.firstSeenAt, '—')}
                    </p>
                  </>
                )}
              </div>

              {(isManagerOrOwner && businessId) ||
              (customer.voucherBonusPct !== null &&
                customer.voucherBonusPct !== undefined) ? (
                <div className="pt-1">
                  {isManagerOrOwner && businessId ? (
                    <CustomerBonusControl
                      businessId={businessId}
                      customerId={customer.id}
                      businessDefaultPct={businessDefaultBonusPct ?? 0}
                      personalPct={customer.voucherBonusPct}
                      onSaved={onBonusSaved}
                    />
                  ) : (
                    customer.voucherBonusPct !== null &&
                    customer.voucherBonusPct !== undefined && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-purple-500/20 text-purple-100 border border-purple-400/30 backdrop-blur-sm">
                        <Coins className="h-3 w-3" />
                        {customer.voucherBonusPct}% Bonus Rate
                      </span>
                    )
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Contact Info Section */}
      <div className="bg-white p-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
          Contact Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {customer.phone ? (
            <button
              onClick={() => onCopyField(customer.phone!, 'phone')}
              className="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 transition-all text-left group border border-transparent hover:border-gray-200"
            >
              <div className="flex items-center gap-3 truncate">
                <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                  <Phone className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 mb-0.5">Phone</p>
                  <p className="truncate font-medium text-sm font-mono">
                    {customer.phone}
                  </p>
                </div>
              </div>
              {copiedField === 'phone' ? (
                <Check className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              ) : (
                <Copy className="h-4 w-4 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
              )}
            </button>
          ) : (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 text-gray-400 border border-gray-100">
              <div className="p-2 rounded-lg bg-gray-100">
                <Phone className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Phone</p>
                <p className="text-sm italic">Not provided</p>
              </div>
            </div>
          )}

          {customer.email ? (
            <button
              onClick={() => onCopyField(customer.email!, 'email')}
              className="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 transition-all text-left group border border-transparent hover:border-gray-200"
            >
              <div className="flex items-center gap-3 truncate">
                <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
                  <Mail className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 mb-0.5">Email</p>
                  <p className="truncate font-medium text-sm">
                    {customer.email}
                  </p>
                </div>
              </div>
              {copiedField === 'email' ? (
                <Check className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              ) : (
                <Copy className="h-4 w-4 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
              )}
            </button>
          ) : (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 text-gray-400 border border-gray-100">
              <div className="p-2 rounded-lg bg-gray-100">
                <Mail className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Email</p>
                <p className="text-sm italic">Not provided</p>
              </div>
            </div>
          )}

          {customer.address || customer.city || customer.state ? (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100">
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                <MapPin className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-500 mb-0.5">Location</p>
                <p className="truncate font-medium text-sm">
                  {[customer.address, customer.city, customer.state]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 text-gray-400 border border-gray-100">
              <div className="p-2 rounded-lg bg-gray-100">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Location</p>
                <p className="text-sm italic">Not provided</p>
              </div>
            </div>
          )}

          {customer.taxId ? (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100">
              <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
                <FileText className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-500 mb-0.5">Tax ID (TIN)</p>
                <p className="truncate font-medium text-sm font-mono">
                  {customer.taxId}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 text-gray-400 border border-gray-100">
              <div className="p-2 rounded-lg bg-gray-100">
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Tax ID (TIN)</p>
                <p className="text-sm italic">Not provided</p>
              </div>
            </div>
          )}
        </div>

        {customer.notes && (
          <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200/60">
            <div className="flex items-start gap-2">
              <div className="p-1.5 rounded-lg bg-amber-100">
                <FileText className="h-3.5 w-3.5 text-amber-700" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-amber-900 mb-1">
                  Notes
                </p>
                <p className="text-xs text-amber-800 leading-relaxed">
                  {customer.notes}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
