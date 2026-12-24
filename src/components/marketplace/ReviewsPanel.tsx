import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Flag,
  MessageSquare,
  Reply,
  Star,
} from 'lucide-react';
import api, { getErrorMessage } from '@/lib/axios.ts';
import Button from '@/components/ui/Button.tsx';
import Modal from '@/components/ui/Modal.tsx';
import type { MarketplaceReview } from '@/types/index.ts';

interface ReviewsPanelProps {
  businessId: string;
  products?: Array<{ id: string; name: string }>;
}

type ReviewFilter = 'all' | 'flagged' | 'hidden';

interface BusinessReviewsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

function formatReviewDate(iso?: string | null): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-NG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function StarsRow({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-3.5 w-3.5 ${
            star <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
          }`}
        />
      ))}
    </span>
  );
}

export default function ReviewsPanel({ businessId, products }: ReviewsPanelProps) {
  const [reviews, setReviews] = useState<MarketplaceReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [productFilter, setProductFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [trackedBusinessId, setTrackedBusinessId] = useState(businessId);
  const [pagination, setPagination] = useState<BusinessReviewsPagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });

  // Inline reply state
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [submittingReplyId, setSubmittingReplyId] = useState<string | null>(null);

  // Flag modal state
  const [flagTarget, setFlagTarget] = useState<MarketplaceReview | null>(null);
  const [flagReason, setFlagReason] = useState('');
  const [submittingFlag, setSubmittingFlag] = useState(false);

  // Reset pagination/filters synchronously when active business switches so we
  // never fire a fetch against the new business with the previous business's productId or page.
  if (businessId !== trackedBusinessId) {
    setTrackedBusinessId(businessId);
    setFilter('all');
    setProductFilter('');
    setPage(1);
    setReplyingId(null);
    setReplyDraft('');
    setFlagTarget(null);
    setFlagReason('');
  } else if (productFilter && products && !products.some((p) => p.id === productFilter)) {
    setProductFilter('');
    setPage(1);
  }

  const loadReviews = useCallback(
    async (
      targetBizId: string,
      pageNum: number,
      activeFilter: ReviewFilter,
      activeProductId: string,
      signal?: AbortSignal
    ) => {
      setLoading(true);
      setError(null);
      try {
        const params: Record<string, string | number | boolean> = {
          page: pageNum,
          limit: 10,
        };
        if (activeFilter === 'flagged') params.flagged = true;
        if (activeFilter === 'hidden') params.hidden = true;
        if (activeProductId) params.productId = activeProductId;

        const res = await api.get<{
          data: MarketplaceReview[];
          pagination: BusinessReviewsPagination;
        }>(`/marketplace/businesses/${encodeURIComponent(targetBizId)}/reviews`, {
          params,
          signal,
        });
        setReviews(res.data.data || []);
        if (res.data.pagination) {
          setPagination(res.data.pagination);
        }
      } catch (err: unknown) {
        const maybeErr = err as { name?: string; code?: string };
        if (maybeErr?.name === 'CanceledError' || maybeErr?.code === 'ERR_CANCELED') return;
        setError(getErrorMessage(err, 'Could not load product reviews.'));
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!businessId) return;
    const ctrl = new AbortController();
    void loadReviews(businessId, page, filter, productFilter, ctrl.signal);
    return () => {
      ctrl.abort();
    };
  }, [businessId, page, filter, productFilter, loadReviews]);

  const handleOpenReply = (rev: MarketplaceReview) => {
    setReplyingId(rev.id);
    setReplyDraft(rev.ownerReply || '');
  };

  const handleSubmitReply = async (e: FormEvent, reviewId: string) => {
    e.preventDefault();
    if (submittingReplyId) return;
    const trimmed = replyDraft.trim();
    if (!trimmed) {
      toast.error('Please enter a reply before submitting.');
      return;
    }

    setSubmittingReplyId(reviewId);
    try {
      const res = await api.post<{ data: MarketplaceReview }>(
        `/marketplace/reviews/${encodeURIComponent(reviewId)}/reply`,
        { reply: trimmed }
      );
      const updated = res.data.data;
      setReviews((prev) =>
        prev.map((item) =>
          item.id === reviewId
            ? {
                ...item,
                ownerReply: updated.ownerReply ?? trimmed,
                ownerRepliedAt: updated.ownerRepliedAt ?? new Date().toISOString(),
              }
            : item
        )
      );
      setReplyingId(null);
      setReplyDraft('');
      toast.success('Reply published.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to post reply.'));
    } finally {
      setSubmittingReplyId(null);
    }
  };

  const handleOpenFlagModal = (rev: MarketplaceReview) => {
    setFlagTarget(rev);
    setFlagReason(rev.flagReason || '');
  };

  const handleSubmitFlag = async (e: FormEvent) => {
    e.preventDefault();
    if (!flagTarget || submittingFlag) return;
    const trimmed = flagReason.trim();
    if (!trimmed) {
      toast.error('Please describe why you are flagging this review.');
      return;
    }

    setSubmittingFlag(true);
    try {
      const res = await api.post<{ data: MarketplaceReview }>(
        `/marketplace/reviews/${encodeURIComponent(flagTarget.id)}/flag`,
        { reason: trimmed }
      );
      const updated = res.data.data;
      setReviews((prev) =>
        prev.map((item) =>
          item.id === flagTarget.id
            ? {
                ...item,
                flaggedAt: updated.flaggedAt ?? new Date().toISOString(),
                flagReason: updated.flagReason ?? trimmed,
              }
            : item
        )
      );
      setFlagTarget(null);
      setFlagReason('');
      toast.success('Review flagged for admin moderation.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to flag review.'));
    } finally {
      setSubmittingFlag(false);
    }
  };

  return (
    <section
      aria-labelledby="seller-reviews-heading"
      className="bg-white border border-gray-200 rounded-xl p-6 shadow-xs space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <div>
          <h2 id="seller-reviews-heading" className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary-600" />
            Customer Product Reviews
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Read customer ratings on your listings, respond publicly, or flag abusive feedback for moderation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {products && products.length > 0 && (
            <select
              aria-label="Filter reviews by product"
              value={productFilter}
              onChange={(e) => {
                setProductFilter(e.target.value);
                setPage(1);
              }}
              className="max-w-[220px] rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            >
              <option value="">All products</option>
              {products.map((prod) => (
                <option key={prod.id} value={prod.id}>
                  {prod.name}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1.5 rounded-lg bg-gray-100 p-1">
            {(['all', 'flagged', 'hidden'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setFilter(tab);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  filter === tab
                    ? 'bg-white text-gray-900 shadow-2xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-xl border border-gray-100 p-4 space-y-2">
              <div className="h-4 w-48 rounded bg-gray-200" />
              <div className="h-3 w-full rounded bg-gray-100" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-center justify-between gap-3 text-sm text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            subscriptionExempt
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void loadReviews(businessId, page, filter, productFilter)}
          >
            Retry
          </Button>
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center text-sm text-gray-500">
          {filter === 'all'
            ? productFilter
              ? 'No customer reviews yet for this product.'
              : 'No customer reviews yet for your marketplace products.'
            : productFilter
              ? `No ${filter} reviews found for this product.`
              : `No ${filter} reviews found.`}
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {reviews.map((rev) => {
            const isReplying = replyingId === rev.id;
            const isHidden = Boolean(rev.hiddenAt);
            const isFlagged = Boolean(rev.flaggedAt);

            return (
              <div key={rev.id} className="py-4 first:pt-1 last:pb-1 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {rev.product?.status === 'approved' ? (
                        <Link
                          to={`/marketplace/products/${rev.product.slug}`}
                          className="text-sm font-bold text-primary-700 hover:underline"
                        >
                          {rev.product.name}
                        </Link>
                      ) : (
                        <span className="text-sm font-bold text-gray-900">
                          {rev.product?.name || 'Product'}
                        </span>
                      )}

                      {isHidden && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-700">
                          <EyeOff className="h-3 w-3" />
                          Hidden
                        </span>
                      )}
                      {isFlagged && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          <Flag className="h-3 w-3" />
                          Flagged
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                      <StarsRow rating={rev.rating} />
                      <span className="font-medium text-gray-700">
                        {rev.reviewer?.fullName || 'Verified Shopper'}
                      </span>
                      <span>·</span>
                      <span>{formatReviewDate(rev.createdAt)}</span>
                    </div>
                  </div>

                  {!isHidden && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        subscriptionExempt
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenReply(rev)}
                      >
                        <Reply className="h-3.5 w-3.5 mr-1.5" />
                        {rev.ownerReply ? 'Edit reply' : 'Reply'}
                      </Button>
                      <Button
                        subscriptionExempt
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenFlagModal(rev)}
                        className="text-amber-700 hover:bg-amber-50 hover:text-amber-900"
                      >
                        <Flag className="h-3.5 w-3.5 mr-1.5" />
                        {isFlagged ? 'Update flag' : 'Flag'}
                      </Button>
                    </div>
                  )}
                </div>

                {rev.comment && (
                  <p className="text-sm text-gray-700 whitespace-pre-line">{rev.comment}</p>
                )}

                {isFlagged && rev.flagReason && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                    Flag reason: {rev.flagReason}
                  </p>
                )}

                {rev.ownerReply && !isReplying && (
                  <div className="ml-4 rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5 space-y-1">
                    <p className="text-xs font-semibold text-gray-800">
                      Your reply{rev.ownerRepliedAt ? ` · ${formatReviewDate(rev.ownerRepliedAt)}` : ''}
                    </p>
                    <p className="text-sm text-gray-700 whitespace-pre-line">{rev.ownerReply}</p>
                  </div>
                )}

                {isReplying && (
                  <form
                    onSubmit={(e) => void handleSubmitReply(e, rev.id)}
                    className="ml-4 rounded-xl border border-gray-200 bg-gray-50 p-3.5 space-y-2.5"
                  >
                    <label htmlFor={`reply-input-${rev.id}`} className="block text-xs font-semibold text-gray-700">
                      Public Seller Reply
                    </label>
                    <textarea
                      id={`reply-input-${rev.id}`}
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      rows={3}
                      maxLength={2000}
                      required
                      disabled={submittingReplyId === rev.id}
                      placeholder="Write a helpful response to this customer..."
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        subscriptionExempt
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={submittingReplyId === rev.id}
                        onClick={() => {
                          setReplyingId(null);
                          setReplyDraft('');
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        subscriptionExempt
                        type="submit"
                        size="sm"
                        isLoading={submittingReplyId === rev.id}
                        disabled={submittingReplyId === rev.id}
                      >
                        Post reply
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-100 pt-4 text-xs">
          <span className="text-gray-500">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} reviews)
          </span>
          <div className="flex items-center gap-2">
            <Button
              subscriptionExempt
              type="button"
              size="sm"
              variant="outline"
              disabled={!pagination.hasPrev || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5 mr-1" />
              Previous
            </Button>
            <Button
              subscriptionExempt
              type="button"
              size="sm"
              variant="outline"
              disabled={!pagination.hasNext || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Flag Review Modal (respects Modal footer-outside-form contract via form="flag-review-form") */}
      <Modal
        isOpen={Boolean(flagTarget)}
        onClose={() => !submittingFlag && setFlagTarget(null)}
        title="Flag Review for Moderation"
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              subscriptionExempt
              type="button"
              variant="ghost"
              disabled={submittingFlag}
              onClick={() => setFlagTarget(null)}
            >
              Cancel
            </Button>
            <Button
              subscriptionExempt
              type="submit"
              form="flag-review-form"
              variant="danger"
              isLoading={submittingFlag}
              disabled={submittingFlag}
            >
              Submit flag
            </Button>
          </div>
        }
      >
        <form id="flag-review-form" onSubmit={handleSubmitFlag} className="space-y-3">
          <p className="text-xs text-gray-600 leading-relaxed">
            Our trust &amp; safety moderators will review this report. Only flag reviews that contain spam, hate speech, personal information, or clear abuse.
          </p>
          <div>
            <label htmlFor="flag-reason-input" className="block text-xs font-semibold text-gray-800 mb-1">
              Reason for flagging
            </label>
            <textarea
              id="flag-reason-input"
              value={flagReason}
              onChange={(e) => setFlagReason(e.target.value)}
              rows={3}
              maxLength={500}
              required
              disabled={submittingFlag}
              placeholder="e.g. Contains external spam links or harassment..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
            />
            <div className="mt-1 flex justify-end text-[11px] text-gray-400">
              {flagReason.length} / 500
            </div>
          </div>
        </form>
      </Modal>
    </section>
  );
}
