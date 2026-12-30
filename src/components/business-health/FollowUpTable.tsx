/**
 * Follow-up table of customers with overdue invoices.
 * Real <table>; only this section may scroll horizontally on small screens.
 */

import type { FollowUpCustomer } from '@/types/businessHealth.ts';

type FollowUpTableProps = {
  customers: FollowUpCustomer[];
  title: string;
  subtitle: string;
  actionLabel: string;
  onSendReminder: (customer: FollowUpCustomer) => void;
};

/** Whole-naira formatting; the sample data has no decimals. */
function formatWholeNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}

const HEADER_CLASS =
  'px-2.5 py-3 text-left align-bottom text-[11px] font-bold uppercase tracking-[0.04em] text-[#5f6472] border-b border-[#eeecf5]';
const CELL_CLASS =
  'px-2.5 py-3 text-left text-[13px] border-b border-[#eeecf5]';

export function FollowUpTable({
  customers,
  title,
  subtitle,
  actionLabel,
  onSendReminder,
}: FollowUpTableProps) {
  return (
    <section
      id='follow'
      className='scroll-mt-24 rounded-[14px] border border-[#eeecf5] bg-white p-5 shadow-sm transition-shadow hover:shadow-md'
    >
      <h2 className='mb-1 text-[15px] font-bold'>{title}</h2>
      <p className='mb-2 mt-0 text-[12px] text-[#5f6472]'>{subtitle}</p>
      <div className='overflow-x-auto'>
        <table className='w-full min-w-[520px] border-separate border-spacing-0'>
          <thead>
            <tr>
              <th scope='col' className={`${HEADER_CLASS} w-[34%]`}>Customer</th>
              <th scope='col' className={`${HEADER_CLASS} w-[22%]`}>Overdue</th>
              <th scope='col' className={`${HEADER_CLASS} w-[22%]`}>Days late</th>
              <th scope='col' className={`${HEADER_CLASS} w-[22%]`}>Action</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((customer, index) => {
              const isLastRow = index === customers.length - 1;
              // Row header keeps its bottom line on the last row, per design.
              const cellBorder = isLastRow
                ? 'border-b-0'
                : 'border-b border-[#eeecf5]';
              return (
                <tr key={customer.id}>
                  <th scope='row' className={`px-2.5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.04em] text-[#5f6472] border-b border-[#eeecf5]`}>
                    {customer.name}
                  </th>
                  <td className={`${CELL_CLASS} ${cellBorder}`}>
                    {formatWholeNaira(customer.overdueAmount)}
                  </td>
                  <td className={`${CELL_CLASS} ${cellBorder}`}>
                    {customer.daysLate}
                  </td>
                  <td className={`${CELL_CLASS} ${cellBorder}`}>
                    <button
                      type='button'
                      onClick={() => onSendReminder(customer)}
                      className='border-0 bg-transparent p-0 text-[13px] text-[#6d28d9] no-underline hover:text-[#4c1d95] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7c3aed]'
                    >
                      {actionLabel}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
