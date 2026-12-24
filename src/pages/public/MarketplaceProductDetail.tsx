import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  MessageCircle,
  MessageSquare,
  Package,
  Pencil,
  Phone,
  RefreshCw,
  Star,
  Trash2,
} from 'lucide-react';
import api, { getErrorMessage } from '@/lib/axios.ts';
import {
  containsHtmlMarkup,
  legacyTextToSafeHtml,
  sanitizeRichHtml,
} from '@/lib/description.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import {
  getCategoryLabel,
  useMarketplaceCategoriesStore,
} from '@/stores/marketplace-categories.store.ts';
import Button from '@/components/ui/Button.tsx';
import type { MarketplaceReview, ProductType } from '@/types/index.ts';

interface PublicSeller {
  id?: string;
  merchantId?: string;
  businessName: string;
  city?: string | null;
  state?: string | null;
  isVerified: boolean;
}

interface PublicProductDetail {
  id: string;
  slug: string;
  name: string;
  category: string;
  productType: ProductType;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  stockQuantity?: number | null;
  trackInventory?: boolean;
  attributes?: Record<string, unknown> | null;
  images: string[];
  contactPhone?: string | null;
  contactWhatsapp?: string | null;
  purchaseUrl?: string | null;
  seller: PublicSeller;
  ratingAvg?: number | null;
  ratingCount?: number;
  createdAt: string;
}

interface RelatedProductItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  productType: ProductType;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  images: string[];
}

interface ReviewPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface RatingSummary {
  ratingAvg: number | null;
  ratingCount: number;
}

const REVIEWS_PER_PAGE = 7;

function safeExternalUrl(raw?: string | null): string | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function buildWhatsappUrl(rawPhone?: string | null, productName?: string): string | null {
  if (!rawPhone) return null;
  const cleaned = rawPhone.replace(/[^0-9+]/g, '').replace(/^0/, '234').replace(/^\+/, '');
  if (cleaned.length < 7) return null;
  const msg = encodeURIComponent(
    `Hello! I saw "${productName || 'your product'}" on WallX Marketplace and would like to inquire.`
  );
  return `https://wa.me/${cleaned}?text=${msg}`;
}

function formatPrice(amount: number, currency = 'NGN'): string {
  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: currency || 'NGN',
      maximumFractionDigits: 0,
    }).format(Number(amount || 0));
  } catch {
    return `${currency || 'NGN'} ${Number(amount || 0).toLocaleString()}`;
  }
}

function formatDateLabel(iso?: string | null): string {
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

function StarDisplay({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const iconCls = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${iconCls} ${
            star <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
          }`}
        />
      ))}
    </span>
  );
}

function StarPicker({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (next: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            onClick={() => onChange(star)}
            aria-label={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
            aria-pressed={value === star}
            className="rounded-md p-1 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-50"
          >
            <Star
              className={`h-6 w-6 ${
                active ? 'fill-amber-400 text-amber-400' : 'text-gray-300 hover:text-amber-300'
              }`}
            />
          </button>
        );
      })}
      <span className="ml-2 text-xs font-semibold text-gray-600">
        {value > 0 ? `${value} / 5` : 'Select rating'}
      </span>
    </div>
  );
}

export function MarketplaceProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const businesses = useBusinessStore((s) => s.businesses);
  const categories = useMarketplaceCategoriesStore((s) => s.categories);
  const fetchCategories = useMarketplaceCategoriesStore((s) => s.fetchCategories);

  const [product, setProduct] = useState<PublicProductDetail | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<RelatedProductItem[]>([]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [productError, setProductError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [reviews, setReviews] = useState<MarketplaceReview[]>([]);
  const [summary, setSummary] = useState<RatingSummary>({ ratingAvg: null, ratingCount: 0 });
  const [pagination, setPagination] = useState<ReviewPagination>({
    page: 1,
    limit: REVIEWS_PER_PAGE,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });
  const [reviewsPage, setReviewsPage] = useState(1);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const reviewsSectionRef = useRef<HTMLElement | null>(null);

  // Create review form state
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [alreadyReviewedError, setAlreadyReviewedError] = useState(false);

  // Inline edit / delete state on author's existing review
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState<number>(5);
  const [editComment, setEditComment] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    if (!slug) return;
    let alive = true;
    const ctrl = new AbortController();

    const loadProduct = async () => {
      setLoadingProduct(true);
      setProductError(null);
      setNotFound(false);
      setActiveImageIdx(0);
      setReviewsPage(1);
      setAlreadyReviewedError(false);

      try {
        const res = await api.get<{
          data: PublicProductDetail;
          relatedProducts?: RelatedProductItem[];
        }>(`/marketplace/products/${encodeURIComponent(slug)}`, { signal: ctrl.signal });
        if (!alive) return;
        const item = res.data.data;
        setProduct(item);
        setRelatedProducts(res.data.relatedProducts || []);
        setSummary({
          ratingAvg: item.ratingAvg ?? null,
          ratingCount: item.ratingCount ?? 0,
        });

        // Fire-and-forget view tracking beacon
        void api
          .post(`/marketplace/products/${encodeURIComponent(item.id)}/events`, {
            type: 'view',
            source: 'detail_page',
          })
          .catch(() => {});
      } catch (err: any) {
        if (!alive || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
        if (err?.response?.status === 404) {
          setNotFound(true);
        } else {
          setProductError(getErrorMessage(err, 'Could not load product details.'));
        }
      } finally {
        if (alive) {
          setLoadingProduct(false);
        }
      }
    };

    void loadProduct();
    return () => {
      alive = false;
      ctrl.abort();
    };
  }, [slug]);

  const fetchReviews = useCallback(
    async (productId: string, pageNum: number, signal?: AbortSignal) => {
      setLoadingReviews(true);
      setReviewsError(null);
      try {
        const res = await api.get<{
          data: MarketplaceReview[];
          summary?: RatingSummary;
          pagination: ReviewPagination;
        }>(`/marketplace/products/${encodeURIComponent(productId)}/reviews`, {
          params: { page: pageNum, limit: REVIEWS_PER_PAGE },
          signal,
        });
        const nextRows = res.data.data || [];
        const nextPagination = res.data.pagination;
        setReviews(nextRows);
        if (res.data.summary) {
          setSummary(res.data.summary);
        }
        if (nextPagination) {
          setPagination(nextPagination);
        }
        if (
          nextRows.length === 0 &&
          pageNum > 1 &&
          nextPagination &&
          pageNum > nextPagination.totalPages
        ) {
          setReviewsPage(Math.max(1, nextPagination.totalPages));
        }
      } catch (err: any) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
        setReviewsError(getErrorMessage(err, 'Could not load reviews.'));
      } finally {
        setLoadingReviews(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!product?.id) return;
    const ctrl = new AbortController();
    void fetchReviews(product.id, reviewsPage, ctrl.signal);
    return () => {
      ctrl.abort();
    };
  }, [product?.id, reviewsPage, fetchReviews]);

  const isOwnProduct = Boolean(
    product?.seller?.id && businesses.some((b) => b.id === product.seller.id)
  );
  const myVisibleReview = user ? reviews.find((r) => r.reviewerId === user.id) : undefined;

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!product || submittingReview) return;

    if (rating < 1 || rating > 5) {
      setFormError('Please select between 1 and 5 stars.');
      return;
    }
    if (comment.trim().length > 2000) {
      setFormError('Review comment cannot exceed 2000 characters.');
      return;
    }

    setSubmittingReview(true);
    setFormError(null);
    try {
      await api.post(`/marketplace/products/${encodeURIComponent(product.id)}/reviews`, {
        rating,
        comment: comment.trim() || null,
      });
      toast.success('Thank you! Your review has been published.');
      setComment('');
      setRating(5);
      setReviewsPage(1);
      await fetchReviews(product.id, 1);
    } catch (err: any) {
      const code = err?.response?.data?.error?.code;
      if (code === 'DUPLICATE_REVIEW' || err?.response?.status === 409) {
        setAlreadyReviewedError(true);
        setFormError('You have already reviewed this product.');
      } else {
        setFormError(getErrorMessage(err, 'Could not submit your review.'));
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleStartEdit = (rev: MarketplaceReview) => {
    setEditingReviewId(rev.id);
    setEditRating(rev.rating);
    setEditComment(rev.comment ?? '');
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = async (e: FormEvent, reviewId: string) => {
    e.preventDefault();
    if (!product || savingEdit) return;
    if (editRating < 1 || editRating > 5) {
      toast.error('Please select a rating between 1 and 5 stars.');
      return;
    }
    if (editComment.trim().length > 2000) {
      toast.error('Comment cannot exceed 2000 characters.');
      return;
    }

    setSavingEdit(true);
    try {
      await api.patch(`/marketplace/reviews/${encodeURIComponent(reviewId)}`, {
        rating: editRating,
        comment: editComment.trim() || null,
      });
      toast.success('Review updated.');
      setEditingReviewId(null);
      await fetchReviews(product.id, reviewsPage);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update review.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async (reviewId: string) => {
    if (!product || deletingReviewId) return;
    setDeletingReviewId(reviewId);
    try {
      await api.delete(`/marketplace/reviews/${encodeURIComponent(reviewId)}`);
      toast.success('Review removed.');
      setConfirmDeleteId(null);
      if (reviews.length <= 1 && reviewsPage > 1) {
        setReviewsPage((p) => Math.max(1, p - 1));
      } else {
        await fetchReviews(product.id, reviewsPage);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to remove review.'));
    } finally {
      setDeletingReviewId(null);
    }
  };

  const goToReviewsPage = (nextOrUpdater: number | ((prev: number) => number)) => {
    setReviewsPage(nextOrUpdater);
    if (typeof reviewsSectionRef.current?.scrollIntoView === 'function') {
      reviewsSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (loadingProduct) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 space-y-6 animate-pulse">
        <div className="h-5 w-48 rounded bg-gray-200" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 h-80 rounded-2xl bg-gray-200" />
          <div className="lg:col-span-5 h-72 rounded-2xl bg-gray-200" />
        </div>
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Package className="mx-auto h-12 w-12 text-gray-300" />
        <h1 className="mt-4 text-2xl font-bold text-gray-900">Product not found</h1>
        <p className="mt-2 text-sm text-gray-600">
          This listing does not exist or is no longer available on WallX Marketplace.
        </p>
        <Link
          to="/marketplace/products"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Marketplace
        </Link>
      </main>
    );
  }

  if (productError || !product) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-gray-900">Unable to load listing</h1>
        <p className="mt-2 text-sm text-red-600">{productError || 'Unexpected error occurred.'}</p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button subscriptionExempt type="button" onClick={() => window.location.reload()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
          <Link
            to="/marketplace/products"
            className="rounded-full border border-gray-300 px-5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Back to Marketplace
          </Link>
        </div>
      </main>
    );
  }

  const images = (product.images || []).filter(Boolean);
  const activeImage = images[activeImageIdx] || images[0] || null;
  const safeDescriptionHtml = containsHtmlMarkup(product.description)
    ? sanitizeRichHtml(product.description)
    : legacyTextToSafeHtml(product.description);
  const externalOrderUrl = safeExternalUrl(product.purchaseUrl);
  const whatsappHref = buildWhatsappUrl(
    product.contactWhatsapp || product.contactPhone,
    product.name
  );
  const loginNextUrl = `/login?next=${encodeURIComponent(`/marketplace/products/${product.slug}`)}`;
  const registerNextUrl = `/register?src=marketplace&next=${encodeURIComponent(`/marketplace/products/${product.slug}`)}`;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-10 space-y-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm text-gray-500">
        <Link to="/marketplace/products" className="hover:text-gray-900 font-medium inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" />
          Marketplace
        </Link>
        <span>/</span>
        <span>{getCategoryLabel(product.category, categories)}</span>
        <span>/</span>
        <span className="truncate font-semibold text-gray-900">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Images & Description */}
        <div className="lg:col-span-7 space-y-6">
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-gray-50">
            {activeImage ? (
              <img
                src={activeImage}
                alt={product.name}
                className="h-72 sm:h-96 w-full object-cover"
              />
            ) : (
              <div className="flex h-72 sm:h-96 items-center justify-center text-gray-300">
                <Package className="h-16 w-16" />
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                    idx === activeImageIdx ? 'border-primary-600' : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <img src={img} alt={`${product.name} thumbnail ${idx + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <section className="rounded-2xl border border-gray-200 bg-white p-6">
            <h2 className="text-base font-bold text-gray-900 mb-3">Description</h2>
            <div
              className="prose prose-sm max-w-none text-gray-700"
              dangerouslySetInnerHTML={{ __html: safeDescriptionHtml }}
            />
          </section>

          {product.attributes && Object.keys(product.attributes).length > 0 && (
            <section className="rounded-2xl border border-gray-200 bg-white p-6">
              <h2 className="text-base font-bold text-gray-900 mb-3">Specifications</h2>
              <dl className="divide-y divide-gray-100 rounded-xl border border-gray-100">
                {Object.entries(product.attributes).map(([key, val]) => (
                  <div key={key} className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs sm:text-sm">
                    <dt className="font-medium text-gray-500 capitalize">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </dt>
                    <dd className="font-semibold text-gray-900 text-right">
                      {typeof val === 'boolean'
                        ? val
                          ? 'Yes'
                          : 'No'
                        : Array.isArray(val)
                        ? val.join(', ')
                        : String(val ?? '')}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>

        {/* Right: Pricing, Rating Summary & Seller Card */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-0.5 text-xs font-semibold text-gray-700">
                {getCategoryLabel(product.category, categories)}
              </span>
              {product.productType === 'service' ? (
                <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                  Service
                </span>
              ) : product.trackInventory && (product.stockQuantity ?? 0) <= 0 ? (
                <span className="rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                  Out of Stock
                </span>
              ) : (
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  Available
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold text-gray-900 leading-snug">{product.name}</h1>

            {/* Rating summary badge */}
            <div className="flex items-center gap-2 text-sm">
              {summary.ratingCount > 0 && summary.ratingAvg !== null ? (
                <>
                  <StarDisplay rating={Math.round(summary.ratingAvg)} size="sm" />
                  <span className="font-bold text-gray-900">{summary.ratingAvg.toFixed(1)}</span>
                  <a href="#product-reviews" className="text-gray-500 hover:text-gray-900 underline">
                    ({summary.ratingCount} {summary.ratingCount === 1 ? 'review' : 'reviews'})
                  </a>
                </>
              ) : (
                <a href="#product-reviews" className="text-gray-500 hover:text-gray-900 text-xs font-medium">
                  No reviews yet — be the first to review
                </a>
              )}
            </div>

            <div className="flex items-baseline gap-3 pt-1">
              <span className="text-2xl font-extrabold text-primary-700">
                {formatPrice(product.price, product.currency)}
              </span>
              {product.compareAtPrice && product.compareAtPrice > product.price && (
                <span className="text-sm text-gray-400 line-through">
                  {formatPrice(product.compareAtPrice, product.currency)}
                </span>
              )}
            </div>

            {/* Seller CTA Buttons */}
            <div className="space-y-2.5 pt-2">
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat on WhatsApp
                </a>
              )}
              {product.contactPhone && (
                <a
                  href={`tel:${product.contactPhone}`}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-gray-300 bg-white hover:bg-gray-50 px-5 py-2.5 text-sm font-semibold text-gray-800 transition-colors"
                >
                  <Phone className="h-4 w-4" />
                  Call {product.contactPhone}
                </a>
              )}
              {externalOrderUrl && (
                <a
                  href={externalOrderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-gray-300 bg-gray-50 hover:bg-gray-100 px-5 py-2.5 text-sm font-semibold text-gray-800 transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                  Order on Seller Store
                </a>
              )}
            </div>
          </div>

          {/* Seller Info Card */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-bold text-gray-900">{product.seller.businessName}</span>
              {product.seller.isVerified && (
                <span title="Verified Business">
                  <BadgeCheck className="h-4 w-4 text-emerald-600" />
                </span>
              )}
            </div>
            {(product.seller.city || product.seller.state) && (
              <p className="flex items-center gap-1.5 text-xs text-gray-500">
                <MapPin className="h-3.5 w-3.5 text-gray-400" />
                {[product.seller.city, product.seller.state].filter(Boolean).join(', ')}
              </p>
            )}
          </div>

          {isAuthenticated && user?.role === 'reviewer' && (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 space-y-2.5">
              <h3 className="text-sm font-bold text-gray-900">Want to sell on WallX Marketplace?</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Convert your shopper account to a seller business anytime — your reviews stay intact.
              </p>
              <Link
                to="/become-seller"
                className="inline-flex items-center justify-center rounded-xl bg-primary-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-700 transition-colors"
              >
                Sell on WallX &rarr;
              </Link>
            </div>
          )}
        </aside>
      </div>

      {/* Customer Reviews Section */}
      <section
        id="product-reviews"
        ref={reviewsSectionRef}
        className="rounded-2xl border border-gray-200 bg-white p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary-600" />
              Customer Reviews
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {summary.ratingCount > 0 && summary.ratingAvg !== null
                ? `${summary.ratingAvg.toFixed(1)} out of 5 based on ${summary.ratingCount} ${summary.ratingCount === 1 ? 'review' : 'reviews'}`
                : 'No reviews yet for this listing.'}
            </p>
          </div>
          {summary.ratingCount > 0 && summary.ratingAvg !== null && (
            <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2">
              <StarDisplay rating={Math.round(summary.ratingAvg)} size="md" />
              <span className="text-lg font-extrabold text-gray-900">{summary.ratingAvg.toFixed(1)}</span>
            </div>
          )}
        </div>

        {/* Review Submission Area */}
        {!isAuthenticated ? (
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Have you bought or used this product?</h3>
              <p className="mt-1 text-xs text-gray-600">
                Sign in with your reviewer account to share a 1–5 star rating and comment.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                to={loginNextUrl}
                className="rounded-full bg-primary-600 hover:bg-primary-700 px-4 py-2 text-xs font-semibold text-white transition-colors"
              >
                Sign in to review
              </Link>
              <Link
                to={registerNextUrl}
                className="rounded-full border border-gray-300 bg-white hover:bg-gray-100 px-4 py-2 text-xs font-semibold text-gray-700 transition-colors"
              >
                Create reviewer account
              </Link>
            </div>
          </div>
        ) : isOwnProduct ? (
          <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
            Product owners cannot review their own listings. Manage buyer feedback in your Inventory dashboard.
          </div>
        ) : myVisibleReview || alreadyReviewedError ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs sm:text-sm text-emerald-900">
            {myVisibleReview
              ? 'You have already reviewed this product. Use Edit or Remove on your review below.'
              : 'You have already submitted a review for this product.'}
          </div>
        ) : (
          <form onSubmit={handleSubmitReview} className="rounded-xl border border-gray-200 bg-gray-50/70 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-gray-900">Write a review</h3>
              <StarPicker value={rating} onChange={setRating} disabled={submittingReview} />
            </div>

            {formError && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {formError}
              </div>
            )}

            <div>
              <label htmlFor="review-comment" className="sr-only">
                Review comment
              </label>
              <textarea
                id="review-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                maxLength={2000}
                disabled={submittingReview}
                placeholder="Share your honest experience with this item or seller (optional)..."
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:opacity-60"
              />
              <div className="mt-1 flex justify-end text-[11px] text-gray-400">
                {comment.length} / 2000
              </div>
            </div>

            <div className="flex justify-end">
              <Button subscriptionExempt type="submit" isLoading={submittingReview} disabled={submittingReview}>
                Submit review
              </Button>
            </div>
          </form>
        )}

        {/* Reviews List */}
        {loadingReviews ? (
          <div className="space-y-4 animate-pulse">
            {[1, 2, 3].map((k) => (
              <div key={k} className="rounded-xl border border-gray-100 p-4 space-y-2">
                <div className="h-4 w-32 rounded bg-gray-200" />
                <div className="h-3 w-full rounded bg-gray-100" />
              </div>
            ))}
          </div>
        ) : reviewsError ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-center justify-between gap-3 text-sm text-red-700">
            <span>{reviewsError}</span>
            <Button subscriptionExempt type="button" size="sm" variant="outline" onClick={() => void fetchReviews(product.id, reviewsPage)}>
              Retry
            </Button>
          </div>
        ) : reviews.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">
            No customer reviews published yet.
          </p>
        ) : (
          <div className="divide-y divide-gray-100">
            {reviews.map((rev) => {
              const isMine = Boolean(user && rev.reviewerId === user.id);
              const isEditing = editingReviewId === rev.id;

              return (
                <article key={rev.id} className="py-5 first:pt-2 last:pb-2 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <span className="text-sm font-bold text-gray-900">
                          {rev.reviewer?.fullName || 'Verified Shopper'}
                        </span>
                        {isMine && (
                          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-700">
                            You
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <StarDisplay rating={rev.rating} />
                        <span>{formatDateLabel(rev.createdAt)}</span>
                      </div>
                    </div>

                    {isMine && !isEditing && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(rev)}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                        {confirmDeleteId === rev.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingReviewId === rev.id}
                              onClick={() => void handleConfirmDelete(rev.id)}
                              className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              {deletingReviewId === rev.id ? 'Removing...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-gray-200 px-2 py-1 text-xs text-gray-600 hover:bg-gray-50"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(rev.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" />
                            Remove
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <form onSubmit={(e) => void handleSaveEdit(e, rev.id)} className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3">
                      <StarPicker value={editRating} onChange={setEditRating} disabled={savingEdit} />
                      <textarea
                        value={editComment}
                        onChange={(e) => setEditComment(e.target.value)}
                        rows={3}
                        maxLength={2000}
                        disabled={savingEdit}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          subscriptionExempt
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={savingEdit}
                          onClick={() => setEditingReviewId(null)}
                        >
                          Cancel
                        </Button>
                        <Button subscriptionExempt type="submit" size="sm" isLoading={savingEdit} disabled={savingEdit}>
                          Save changes
                        </Button>
                      </div>
                    </form>
                  ) : (
                    rev.comment && (
                      <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                        {rev.comment}
                      </p>
                    )
                  )}

                  {rev.ownerReply && (
                    <div className="ml-4 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-gray-900">
                          Reply from {product.seller.businessName}
                        </span>
                        {rev.ownerRepliedAt && (
                          <span className="text-gray-400">{formatDateLabel(rev.ownerRepliedAt)}</span>
                        )}
                      </div>
                      <p className="text-sm text-gray-700 whitespace-pre-line">{rev.ownerReply}</p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination Controls */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-100 pt-4 text-xs sm:text-sm">
            <span className="text-gray-500">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} reviews)
            </span>
            <div className="flex items-center gap-2">
              <Button
                subscriptionExempt
                type="button"
                size="sm"
                variant="outline"
                disabled={!pagination.hasPrev || loadingReviews}
                onClick={() => goToReviewsPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
              <Button
                subscriptionExempt
                type="button"
                size="sm"
                variant="outline"
                disabled={!pagination.hasNext || loadingReviews}
                onClick={() => goToReviewsPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-gray-900">
            More from {product.seller.businessName}
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((rel) => (
              <Link
                key={rel.id}
                to={`/marketplace/products/${rel.slug}`}
                className="rounded-xl border border-gray-200 bg-white overflow-hidden hover:shadow-md transition-shadow"
              >
                {rel.images?.[0] ? (
                  <img src={rel.images[0]} alt={rel.name} className="h-40 w-full object-cover" />
                ) : (
                  <div className="flex h-40 items-center justify-center bg-gray-50 text-gray-300">
                    <Package className="h-8 w-8" />
                  </div>
                )}
                <div className="p-4">
                  <h3 className="font-semibold text-sm text-gray-900 truncate">{rel.name}</h3>
                  <p className="mt-1 text-sm font-bold text-primary-700">
                    {formatPrice(rel.price, rel.currency)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export default MarketplaceProductDetail;
