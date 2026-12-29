import { useState } from 'react';

import { Skeleton } from '@/components/ui/Skeleton.tsx';
import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import { useSalesTarget } from '@/hooks/useSalesTarget.ts';
import type { Business } from '@/types/index.ts';
import {
  computeSalesTargetMetrics,
  formatTargetMonthName,
} from '@/utils/salesTarget.ts';

import { SalesTargetFormStrip } from './SalesTargetFormStrip.tsx';
import { SalesTargetProgressView } from './SalesTargetProgressView.tsx';

type DashboardSalesTargetCardProps = {
  business: Business | null;
};

type EditingScope = {
  businessId: string;
  month: string;
};

/**
 * Self-contained monthly sales target card for the SME dashboard.
 * Hides silently on missing permission, error, or null payload.
 */
export function DashboardSalesTargetCard({
  business,
}: DashboardSalesTargetCardProps) {
  useDisplayCurrency();
  const {
    data,
    isLoading,
    hasFailed,
    canReadSales,
    canUpdateSales,
    isSaving,
    saveError,
    clearSaveError,
    saveTarget,
  } = useSalesTarget(business);
  const [editingScope, setEditingScope] = useState<EditingScope | null>(null);

  if (!business || !canReadSales) {
    return null;
  }

  if (isLoading) {
    return (
      <div
        data-testid='sales-target-skeleton'
        aria-label='Loading monthly sales target'
        className='rounded-2xl border border-primary-200/70 bg-gradient-to-br from-white via-[#fbf9ff] to-[#f2ecff] shadow-xs px-4 py-4 sm:px-5'
      >
        <Skeleton height={18} className='w-full' />
      </div>
    );
  }

  if (hasFailed || !data) {
    return null;
  }

  const monthName = formatTargetMonthName(data.month);
  const isEditing = Boolean(
    canUpdateSales &&
      data.target &&
      editingScope &&
      editingScope.businessId === business.id &&
      editingScope.month === data.month
  );

  async function handleSave(amount: number): Promise<boolean> {
    const ok = await saveTarget(amount);
    if (ok) {
      setEditingScope(null);
    }
    return ok;
  }

  function handleOpenEdit(): void {
    if (!business || !data) return;
    clearSaveError();
    setEditingScope({ businessId: business.id, month: data.month });
  }

  function handleCancelEdit(): void {
    clearSaveError();
    setEditingScope(null);
  }

  if (!data.target) {
    if (!canUpdateSales) {
      return null;
    }

    return (
      <SalesTargetFormStrip
        key={`${business.id}-create-${data.month}`}
        monthName={monthName}
        initialAmount={null}
        suggestion={data.suggestion}
        isEditing={false}
        isSaving={isSaving}
        serverError={saveError}
        onClearServerError={clearSaveError}
        onSubmitAmount={handleSave}
      />
    );
  }

  if (isEditing) {
    return (
      <SalesTargetFormStrip
        key={`${business.id}-edit-${data.month}`}
        monthName={monthName}
        initialAmount={data.target.amount}
        suggestion={data.suggestion}
        isEditing={true}
        isSaving={isSaving}
        serverError={saveError}
        onClearServerError={clearSaveError}
        onSubmitAmount={handleSave}
        onCancelEdit={handleCancelEdit}
      />
    );
  }

  const metrics = computeSalesTargetMetrics(data);
  if (!metrics) {
    return null;
  }

  return (
    <SalesTargetProgressView
      monthName={monthName}
      metrics={metrics}
      canUpdateSales={canUpdateSales}
      onEditClick={handleOpenEdit}
    />
  );
}
