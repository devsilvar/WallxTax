import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import api from '@/lib/axios.ts';
import Inventory from '@/pages/Inventory.tsx';
import { useBusinessStore } from '@/stores/business.store.ts';
import { useMarketplaceStore } from '@/stores/marketplace.store.ts';
import {
  DEFAULT_MARKETPLACE_CATEGORIES,
  useMarketplaceCategoriesStore,
} from '@/stores/marketplace-categories.store.ts';
import type { MarketplaceProduct } from '@/types/index.ts';

vi.mock('@/components/marketplace/MarketplaceAnalyticsPanel.tsx', () => ({
  default: () => <div data-testid='mock-analytics-panel' />,
}));

vi.mock('@/components/marketplace/ProductModal.tsx', () => ({
  default: ({ isOpen, product, onSave, onClose }: any) => {
    if (!isOpen) return null;
    return (
      <div
        data-testid='mock-product-modal'
        data-editing={product ? 'true' : 'false'}
        data-product-id={product?.id || ''}
      >
        <button
          type='button'
          data-testid='mock-submit-product'
          onClick={() => {
            Promise.resolve(
              onSave(
                {
                  name: 'Leather Tote New',
                  productType: 'physical',
                  category: 'bags',
                  description: '<p>Full grain vegetable-tanned tote bag.</p>',
                  price: 30000,
                  stockQuantity: 4,
                  trackInventory: true,
                  attributes: { material: 'Leather' },
                  images: ['https://cdn.example.com/tote1.jpg'],
                },
                true,
              ),
            ).catch(() => {});
          }}
        >
          Trigger Submit
        </button>
        <button type='button' onClick={onClose}>
          Close Mock Modal
        </button>
      </div>
    );
  },
}));

vi.mock('@/components/marketplace/PurchaseSlotModal.tsx', () => ({
  default: () => null,
}));

describe('Inventory page in-app dialogs & banners (no blocking alert/confirm)', () => {
  const initialBusinessState = useBusinessStore.getState();
  const initialMarketplaceState = useMarketplaceStore.getState();
  const initialCategoriesState = useMarketplaceCategoriesStore.getState();

  let alertSpy: ReturnType<typeof vi.spyOn>;
  let confirmSpy: ReturnType<typeof vi.spyOn>;

  const lowScoreDraft: MarketplaceProduct = {
    id: 'prod_draft_low',
    businessId: 'biz_inv_1',
    name: 'Minimal Ceramic Mug',
    slug: 'minimal-ceramic-mug',
    productType: 'physical',
    category: 'other',
    description: 'Simple white ceramic coffee mug.',
    price: 4500,
    compareAtPrice: null,
    currency: 'NGN',
    stockQuantity: 10,
    trackInventory: true,
    attributes: {},
    images: [],
    status: 'draft',
    version: 1,
    listingScore: {
      score: 35,
      tips: ['Add 2 images', 'Write at least 120 characters'],
      missingItems: ['images'],
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const approvedListing: MarketplaceProduct = {
    ...lowScoreDraft,
    id: 'prod_approved_1',
    name: 'Handwoven Raffia Basket',
    slug: 'handwoven-raffia-basket',
    status: 'approved',
    version: 2,
    images: ['https://cdn.example.com/basket.jpg'],
    listingScore: {
      score: 90,
      tips: [],
      missingItems: [],
    },
  };

  let submitMock: ReturnType<typeof vi.fn>;
  let archiveMock: ReturnType<typeof vi.fn>;
  let markAsSoldMock: ReturnType<typeof vi.fn>;
  let renewMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    confirmSpy = vi.spyOn(window, 'confirm').mockImplementation(() => false);

    submitMock = vi.fn().mockResolvedValue({ ...lowScoreDraft, status: 'pending_approval' });
    archiveMock = vi.fn().mockResolvedValue({ ...lowScoreDraft, status: 'archived' });
    markAsSoldMock = vi.fn().mockResolvedValue({ ...approvedListing, status: 'archived', soldAt: '2026-02-01T00:00:00.000Z' });
    renewMock = vi.fn().mockResolvedValue({ ...lowScoreDraft, status: 'approved' });

    useBusinessStore.setState({
      activeBusiness: {
        id: 'biz_inv_1',
        businessName: 'Studio Crafted Ltd',
        marketplaceSlotAllowance: 3,
      } as any,
    });

    useMarketplaceStore.setState({
      products: [lowScoreDraft, approvedListing],
      loading: false,
      error: null,
      submitting: false,
      analytics: null,
      analyticsLoading: false,
      analyticsError: null,
      fetchProducts: vi.fn().mockResolvedValue(undefined),
      fetchAnalytics: vi.fn().mockResolvedValue(null),
      createProduct: vi.fn(),
      updateProduct: vi.fn(),
      submitForApproval: submitMock,
      archiveProduct: archiveMock,
      markAsSold: markAsSoldMock,
      renewProduct: renewMock,
    });

    useMarketplaceCategoriesStore.setState({
      categories: DEFAULT_MARKETPLACE_CATEGORIES,
      status: 'loaded',
      error: null,
      fetchCategories: vi.fn().mockResolvedValue(DEFAULT_MARKETPLACE_CATEGORIES),
    });

    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        data: [],
        pagination: { page: 1, limit: 10, total: 0, totalPages: 1, hasNext: false, hasPrev: false },
      },
    } as Awaited<ReturnType<typeof api.get>>);
  });

  afterEach(() => {
    useBusinessStore.setState(initialBusinessState);
    useMarketplaceStore.setState(initialMarketplaceState);
    useMarketplaceCategoriesStore.setState(initialCategoriesState);
    vi.restoreAllMocks();
  });

  it('shows accessible in-app warning banner instead of window.alert on low listing score submit', async () => {
    render(<Inventory />);

    fireEvent.click(screen.getByRole('button', { name: /Submit/i }));

    expect(alertSpy).not.toHaveBeenCalled();
    expect(submitMock).not.toHaveBeenCalled();
    const banner = await screen.findByRole('alert');
    expect(banner).toHaveTextContent(/Listing strength is currently 35\/100/i);

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('uses in-app confirmation modal instead of window.confirm for Mark Sold and Archive', async () => {
    render(<Inventory />);

    // 1. Mark Sold -> Cancel first -> no API call
    fireEvent.click(screen.getByRole('button', { name: /Mark Sold/i }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(screen.getByText('Mark Product as Sold')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(markAsSoldMock).not.toHaveBeenCalled();

    // 2. Mark Sold -> Confirm -> calls markAsSold with product.version
    fireEvent.click(screen.getByRole('button', { name: /Mark Sold/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Mark as Sold/i }));

    await waitFor(() => {
      expect(markAsSoldMock).toHaveBeenCalledWith('biz_inv_1', 'prod_approved_1', 2);
    });
    expect(
      await screen.findByText(/marked as sold! An active slot has been freed\./i),
    ).toBeInTheDocument();

    // 3. Archive -> Confirm -> calls archiveProduct with product.version
    const archiveButtons = screen.getAllByTitle('Archive Product');
    fireEvent.click(archiveButtons[0]);
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(screen.getByText('Archive Listing')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Confirm Archive/i }));

    await waitFor(() => {
      expect(archiveMock).toHaveBeenCalledWith('biz_inv_1', 'prod_draft_low', 1);
    });
    expect(
      await screen.findByText(/archived\. An inventory slot has been freed!/i),
    ).toBeInTheDocument();
    expect(alertSpy).not.toHaveBeenCalled();
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it('switches modal to Edit mode after createProduct so retrying after failed submit updates instead of duplicating', async () => {
    const createdDraft: MarketplaceProduct = {
      ...approvedListing,
      id: 'prod_newly_created',
      status: 'draft',
      version: 1,
      listingScore: {
        score: 75,
        tips: [],
        missingItems: [],
      },
    };
    const createMock = vi.fn().mockResolvedValueOnce(createdDraft);
    const updateMock = vi.fn().mockResolvedValueOnce({ ...createdDraft, version: 2 });
    submitMock
      .mockRejectedValueOnce(new Error('Minimum quality or moderation transient error'))
      .mockResolvedValueOnce({ ...createdDraft, status: 'pending_approval', version: 3 });

    useMarketplaceStore.setState({
      products: [],
      createProduct: createMock,
      updateProduct: updateMock,
      submitForApproval: submitMock,
    });

    render(<Inventory />);

    fireEvent.click(screen.getAllByText(/\+ Add Product/i)[0]);
    const modal = screen.getByTestId('mock-product-modal');
    expect(modal).toHaveAttribute('data-editing', 'false');

    // First click creates product then submit fails -> modal MUST become editing=true
    fireEvent.click(screen.getByTestId('mock-submit-product'));
    await waitFor(() => {
      expect(createMock).toHaveBeenCalledTimes(1);
      expect(submitMock).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByTestId('mock-product-modal')).toHaveAttribute('data-editing', 'true');
    expect(screen.getByTestId('mock-product-modal')).toHaveAttribute(
      'data-product-id',
      'prod_newly_created',
    );

    // Second click retries via PATCH updateProduct (never creates a 2nd duplicate draft)
    fireEvent.click(screen.getByTestId('mock-submit-product'));
    await waitFor(() => {
      expect(updateMock).toHaveBeenCalledTimes(1);
      expect(submitMock).toHaveBeenCalledTimes(2);
    });
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  it('renders Seller ReviewsPanel above the onboarding cards and feeds activeProducts to its product filter', async () => {
    const archivedListing: MarketplaceProduct = {
      ...approvedListing,
      id: 'prod_archived_1',
      name: 'Archived Vintage Kettle',
      slug: 'archived-vintage-kettle',
      status: 'archived',
    };

    useMarketplaceStore.setState({
      products: [lowScoreDraft, approvedListing, archivedListing],
    });

    render(
      <MemoryRouter>
        <Inventory />
      </MemoryRouter>
    );

    const reviewsHeading = await screen.findByRole('heading', { name: /Customer Product Reviews/i });
    const onboardingHeading = screen.getByRole('heading', {
      name: /How WallX Marketplace Syndication Works/i,
    });

    // ReviewsPanel must appear before the onboarding/"how it works" cards in DOM order
    expect(
      reviewsHeading.compareDocumentPosition(onboardingHeading) & Node.DOCUMENT_POSITION_FOLLOWING
    ).not.toBe(0);

    // Product filter dropdown receives activeProducts (draft + approved), excluding archived
    const productSelect = screen.getByRole('combobox', { name: /Filter reviews by product/i });
    const optionLabels = Array.from(productSelect.querySelectorAll('option')).map((o) => o.textContent);
    expect(optionLabels).toEqual(['All products', 'Minimal Ceramic Mug', 'Handwoven Raffia Basket']);
  });
});
