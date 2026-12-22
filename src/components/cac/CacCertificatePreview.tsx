import { useState } from 'react';
import { Award, Download, FileText, Printer, ShieldCheck } from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import { formatDate } from '@/lib/format.ts';
import type { CacApplication } from '@/types/index.ts';

interface CacCertificatePreviewProps {
  application: CacApplication;
  onDownload: (docKind: 'certificate' | 'status-report') => Promise<void>;
  downloadingKind: 'certificate' | 'status-report' | null;
}

export default function CacCertificatePreview({
  application,
  onDownload,
  downloadingKind,
}: CacCertificatePreviewProps) {
  const [activeDoc, setActiveDoc] = useState<'certificate' | 'status-report'>('certificate');

  const proprietor = application.proprietors?.[0];
  const businessInfo = application.businessInfo;
  const approvedDate = formatDate(application.approvedAt ?? application.updatedAt);

  return (
    <section
      aria-label="Official CAC Deliverables"
      className="rounded-xl border border-[#e6e8ec] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-[#e6e8ec] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-[15px] font-semibold text-[#0f1115]">
              Official Registration Documents
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
              <Award className="h-3 w-3" aria-hidden="true" />
              Issued
            </span>
          </div>
          <p className="mt-0.5 text-[12.5px] text-gray-500">
            Ready for corporate bank onboarding and FIRS TIN generation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            subscriptionExempt
            isLoading={downloadingKind === 'certificate'}
            onClick={() => void onDownload('certificate')}
          >
            <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Download Certificate
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            subscriptionExempt
            isLoading={downloadingKind === 'status-report'}
            onClick={() => void onDownload('status-report')}
          >
            <FileText className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Status Report
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            subscriptionExempt
            onClick={() => window.print()}
          >
            <Printer className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Print
          </Button>
        </div>
      </div>

      <div className="mt-4 flex gap-5 border-b border-[#e6e8ec]" role="tablist" aria-label="Document view selector">
        <button
          type="button"
          role="tab"
          aria-selected={activeDoc === 'certificate'}
          onClick={() => setActiveDoc('certificate')}
          className={`border-b-2 pb-2.5 text-xs font-medium transition-colors focus-visible:outline-none ${
            activeDoc === 'certificate'
              ? 'border-[#0f1115] text-[#0f1115]'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          Certificate of Registration (CAC/BN/1)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeDoc === 'status-report'}
          onClick={() => setActiveDoc('status-report')}
          className={`border-b-2 pb-2.5 text-xs font-medium transition-colors focus-visible:outline-none ${
            activeDoc === 'status-report'
              ? 'border-[#0f1115] text-[#0f1115]'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          Certified Status Report
        </button>
      </div>

      {activeDoc === 'certificate' ? (
        <div
          className="mt-5 rounded-xl border border-[#e3dfd4] bg-[#fdfcf9] p-4 sm:p-7"
          data-testid="cac-certificate-sheet"
        >
          <div className="border border-[#0a5c36]/35 p-5 sm:p-7">
            <div className="flex flex-col items-center border-b border-[#0a5c36]/15 pb-5 text-center">
              <img
                src="/images/nigeria-coat-of-arms.svg"
                alt="Coat of Arms of the Federal Republic of Nigeria"
                className="h-12 w-auto object-contain"
              />
              <p className="mt-2.5 font-mono text-[10px] font-semibold tracking-[0.18em] text-[#0a5c36]">
                FEDERAL REPUBLIC OF NIGERIA · CORPORATE AFFAIRS COMMISSION
              </p>
              <h3 className="mt-1.5 font-heading text-base font-semibold tracking-tight text-[#0f1115] sm:text-lg">
                Certificate of Registration of Business Name
              </h3>
              <p className="mt-1 max-w-md text-[11.5px] text-gray-500">
                Issued pursuant to Section 819 of the Companies and Allied Matters Act (CAMA 2020)
              </p>
            </div>

            <div className="mt-5 text-center">
              <p className="text-[11px] uppercase tracking-wider text-gray-400">
                Certified Business Name
              </p>
              <p className="mt-1.5 font-heading text-lg font-semibold tracking-tight text-[#0f1115] sm:text-xl">
                {application.proposedName}
              </p>
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-emerald-900">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                {application.bnNumber ?? 'BN-PENDING'}
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-[#0a5c36]/15 pt-5 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[11px] text-gray-500">Nature of Business</dt>
                <dd className="mt-0.5 font-medium text-[#0f1115]">
                  {application.natureOfBusiness ?? 'General Trading & Services'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-gray-500">Sole Proprietor</dt>
                <dd className="mt-0.5 font-medium text-[#0f1115]">
                  {proprietor?.fullName ?? 'Recorded Sole Proprietor'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-gray-500">Principal Place of Business</dt>
                <dd className="mt-0.5 text-gray-700">
                  {businessInfo
                    ? `${businessInfo.address}, ${businessInfo.city}, ${businessInfo.state}`
                    : 'Registered Nigerian Business Address'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-gray-500">Issue Date &amp; Availability Ref</dt>
                <dd className="mt-0.5 font-mono text-[11.5px] tabular-nums text-gray-700">
                  {approvedDate} · {application.avCode ?? 'N/A'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      ) : (
        <div
          className="mt-5 rounded-xl border border-[#e6e8ec] bg-[#f7f8fa] p-4 sm:p-5"
          data-testid="cac-status-report-sheet"
        >
          <div className="rounded-lg border border-[#e6e8ec] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6e8ec] pb-3">
              <div>
                <h3 className="font-heading text-sm font-semibold text-[#0f1115]">
                  CAC Certified Business Name Status Report
                </h3>
                <p className="font-mono text-[11px] tabular-nums text-gray-500">
                  Registry Ref: {application.externalId ?? application.id}
                </p>
              </div>
              <span className="rounded-md bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-800">
                ACTIVE · {application.bnNumber ?? 'ISSUED'}
              </span>
            </div>

            <dl className="mt-3 divide-y divide-[#e6e8ec] text-xs">
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between">
                <dt className="text-gray-500">Registered Business Name</dt>
                <dd className="font-medium text-[#0f1115]">{application.proposedName}</dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between">
                <dt className="text-gray-500">AV Name Reservation Code</dt>
                <dd className="font-mono tabular-nums text-[#0f1115]">{application.avCode ?? 'N/A'}</dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between">
                <dt className="text-gray-500">Sole Proprietor &amp; ID</dt>
                <dd className="text-[#0f1115]">
                  {proprietor ? `${proprietor.fullName} (****${proprietor.idNumberLast4})` : 'Recorded Proprietor'}
                </dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between">
                <dt className="text-gray-500">Commencement Date</dt>
                <dd className="font-mono tabular-nums text-[#0f1115]">
                  {businessInfo?.commencementDate ? formatDate(businessInfo.commencementDate) : approvedDate}
                </dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between">
                <dt className="text-gray-500">Verified KYC Attachments</dt>
                <dd className="font-medium text-emerald-700">
                  Gov ID · Passport Photo · Specimen Signature
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </section>
  );
}
