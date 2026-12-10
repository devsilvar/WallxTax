import { AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Prompts an SME on InvoiceDetail to configure a DVA or settlement bank account
 * so customers viewing the public invoice link see bank transfer instructions.
 */
export function BankSetupNudgeBanner() {
  return (
    <section
      aria-label="Bank account setup reminder"
      className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4"
    >
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
      <div className="flex-1">
        <p className="text-sm font-semibold text-amber-900">
          Add bank account so customers can pay
        </p>
        <p className="mt-1 text-xs leading-relaxed text-amber-800">
          Customers viewing this invoice won&apos;t see payment instructions until you configure
          your bank account.
        </p>
        <Link
          to="/account"
          className="mt-2.5 inline-flex items-center rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          Set Up Bank Account
        </Link>
      </div>
    </section>
  );
}
