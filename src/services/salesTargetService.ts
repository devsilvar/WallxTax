import api from '@/lib/axios.ts';
import type { SalesTargetData, UpsertedSalesTarget } from '@/types/index.ts';

type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  message?: string;
};

/**
 * Fetches the active month's sales target summary for a business.
 */
export async function fetchSalesTarget(
  businessId: string
): Promise<SalesTargetData | null> {
  const res = await api.get<ApiEnvelope<SalesTargetData | null>>(
    `/businesses/${businessId}/sales/target`
  );
  return res.data?.data ?? null;
}

/**
 * Saves or updates the active month's sales target for a business.
 */
export async function saveSalesTarget(
  businessId: string,
  amount: number
): Promise<UpsertedSalesTarget> {
  const res = await api.put<ApiEnvelope<UpsertedSalesTarget>>(
    `/businesses/${businessId}/sales/target`,
    { amount }
  );
  return res.data.data;
}
