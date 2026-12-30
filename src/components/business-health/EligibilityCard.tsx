/**
 * "Your financing eligibility" card: amount, inflow, actions, status line
 * and (scored state only) the score-drop alert pinned to the bottom.
 */

type EligibilityCardProps = {
  amount: string;
  averageMonthlyInflow: string;
  estimateNote: string;
  requestFinancingLabel: string;
  downloadReportLabel: string;
  /** Status line text (role="status"). Element stays mounted even when empty. */
  notice: string;
  /** Day-1 state: buttons disabled, alert hidden. */
  isNew: boolean;
  /** Shown only in the scored state. */
  scoreDrop: {
    heading: string;
    body: string;
    linkLabel: string;
  } | null;
  onRequestFinancing: () => void;
  onDownloadReport: () => void;
};

export function EligibilityCard({
  amount,
  averageMonthlyInflow,
  estimateNote,
  requestFinancingLabel,
  downloadReportLabel,
  notice,
  isNew,
  scoreDrop,
  onRequestFinancing,
  onDownloadReport,
}: EligibilityCardProps) {
  return (
    <section className='flex min-w-0 flex-[1_1_280px] flex-col gap-3.5 rounded-[14px] border border-[#eeecf5] bg-white p-6 shadow-sm transition-shadow hover:shadow-md'>
      <h2 className='text-[15px] font-bold'>Your financing eligibility</h2>
      <div className='text-[36px] font-extrabold text-[#047857]'>{amount}</div>
      <div className='text-[13px] text-[#374151]'>
        Average monthly inflow:{' '}
        <strong className='font-bold'>{averageMonthlyInflow}</strong>
      </div>
      <p className='text-[12px] leading-[1.6] text-[#4b5563]'>{estimateNote}</p>
      <button
        type='button'
        onClick={onRequestFinancing}
        disabled={isNew}
        className={`min-h-12 rounded-[10px] border-0 text-[14px] font-bold text-white disabled:cursor-not-allowed ${
          isNew
            ? 'bg-[#6b7280]'
            : 'bg-[#7c3aed] hover:bg-[#6d28d9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7c3aed]'
        }`}
      >
        {requestFinancingLabel}
      </button>
      <button
        type='button'
        onClick={onDownloadReport}
        disabled={isNew}
        className='min-h-12 rounded-[10px] border border-[#c4b5fd] bg-white px-3 py-2 text-[13px] font-semibold text-[#5b21b6] hover:bg-[#f5f3ff] disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7c3aed]'
      >
        {downloadReportLabel}
      </button>
      {/* Kept mounted even when empty — its gap is part of the card spacing. */}
      <div role='status' className='text-[12px] font-semibold text-[#047857]'>
        {notice}
      </div>
      {scoreDrop && (
        <div className='mt-auto rounded-xl border border-[#fecaca] bg-[#fef2f2] p-3.5'>
          <div className='text-[12px] font-extrabold text-[#b91c1c]'>
            {scoreDrop.heading}
          </div>
          <p className='my-1.5 text-[12px] leading-[1.6] text-[#111827]'>
            {scoreDrop.body}
          </p>
          <a
            href='#follow'
            className='text-[12px] font-bold text-[#6d28d9] no-underline hover:text-[#4c1d95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7c3aed]'
          >
            {scoreDrop.linkLabel}
          </a>
        </div>
      )}
    </section>
  );
}
