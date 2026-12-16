import {
  Archive,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Package,
  RotateCcw,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import {
  getCategoryLabel,
  useMarketplaceCategoriesStore,
} from '@/stores/marketplace-categories.store.ts';
import type { MarketplaceProduct } from '@/types/index.ts';

interface InventoryArchivedDrawerProps {
  archivedProducts: MarketplaceProduct[];
  showArchived: boolean;
  onToggleArchived: () => void;
  emptySlotsCount: number;
  slotAllowance: number;
  submitting: boolean;
  onRenew: (product: MarketplaceProduct) => void;
}

export default function InventoryArchivedDrawer({
  archivedProducts,
  showArchived,
  onToggleArchived,
  emptySlotsCount,
  slotAllowance,
  submitting,
  onRenew,
}: InventoryArchivedDrawerProps) {
  const categories = useMarketplaceCategoriesStore((s) => s.categories);
  if (archivedProducts.length === 0) return null;

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
      <button
        type="button"
        onClick={onToggleArchived}
        className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Archive className="w-4 h-4 text-gray-400" />
          <span className="text-sm font-semibold text-gray-800">
            Archived Products ({archivedProducts.length})
          </span>
          <span className="text-xs text-gray-400">
            - Inactive items previously removed from active slots
          </span>
        </div>
        {showArchived ? (
          <ChevronUp className="w-4 h-4 text-gray-400" />
        ) : (
          <ChevronDown className="w-4 h-4 text-gray-400" />
        )}
      </button>

      {showArchived && (
        <div className="border-t border-gray-100 divide-y divide-gray-100">
          {archivedProducts.map((archived) => {
            const isSold = Boolean(archived.soldAt);
            const isExpired =
              archived.expiresAt &&
              new Date(archived.expiresAt) <= new Date() &&
              !isSold;
            const canRenew = isExpired && emptySlotsCount > 0;

            return (
              <div
                key={archived.id}
                className="px-5 py-3 flex items-center justify-between text-sm hover:bg-gray-50"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {archived.images && archived.images[0] ? (
                      <img
                        src={archived.images[0]}
                        alt={archived.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{archived.name}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <span>{archived.categoryMeta?.label || getCategoryLabel(archived.category, categories)}</span>
                      <span>•</span>
                      <span>₦{Number(archived.price).toLocaleString()}</span>
                      {archived.soldAt && (
                        <>
                          <span>•</span>
                          <span>Sold on {new Date(archived.soldAt).toLocaleDateString()}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isSold ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3 h-3" /> Sold
                    </span>
                  ) : isExpired ? (
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-800">
                        <Clock className="w-3 h-3" /> Expired
                      </span>
                      <Button
                        subscriptionExempt
                        size="sm"
                        variant="outline"
                        disabled={!canRenew || submitting}
                        onClick={() => onRenew(archived)}
                        className="text-xs border-purple-200 text-purple-700 hover:bg-purple-50 disabled:opacity-50"
                        title={
                          emptySlotsCount === 0
                            ? `All ${slotAllowance} active slots are in use. Free up a slot or unlock capacity to renew.`
                            : 'Renew this listing for 90 days'
                        }
                      >
                        <RotateCcw className="w-3.5 h-3.5 mr-1" /> Renew (90d)
                      </Button>
                    </div>
                  ) : (
                    <span className="inline-block px-2 py-0.5 text-[10px] font-medium rounded bg-gray-100 text-gray-600">
                      Archived
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
