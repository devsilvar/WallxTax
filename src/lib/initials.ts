/**
 * Extracts up to two uppercase avatar initials from a display name.
 * Preserves per-surface empty-name fallback (`'C'` for debtors/invoices, `'CU'` for customers).
 */
export function getInitials(
  name: string | null | undefined,
  fallback = 'C'
): string {
  if (!name) return fallback;
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || fallback
  );
}
