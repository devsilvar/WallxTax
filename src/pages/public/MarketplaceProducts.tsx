import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';

import api from '@/lib/axios.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import {
  getCategoryLabel,
  useMarketplaceCategoriesStore,
} from '@/stores/marketplace-categories.store.ts';

type PublicProduct = {
  id: string;
  name: string;
  slug?: string;
  price: number | string;
  compareAtPrice?: number | string | null;
  imageUrl?: string | null;
  images?: string[] | null;
  category?: string | null;
  description?: string | null;
  ratingAvg?: number | null;
  ratingCount?: number;
};

type CategoryFacetItem = {
  slug: string;
  label?: string;
  count: number;
};

type PublicFeedResponse = {
  products?: PublicProduct[];
  items?: PublicProduct[];
  data?: PublicProduct[];
  facets?: {
    categories?: CategoryFacetItem[];
  };
};

function readInitialCategoryFromUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    return new URLSearchParams(window.location.search).get('category')?.trim() ?? '';
  } catch {
    return '';
  }
}

/**
 * Public unauthenticated marketplace catalog with search and dynamic
 * category chips backed by `useMarketplaceCategoriesStore` and feed facets.
 */
export function MarketplaceProducts() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const categories = useMarketplaceCategoriesStore((s) => s.categories);
  const categoriesStatus = useMarketplaceCategoriesStore((s) => s.status);
  const fetchCategories = useMarketplaceCategoriesStore((s) => s.fetchCategories);

  const [items, setItems] = useState<PublicProduct[]>([]);
  const [facetCounts, setFacetCounts] = useState<Map<string, number>>(
    () => new Map(),
  );
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(
    readInitialCategoryFromUrl,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    let alive = true;
    const trimmedSearch = search.trim();
    const params: Record<string, string | number> = {
      page: 1,
      limit: 24,
      ...(trimmedSearch ? { search: trimmedSearch } : {}),
      ...(selectedCategory ? { category: selectedCategory } : {}),
    };

    const loadProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<PublicFeedResponse>('/marketplace/products', {
          params,
        });
        if (!alive) return;
        const body = res.data;
        setItems(body.products || body.items || body.data || []);

        const counts = new Map<string, number>();
        if (Array.isArray(body.facets?.categories)) {
          for (const entry of body.facets.categories) {
            if (entry && typeof entry.slug === 'string') {
              counts.set(entry.slug, Number(entry.count || 0));
            }
          }
        }
        setFacetCounts(counts);
      } catch {
        if (alive) {
          setError('Could not load products.');
        }
      } finally {
        if (alive) {
          setLoading(false);
        }
      }
    };

    void loadProducts();
    return () => {
      alive = false;
    };
  }, [search, selectedCategory]);

  const showCategoryChips =
    categoriesStatus === 'loaded' && categories.length > 0;

  return (
    <main className='mx-auto max-w-6xl px-4 py-10'>
      <h1 className='text-3xl font-bold'>Marketplace</h1>

      {isAuthenticated && user?.role === 'reviewer' && (
        <div className='mt-4 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm'>
          <span className='text-gray-700'>
            Signed in as a <strong className='text-gray-900'>Marketplace Reviewer</strong>. Want to list your own products?
          </span>
          <a
            href='/become-seller'
            className='inline-flex items-center rounded-lg bg-primary-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 transition-colors'
          >
            Sell on WallX &rarr;
          </a>
        </div>
      )}

      <div className='mt-6'>
        <label htmlFor='public-marketplace-search' className='sr-only'>
          Search products
        </label>
        <input
          id='public-marketplace-search'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder='Search products…'
          className='w-full rounded-lg border px-4 py-3'
          aria-label='Search products'
        />
      </div>

      {showCategoryChips && (
        <nav
          aria-label='Product categories'
          className='mt-4 flex flex-wrap items-center gap-2'
        >
          <button
            type='button'
            aria-pressed={selectedCategory === ''}
            onClick={() => setSelectedCategory('')}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium border transition-colors ${
              selectedCategory === ''
                ? 'border-gray-900 bg-gray-900 text-white'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            All
          </button>

          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.slug;
            const facetCount = facetCounts.get(cat.slug);
            return (
              <button
                key={cat.slug}
                type='button'
                aria-pressed={isSelected}
                onClick={() =>
                  setSelectedCategory(isSelected ? '' : cat.slug)
                }
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium border transition-colors ${
                  isSelected
                    ? 'border-gray-900 bg-gray-900 text-white'
                    : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span>{cat.label}</span>
                {typeof facetCount === 'number' && facetCount > 0 && (
                  <span className='ml-1.5 text-xs opacity-75'>
                    ({facetCount})
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}

      {loading && <p className='mt-8 text-gray-500'>Loading…</p>}

      {!loading && error && <p className='mt-8 text-red-600'>{error}</p>}

      {!loading && !error && !items.length && (
        <p className='mt-8 text-gray-500'>No products found.</p>
      )}

      {!loading && !error && items.length > 0 && (
        <div className='mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3'>
          {items.map((p) => {
            const img = p.imageUrl || p.images?.[0];
            return (
              <a
                key={p.id}
                href={p.slug ? `/marketplace/products/${p.slug}` : '#'}
                className='rounded-xl border bg-white overflow-hidden hover:shadow'
              >
                {img ? (
                  <img
                    src={img}
                    alt={p.name}
                    className='h-48 w-full object-cover'
                  />
                ) : null}
                <div className='p-4'>
                  <h2 className='font-semibold'>{p.name}</h2>
                  <p className='mt-1 text-primary-700 font-bold'>{p.price}</p>
                  {typeof p.ratingCount === 'number' &&
                    p.ratingCount > 0 &&
                    typeof p.ratingAvg === 'number' && (
                      <p
                        className='mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-700'
                        aria-label={`Rated ${p.ratingAvg.toFixed(1)} out of 5 from ${p.ratingCount} reviews`}
                      >
                        <Star className='h-3.5 w-3.5 fill-amber-400 text-amber-400' />
                        <span>{p.ratingAvg.toFixed(1)}</span>
                        <span className='text-gray-500 font-normal'>({p.ratingCount})</span>
                      </p>
                    )}
                  {p.category ? (
                    <p className='text-xs text-gray-500'>
                      {getCategoryLabel(p.category, categories)}
                    </p>
                  ) : null}
                </div>
              </a>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default MarketplaceProducts;
