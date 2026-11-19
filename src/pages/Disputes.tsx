import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, LifeBuoy, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/ui/Button.tsx';
import Card from '@/components/ui/Card.tsx';
import Input from '@/components/ui/Input.tsx';
import Modal from '@/components/ui/Modal.tsx';
import EmptyState from '@/components/ui/EmptyState.tsx';
import ErrorState from '@/components/ui/ErrorState.tsx';
import { CardListSkeleton } from '@/components/ui/Skeleton.tsx';
import api, { getErrorMessage } from '@/lib/axios.ts';
import { useBusinessStore } from '@/stores/business.store.ts';

type DisputeStatus = 'open' | 'in_review' | 'closed';
type DisputeCategory =
  | 'sales_transactions'
  | 'invoices'
  | 'expenses'
  | 'virtual_account'
  | 'settlements_withdrawals'
  | 'account_profile'
  | 'team_access'
  | 'other';

interface Dispute {
  id: string;
  businessId: string;
  userId: string;
  status: DisputeStatus;
  category: DisputeCategory;
  title: string;
  description: string;
  responseNote: string | null;
  respondedAt: string | null;
  respondedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const CATEGORY_OPTIONS: Array<{ value: DisputeCategory; label: string }> = [
  { value: 'sales_transactions', label: 'Sales & Transactions' },
  { value: 'invoices', label: 'Invoices' },
  { value: 'expenses', label: 'Expenses' },
  { value: 'virtual_account', label: 'Virtual Account / Incoming Payments' },
  { value: 'settlements_withdrawals', label: 'Settlements & Withdrawals' },
  { value: 'account_profile', label: 'Account & Profile' },
  { value: 'team_access', label: 'Team & Access' },
  { value: 'other', label: 'Other' },
];

const CATEGORY_LABEL: Record<DisputeCategory, string> = Object.fromEntries(
  CATEGORY_OPTIONS.map((o) => [o.value, o.label])
) as Record<DisputeCategory, string>;

const STATUS_META: Record<DisputeStatus, { label: string; className: string; helper: string }> = {
  open: { label: 'Open', className: 'bg-amber-100 text-amber-800', helper: 'Submitted, awaiting review' },
  in_review: { label: 'Attending to', className: 'bg-blue-100 text-blue-800', helper: 'Being reviewed by support' },
  closed: { label: 'Responded', className: 'bg-emerald-100 text-emerald-800', helper: 'Support has responded' },
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(d: string) {
  return new Date(d).toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function StatusBadge({ status }: { status: DisputeStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.className}`}>
      {meta.label}
    </span>
  );
}

export default function Disputes() {
  const biz = useBusinessStore((s) => s.activeBusiness);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<{ category: DisputeCategory | ''; title: string; description: string }>({
    category: '',
    title: '',
    description: '',
  });
  const [formError, setFormError] = useState<string | null>(null);

  const [selected, setSelected] = useState<Dispute | null>(null);

  const basePath = useMemo(() => (biz ? `/businesses/${biz.id}/disputes` : ''), [biz]);

  const fetchDisputes = async (opts?: { silent?: boolean }) => {
    if (!biz) return;
    if (!opts?.silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await api.get(basePath, { params: { page, limit: 15 } });
      setDisputes(res.data.data ?? []);
      setPagination(res.data.pagination ?? null);
    } catch (e) {
      setError(getErrorMessage(e, 'Failed to load disputes.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [biz?.id]);

  useEffect(() => {
    fetchDisputes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [biz?.id, page]);

  const resetForm = () => {
    setForm({ category: '', title: '', description: '' });
    setFormError(null);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!biz) return;
    setFormError(null);

    if (!form.category) {
      setFormError('Please select a service area.');
      return;
    }
    if (form.title.trim().length < 3) {
    setFormError('Title must be at least 3 characters.');
    return;
  }
  if (form.title.trim().length > 200) {
    setFormError('Title must be 200 characters or fewer.');
    return;
  }
    if (form.description.trim().length < 10) {
    setFormError('Description must be at least 10 characters.');
    return;
  }
  if (form.description.trim().length > 2000) {
    setFormError('Description must be 2000 characters or fewer.');
    return;
  }

    setCreating(true);
    try {
      await api.post(basePath, {
        category: form.category,
        title: form.title.trim(),
        description: form.description.trim(),
      });
      toast.success('Dispute submitted. We’ll keep you updated.');
      setCreateOpen(false);
      resetForm();
      setPage(1);
      await fetchDisputes({ silent: true });
    } catch (e) {
      const msg = getErrorMessage(e, 'Failed to submit dispute.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  };

  if (!biz) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Disputes & Support</h1>
          <p className="mt-1 text-sm text-gray-500">Raise and track issues for your business.</p>
        </div>
        <EmptyState icon={LifeBuoy} message="Select a business to view and raise disputes." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Disputes & Support</h1>
          <p className="mt-1 text-sm text-gray-500">
            Raise an issue for this business and track responses from support.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" /> Raise dispute
        </Button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => fetchDisputes()} />
      ) : loading ? (
        <CardListSkeleton rows={5} />
      ) : disputes.length === 0 ? (
        <EmptyState
          icon={LifeBuoy}
          message="No disputes yet. If you’re experiencing an issue, raise a dispute and our team will respond."
        >
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Raise dispute
          </Button>
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {disputes.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelected(d)}
              className="w-full text-left"
            >
              <Card className="transition-colors hover:border-primary-200 hover:bg-primary-50/20">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={d.status} />
                      <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                        {CATEGORY_LABEL[d.category] ?? d.category}
                      </span>
                      <span className="text-xs text-gray-400">{formatDate(d.createdAt)}</span>
                    </div>
                    <h3 className="mt-2 truncate text-sm font-semibold text-gray-900">{d.title}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-gray-600">{d.description}</p>
                    {d.responseNote ? (
                      <div className="mt-2 rounded-md border border-emerald-100 bg-emerald-50/60 px-3 py-2">
                        <p className="text-xs font-medium text-emerald-800">Support response</p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-emerald-900/80">{d.responseNote}</p>
                      </div>
                    ) : null}
                  </div>
                  <div className="shrink-0 text-xs text-gray-500">
                    <div>{STATUS_META[d.status].helper}</div>
                    {d.respondedAt ? <div className="mt-1">Responded {formatDate(d.respondedAt)}</div> : null}
                  </div>
                </div>
              </Card>
            </button>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 ? (
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-400">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}

      {/* Create dispute modal */}
      {createOpen ? (
        <div
          className="fixed inset-0 z-[9999] flex h-screen w-screen items-center justify-center overflow-hidden bg-slate-950/60 p-3 backdrop-blur-xs sm:p-4"
          onClick={() => {
            setCreateOpen(false);
            resetForm();
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-dispute-title"
        >
          <div
            className="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col border border-gray-300 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50/50 px-5 py-3.5">
              <div>
                <h2 id="create-dispute-title" className="text-base font-semibold text-gray-900">
                  Raise a dispute
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">Tell us which service area is affected.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCreateOpen(false);
                  resetForm();
                }}
                aria-label="Close"
                className="rounded-none border border-transparent p-1.5 text-gray-400 hover:border-gray-300 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="flex min-h-0 flex-1 flex-col">
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                {formError ? (
                  <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                ) : null}

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Service area <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, category: e.target.value as DisputeCategory | '' }))
                    }
                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    required
                  >
                    <option value="">Select a service area</option>
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  label="Title"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Brief summary of the issue"
                  maxLength={200}
                  required
                />

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Describe what happened, when it happened, and any relevant details."
                    rows={6}
                    maxLength={2000}
                    required
                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                  />
                  <p className="mt-1 text-xs text-gray-400">{form.description.length}/2000</p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-gray-200 bg-gray-50/80 px-5 py-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setCreateOpen(false);
                    resetForm();
                  }}
                  disabled={creating}
                >
                  Cancel
                </Button>
                <Button type="submit" isLoading={creating}>
                  Submit dispute
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Dispute detail modal */}
      {selected ? (
        <Modal isOpen onClose={() => setSelected(null)} title="Dispute details">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selected.status} />
              <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                {CATEGORY_LABEL[selected.category] ?? selected.category}
              </span>
            </div>

            <div>
              <h3 className="text-base font-semibold text-gray-900">{selected.title}</h3>
              <p className="mt-1 text-xs text-gray-500">
                Submitted {formatDateTime(selected.createdAt)} · {STATUS_META[selected.status].helper}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Description</p>
              <p className="mt-1 whitespace-pre-line text-sm text-gray-700">{selected.description}</p>
            </div>

            {selected.responseNote ? (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Support response</p>
                <p className="mt-1 whitespace-pre-line text-sm text-emerald-950">{selected.responseNote}</p>
                {selected.respondedAt ? (
                  <p className="mt-2 text-xs text-emerald-800/80">Responded {formatDateTime(selected.respondedAt)}</p>
                ) : null}
              </div>
            ) : selected.status === 'in_review' ? (
              <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
                Your dispute is being attended to. You’ll receive a notification when there’s a response.
              </div>
            ) : (
              <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Your dispute has been submitted and is awaiting review.
              </div>
            )}

            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}