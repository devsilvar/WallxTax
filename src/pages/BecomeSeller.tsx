import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ShieldCheck, Store } from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import CreateBusinessModal from '@/components/CreateBusinessModal.tsx';
import { useAuthStore } from '@/stores/auth.store.ts';

/**
 * Explicit opt-in onboarding route (Step G) that allows a logged-in
 * `reviewer` to create a business via `createBusiness()`. On success,
 * the backend flips `role` from `reviewer` -> `user` inside the same
 * transaction while preserving all product reviews.
 */
export default function BecomeSeller() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [modalOpen, setModalOpen] = useState(true);

  useEffect(() => {
    if (user && user.role !== 'reviewer') {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-primary-700 mb-4">
          <Store className="h-3.5 w-3.5" />
          Seller Onboarding
        </div>

        <h1 className="text-2xl font-extrabold text-neutral-900">
          Sell on WallX Marketplace
        </h1>
        <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
          Register your business to unlock seller tools, publish products to WallX Marketplace, and reply to customer reviews.
        </p>

        <ul className="mt-5 space-y-2.5 text-sm text-neutral-700">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>Your existing marketplace review history remains completely intact.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-primary-600 shrink-0 mt-0.5" />
            <span>Full access to Inventory, Invoices, and Marketplace Listings immediately after business setup.</span>
          </li>
        </ul>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button
            subscriptionExempt
            onClick={() => setModalOpen(true)}
          >
            Create Seller Business
          </Button>
          <Link
            to="/marketplace/products"
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Marketplace
          </Link>
        </div>
      </div>

      <CreateBusinessModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
