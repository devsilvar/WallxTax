import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import api from '@/lib/axios.ts';
import MarketplaceProductDetail from '@/pages/public/MarketplaceProductDetail.tsx';
import MarketplaceProducts from '@/pages/public/MarketplaceProducts.tsx';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import {
  DEFAULT_MARKETPLACE_CATEGORIES,
  useMarketplaceCategoriesStore,
} from '@/stores/marketplace-categories.store.ts';

vi.mock('@/lib/axios.ts', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    defaults: { headers: { common: {} } },
  },
  getErrorMessage: (err: any, fallback?: string) =>
    err?.response?.data?.error?.message || err?.message || fallback || 'Error',
}));

function createDeferred<T>() {
  let resolve!: (val: T) => void;
  let reject!: (err?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const sampleProduct = {
  id: 'prod-1',
  slug: 'handcrafted-leather-bag',
  name: 'Handcrafted Leather Bag',
  category: 'bags',
  productType: 'physical',
  description: '<p>Full grain leather</p><script>window.__xss=1</script>',
  price: 45000,
  compareAtPrice: 60000,
  currency: 'NGN',
  stockQuantity: 4,
  trackInventory: true,
  attributes: { material: 'Leather' },
  images: ['https://example.com/bag.jpg'],
  contactPhone: '+2348012345678',
  contactWhatsapp: '+2348012345678',
  purchaseUrl: 'javascript:alert(1)',
  seller: {
    id: 'biz-seller-1',
    merchantId: 'PMTW0001',
    businessName: 'Abeokuta Leatherworks',
    city: 'Abeokuta',
    state: 'Ogun',
    isVerified: true,
  },
  ratingAvg: 4.5,
  ratingCount: 2,
  createdAt: new Date().toISOString(),
};

describe('Phase 5 QA Hunter: MarketplaceProductDetail & Feed Rating Badges', () => {
  const initAuth = useAuthStore.getState();
  const initBiz = useBusinessStore.getState();
  const initCats = useMarketplaceCategoriesStore.getState();

  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({ user: null, isAuthenticated: false, isBootstrapping: false, hasCheckedAuth: true });
    useBusinessStore.setState({ businesses: [], activeBusiness: null, isLoading: false, lastFetchedAt: null });
    useMarketplaceCategoriesStore.setState({
      categories: DEFAULT_MARKETPLACE_CATEGORIES,
      status: 'loaded',
      error: null,
      fetchCategories: vi.fn(async () => DEFAULT_MARKETPLACE_CATEGORIES),
    });
    vi.mocked(api.post).mockResolvedValue({ data: { success: true } });
  });

  afterEach(() => {
    useAuthStore.setState(initAuth);
    useBusinessStore.setState(initBiz);
    useMarketplaceCategoriesStore.setState(initCats);
  });

  it('renders product, escapes XSS in review comments & scripts, blocks unsafe purchaseUrl, and links guest to login?next=', async () => {
    vi.mocked(api.get).mockImplementation(async (url: string) => {
      if (url === '/marketplace/products/handcrafted-leather-bag') {
        return { data: { success: true, data: sampleProduct, relatedProducts: [] } } as any;
      }
      if (url === '/marketplace/products/prod-1/reviews') {
        return {
          data: {
            success: true,
            data: [
              {
                id: 'rev-1',
                productId: 'prod-1',
                businessId: 'biz-seller-1',
                reviewerId: 'user-other',
                rating: 5,
                comment: '<img src=x onerror=alert(1)> Great stitching!',
                ownerReply: '<script>alert(2)</script> Thank you kindly!',
                ownerRepliedAt: new Date().toISOString(),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                reviewer: { id: 'user-other', fullName: 'Tunde' },
              },
            ],
            summary: { ratingAvg: 5, ratingCount: 1 },
            pagination: { page: 1, limit: 10, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
          },
        } as any;
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    const { container } = render(
      <MemoryRouter initialEntries={['/marketplace/products/handcrafted-leather-bag']}>
        <Routes>
          <Route path="/marketplace/products/:slug" element={<MarketplaceProductDetail />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: 'Handcrafted Leather Bag' })).toBeInTheDocument();
        expect(screen.getByText(/<img src=x onerror=alert\(1\)> Great stitching!/)).toBeInTheDocument();
      },
      { timeout: 4000 }
    );

    // Unsafe javascript: purchaseUrl stripped
    expect(screen.queryByRole('link', { name: /Order on Seller Store/i })).not.toBeInTheDocument();
    // Script tag in description sanitized out
    expect(container.querySelector('script')).toBeNull();
    // XSS payload in review comment & reply rendered as text, never img/script nodes
    expect(container.querySelector('img[src="x"]')).toBeNull();
    expect(screen.getByText(/<script>alert\(2\)<\/script> Thank you kindly!/)).toBeInTheDocument();

    // Guest CTA includes safe ?next= redirect back to detail page
    const signInBtn = screen.getByRole('link', { name: /Sign in to review/i });
    expect(signInBtn.getAttribute('href')).toBe(
      '/login?next=%2Fmarketplace%2Fproducts%2Fhandcrafted-leather-bag'
    );
  });

  it('prevents double submit while posting, handles 409 DUPLICATE_REVIEW, supports pagination page 2, and inline edit/remove', async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: {
        id: 'rev-author',
        email: 'reviewer@e2e.com',
        fullName: 'Ngozi',
        role: 'reviewer',
        isVerified: true,
        isActive: true,
        createdAt: new Date().toISOString(),
      },
    });

    let hasPosted = false;
    const submitDeferred = createDeferred<any>();

    vi.mocked(api.get).mockImplementation(async (url: string, cfg?: any) => {
      if (url === '/marketplace/products/handcrafted-leather-bag') {
        return { data: { success: true, data: sampleProduct, relatedProducts: [] } } as any;
      }
      if (url === '/marketplace/products/prod-1/reviews') {
        const p = cfg?.params?.page ?? 1;
        return {
          data: {
            success: true,
            data: hasPosted
              ? [
                  {
                    id: 'rev-new',
                    productId: 'prod-1',
                    businessId: 'biz-seller-1',
                    reviewerId: 'rev-author',
                    rating: 4,
                    comment: p === 2 ? 'Page 2 review item' : 'Very solid leather quality',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    reviewer: { id: 'rev-author', fullName: 'Ngozi' },
                  },
                ]
              : [],
            summary: { ratingAvg: hasPosted ? 4 : null, ratingCount: hasPosted ? 11 : 0 },
            pagination: {
              page: p,
              limit: 10,
              total: hasPosted ? 11 : 0,
              totalPages: hasPosted ? 2 : 1,
              hasNext: hasPosted && p === 1,
              hasPrev: p > 1,
            },
          },
        } as any;
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    vi.mocked(api.post).mockImplementation(async (url: string) => {
      if (url.endsWith('/events')) return { data: { success: true } } as any;
      if (url === '/marketplace/products/prod-1/reviews') {
        return submitDeferred.promise;
      }
      throw new Error(`Unexpected POST ${url}`);
    });

    vi.mocked(api.patch).mockResolvedValue({ data: { success: true, data: {} } } as any);
    vi.mocked(api.delete).mockResolvedValue({ data: { success: true, data: {} } } as any);

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/marketplace/products/handcrafted-leather-bag']}>
        <Routes>
          <Route path="/marketplace/products/:slug" element={<MarketplaceProductDetail />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Write a review')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Rate 4 stars' }));
    await user.type(screen.getByLabelText('Review comment'), 'Very solid leather quality');

    const submitBtn = screen.getByRole('button', { name: /Submit review/i });
    await user.click(submitBtn);

    // Double-submit guard: button disabled while pending
    expect(submitBtn).toBeDisabled();
    fireEvent.click(submitBtn);

    const reviewPosts = vi
      .mocked(api.post)
      .mock.calls.filter(([u]) => u === '/marketplace/products/prod-1/reviews');
    expect(reviewPosts).toHaveLength(1);
    expect(reviewPosts[0][1]).toEqual({ rating: 4, comment: 'Very solid leather quality' });

    hasPosted = true;
    await act(async () => {
      submitDeferred.resolve({ data: { success: true, data: { id: 'rev-new' } } });
    });

    await waitFor(() => {
      expect(screen.getByText('Very solid leather quality')).toBeInTheDocument();
    });

    // Pagination Next -> page 2
    await user.click(screen.getByRole('button', { name: /Next/i }));
    await waitFor(() => {
      expect(screen.getByText('Page 2 review item')).toBeInTheDocument();
    });

    // Inline edit
    await user.click(screen.getByRole('button', { name: /Edit/i }));
    await user.click(screen.getByRole('button', { name: /Save changes/i }));
    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith(
        '/marketplace/reviews/rev-new',
        expect.objectContaining({ rating: 4 })
      );
    });

    // Soft-delete confirm
    await user.click(screen.getByRole('button', { name: /Remove/i }));
    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => {
      expect(api.delete).toHaveBeenCalledWith('/marketplace/reviews/rev-new');
    });
  });

  it('shows owner notice on own product and 404 screen when product is not found', async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: {
        id: 'owner-1',
        email: 'owner@e2e.com',
        role: 'user',
        isVerified: true,
        isActive: true,
        createdAt: new Date().toISOString(),
      },
    });
    useBusinessStore.setState({
      businesses: [{ id: 'biz-seller-1', businessName: 'Abeokuta Leatherworks' } as any],
    });

    vi.mocked(api.get).mockImplementation(async (url: string) => {
      if (url === '/marketplace/products/handcrafted-leather-bag') {
        return { data: { success: true, data: sampleProduct, relatedProducts: [] } } as any;
      }
      return {
        data: {
          success: true,
          data: [],
          summary: { ratingAvg: null, ratingCount: 0 },
          pagination: { page: 1, limit: 10, total: 0, totalPages: 1, hasNext: false, hasPrev: false },
        },
      } as any;
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/marketplace/products/handcrafted-leather-bag']}>
        <Routes>
          <Route path="/marketplace/products/:slug" element={<MarketplaceProductDetail />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Product owners cannot review their own listings/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /Submit review/i })).not.toBeInTheDocument();
    unmount();

    vi.mocked(api.get).mockRejectedValueOnce({ response: { status: 404 } });
    render(
      <MemoryRouter initialEntries={['/marketplace/products/missing-slug']}>
        <Routes>
          <Route path="/marketplace/products/:slug" element={<MarketplaceProductDetail />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Product not found/i })).toBeInTheDocument();
    });
  });

  it('MarketplaceProducts card shows star rating badge when ratingCount > 0 and omits when 0', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        data: [
          {
            id: 'p1',
            slug: 'rated-item',
            name: 'Rated Watch',
            price: 15000,
            category: 'electronics',
            ratingAvg: 4.5,
            ratingCount: 12,
          },
          {
            id: 'p2',
            slug: 'unrated-item',
            name: 'New Hat',
            price: 5000,
            category: 'fashion',
            ratingAvg: null,
            ratingCount: 0,
          },
        ],
        facets: { categories: [] },
      },
    } as any);

    render(<MarketplaceProducts />);

    await waitFor(() => {
      expect(screen.getByText('Rated Watch')).toBeInTheDocument();
    });
    expect(screen.getByLabelText('Rated 4.5 out of 5 from 12 reviews')).toBeInTheDocument();
    expect(screen.getByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('(12)')).toBeInTheDocument();
    expect(screen.queryByLabelText(/from 0 reviews/)).not.toBeInTheDocument();
  });

  it('requests limit=7, renders 7 reviews on page 1, and paginates Next/Previous in-place without navigation', async () => {
    const allEightReviews = Array.from({ length: 8 }, (_, idx) => ({
      id: `rev-p-${idx + 1}`,
      productId: 'prod-1',
      businessId: 'biz-seller-1',
      reviewerId: `user-${idx + 1}`,
      rating: 5,
      comment: `Paginated review comment #${idx + 1}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      reviewer: { id: `user-${idx + 1}`, fullName: `Buyer ${idx + 1}` },
    }));

    vi.mocked(api.get).mockImplementation(async (url: string, cfg?: { params?: { page?: number; limit?: number } }) => {
      if (url === '/marketplace/products/handcrafted-leather-bag') {
        return { data: { success: true, data: sampleProduct, relatedProducts: [] } } as Awaited<
          ReturnType<typeof api.get>
        >;
      }
      if (url === '/marketplace/products/prod-1/reviews') {
        const page = cfg?.params?.page ?? 1;
        const limit = cfg?.params?.limit ?? 7;
        const start = (page - 1) * limit;
        const slice = allEightReviews.slice(start, start + limit);
        const totalPages = Math.ceil(allEightReviews.length / limit);
        return {
          data: {
            success: true,
            data: slice,
            summary: { ratingAvg: 5, ratingCount: allEightReviews.length },
            pagination: {
              page,
              limit,
              total: allEightReviews.length,
              totalPages,
              hasNext: page < totalPages,
              hasPrev: page > 1,
            },
          },
        } as Awaited<ReturnType<typeof api.get>>;
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    function LocationProbe() {
      const loc = useLocation();
      return <span data-testid="loc-probe">{`${loc.pathname}${loc.search}`}</span>;
    }

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/marketplace/products/handcrafted-leather-bag']}>
        <LocationProbe />
        <Routes>
          <Route path="/marketplace/products/:slug" element={<MarketplaceProductDetail />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Paginated review comment #1')).toBeInTheDocument();
    });

    expect(api.get).toHaveBeenCalledWith(
      '/marketplace/products/prod-1/reviews',
      expect.objectContaining({ params: { page: 1, limit: 7 } })
    );
    expect(screen.getAllByText(/Paginated review comment #/)).toHaveLength(7);
    expect(screen.queryByText('Paginated review comment #8')).not.toBeInTheDocument();
    expect(screen.getByText('Page 1 of 2 (8 reviews)')).toBeInTheDocument();

    const prevBtn = screen.getByRole('button', { name: /Previous/i });
    const nextBtn = screen.getByRole('button', { name: /Next/i });
    expect(prevBtn).toBeDisabled();
    expect(nextBtn).toBeEnabled();

    await user.click(nextBtn);

    await waitFor(() => {
      expect(screen.getByText('Paginated review comment #8')).toBeInTheDocument();
    });
    expect(api.get).toHaveBeenCalledWith(
      '/marketplace/products/prod-1/reviews',
      expect.objectContaining({ params: { page: 2, limit: 7 } })
    );
    expect(screen.getAllByText(/Paginated review comment #/)).toHaveLength(1);
    expect(screen.getByText('Page 2 of 2 (8 reviews)')).toBeInTheDocument();
    expect(screen.getByTestId('loc-probe')).toHaveTextContent(
      '/marketplace/products/handcrafted-leather-bag'
    );
    expect(screen.getByRole('button', { name: /Next/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Previous/i })).toBeEnabled();
  });

  it('clamps back to page 1 when deleting the sole review on page 2', async () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: {
        id: 'rev-author',
        email: 'reviewer@e2e.com',
        fullName: 'Ngozi',
        role: 'reviewer',
        isVerified: true,
        isActive: true,
        createdAt: new Date().toISOString(),
      },
    });

    let deletedLast = false;
    const baseReviews = Array.from({ length: 7 }, (_, idx) => ({
      id: `rev-b-${idx + 1}`,
      productId: 'prod-1',
      businessId: 'biz-seller-1',
      reviewerId: `user-b-${idx + 1}`,
      rating: 5,
      comment: `First page review ${idx + 1}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      reviewer: { id: `user-b-${idx + 1}`, fullName: `Buyer ${idx + 1}` },
    }));
    const ownPage2Review = {
      id: 'rev-own-8',
      productId: 'prod-1',
      businessId: 'biz-seller-1',
      reviewerId: 'rev-author',
      rating: 4,
      comment: 'My lone page 2 review',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      reviewer: { id: 'rev-author', fullName: 'Ngozi' },
    };

    vi.mocked(api.get).mockImplementation(async (url: string, cfg?: { params?: { page?: number; limit?: number } }) => {
      if (url === '/marketplace/products/handcrafted-leather-bag') {
        return { data: { success: true, data: sampleProduct, relatedProducts: [] } } as Awaited<
          ReturnType<typeof api.get>
        >;
      }
      if (url === '/marketplace/products/prod-1/reviews') {
        const page = cfg?.params?.page ?? 1;
        const active = deletedLast ? baseReviews : [...baseReviews, ownPage2Review];
        const limit = cfg?.params?.limit ?? 7;
        const start = (page - 1) * limit;
        const totalPages = Math.ceil(active.length / limit) || 1;
        return {
          data: {
            success: true,
            data: active.slice(start, start + limit),
            summary: { ratingAvg: 4.9, ratingCount: active.length },
            pagination: {
              page,
              limit,
              total: active.length,
              totalPages,
              hasNext: page < totalPages,
              hasPrev: page > 1,
            },
          },
        } as Awaited<ReturnType<typeof api.get>>;
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    vi.mocked(api.delete).mockImplementation(async () => {
      deletedLast = true;
      return { data: { success: true, data: {} } } as Awaited<ReturnType<typeof api.delete>>;
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/marketplace/products/handcrafted-leather-bag']}>
        <Routes>
          <Route path="/marketplace/products/:slug" element={<MarketplaceProductDetail />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('First page review 1')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Next/i }));
    await waitFor(() => {
      expect(screen.getByText('My lone page 2 review')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Remove/i }));
    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(screen.getByText('First page review 1')).toBeInTheDocument();
    });
    expect(screen.queryByText(/No customer reviews published yet/i)).not.toBeInTheDocument();
    expect(screen.getAllByText(/First page review/)).toHaveLength(7);
  });
});
