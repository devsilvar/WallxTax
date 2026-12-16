import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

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

const CUSTOM_PHONE_CATEGORY: MarketplaceCategoryItem = {
  slug: 'phones-tablets',
  label: 'Phones & Tablets',
  description: 'Smartphones and tablets',
  defaultProductType: 'physical',
  sortOrder: 9,
  attributeDefinitions: [],
};

describe('MarketplaceProducts public catalog page', () => {
  const initialCategoriesState = useMarketplaceCategoriesStore.getState();

  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, '', '/marketplace/products');
    useMarketplaceCategoriesStore.setState({
      categories: DEFAULT_MARKETPLACE_CATEGORIES,
      status: 'idle',
      error: null,
      fetchCategories: vi.fn(async () => {
        const list = [...DEFAULT_MARKETPLACE_CATEGORIES, CUSTOM_PHONE_CATEGORY];
        useMarketplaceCategoriesStore.setState({
          categories: list,
          status: 'loaded',
          error: null,
        });
        return list;
      }),
    });

    vi.mocked(api.get).mockResolvedValue({
      data: {
        data: [
          {
            id: 'prod-1',
            slug: 'iphone-15-pro',
            name: 'iPhone 15 Pro',
            price: 1200000,
            category: 'phones-tablets',
            images: [],
          },
        ],
        facets: {
          categories: [
            { slug: 'fashion', label: 'Fashion & Apparel', count: 5 },
            { slug: 'phones-tablets', label: 'Phones & Tablets', count: 3 },
          ],
        },
      },
    } as never);
  });

  afterEach(() => {
    useMarketplaceCategoriesStore.setState(initialCategoriesState);
  });

  it('renders category chips with facet counts, resolves card category labels, and composes category with search', async () => {
    render(<MarketplaceProducts />);

    await waitFor(() => {
      expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
    });

    const nav = screen.getByRole('navigation', { name: 'Product categories' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    const phonesChip = screen.getByRole('button', {
      name: /Phones & Tablets/i,
    });
    expect(phonesChip).toHaveTextContent('(3)');
    expect(screen.getAllByText('Phones & Tablets').length).toBeGreaterThanOrEqual(2);

    // Selecting category chip refetches with category param
    fireEvent.click(phonesChip);
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/marketplace/products', {
        params: { page: 1, limit: 24, category: 'phones-tablets' },
      });
    });

    // Typing search composes both search and category params
    fireEvent.change(screen.getByLabelText('Search products'), {
      target: { value: 'iPhone' },
    });
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/marketplace/products', {
        params: {
          page: 1,
          limit: 24,
          search: 'iPhone',
          category: 'phones-tablets',
        },
      });
    });

    // Clicking All clears category filter while keeping search
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/marketplace/products', {
        params: { page: 1, limit: 24, search: 'iPhone' },
      });
      expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    });
  });

  it('hides category chips cleanly when categories fetch fails while keeping grid intact', async () => {
    useMarketplaceCategoriesStore.setState({
      categories: DEFAULT_MARKETPLACE_CATEGORIES,
      status: 'error',
      error: 'Categories service unreachable',
      fetchCategories: vi.fn(async () => {
        useMarketplaceCategoriesStore.setState({
          status: 'error',
          error: 'Categories service unreachable',
        });
        return DEFAULT_MARKETPLACE_CATEGORIES;
      }),
    });

    render(<MarketplaceProducts />);

    await waitFor(() => {
      expect(screen.getByText('iPhone 15 Pro')).toBeInTheDocument();
      expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    });
    expect(
      screen.queryByRole('navigation', { name: 'Product categories' }),
    ).not.toBeInTheDocument();
  });
});
