import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import api from '@/lib/axios.ts';
import MarketplaceProducts from '@/pages/public/MarketplaceProducts.tsx';
import {
  DEFAULT_MARKETPLACE_CATEGORIES,
  useMarketplaceCategoriesStore,
} from '@/stores/marketplace-categories.store.ts';
import type { MarketplaceCategoryItem } from '@/types/index.ts';

vi.mock('@/lib/axios.ts', () => ({
  default: {
    get: vi.fn(),
  },
  getErrorMessage: vi.fn((err: unknown, fallback?: string) =>
    err instanceof Error ? err.message : fallback || 'Error',
  ),
}));

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('QA Hunter: MarketplaceProducts URL init, race cancellation, toggle reset & XSS safety', () => {
  const initialCategoriesState = useMarketplaceCategoriesStore.getState();

  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, '', '/marketplace/products?category=phones-tablets');
    const customCat: MarketplaceCategoryItem = {
      slug: 'phones-tablets',
      label: '<script>alert(1)</script> Phones',
      description: null,
      defaultProductType: 'physical',
      sortOrder: 9,
      attributeDefinitions: [],
    };
    useMarketplaceCategoriesStore.setState({
      categories: [...DEFAULT_MARKETPLACE_CATEGORIES, customCat],
      status: 'loaded',
      error: null,
      fetchCategories: vi.fn(async () => [...DEFAULT_MARKETPLACE_CATEGORIES, customCat]),
    });
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
    useMarketplaceCategoriesStore.setState(initialCategoriesState);
  });

  it('reads initial ?category= param, drops stale out-of-order responses, toggles selected chip off cleanly, and escapes XSS text', async () => {
    const firstReq = createDeferred<{ data: { data: unknown[]; facets: { categories: unknown[] } } }>();
    const secondReq = createDeferred<{ data: { data: unknown[]; facets: { categories: unknown[] } } }>();

    vi.mocked(api.get)
      .mockReturnValueOnce(firstReq.promise as ReturnType<typeof api.get>)
      .mockReturnValueOnce(secondReq.promise as ReturnType<typeof api.get>)
      .mockResolvedValue({
        data: { data: [], facets: { categories: [] } },
      });

    const { container } = render(<MarketplaceProducts />);

    // Initial query reads ?category=phones-tablets
    expect(api.get).toHaveBeenCalledWith('/marketplace/products', {
      params: { page: 1, limit: 24, category: 'phones-tablets' },
    });

    // Type search quickly before first request settles
    fireEvent.change(screen.getByLabelText('Search products'), {
      target: { value: 'iphone' },
    });

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledTimes(2);
    });

    // Second request resolves FIRST with current data
    await act(async () => {
      secondReq.resolve({
        data: {
          data: [
            {
              id: 'new-1',
              name: 'Fresh Search Result <img src=x onerror=alert(9)>',
              price: 200000,
              category: 'phones-tablets',
            },
          ],
          facets: { categories: [] },
        },
      });
      await secondReq.promise;
    });

    await screen.findByText(/Fresh Search Result/i);
    expect(container.querySelectorAll('script')).toHaveLength(0);
    expect(container.querySelectorAll('img')).toHaveLength(0);

    // Flush stale first request inside act() so any state overwrite would synchronously commit before assertion
    await act(async () => {
      firstReq.resolve({
        data: {
          data: [{ id: 'stale-1', name: 'Stale Product Should Be Dropped', price: 100, category: 'fashion' }],
          facets: { categories: [] },
        },
      });
      await firstReq.promise;
    });

    expect(screen.queryByText('Stale Product Should Be Dropped')).not.toBeInTheDocument();
    expect(screen.getByText(/Fresh Search Result/i)).toBeInTheDocument();

    // Clicking active category chip again toggles selection back to All (no category param)
    const activeChip = screen.getByRole('button', { pressed: true });
    await act(async () => {
      fireEvent.click(activeChip);
    });

    await waitFor(() => {
      expect(api.get).toHaveBeenLastCalledWith('/marketplace/products', {
        params: { page: 1, limit: 24, search: 'iphone' },
      });
    });
  });

  it('shows clean error state on feed API failure', async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error('Network down'));
    render(<MarketplaceProducts />);
    expect(await screen.findByText('Could not load products.')).toBeInTheDocument();
  });
});
