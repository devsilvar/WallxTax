import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import type { TabKey } from '@/components/marketplace/productModalValidation.ts';

interface ProductModalFooterProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onExplicitCancel: () => void;
  onContinue: (nextTab: TabKey) => void;
  onSubmit: (submitImmediately: boolean) => void;
  effectiveSubmitting: boolean;
  isUploadingImage: boolean;
  isDraftSpinnerActive: boolean;
  isSubmitSpinnerActive: boolean;
  canSaveRelaxedDraft: boolean;
  isEditingLiveOrPending: boolean;
  isEditing: boolean;
}

export default function ProductModalFooter({
  activeTab,
  onSelectTab,
  onExplicitCancel,
  onContinue,
  onSubmit,
  effectiveSubmitting,
  isUploadingImage,
  isDraftSpinnerActive,
  isSubmitSpinnerActive,
  canSaveRelaxedDraft,
  isEditingLiveOrPending,
  isEditing,
}: ProductModalFooterProps) {
  return (
    <div className='flex flex-col sm:flex-row items-center justify-between w-full gap-3 pt-2'>
      {/* Left Action Button */}
      {activeTab === 'details' ? (
        <Button
          variant='ghost'
          subscriptionExempt
          onClick={onExplicitCancel}
          disabled={effectiveSubmitting || isUploadingImage}
          className='w-full sm:w-auto'
        >
          Cancel
        </Button>
      ) : activeTab === 'pricing' ? (
        <Button
          variant='ghost'
          subscriptionExempt
          onClick={() => onSelectTab('details')}
          disabled={effectiveSubmitting || isUploadingImage}
          className='w-full sm:w-auto'
        >
          <ArrowLeft className='w-4 h-4 mr-1.5' /> Back to Details
        </Button>
      ) : activeTab === 'attributes' ? (
        <Button
          variant='ghost'
          subscriptionExempt
          onClick={() => onSelectTab('pricing')}
          disabled={effectiveSubmitting || isUploadingImage}
          className='w-full sm:w-auto'
        >
          <ArrowLeft className='w-4 h-4 mr-1.5' /> Back to Pricing
        </Button>
      ) : (
        <Button
          variant='ghost'
          subscriptionExempt
          onClick={() => onSelectTab('attributes')}
          disabled={effectiveSubmitting || isUploadingImage}
          className='w-full sm:w-auto'
        >
          <ArrowLeft className='w-4 h-4 mr-1.5' /> Back to Specs
        </Button>
      )}

      {/* Right Action Button(s) */}
      <div className='flex items-center gap-2 w-full sm:w-auto'>
        {(canSaveRelaxedDraft || isEditingLiveOrPending) &&
          activeTab !== 'media' && (
            <Button
              variant='outline'
              subscriptionExempt
              onClick={() => onSubmit(false)}
              disabled={effectiveSubmitting || isUploadingImage}
              isLoading={isDraftSpinnerActive}
              className='w-full sm:w-auto'
            >
              {isEditingLiveOrPending ? 'Save Changes' : 'Save as Draft'}
            </Button>
          )}

        {activeTab === 'details' && (
          <Button
            variant='primary'
            subscriptionExempt
            onClick={() => onContinue('pricing')}
            disabled={effectiveSubmitting}
            className='w-full sm:w-auto'
          >
            Continue to Pricing <ArrowRight className='w-4 h-4 ml-1.5' />
          </Button>
        )}

        {activeTab === 'pricing' && (
          <Button
            variant='primary'
            subscriptionExempt
            onClick={() => onContinue('attributes')}
            disabled={effectiveSubmitting}
            className='w-full sm:w-auto'
          >
            Continue to Specifications <ArrowRight className='w-4 h-4 ml-1.5' />
          </Button>
        )}

        {activeTab === 'attributes' && (
          <Button
            variant='primary'
            subscriptionExempt
            onClick={() => onContinue('media')}
            disabled={effectiveSubmitting}
            className='w-full sm:w-auto'
          >
            Continue to Media &amp; Contact{' '}
            <ArrowRight className='w-4 h-4 ml-1.5' />
          </Button>
        )}

        {activeTab === 'media' && isEditingLiveOrPending && (
          <Button
            variant='primary'
            subscriptionExempt
            onClick={() => onSubmit(false)}
            disabled={effectiveSubmitting || isUploadingImage}
            isLoading={isDraftSpinnerActive}
            className='w-full sm:w-auto'
          >
            <Check className='w-4 h-4 mr-1.5' />
            Save Changes
          </Button>
        )}

        {activeTab === 'media' && !isEditingLiveOrPending && (
          <>
            <Button
              variant='outline'
              subscriptionExempt
              onClick={() => onSubmit(false)}
              disabled={effectiveSubmitting || isUploadingImage}
              isLoading={isDraftSpinnerActive}
              className='w-full sm:w-auto'
            >
              Save as Draft
            </Button>
            <Button
              variant='primary'
              subscriptionExempt
              onClick={() => onSubmit(true)}
              disabled={effectiveSubmitting || isUploadingImage}
              isLoading={isSubmitSpinnerActive}
              className='w-full sm:w-auto'
            >
              <Check className='w-4 h-4 mr-1.5' />
              {isEditing ? 'Save & Submit' : 'Submit for Review'}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
