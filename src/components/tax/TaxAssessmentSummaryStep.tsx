import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import type { TaxProfileConfiguration } from '@/lib/tax-quiz-engine.ts';

interface TaxAssessmentSummaryStepProps {
  computedResult: TaxProfileConfiguration;
  downloadingPdf: boolean;
  onDownloadPdf: () => void;
}

export default function TaxAssessmentSummaryStep({
  computedResult,
  downloadingPdf,
  onDownloadPdf,
}: TaxAssessmentSummaryStepProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="text-center py-2">
        <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h3 className="text-xl font-bold text-gray-900">Tax Profile Assessment Complete</h3>
        <p className="text-sm text-gray-500 mt-1">
          Your statutory classification has been determined under the Nigeria Tax Act (NTA) 2025.
        </p>
      </div>

      {/* Status Banner */}
      <div className="p-4 rounded-xl border border-gray-200 bg-gray-50 space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-gray-200">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Statutory Classification
          </span>
          <span className="px-3 py-1 text-xs font-bold rounded-full bg-primary-100 text-primary-800 border border-primary-200">
            {computedResult.isFtzExempt
              ? 'Free Trade Zone (100% Tax Exempt)'
              : computedResult.incomeTaxType === 'PIT'
              ? 'Personal Income Tax (PIT)'
              : computedResult.citRate === 0
              ? '0% Small Company CIT'
              : '30% CIT + 4% Dev Levy'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs pt-1">
          <div>
            <span className="text-gray-500">VAT Status:</span>
            <div className="font-semibold text-gray-900 mt-0.5">
              {computedResult.vatExempt ? 'Exempt (< ₦25M turnover)' : 'Standard VAT'}
            </div>
          </div>
          <div>
            <span className="text-gray-500">Tax Authority:</span>
            <div className="font-semibold text-gray-900 mt-0.5">
              {computedResult.primaryTaxAuthority === 'NRS_FEDERAL' ? 'Federal NRS' : 'State IRS (SIRS)'}
            </div>
          </div>
          <div>
            <span className="text-gray-500">Annual Return Due:</span>
            <div className="font-semibold text-gray-900 mt-0.5">
              {computedResult.incomeTaxType === 'CIT' ? '30 June (CIT)' : '31 March (PIT)'}
            </div>
          </div>
          <div>
            <span className="text-gray-500">Employee PAYE:</span>
            <div className="font-semibold text-gray-900 mt-0.5">
              {computedResult.mustDeductPAYE ? 'Required Monthly' : 'Not Required'}
            </div>
          </div>
        </div>
      </div>

      {/* Action Cards */}
      <div className="p-4 rounded-xl border border-primary-100 bg-primary-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <FileText className="w-5 h-5 text-primary-600 mt-0.5" />
          <div>
            <div className="font-semibold text-sm text-gray-900">Official Obligation Report (PDF)</div>
            <div className="text-xs text-gray-600 mt-0.5">
              Comprehensive legal assessment ready for your records, bank, or tax consultant.
            </div>
          </div>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={onDownloadPdf}
          isLoading={downloadingPdf}
          className="whitespace-nowrap w-full sm:w-auto"
        >
          <Download className="w-4 h-4 mr-1.5" />
          Download PDF
        </Button>
      </div>

      {computedResult.reviewReasons.length > 0 && (
        <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-800 space-y-1">
          <div className="font-semibold flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            Review Findings:
          </div>
          <ul className="list-disc pl-5 space-y-0.5 text-gray-700">
            {computedResult.reviewReasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Statutory Indemnity & Non-Affiliation Disclaimer (Layer 4) */}
      <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1.5">
        <div className="font-semibold text-slate-800 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-slate-700" />
          Statutory Disclaimer & Non-Affiliation Notice
        </div>
        <p className="leading-relaxed text-[11px] text-slate-600">
          PayMyTax by WallX is an automated financial record-keeping software tool. It is not an agent, representative, or affiliate of the Federal Inland Revenue Service (FIRS), Nigeria Revenue Service (NRS), or any State Internal Revenue Service (SIRS). All assessments and obligation reports are educational software estimates based on user-provided inputs under the Nigeria Tax Act (NTA) 2025 and do not constitute professional tax, accounting, or legal advice.
        </p>
      </div>
    </div>
  );
}
