import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import TaxAssessmentSteps from '@/components/tax/TaxAssessmentSteps.tsx';
import TaxAssessmentSummaryStep from '@/components/tax/TaxAssessmentSummaryStep.tsx';
import api, { getErrorMessage } from '@/lib/axios.ts';
import toast from 'react-hot-toast';
import {
  evaluateTaxConfig,
  type QuizAnswers,
  type TaxProfileConfiguration,
} from '@/lib/tax-quiz-engine.ts';

interface TaxAssessmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessId: string;
  businessName?: string;
  initialAnswers?: QuizAnswers;
  onSuccess?: () => void;
}

const DEFAULT_ANSWERS: QuizAnswers = {
  legalStructure: 'BUSINESS_NAME',
  annualTurnover: 'UNDER_25M',
  fixedAssetsValue: 'UNDER_250M',
  businessType: 'STANDARD',
  businessTypeOther: '',
  hasEmployeesAbove800k: false,
  isMultiState: false,
  hasDigitalAssets: false,
  isExportOriented: false,
  hasCorporateClientsWithWHT: false,
  isInFreeTradeZone: false,
};

export default function TaxAssessmentModal({
  isOpen,
  onClose,
  businessId,
  businessName,
  initialAnswers,
  onSuccess,
}: TaxAssessmentModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const [currentStep, setCurrentStep] = useState(1);
  const [answers, setAnswers] = useState<QuizAnswers>(initialAnswers ?? DEFAULT_ANSWERS);
  const [submitting, setSubmitting] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [computedResult, setComputedResult] = useState<TaxProfileConfiguration | null>(null);

  // Sync initial answers when opened
  useEffect(() => {
    if (isOpen) {
      if (initialAnswers) {
        setAnswers(initialAnswers);
      }
      setCurrentStep(1);
      setComputedResult(null);
    }
  }, [isOpen, initialAnswers]);

  if (!isOpen) return null;

  const totalQuestions = 10;
  const progressPct = currentStep <= totalQuestions ? Math.round((currentStep / totalQuestions) * 100) : 100;

  function updateAnswer<K extends keyof QuizAnswers>(key: K, value: QuizAnswers[K]) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  }

  async function handleFinish() {
    setSubmitting(true);
    try {
      const liveConfig = evaluateTaxConfig(answers);
      setComputedResult(liveConfig);

      await api.post(`/businesses/${businessId}/tax-profile`, { answers });
      toast.success('Tax profile assessed and saved successfully');
      setCurrentStep(11); // Results view
    } catch (err) {
      toast.error(getErrorMessage(err) || 'Failed to save tax assessment');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDownloadPdf() {
    setDownloadingPdf(true);
    try {
      const res = await api.get(`/businesses/${businessId}/tax-profile/obligation-report.pdf`, {
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tax-obligation-report-${businessId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Obligation report downloaded');
    } catch (err: any) {
      let message = 'Failed to download report';
      if (err?.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const json = JSON.parse(text);
          message = json?.error?.message || json?.message || message;
        } catch {
          // fallback
        }
      } else {
        message = getErrorMessage(err) || message;
      }
      toast.error(message);
    } finally {
      setDownloadingPdf(false);
    }
  }

  function handleCompleteAndClose() {
    onSuccess?.();
    onClose();
  }

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-gray-100 flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary-600 text-white rounded-lg shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                {currentStep <= totalQuestions ? 'Statutory Tax Profile Assessment' : 'Assessment Summary'}
              </h2>
              <p className="text-xs text-gray-500">
                {businessName ? `${businessName} • ` : ''}Nigeria Tax Act (NTA) 2025
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-200/60 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress bar (Questions 1-10) */}
        {currentStep <= totalQuestions && (
          <div className="bg-gray-100 h-1.5 w-full">
            <div
              className="bg-primary-600 h-1.5 transition-all duration-300 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {currentStep <= totalQuestions && (
            <TaxAssessmentSteps
              currentStep={currentStep}
              totalQuestions={totalQuestions}
              answers={answers}
              onUpdateAnswer={updateAnswer}
            />
          )}

          {currentStep === 11 && computedResult && (
            <TaxAssessmentSummaryStep
              computedResult={computedResult}
              downloadingPdf={downloadingPdf}
              onDownloadPdf={handleDownloadPdf}
            />
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
          {currentStep <= totalQuestions ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCurrentStep((prev) => Math.max(1, prev - 1))}
                disabled={currentStep === 1 || submitting}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>

              <div className="flex items-center gap-2">
                {currentStep < totalQuestions ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setCurrentStep((prev) => Math.min(totalQuestions, prev + 1))}
                  >
                    Next
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleFinish}
                    isLoading={submitting}
                  >
                    <Sparkles className="w-4 h-4 mr-1.5" />
                    Submit & Evaluate
                  </Button>
                )}
              </div>
            </>
          ) : (
            <div className="w-full flex justify-end">
              <Button variant="primary" size="md" onClick={handleCompleteAndClose}>
                Done & View Dashboard
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
