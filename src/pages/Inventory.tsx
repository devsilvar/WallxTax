import { useEffect, useState } from 'react';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useMarketplaceStore } from '@/stores/marketplace.store.ts';
import { useMarketplaceCategoriesStore } from '@/stores/marketplace-categories.store.ts';
import ProductModal from '@/components/marketplace/ProductModal.tsx';
import PurchaseSlotModal from '@/components/marketplace/PurchaseSlotModal.tsx';
import ListingOptimizationPanel from '@/components/marketplace/ListingOptimizationPanel.tsx';
import MarketplaceAnalyticsPanel from '@/components/marketplace/MarketplaceAnalyticsPanel.tsx';
import InventoryActiveGrid from '@/components/marketplace/InventoryActiveGrid.tsx';
import InventoryArchivedDrawer from '@/components/marketplace/InventoryArchivedDrawer.tsx';
import ReviewsPanel from '@/components/marketplace/ReviewsPanel.tsx';
import Button from '@/components/ui/Button.tsx';
import Modal from '@/components/ui/Modal.tsx';
import PageLoader from '@/components/ui/PageLoader.tsx';
import {
  Package,
  AlertCircle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import type { MarketplaceProduct, CreateProductPayload } from '@/types/index.ts';

export default function Inventory() {
  const activeBusiness = useBusinessStore((s) => s.activeBusiness);
  const {
    products,
    loading,
    error,
    submitting,
    fetchProducts,
    createProduct,
    updateProduct,
    submitForApproval,
    archiveProduct,
    markAsSold,
    renewProduct,
    analytics,
    analyticsLoading,
    analyticsError,
    fetchAnalytics,
  } = useMarketplaceStore();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<MarketplaceProduct | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionWarning, setActionWarning] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    type: 'mark_sold' | 'archive';
    product: MarketplaceProduct;
  } | null>(null);
  const [analyticsDays, setAnalyticsDays] = useState<number>(30);

  const fetchCategories = useMarketplaceCategoriesStore((s) => s.fetchCategories);

  useEffect(() => {
    if (activeBusiness?.id) {
      fetchProducts(activeBusiness.id);
      fetchAnalytics(activeBusiness.id, analyticsDays);
    }
  }, [activeBusiness?.id, analyticsDays, fetchProducts, fetchAnalytics]);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  // Dynamic slot allowance from activeBusiness (defaults to 3 free slots)
  const slotAllowance = activeBusiness?.marketplaceSlotAllowance ?? 3;

  // Active products are any listings that are NOT archived (draft, pending_approval, approved, rejected)
  const activeProducts = products.filter((p) => p.status !== 'archived');
  const archivedProducts = products.filter((p) => p.status === 'archived');
  const activeCount = activeProducts.length;
  const emptySlotsCount = Math.max(0, slotAllowance - activeCount);

  // Evidence calculation: total recorded buyer inquiries across the business
  const totalContacts = products.reduce((acc, p) => acc + (p.contactCount ?? 0), 0);

  const handleOpenCreate = () => {
    setEditingProduct(null);
    setIsModalOpen(true);
    setActionSuccess(null);
    setActionWarning(null);
  };

  const handleOpenEdit = (product: MarketplaceProduct) => {
    setEditingProduct(product);
    setIsModalOpen(true);
    setActionSuccess(null);
    setActionWarning(null);
  };

  const handleSaveProduct = async (payload: CreateProductPayload, submitImmediately: boolean) => {
    if (!activeBusiness?.id) return;

    if (editingProduct) {
      const updated = await updateProduct(
        activeBusiness.id,
        editingProduct.id,
        payload,
        editingProduct.version,
      );
      // Refresh the snapshot the modal hydrates from. Without this,
      // `editingProduct` still holds the pre-save object, so reopening
      // the modal re-renders the old description until something else
      // replaces the snapshot. Also picks up the bumped version, so a
      // second save can't trip a 409 on a stale expectedVersion.
      setEditingProduct(updated);
      if (updated.status === 'pending_approval') {
        setActionSuccess(`"${updated.name}" updated and sent back for review. You'll be notified once approved.`);
      } else if (submitImmediately) {
        if (updated.listingScore && updated.listingScore.score < 50) {
          setActionWarning(
            `"${updated.name}" updated, but listing strength is ${updated.listingScore.score}/100. Minimum 50 required for approval.`
          );
          return;
        }
        await submitForApproval(activeBusiness.id, updated.id, updated.version);
        setActionSuccess(`"${updated.name}" updated and submitted for approval!`);
      } else {
        setActionSuccess(`"${updated.name}" updated successfully.`);
      }
    } else {
      const created = await createProduct(activeBusiness.id, payload);
      setEditingProduct(created);
      try {
        window.sessionStorage.removeItem(`marketplace:product-draft:${activeBusiness.id}`);
      } catch {
        // Ignore storage errors
      }
      if (submitImmediately) {
        if (created.listingScore && created.listingScore.score < 50) {
          setActionWarning(
            `"${created.name}" was saved as draft, but listing strength is ${created.listingScore.score}/100 (minimum 50 required to submit). Edit it to add photos, description, or specs.`
          );
          return;
        }
        await submitForApproval(activeBusiness.id, created.id, created.version);
        setActionSuccess(`"${created.name}" created and submitted for review!`);
      } else {
        setActionSuccess(`"${created.name}" saved as draft.`);
      }
    }
  };

  const handleSubmitForReview = async (product: MarketplaceProduct) => {
    if (!activeBusiness?.id) return;
    setActionSuccess(null);
    setActionWarning(null);
    if (product.listingScore && product.listingScore.score < 50) {
      setActionWarning(
        `Listing strength is currently ${product.listingScore.score}/100. WallX requires a minimum score of 50 to submit for approval. Please edit the listing to add photos, detailed description, or attributes.`
      );
      return;
    }
    try {
      await submitForApproval(activeBusiness.id, product.id, product.version);
      setActionSuccess(`"${product.name}" submitted for moderation review.`);
    } catch {
      // Error handled in store
    }
  };

  const handleMarkAsSold = (product: MarketplaceProduct) => {
    if (!activeBusiness?.id) return;
    setActionSuccess(null);
    setActionWarning(null);
    setPendingConfirm({ type: 'mark_sold', product });
  };

  const handleRenew = async (product: MarketplaceProduct) => {
    if (!activeBusiness?.id) return;
    setActionSuccess(null);
    setActionWarning(null);
    if (emptySlotsCount <= 0) {
      setActionWarning(
        `You have reached your showcase capacity of ${slotAllowance} active products. Archive or mark another product as sold before renewing this listing, or unlock an additional slot.`
      );
      return;
    }

    try {
      await renewProduct(activeBusiness.id, product.id, product.version);
      setActionSuccess(
        `"${product.name}" renewed for another 90 days and restored to your active showcase!`
      );
    } catch {
      // Error handled in store
    }
  };

  const handleArchive = (product: MarketplaceProduct) => {
    if (!activeBusiness?.id) return;
    setActionSuccess(null);
    setActionWarning(null);
    setPendingConfirm({ type: 'archive', product });
  };

  const handleConfirmPendingAction = async () => {
    if (!activeBusiness?.id || !pendingConfirm) return;
    const { type, product } = pendingConfirm;
    try {
      if (type === 'mark_sold') {
        await markAsSold(activeBusiness.id, product.id, product.version);
        setActionSuccess(`"${product.name}" marked as sold! An active slot has been freed.`);
      } else {
        await archiveProduct(activeBusiness.id, product.id, product.version);
        setActionSuccess(`"${product.name}" archived. An inventory slot has been freed!`);
      }
      setPendingConfirm(null);
    } catch {
      // Error handled in store; keep dialog closed so global error banner is visible
      setPendingConfirm(null);
    }
  };

  if (!activeBusiness) {
    return (
      <div className="p-8 text-center text-gray-500">
        Please select a business to manage inventory &amp; marketplace products.
      </div>
    );
  }

  if (loading && products.length === 0) {
    return <PageLoader message="Loading your inventory showcase..." />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header & Slot Counter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-purple-100 rounded-lg text-purple-700">
              <Package className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              Inventory &amp; Marketplace
            </h1>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Showcase up to {slotAllowance} featured products or services directly on the public WallX Marketplace.
          </p>
        </div>

        {/* Slot Availability Counter */}
        <div className="flex items-center gap-3 bg-purple-50 border border-purple-200 rounded-xl px-4 py-2.5">
          <div className="text-right">
            <p className="text-xs font-semibold text-purple-900 uppercase tracking-wide">
              Showcase Capacity
            </p>
            <p className="text-sm font-bold text-purple-700">
              {activeCount} of {slotAllowance} Active Slots Used
            </p>
          </div>
          <div className="flex gap-1.5 flex-wrap max-w-[120px] justify-end">
            {Array.from({ length: slotAllowance }, (_, i) => i + 1).map((slot) => (
              <span
                key={slot}
                className={`w-3 h-3 rounded-full ${
                  slot <= activeCount ? 'bg-purple-600' : 'bg-gray-200'
                }`}
                title={`Slot ${slot} of ${slotAllowance}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Action Notification */}
      {actionSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-sm text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccess(null)}
            className="text-emerald-700 font-semibold hover:underline text-xs"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Action Warning Banner */}
      {actionWarning && (
        <div
          role="alert"
          className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between gap-3 text-sm text-amber-900"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <span>{actionWarning}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionWarning(null)}
            className="text-amber-800 font-semibold hover:underline text-xs whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Global Error Banner */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Marketplace Demand & Performance Analytics (Phase 15) */}
      <MarketplaceAnalyticsPanel
        analytics={analytics}
        loading={analyticsLoading}
 analyticsError={analyticsError}
        periodDays={analyticsDays}
        onPeriodChange={(days) => setAnalyticsDays(days)}
 onRetry={() => activeBusiness?.id && fetchAnalytics(activeBusiness.id, analyticsDays)}
      />

      {/* Why Isn't This Selling? Optimization Panel (Placed above slots and upsell per plan §2.6) */}
      <ListingOptimizationPanel
        products={activeProducts}
        onEditProduct={handleOpenEdit}
      />

      {/* Active Product Slots Grid */}
      <InventoryActiveGrid
        activeProducts={activeProducts}
        activeCount={activeCount}
        emptySlotsCount={emptySlotsCount}
        slotAllowance={slotAllowance}
        totalContacts={totalContacts}
        submitting={submitting}
        onUnlockSlot={() => setIsPurchaseModalOpen(true)}
        onOpenCreate={handleOpenCreate}
        onOpenEdit={handleOpenEdit}
        onSubmitForReview={handleSubmitForReview}
        onMarkAsSold={handleMarkAsSold}
        onArchive={handleArchive}
      />

      {/* Seller Customer Reviews & Moderation Panel */}
      <ReviewsPanel businessId={activeBusiness.id} products={activeProducts} />

      {/* Explainer / Onboarding Section */}
      <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-100 rounded-xl p-6">
        <h3 className="text-base font-bold text-gray-900 flex items-center gap-2 mb-2">
          <Info className="w-5 h-5 text-purple-600" />
          How WallX Marketplace Syndication Works
        </h3>
        <p className="text-sm text-gray-600 mb-6">
          Every verified SME on WallX ERP is allocated up to {slotAllowance} active showcase slots to advertise their best-selling products or services on Nigeria’s public business marketplace.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-4 rounded-lg border border-purple-100 shadow-sm">
            <div className="w-7 h-7 rounded-full bg-purple-600 text-white font-bold flex items-center justify-center text-xs mb-2">
              1
            </div>
            <h4 className="font-semibold text-gray-800 text-sm mb-1">Create Listing</h4>
            <p className="text-xs text-gray-500">
              Add clear product photos, pricing, stock levels, and category specifications.
            </p>
          </div>

          <div className="bg-white p-4 rounded-lg border border-purple-100 shadow-sm">
            <div className="w-7 h-7 rounded-full bg-purple-600 text-white font-bold flex items-center justify-center text-xs mb-2">
              2
            </div>
            <h4 className="font-semibold text-gray-800 text-sm mb-1">Moderation Review</h4>
            <p className="text-xs text-gray-500">
              Our trust &amp; safety team reviews listings to ensure pricing and quality meet standard guidelines.
            </p>
          </div>

          <div className="bg-white p-4 rounded-lg border border-purple-100 shadow-sm">
            <div className="w-7 h-7 rounded-full bg-purple-600 text-white font-bold flex items-center justify-center text-xs mb-2">
              3
            </div>
            <h4 className="font-semibold text-gray-800 text-sm mb-1">Live Inquiries</h4>
            <p className="text-xs text-gray-500">
              Once approved, customers view your listing and contact you directly via WhatsApp or phone.
            </p>
          </div>
        </div>
      </div>

      {/* Archived Products Drawer */}
      <InventoryArchivedDrawer
        archivedProducts={archivedProducts}
        showArchived={showArchived}
        onToggleArchived={() => setShowArchived(!showArchived)}
        emptySlotsCount={emptySlotsCount}
        slotAllowance={slotAllowance}
        submitting={submitting}
        onRenew={handleRenew}
      />
      {/* Product Create / Edit Modal */}
      <ProductModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        product={editingProduct}
        onSave={handleSaveProduct}
        isSubmitting={submitting}
        businessId={activeBusiness.id}
      />

      {/* Showcase Slot Purchase Modal */}
      <PurchaseSlotModal
        isOpen={isPurchaseModalOpen}
        onClose={() => setIsPurchaseModalOpen(false)}
        businessId={activeBusiness.id}
        currentAllowance={slotAllowance}
        totalContacts={totalContacts}
        onSuccess={(msg) => setActionSuccess(msg)}
      />

      {/* In-App Confirmation Modal for Archive / Mark as Sold */}
      <Modal
        isOpen={Boolean(pendingConfirm)}
        onClose={() => !submitting && setPendingConfirm(null)}
        title={
          pendingConfirm?.type === 'mark_sold'
            ? 'Mark Product as Sold'
            : 'Archive Listing'
        }
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              subscriptionExempt
              variant="ghost"
              onClick={() => setPendingConfirm(null)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              subscriptionExempt
              variant={pendingConfirm?.type === 'archive' ? 'danger' : 'primary'}
              onClick={handleConfirmPendingAction}
              disabled={submitting}
            >
              {pendingConfirm?.type === 'mark_sold'
                ? 'Confirm Mark as Sold'
                : 'Confirm Archive'}
            </Button>
          </div>
        }
      >
        {pendingConfirm && (
          <p className="text-sm text-gray-700 leading-relaxed">
            {pendingConfirm.type === 'mark_sold'
              ? `Mark "${pendingConfirm.product.name}" as sold? This will move it to your archived items and free up an active showcase slot.`
              : `Are you sure you want to archive "${pendingConfirm.product.name}"? Archiving will remove it from active listings and free up an inventory slot.`}
          </p>
        )}
      </Modal>
    </div>
  );
}
