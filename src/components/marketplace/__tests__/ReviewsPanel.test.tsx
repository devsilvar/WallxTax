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
});
