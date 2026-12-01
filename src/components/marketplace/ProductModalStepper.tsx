import { TABS, type TabKey } from '@/components/marketplace/productModalValidation.ts';

interface ProductModalStepperProps {
  activeTab: TabKey;
  currentStep: number;
  onSelectTab: (tab: TabKey) => void;
  validateCurrentStep: (targetStep: TabKey) => boolean;
}

export default function ProductModalStepper({
  activeTab,
  currentStep,
  onSelectTab,
  validateCurrentStep,
}: ProductModalStepperProps) {
  return (
    /* Step Progress & Tab Navigation */
    <div className='border-b border-gray-200 pb-3'>
      <div className='flex items-center justify-between mb-2'>
        <span className='text-xs font-semibold text-purple-700 uppercase tracking-wider'>
          Step {currentStep} of 4:{' '}
          {TABS.find((t) => t.key === activeTab)?.label}
        </span>
        <span className='text-xs text-gray-400'>
          {currentStep === 4
            ? 'Final Step — Ready for Submission'
            : 'Complete details to proceed'}
        </span>
      </div>

      <div className='flex gap-2'>
        {TABS.map((tab) => {
          const TabIcon = tab.icon;
          const isActive = activeTab === tab.key;
          const isPast = tab.step < currentStep;

          return (
            <button
              key={tab.key}
              type='button'
              onClick={() => {
                if (
                  tab.step < currentStep ||
                  validateCurrentStep(tab.key)
                ) {
                  onSelectTab(tab.key);
                }
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-purple-600 text-white shadow-sm'
                  : isPast
                    ? 'bg-purple-50 text-purple-700 hover:bg-purple-100'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              }`}
            >
              <TabIcon className='w-3.5 h-3.5' />
              <span className='hidden sm:inline'>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
