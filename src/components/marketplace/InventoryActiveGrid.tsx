import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Clock,
  Edit2,
  ExternalLink,
  Eye,
  MessageSquare,
  Package,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react';
import LockedSlotCard from '@/components/marketplace/LockedSlotCard.tsx';
import Button from '@/components/ui/Button.tsx';
import { stripHtmlToText } from '@/lib/description.ts';
import {
  getCategoryLabel,
  useMarketplaceCategoriesStore,
} from '@/stores/marketplace-categories.store.ts';
import type { MarketplaceProduct } from '@/types/index.ts';

interface InventoryActiveGridProps {
  activeProducts: MarketplaceProduct[];
  activeCount: number;
  emptySlotsCount: number;
  slotAllowance: number;
  totalContacts: number;
  submitting: boolean;
  onUnlockSlot: () => void;
  onOpenCreate: () => void;
  onOpenEdit: (product: MarketplaceProduct) => void;
  onSubmitForReview: (product: MarketplaceProduct) => void;
  onMarkAsSold: (product: MarketplaceProduct) => void;
  onArchive: (product: MarketplaceProduct) => void;
}

export default function InventoryActiveGrid({
  activeProducts,
  activeCount,
  emptySlotsCount,
  slotAllowance,
  totalContacts,
  submitting,
  onUnlockSlot,
  onOpenCreate,
  onOpenEdit,
  onSubmitForReview,
  onMarkAsSold,
  onArchive,
}: InventoryActiveGridProps) {
  const categories = useMarketplaceCategoriesStore((s) => s.categories);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
          <span>Active Product Slots</span>
          <span className="text-xs font-normal text-gray-500">
            ({emptySlotsCount} slot{emptySlotsCount !== 1 ? 's' : ''} available)
          </span>
        </h2>

        {/* Quick unlock button when capacity is reached and inquiries exist */}
        {emptySlotsCount === 0 && totalContacts >= 1 && (
          <button
            type="button"
            onClick={onUnlockSlot}
            className="text-xs font-semibold text-purple-700 hover:text-purple-900 hover:underline flex items-center gap-1"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            <span>Unlock Slot #{slotAllowance + 1}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Active Product Cards */}
        {activeProducts.map((product) => (
          <div
            key={product.id}
            className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
          >
            <div>
              {/* Product Cover Thumbnail */}
              <div className="relative aspect-video w-full bg-gray-100 overflow-hidden border-b border-gray-100">
                {product.images && product.images.length > 0 ? (
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                    <Package className="w-10 h-10 mb-1" />
                    <span className="text-xs">No image provided</span>
                  </div>
                )}

                {/* Status Pill Badge */}
                <div className="absolute top-2.5 right-2.5">
                  {product.status === 'approved' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-600 text-white shadow-sm">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Live on Marketplace
                    </span>
                  )}
                  {product.status === 'pending_approval' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500 text-white shadow-sm">
                      <Clock className="w-3.5 h-3.5" />
                      Under Review
                    </span>
                  )}
                  {product.status === 'draft' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-600 text-white shadow-sm">
                      Draft
                    </span>
                  )}
                  {product.status === 'rejected' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-600 text-white shadow-sm">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Action Needed
                    </span>
                  )}
                </div>
              </div>

              {/* Card Info */}
              <div className="p-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                    {product.categoryMeta?.label || getCategoryLabel(product.category, categories)}
                  </span>
                  <span className="text-[11px] text-gray-400 uppercase">
                    {product.productType}
                  </span>
                </div>

                <h3 className="font-semibold text-gray-900 text-base line-clamp-1">
                  {product.name}
                </h3>

                <p className="text-xs text-gray-500 line-clamp-2">
                  {stripHtmlToText(product.description) || (
                    <span className="italic text-gray-400">No description added yet</span>
                  )}
                </p>

                {/* Pricing and Stock */}
                <div className="pt-1 flex items-baseline justify-between">
                  <div>
                    {Number(product.price) > 0 ? (
                      <span className="text-lg font-bold text-gray-900">
                        ₦{Number(product.price).toLocaleString()}
                      </span>
                    ) : (
                      <span className="text-sm font-medium text-amber-600">
                        Price not set
                      </span>
                    )}
                    {product.compareAtPrice && Number(product.price) > 0 && (
                      <span className="text-xs text-gray-400 line-through ml-2">
                        ₦{Number(product.compareAtPrice).toLocaleString()}
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-right text-gray-500">
                    {product.productType === 'physical' ? (
                      product.trackInventory ? (
                        <span
                          className={
                            (product.stockQuantity ?? 0) > 0
                              ? 'text-emerald-700 font-medium'
                              : 'text-red-600 font-medium'
                          }
                        >
                          {product.stockQuantity ?? 0} in stock
                        </span>
                      ) : (
                        'In stock'
                      )
                    ) : (
                      'Service'
                    )}
                  </div>
                </div>

                {/* Per-Listing Analytics: Views and Contacts (Renders "—" if not recorded, never "0" fallback) */}
                <div className="flex items-center gap-3 text-xs text-gray-500 bg-gray-50 rounded-lg px-2.5 py-1.5 border border-gray-100">
                  <div className="flex items-center gap-1.5" title="Total public listing views">
                    <Eye className="w-3.5 h-3.5 text-purple-600" />
                    <span>
                      <strong className="text-gray-900 font-semibold">
                        {product.viewCount !== undefined && product.viewCount !== null
                          ? product.viewCount.toLocaleString()
                          : '—'}
                      </strong>{' '}
                      views
                    </span>
                  </div>
                  <span className="text-gray-300">•</span>
                  <div className="flex items-center gap-1.5" title="Buyer inquiries (WhatsApp and Phone contacts)">
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      <strong className="text-gray-900 font-semibold">
                        {product.contactCount !== undefined && product.contactCount !== null
                          ? product.contactCount.toLocaleString()
                          : '—'}
                      </strong>{' '}
                      contacts
                    </span>
                  </div>
                </div>

                {/* Moderator Feedback if applicable */}
                {(product.status === 'rejected' || product.status === 'pending_approval') && product.rejectionReason && (
                  <div
                    className={`mt-2 p-2.5 rounded text-xs border ${
                      product.status === 'rejected'
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    <p className="font-semibold mb-0.5">Moderator Feedback:</p>
                    <p>{product.rejectionReason}</p>
                  </div>
                )}

                {/* Listing Strength Meter */}
                {product.listingScore && (
                  <div className="mt-2 pt-2 border-t border-gray-100">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-gray-600 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                        Listing Strength:
                        <span className="capitalize font-semibold text-gray-900">
                          {product.listingScore.label}
                        </span>
                      </span>
                      <span className="font-bold text-gray-900">
                        {product.listingScore.score}/100
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          product.listingScore.score >= 80
                            ? 'bg-emerald-500'
                            : product.listingScore.score >= 50
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, product.listingScore.score))}%` }}
                      />
                    </div>
                    {product.listingScore.tips &&
                      product.listingScore.tips.length > 0 &&
                      product.status !== 'approved' && (
                        <div className="mt-2 text-[11px] bg-purple-50/60 p-2 rounded border border-purple-100 text-purple-900">
                          <p className="font-medium mb-1">To boost visibility &amp; approval:</p>
                          <ul className="list-disc pl-3.5 space-y-0.5 text-purple-800">
                            {product.listingScore.tips.slice(0, 2).map((tip, idx) => (
                              <li key={idx}>{tip}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons Bar */}
            <div className="p-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <Button
                  size="sm"
                  variant="ghost"
                  subscriptionExempt
                  onClick={() => onOpenEdit(product)}
                  className="text-xs text-gray-700"
                >
                  <Edit2 className="w-3.5 h-3.5 mr-1" /> Edit
                </Button>

                {(product.status === 'draft' || product.status === 'rejected') && (
                  <Button
                    size="sm"
                    variant="outline"
                    subscriptionExempt
                    onClick={() => onSubmitForReview(product)}
                    disabled={submitting}
                    className="text-xs border-purple-200 text-purple-700 hover:bg-purple-50"
                  >
                    <Send className="w-3.5 h-3.5 mr-1" /> Submit
                  </Button>
                )}

                {product.status === 'approved' && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      subscriptionExempt
                      onClick={() => onMarkAsSold(product)}
                      disabled={submitting}
                      className="text-xs border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                      title="Mark this item as sold and free up a showcase slot"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Mark Sold
                    </Button>
                    <a
                      href={`/marketplace/products/${product.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-xs text-purple-700 hover:underline px-2 py-1 font-medium"
                    >
                      <ExternalLink className="w-3.5 h-3.5 mr-1" /> View Live
                    </a>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => onArchive(product)}
                className="p-1.5 text-gray-400 hover:text-red-600 rounded transition-colors"
                title="Archive Product"
              >
                <Archive className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {/* Empty Slot Placeholders */}
        {Array.from({ length: emptySlotsCount }).map((_, index) => (
          <button
            key={`empty-${index}`}
            type="button"
            onClick={onOpenCreate}
            className="border-2 border-dashed border-gray-300 rounded-xl p-8 flex flex-col items-center justify-center text-center hover:border-purple-500 hover:bg-purple-50/30 transition-all min-h-[300px] group"
          >
            <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <Plus className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-gray-800 text-base">
              + Add Product
            </h3>
            <p className="text-xs text-gray-400 mt-1 max-w-[200px]">
              Slot {activeCount + index + 1} of {slotAllowance} available. Click to create a featured listing.
            </p>
          </button>
        ))}

        {/* Locked Slot Card (Upsell for slotAllowance + 1) */}
        <LockedSlotCard
          slotNumber={slotAllowance + 1}
          totalContacts={totalContacts}
          onUnlock={onUnlockSlot}
        />
      </div>
    </div>
  );
}
