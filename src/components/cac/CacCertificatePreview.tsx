import { useState } from 'react';
import { Award, CheckCircle2, Download, FileText, Printer, ShieldCheck } from 'lucide-react';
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

  function handleTabKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveDoc((prev) => (prev === 'certificate' ? 'status-report' : 'certificate'));
    }
  }

  return (
    <section
      aria-label="Your CAC Registration Documents"
      className="rounded-2xl border border-hairline bg-white p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-hairline pb-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-base font-semibold text-ink">
              Your Registration Documents
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
              <Award className="h-3 w-3" aria-hidden="true" />
              Done · Ready to download
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Ready to open a business bank account or generate your FIRS Tax ID.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="primary"
            size="md"
            subscriptionExempt
            isLoading={downloadingKind === 'certificate'}
            onClick={() => void onDownload('certificate')}
            className="min-h-[44px] rounded-full px-4 text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download Certificate</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="md"
            subscriptionExempt
            isLoading={downloadingKind === 'status-report'}
            onClick={() => void onDownload('status-report')}
            className="min-h-[44px] rounded-full px-4 text-xs"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Status Report</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="md"
            subscriptionExempt
            onClick={() => window.print()}
            className="min-h-[44px] rounded-full px-3.5 text-xs"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print</span>
          </Button>
        </div>
      </div>

      <div
        className="mt-4 flex gap-4 border-b border-hairline print:hidden"
        role="tablist"
        aria-label="Choose document preview"
        onKeyDown={handleTabKeyDown}
      >
        <button
          id="cac-tab-certificate"
          type="button"
          role="tab"
          aria-selected={activeDoc === 'certificate'}
          aria-controls="cac-panel-certificate"
          tabIndex={activeDoc === 'certificate' ? 0 : -1}
          onClick={() => setActiveDoc('certificate')}
          className={`min-h-[44px] border-b-2 px-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
            activeDoc === 'certificate'
              ? 'border-primary-600 text-ink'
              : 'border-transparent text-ink-muted hover:text-ink'
          }`}
        >
          Business Name Certificate
        </button>
        <button
          id="cac-tab-status-report"
          type="button"
          role="tab"
          aria-selected={activeDoc === 'status-report'}
          aria-controls="cac-panel-status-report"
          tabIndex={activeDoc === 'status-report' ? 0 : -1}
          onClick={() => setActiveDoc('status-report')}
          className={`min-h-[44px] border-b-2 px-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
            activeDoc === 'status-report'
              ? 'border-primary-600 text-ink'
              : 'border-transparent text-ink-muted hover:text-ink'
          }`}
        >
          Status Report
        </button>
      </div>

      {activeDoc === 'certificate' ? (
        <div
          id="cac-panel-certificate"
          role="tabpanel"
          aria-labelledby="cac-tab-certificate"
          className="cac-print-sheet mt-5 rounded-xl border border-hairline bg-canvas p-4 sm:p-6"
          data-testid="cac-certificate-sheet"
        >
          <div className="rounded-lg border border-emerald-700/25 bg-white p-5 sm:p-7">
            <div className="flex flex-col items-center border-b border-emerald-700/15 pb-5 text-center">
              <img
                src="/images/nigeria-coat-of-arms.svg"
                alt="Coat of Arms of the Federal Republic of Nigeria"
                className="h-12 w-auto object-contain"
              />
              <p className="mt-2.5 font-mono text-[10px] font-semibold tracking-[0.18em] text-emerald-800">
                FEDERAL REPUBLIC OF NIGERIA · CORPORATE AFFAIRS COMMISSION
              </p>
              <h3 className="mt-1.5 font-heading text-base font-semibold tracking-tight text-ink sm:text-lg">
                Certificate of Registration of Business Name
              </h3>
              <p className="mt-1 max-w-md text-xs text-ink-subtle">
                Issued under the Companies and Allied Matters Act (CAMA 2020)
              </p>
            </div>

            <div className="mt-5 text-center">
              <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                Registered Business Name
              </p>
              <p className="mt-1.5 font-heading text-lg font-semibold tracking-tight text-ink sm:text-xl">
                {application.proposedName}
              </p>
              <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold tabular-nums text-emerald-900">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                {application.bnNumber ?? 'BN-PENDING'}
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-emerald-700/15 pt-5 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[11px] text-ink-subtle">Business Activity</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {application.natureOfBusiness ?? 'General Trading & Services'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-ink-subtle">Business Owner</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {proprietor?.fullName ?? 'Recorded Owner'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-ink-subtle">Business Address</dt>
                <dd className="mt-0.5 text-ink-muted">
                  {businessInfo
                    ? `${businessInfo.address}, ${businessInfo.city}, ${businessInfo.state}`
                    : 'Registered Nigerian Business Address'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-ink-subtle">Approval Date &amp; Reference</dt>
                <dd className="mt-0.5 font-mono text-[11.5px] tabular-nums text-ink-muted">
                  {approvedDate} · {application.avCode ?? 'N/A'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      ) : (
        <div
          id="cac-panel-status-report"
          role="tabpanel"
          aria-labelledby="cac-tab-status-report"
          className="cac-print-sheet mt-5 rounded-xl border border-hairline bg-canvas p-4 sm:p-5"
          data-testid="cac-status-report-sheet"
        >
          <div className="rounded-lg border border-hairline bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
              <div>
                <h3 className="font-heading text-sm font-semibold text-ink">
                  Certified Business Name Status Report
                </h3>
                <p className="font-mono text-[11px] tabular-nums text-ink-subtle">
                  Registry Ref: {application.externalId ?? application.id}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-800">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                ACTIVE · {application.bnNumber ?? 'ISSUED'}
              </span>
            </div>

            <dl className="mt-3 divide-y divide-hairline text-xs">
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between">
                <dt className="text-ink-subtle">Registered Business Name</dt>
                <dd className="font-medium text-ink">{application.proposedName}</dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between">
                <dt className="text-ink-subtle">Name Reservation Code</dt>
                <dd className="font-mono tabular-nums text-ink">{application.avCode ?? 'N/A'}</dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between">
                <dt className="text-ink-subtle">Business Owner &amp; ID</dt>
                <dd className="text-ink">
                  {proprietor ? `${proprietor.fullName} (****${proprietor.idNumberLast4})` : 'Recorded Owner'}
                </dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between">
                <dt className="text-ink-subtle">Start Date</dt>
                <dd className="font-mono tabular-nums text-ink">
                  {businessInfo?.commencementDate ? formatDate(businessInfo.commencementDate) : approvedDate}
                </dd>
              </div>
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:justify-between">
                <dt className="text-ink-subtle">Verified Documents</dt>
                <dd className="font-medium text-emerald-700">
                  Government ID · Passport Photo · Signature
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </section>
  );
}
