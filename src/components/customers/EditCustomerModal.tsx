import React, { useState } from 'react';
import { Pencil, ChevronDown } from 'lucide-react';
import Modal from '@/components/ui/Modal.tsx';
import Button from '@/components/ui/Button.tsx';
import Input from '@/components/ui/Input.tsx';
import PhoneInput from '@/components/ui/PhoneInput.tsx';
import type { UpdateCustomerPayload } from '@/types/index.ts';

interface EditCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  editForm: UpdateCustomerPayload;
  setEditForm: React.Dispatch<React.SetStateAction<UpdateCustomerPayload>>;
  isSaving: boolean;
  onSubmit: (e: React.FormEvent) => void;
  storeVoucherBonusPct?: number | null;
}

export default function EditCustomerModal({
  isOpen,
  onClose,
  editForm,
  setEditForm,
  isSaving,
  onSubmit,
  storeVoucherBonusPct,
}: EditCustomerModalProps) {
  // Edit form collapsed sections state (default closed)
  const [showLocationSection, setShowLocationSection] = useState(false);
  const [showAdvancedSection, setShowAdvancedSection] = useState(false);

  return (
    /* ─── Edit Customer Modal (3 Progressive Disclosure Sections) ─── */
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Customer Profile"
      subtitle="Name, phone and email are enough. Add address, TIN or a personal bonus only if you need them."
      icon={<Pencil className="h-5 w-5 text-primary-600" />}
      size="md"
      footer={
        <div className="flex items-center justify-end space-x-3 w-full">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button form="edit-customer-form" type="submit" isLoading={isSaving}>
            Save Changes
          </Button>
        </div>
      }
    >
      <form id="edit-customer-form" onSubmit={onSubmit} className="space-y-4">
        {/* Section 1: Identity (Always Visible) */}
        <div className="space-y-3.5">
          <Input
            label="Full Name *"
            value={editForm.name || ''}
            onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
            required
            autoFocus
            placeholder="e.g. Adebayo Ogunlesi"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <PhoneInput
                label="Phone Number"
                value={editForm.phone || ''}
                onChange={(val) => setEditForm((prev) => ({ ...prev, phone: val }))}
                placeholder="0803 123 4567"
                helperText="Needed for voucher PIN / last-4. Saved as +234…"
              />
            </div>
            <div>
              <Input
                label="Email Address"
                type="email"
                value={editForm.email || ''}
                onChange={(e) => setEditForm((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="client@example.com"
              />
              <p className="text-[11px] text-gray-500 mt-1">For PIN and receipts. Optional but recommended.</p>
            </div>
          </div>
        </div>

        {/* Section 2: Location (Collapsed Disclosure, Default Closed) */}
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setShowLocationSection((prev) => !prev)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 bg-gray-50 hover:bg-gray-100/80 text-left transition-colors text-xs font-semibold text-gray-700"
          >
            <span>Location & Address (Optional)</span>
            <ChevronDown
              className={`w-4 h-4 text-gray-500 transition-transform ${showLocationSection ? 'rotate-180' : ''}`}
            />
          </button>
          {showLocationSection && (
            <div className="p-3.5 space-y-3 bg-white border-t border-gray-100">
              <Input
                label="Street Address"
                value={editForm.address || ''}
                onChange={(e) => setEditForm((prev) => ({ ...prev, address: e.target.value }))}
                placeholder="12 Commercial Avenue"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="City"
                  value={editForm.city || ''}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, city: e.target.value }))}
                  placeholder="Ikeja"
                />
                <Input
                  label="State"
                  value={editForm.state || ''}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, state: e.target.value }))}
                  placeholder="Lagos"
                />
              </div>
            </div>
          )}
        </div>

        {/* Section 3: Advanced (Collapsed Disclosure, Default Closed) */}
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvancedSection((prev) => !prev)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 bg-gray-50 hover:bg-gray-100/80 text-left transition-colors text-xs font-semibold text-gray-700"
          >
            <span>Advanced Settings — TIN & Personal Bonus (Optional)</span>
            <ChevronDown
              className={`w-4 h-4 text-gray-500 transition-transform ${showAdvancedSection ? 'rotate-180' : ''}`}
            />
          </button>
          {showAdvancedSection && (
            <div className="p-3.5 space-y-3.5 bg-white border-t border-gray-100">
              <div>
                <Input
                  label="Tax Identification Number — TIN (optional, B2B only)"
                  value={editForm.taxId || ''}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, taxId: e.target.value }))}
                  placeholder="Leave blank"
                />
                <p className="text-[11px] text-gray-500 mt-1">
                  Only needed when this customer requires a TIN on invoices for VAT reclaim. Leave blank for walk-in / retail customers.
                </p>
              </div>

              <div>
                <Input
                  label="Voucher Bonus % (Optional)"
                  type="number"
                  min="0"
                  max="10"
                  step="0.5"
                  value={
                    editForm.voucherBonusPct !== null && editForm.voucherBonusPct !== undefined
                      ? editForm.voucherBonusPct
                      : ''
                  }
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev,
                      voucherBonusPct: e.target.value === '' ? null : Number(e.target.value),
                    }))
                  }
                  placeholder={storeVoucherBonusPct ? `Store ${storeVoucherBonusPct}% (leave blank)` : 'e.g. 5'}
                />
                <p className="text-[11px] text-gray-500 mt-1">
                  Leave blank to use store default ({storeVoucherBonusPct ?? 0}%). Maximum 10%.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Internal Notes</label>
                <textarea
                  rows={2}
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 focus:bg-white transition-all"
                  value={editForm.notes || ''}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Special customer preferences, delivery notes, etc."
                />
              </div>
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
