import { create } from 'zustand';

import api, { getErrorMessage } from '@/lib/axios.ts';
import type { MarketplaceCategoryItem } from '@/types/index.ts';

/**
 * Fallback built-in category catalog mirroring the database seed migration
 * so SME product forms and category badges render cleanly even if the public
 * categories request has not settled or fails temporarily.
 */
export const DEFAULT_MARKETPLACE_CATEGORIES: MarketplaceCategoryItem[] = [
  {
    slug: 'fashion',
    label: 'Fashion & Apparel',
    description: 'Clothing, footwear, and fashion accessories.',
    defaultProductType: null,
    sortOrder: 1,
    attributeDefinitions: [
      {
        key: 'size',
        label: 'Size',
        type: 'text',
        required: true,
        maxLength: 20,
        placeholder: 'e.g. S, M, L, XL, 42',
        filterable: false,
        sortOrder: 1,
      },
      {
        key: 'color',
        label: 'Color',
        type: 'text',
        required: true,
        maxLength: 50,
        placeholder: 'e.g. Black, Navy, Brown',
        filterable: false,
        sortOrder: 2,
      },
      {
        key: 'material',
        label: 'Material',
        type: 'text',
        required: false,
        maxLength: 100,
        placeholder: 'e.g. Cotton, Linen',
        filterable: false,
        sortOrder: 3,
      },
      {
        key: 'gender',
        label: 'Gender',
        type: 'select',
        required: false,
        options: ['men', 'women', 'unisex', 'kids'],
        defaultValue: 'unisex',
        filterable: true,
        sortOrder: 4,
      },
    ],
  },
  {
    slug: 'bags',
    label: 'Bags & Luggage',
    description: 'Handbags, backpacks, travel bags, and luggage.',
    defaultProductType: null,
    sortOrder: 2,
    attributeDefinitions: [
      {
        key: 'bagType',
        label: 'Bag Type',
        type: 'text',
        required: false,
        maxLength: 50,
        placeholder: 'e.g. Backpack, Tote, Duffle',
        filterable: false,
        sortOrder: 1,
      },
      {
        key: 'material',
        label: 'Material',
        type: 'text',
        required: true,
        maxLength: 100,
        placeholder: 'e.g. Leather, Canvas, Nylon',
        filterable: true,
        sortOrder: 2,
      },
      {
        key: 'color',
        label: 'Color',
        type: 'text',
        required: false,
        maxLength: 50,
        placeholder: 'e.g. Black, Brown',
        filterable: false,
        sortOrder: 3,
      },
      {
        key: 'compartments',
        label: 'Compartments',
        type: 'number',
        required: false,
        integer: true,
        min: 1,
        placeholder: 'e.g. 3',
        filterable: false,
        sortOrder: 4,
      },
    ],
  },
  {
    slug: 'electronics',
    label: 'Electronics & Gadgets',
    description: 'Consumer electronics, audio, computers, and accessories.',
    defaultProductType: null,
    sortOrder: 3,
    attributeDefinitions: [
      {
        key: 'brand',
        label: 'Brand',
        type: 'text',
        required: true,
        maxLength: 100,
        placeholder: 'e.g. Sony, Apple, Samsung',
        filterable: true,
        sortOrder: 1,
      },
      {
        key: 'model',
        label: 'Model / Reference',
        type: 'text',
        required: false,
        maxLength: 100,
        placeholder: 'e.g. WH-1000XM5',
        filterable: false,
        sortOrder: 2,
      },
      {
        key: 'warrantyMonths',
        label: 'Warranty (Months)',
        type: 'number',
        required: false,
        integer: true,
        min: 0,
        placeholder: 'e.g. 12',
        filterable: false,
        sortOrder: 3,
      },
      {
        key: 'color',
        label: 'Color',
        type: 'text',
        required: false,
        maxLength: 50,
        placeholder: 'e.g. Black, Silver',
        filterable: false,
        sortOrder: 4,
      },
    ],
  },
  {
    slug: 'furniture',
    label: 'Home & Furniture',
    description: 'Home furnishings, office furniture, and decor.',
    defaultProductType: null,
    sortOrder: 4,
    attributeDefinitions: [
      {
        key: 'material',
        label: 'Primary Material',
        type: 'text',
        required: true,
        maxLength: 100,
        placeholder: 'e.g. Wood, Metal',
        filterable: true,
        sortOrder: 1,
      },
      {
        key: 'dimensions',
        label: 'Dimensions',
        type: 'text',
        required: false,
        maxLength: 100,
        placeholder: 'e.g. 120x60x75 cm',
        filterable: false,
        sortOrder: 2,
      },
      {
        key: 'color',
        label: 'Color',
        type: 'text',
        required: false,
        maxLength: 50,
        placeholder: 'e.g. Walnut, Black',
        filterable: false,
        sortOrder: 3,
      },
      {
        key: 'assemblyRequired',
        label: 'Assembly Required',
        type: 'boolean',
        required: false,
        filterable: false,
        sortOrder: 4,
      },
    ],
  },
  {
    slug: 'food',
    label: 'Food & Groceries',
    description: 'Packaged food items, pantry staples, and groceries.',
    defaultProductType: null,
    sortOrder: 5,
    attributeDefinitions: [
      {
        key: 'brand',
        label: 'Brand',
        type: 'text',
        required: false,
        maxLength: 100,
        placeholder: 'e.g. Mama Gold',
        filterable: false,
        sortOrder: 1,
      },
      {
        key: 'weightKg',
        label: 'Weight (kg)',
        type: 'number',
        required: false,
        integer: false,
        min: 0,
        placeholder: 'e.g. 2.5',
        filterable: false,
        sortOrder: 2,
      },
      {
        key: 'shelfLifeDays',
        label: 'Shelf Life (Days)',
        type: 'number',
        required: false,
        integer: true,
        min: 1,
        placeholder: 'e.g. 30',
        filterable: false,
        sortOrder: 3,
      },
      {
        key: 'storageRequirement',
        label: 'Storage Requirement',
        type: 'select',
        required: false,
        options: ['ambient', 'chilled', 'frozen'],
        filterable: true,
        sortOrder: 4,
      },
      {
        key: 'perishable',
        label: 'Perishable',
        type: 'boolean',
        required: false,
        filterable: true,
        sortOrder: 5,
      },
    ],
  },
  {
    slug: 'books',
    label: 'Books & Stationery',
    description: 'Books, textbooks, notebooks, and stationery.',
    defaultProductType: null,
    sortOrder: 6,
    attributeDefinitions: [
      {
        key: 'author',
        label: 'Author',
        type: 'text',
        required: true,
        maxLength: 120,
        placeholder: 'e.g. Chinua Achebe',
        filterable: false,
        sortOrder: 1,
      },
      {
        key: 'publisher',
        label: 'Publisher',
        type: 'text',
        required: false,
        maxLength: 120,
        placeholder: 'e.g. Penguin',
        filterable: false,
        sortOrder: 2,
      },
      {
        key: 'binding',
        label: 'Binding',
        type: 'select',
        required: false,
        options: ['paperback', 'hardcover', 'spiral', 'ebook'],
        filterable: true,
        sortOrder: 3,
      },
      {
        key: 'pages',
        label: 'Pages',
        type: 'number',
        required: false,
        integer: true,
        min: 1,
        placeholder: 'e.g. 320',
        filterable: false,
        sortOrder: 4,
      },
      {
        key: 'language',
        label: 'Language',
        type: 'text',
        required: false,
        maxLength: 50,
        placeholder: 'e.g. English',
        filterable: false,
        sortOrder: 5,
      },
    ],
  },
  {
    slug: 'services',
    label: 'Professional Services',
    description: 'Consulting, creative, technical, and local services.',
    defaultProductType: 'service',
    sortOrder: 7,
    attributeDefinitions: [
      {
        key: 'serviceType',
        label: 'Service Type',
        type: 'text',
        required: true,
        maxLength: 120,
        placeholder: 'e.g. Tax Consulting, Design',
        filterable: false,
        sortOrder: 1,
      },
      {
        key: 'deliveryFormat',
        label: 'Delivery Format',
        type: 'select',
        required: false,
        options: ['in_person', 'remote', 'hybrid'],
        defaultValue: 'remote',
        filterable: true,
        sortOrder: 2,
      },
      {
        key: 'estimatedDuration',
        label: 'Estimated Duration',
        type: 'text',
        required: false,
        maxLength: 100,
        placeholder: 'e.g. 60 mins, 2 days',
        filterable: false,
        sortOrder: 3,
      },
    ],
  },
  {
    slug: 'other',
    label: 'Other Products',
    description: 'General items and listings outside standard categories.',
    defaultProductType: null,
    sortOrder: 8,
    attributeDefinitions: [],
  },
];

export type CategoriesLoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

type MarketplaceCategoriesState = {
  categories: MarketplaceCategoryItem[];
  status: CategoriesLoadStatus;
  error: string | null;
  fetchCategories: (force?: boolean) => Promise<MarketplaceCategoryItem[]>;
};

let inFlightCategoriesRequest: Promise<MarketplaceCategoryItem[]> | null = null;

function sortCategories(items: MarketplaceCategoryItem[]): MarketplaceCategoryItem[] {
  return [...items].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label),
  );
}

/**
 * Looks up a category definition by slug from the provided list, falling
 * back to the built-in default catalog if not found in an active slice.
 */
export function getCategoryBySlug(
  slug: string,
  categories?: MarketplaceCategoryItem[],
): MarketplaceCategoryItem | undefined {
  if (!slug) return undefined;
  return (
    categories?.find((c) => c.slug === slug) ??
    DEFAULT_MARKETPLACE_CATEGORIES.find((c) => c.slug === slug)
  );
}

/**
 * Resolves a human-readable category label for a slug with raw slug fallback.
 */
export function getCategoryLabel(
  slug: string,
  categories?: MarketplaceCategoryItem[],
): string {
  const match = getCategoryBySlug(slug, categories);
  return match?.label || slug;
}

/**
 * Dedicated Zustand store for global active marketplace categories.
 * Kept separate from `useMarketplaceStore` so logging out of a user account
 * never wipes shared reference category definitions.
 */
export const useMarketplaceCategoriesStore = create<MarketplaceCategoriesState>(
  (set, get) => ({
    categories: DEFAULT_MARKETPLACE_CATEGORIES,
    status: 'idle',
    error: null,

    fetchCategories: async (force = false) => {
      const current = get();
      if (!force && current.status === 'loaded') {
        return current.categories;
      }

      if (inFlightCategoriesRequest) {
        return inFlightCategoriesRequest;
      }

      set({ status: 'loading', error: null });

      inFlightCategoriesRequest = (async () => {
        try {
          const { data } = await api.get<{
            success?: boolean;
            data?: MarketplaceCategoryItem[];
          }>('/marketplace/categories');

          const fetched = Array.isArray(data?.data) ? data.data : [];
          if (fetched.length > 0) {
            const sorted = sortCategories(fetched);
            set({
              categories: sorted,
              status: 'loaded',
              error: null,
            });
            return sorted;
          }

          set({
            categories: DEFAULT_MARKETPLACE_CATEGORIES,
            status: 'loaded',
            error: null,
          });
          return DEFAULT_MARKETPLACE_CATEGORIES;
        } catch (err: unknown) {
          const message = getErrorMessage(
            err,
            'Failed to load marketplace categories',
          );
          set({
            status: 'error',
            error: message,
          });
          return get().categories;
        } finally {
          inFlightCategoriesRequest = null;
        }
      })();

      return inFlightCategoriesRequest;
    },
  }),
);
