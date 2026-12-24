import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import api from '@/lib/axios.ts';
import ReviewsPanel from '@/components/marketplace/ReviewsPanel.tsx';

vi.mock('@/lib/axios.ts', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
  getErrorMessage: (err: any, fallback?: string) =>
    err?.response?.data?.error?.message || err?.message || fallback || 'Error',
}));

const sampleReview = {
  id: 'rev-101',
  productId: 'prod-101',
  businessId: 'biz-101',
  reviewerId: 'user-99',
  rating: 4,
  comment: 'Fast shipping, slight dent on box.',
  ownerReply: null,
  ownerRepliedAt: null,
  flaggedAt: null,
  flagReason: null,
  hiddenAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  reviewer: { id: 'user-99', fullName: 'Chidi Nwosu' },
  product: {
    id: 'prod-101',
    name: 'Wireless Keyboard',
    slug: 'wireless-keyboard',
    images: [],
    status: 'approved',
  },
};

describe('Phase 5 QA Hunter: Seller ReviewsPanel (List, Reply, Flag Modal, Filters)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders empty state cleanly and retries on API error', async () => {
    vi.mocked(api.get)
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce({
        data: {
          data: [],
          pagination: { page: 1, limit: 10, total: 0, totalPages: 1, hasNext: false, hasPrev: false },
        },
      } as any);

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ReviewsPanel businessId="biz-101" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Network down');
    });

    await user.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/No customer reviews yet for your marketplace products/i)
      ).toBeInTheDocument();
    });
  });

  it('supports inline seller reply and Modal flag submission (footer-outside-form contract)', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        data: [sampleReview],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
      },
    } as any);

    vi.mocked(api.post).mockImplementation(async (url: string, body: any) => {
      if (url.endsWith('/reply')) {
        return {
          data: {
            data: {
              ...sampleReview,
              ownerReply: body.reply,
              ownerRepliedAt: new Date().toISOString(),
            },
          },
        } as any;
      }
      if (url.endsWith('/flag')) {
        return {
          data: {
            data: {
              ...sampleReview,
              flaggedAt: new Date().toISOString(),
              flagReason: body.reason,
            },
          },
        } as any;
      }
      throw new Error(`Unexpected POST ${url}`);
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ReviewsPanel businessId="biz-101" />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Wireless Keyboard')).toBeInTheDocument();
    });
    expect(screen.getByText('Fast shipping, slight dent on box.')).toBeInTheDocument();

    // 1. Reply inline
    await user.click(screen.getByRole('button', { name: /^Reply$/i }));
    await user.type(screen.getByLabelText(/Public Seller Reply/i), 'Thanks for ordering!');
    await user.click(screen.getByRole('button', { name: /Post reply/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/marketplace/reviews/rev-101/reply', {
        reply: 'Thanks for ordering!',
      });
      expect(screen.getByText('Thanks for ordering!')).toBeInTheDocument();
    });

    // 2. Flag via Modal (verifies form="flag-review-form" triggers submit from Modal footer!)
    await user.click(screen.getByRole('button', { name: /^Flag$/i }));
    await user.type(screen.getByLabelText(/Reason for flagging/i), 'Spam solicitation in comment');
    await user.click(screen.getByRole('button', { name: /Submit flag/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/marketplace/reviews/rev-101/flag', {
        reason: 'Spam solicitation in comment',
      });
      expect(screen.getByText(/Flag reason: Spam solicitation in comment/)).toBeInTheDocument();
    });

    // 3. Filter pill triggers flagged query param
    await user.click(screen.getByRole('button', { name: /flagged/i }));
    await waitFor(() => {
      expect(api.get).toHaveBeenLastCalledWith('/marketplace/businesses/biz-101/reviews', {
        params: { page: 1, limit: 10, flagged: true },
        signal: expect.any(AbortSignal),
      });
    });
  });

  it('filters by selected productId, resets page to 1, composes with status filter, and omits dropdown when products absent/empty', async () => {
    const productList = [
      { id: 'prod-101', name: 'Wireless Keyboard' },
      { id: 'prod-202', name: 'USB-C Hub' },
    ];

    vi.mocked(api.get).mockImplementation(async (_url: string, cfg?: { params?: Record<string, unknown> }) => {
      const p = Number(cfg?.params?.page ?? 1);
      return {
        data: {
          data: [sampleReview],
          pagination: {
            page: p,
            limit: 10,
            total: 12,
            totalPages: 2,
            hasNext: p < 2,
            hasPrev: p > 1,
          },
        },
      } as Awaited<ReturnType<typeof api.get>>;
    });

    const user = userEvent.setup();
    const { rerender } = render(
      <MemoryRouter>
        <ReviewsPanel businessId="biz-101" products={[]} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Wireless Keyboard')).toBeInTheDocument();
    });
    expect(screen.queryByRole('combobox', { name: /Filter reviews by product/i })).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <ReviewsPanel businessId="biz-101" products={productList} />
      </MemoryRouter>
    );

    const select = screen.getByRole('combobox', { name: /Filter reviews by product/i });
    expect(select).toHaveValue('');

    // Advance to page 2 first so we prove selecting a product resets page back to 1
    await user.click(screen.getByRole('button', { name: /Next/i }));
    await waitFor(() => {
      expect(api.get).toHaveBeenLastCalledWith('/marketplace/businesses/biz-101/reviews', {
        params: { page: 2, limit: 10 },
        signal: expect.any(AbortSignal),
      });
    });

    await user.selectOptions(select, 'prod-202');
    await waitFor(() => {
      expect(api.get).toHaveBeenLastCalledWith('/marketplace/businesses/biz-101/reviews', {
        params: { page: 1, limit: 10, productId: 'prod-202' },
        signal: expect.any(AbortSignal),
      });
    });

    // Composes with flagged tab
    await user.click(screen.getByRole('button', { name: /flagged/i }));
    await waitFor(() => {
      expect(api.get).toHaveBeenLastCalledWith('/marketplace/businesses/biz-101/reviews', {
        params: { page: 1, limit: 10, flagged: true, productId: 'prod-202' },
        signal: expect.any(AbortSignal),
      });
    });

    // Resetting back to "All products" removes productId param
    await user.selectOptions(select, '');
    await waitFor(() => {
      expect(api.get).toHaveBeenLastCalledWith('/marketplace/businesses/biz-101/reviews', {
        params: { page: 1, limit: 10, flagged: true },
        signal: expect.any(AbortSignal),
      });
    });
  });

  it('resets page and filters when switching businessId and surfaces 403 isolation error without leaking reviews', async () => {
    vi.mocked(api.get).mockImplementation(async (url: string) => {
      if (url.includes('biz-foreign')) {
        throw { response: { status: 403, data: { error: { message: 'Access denied to this business' } } } };
      }
      return {
        data: {
          data: [sampleReview],
          pagination: { page: 1, limit: 10, total: 12, totalPages: 2, hasNext: true, hasPrev: false },
        },
      } as Awaited<ReturnType<typeof api.get>>;
    });

    const user = userEvent.setup();
    const { rerender } = render(
      <MemoryRouter>
        <ReviewsPanel
          businessId="biz-101"
          products={[{ id: 'prod-101', name: 'Wireless Keyboard' }]}
        />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Wireless Keyboard')).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByRole('combobox', { name: /Filter reviews by product/i }), 'prod-101');
    await user.click(screen.getByRole('button', { name: /flagged/i }));
    await waitFor(() => {
      expect(api.get).toHaveBeenLastCalledWith('/marketplace/businesses/biz-101/reviews', {
        params: { page: 1, limit: 10, flagged: true, productId: 'prod-101' },
        signal: expect.any(AbortSignal),
      });
    });

    // Switch to Seller's second business -> filter/productFilter/page must reset immediately
    rerender(
      <MemoryRouter>
        <ReviewsPanel
          businessId="biz-202"
          products={[{ id: 'prod-999', name: 'Desk Lamp' }]}
        />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(api.get).toHaveBeenLastCalledWith('/marketplace/businesses/biz-202/reviews', {
        params: { page: 1, limit: 10 },
        signal: expect.any(AbortSignal),
      });
    });
    expect(screen.getByRole('combobox', { name: /Filter reviews by product/i })).toHaveValue('');

    // Foreign business returns 403 -> alert shown, zero review items rendered
    rerender(
      <MemoryRouter>
        <ReviewsPanel businessId="biz-foreign" />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Access denied to this business');
    });
    expect(screen.queryByText('Fast shipping, slight dent on box.')).not.toBeInTheDocument();
  });
});
