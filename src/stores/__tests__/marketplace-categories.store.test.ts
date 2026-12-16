import { beforeEach, describe, expect, it, vi } from 'vitest';

import api from '@/lib/axios.ts';
import {
  DEFAULT_MARKETPLACE_CATEGORIES,
  getCategoryBySlug,
  getCategoryLabel,
  useMarketplaceCategoriesStore,
} from '@/stores/marketplace-categories.store.ts';
import { useMarketplaceStore } from '@/stores/marketplace.store.ts';
import type { MarketplaceCategoryItem } from '@/types/index.ts';

vi.mock('@/lib/axios.ts', () => ({
  default: {
    get: vi.fn(),
  },
  getErrorMessage: vi.fn((err: unknown, fallback?: string) =>
    err instanceof Error ? err.message : fallback || 'Error',
  ),
}));

const CUSTOM_CATEGORY: MarketplaceCategoryItem = {
  slug: 'phones-tablets',
  label: 'Phones & Tablets',
  description: 'Smartphones and tablets',
  defaultProductType: 'physical',
  sortOrder: 9,
  attributeDefinitions: [
    {
      key: 'brand',
      label: 'Brand',
      type: 'text',
      required: true,
      maxLength: 80,
      filterable: true,
      sortOrder: 1,
    },
  ],
};

describe('useMarketplaceCategoriesStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useMarketplaceCategoriesStore.setState({
      categories: DEFAULT_MARKETPLACE_CATEGORIES,
      status: 'idle',
      error: null,
    });
  });

  it('deduplicates concurrent fetchCategories calls and sorts fetched categories', async () => {
    let resolveApi!: (val: unknown) => void;
    vi.mocked(api.get).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveApi = resolve;
        }) as never,
    );

    const store = useMarketplaceCategoriesStore.getState();
    const p1 = store.fetchCategories();
    const p2 = store.fetchCategories();

    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.get).toHaveBeenCalledWith('/marketplace/categories');

    resolveApi({
      data: {
        success: true,
        data: [CUSTOM_CATEGORY, ...DEFAULT_MARKETPLACE_CATEGORIES],
      },
    });

    const [res1, res2] = await Promise.all([p1, p2]);
    expect(res1).toHaveLength(DEFAULT_MARKETPLACE_CATEGORIES.length + 1);
    expect(res2).toEqual(res1);
    expect(useMarketplaceCategoriesStore.getState().status).toBe('loaded');
    expect(useMarketplaceCategoriesStore.getState().categories.at(-1)?.slug).toBe(
      'phones-tablets',
    );
  });

  it('keeps categories intact when useMarketplaceStore.clear() runs on logout', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        success: true,
        data: [...DEFAULT_MARKETPLACE_CATEGORIES, CUSTOM_CATEGORY],
      },
    } as never);

    await useMarketplaceCategoriesStore.getState().fetchCategories();
    useMarketplaceStore.getState().clear();

    const stateAfterLogout = useMarketplaceCategoriesStore.getState();
    expect(stateAfterLogout.status).toBe('loaded');
    expect(stateAfterLogout.categories.some((c) => c.slug === 'phones-tablets')).toBe(
      true,
    );
  });

  it('retains fallback categories when the public endpoint fails', async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error('Network down'));

    const result = await useMarketplaceCategoriesStore.getState().fetchCategories();
    expect(result).toEqual(DEFAULT_MARKETPLACE_CATEGORIES);
    expect(useMarketplaceCategoriesStore.getState().status).toBe('error');
    expect(useMarketplaceCategoriesStore.getState().categories).toEqual(
      DEFAULT_MARKETPLACE_CATEGORIES,
    );
  });

  it('resolves category definitions and labels with raw slug fallback', () => {
    const combined = [...DEFAULT_MARKETPLACE_CATEGORIES, CUSTOM_CATEGORY];
    expect(getCategoryLabel('phones-tablets', combined)).toBe('Phones & Tablets');
    expect(getCategoryLabel('fashion', combined)).toBe('Fashion & Apparel');
    expect(getCategoryLabel('retired-slug', combined)).toBe('retired-slug');
    expect(getCategoryBySlug('electronics', combined)?.defaultProductType).toBeNull();
    expect(getCategoryBySlug('phones-tablets', combined)?.defaultProductType).toBe(
      'physical',
    );
  });
});
