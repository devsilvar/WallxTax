import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ProductModal from '@/components/marketplace/ProductModal.tsx';
import { useAuthStore } from '@/stores/auth.store.ts';
import {
  DEFAULT_MARKETPLACE_CATEGORIES,
  useMarketplaceCategoriesStore,
} from '@/stores/marketplace-categories.store.ts';
import type { MarketplaceCategoryItem } from '@/types/index.ts';

const { mockUploadImage, mockDeleteImage } = vi.hoisted(() => ({
  mockUploadImage: vi.fn(),
  mockDeleteImage: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/stores/marketplace.store.ts', () => {
  const storeState = {
    uploadProductImage: mockUploadImage,
    uploadImage: mockUploadImage,
    deleteImage: mockDeleteImage,
  };
  const useMarketplaceStore = Object.assign(() => storeState, {
    getState: () => storeState,
  });
  return { useMarketplaceStore };
});

function advanceToMediaStep() {
  fireEvent.click(screen.getByRole('button', { name: /Continue to Pricing/i }));
  fireEvent.click(screen.getByRole('button', { name: /Continue to Specifications/i }));
  fireEvent.click(screen.getByRole('button', { name: /Continue to Media/i }));
}

describe('ProductModal rich text, social links, and sessionStorage draft persistence', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    mockUploadImage.mockReset();
    mockDeleteImage.mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('restores unsaved draft in create mode and clears it on Discard draft', async () => {
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_123',
      JSON.stringify({
        name: 'Draft Silk Dress',
        productType: 'physical',
        category: 'fashion',
        description: '<p>Evening silk dress with delicate hand embroidery.</p>',
        price: '35000',
        compareAtPrice: '',
        trackInventory: true,
        stockQuantity: '3',
        images: [],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: 'https://facebook.com/silkshop',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: { size: 'M', color: 'Black', gender: 'unisex' },
      }),
    );

    render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={vi.fn().mockResolvedValue(undefined)}
        businessId='biz_123'
      />,
    );

    expect(screen.getByText('Restored your unsaved draft.')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Draft Silk Dress')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Discard draft' }));

    await waitFor(() => {
      expect(screen.queryByText('Restored your unsaved draft.')).not.toBeInTheDocument();
    });
    expect(window.sessionStorage.getItem('marketplace:product-draft:biz_123')).toBeNull();
  });

  it('validates per-platform social URLs in Tab 4 before calling onSave', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_social',
      JSON.stringify({
        name: 'Wireless Earbuds',
        productType: 'physical',
        category: 'electronics',
        description: '<p>Active noise cancelling wireless earbuds with charging case.</p>',
        price: '28000',
        compareAtPrice: '',
        trackInventory: true,
        stockQuantity: '5',
        images: [],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: 'https://evil.com/not-facebook',
        socialInstagram: 'https://instagram.com/audiohub',
        socialTiktok: '',
        socialTwitter: 'https://x.com/audiohub',
        attributes: { brand: 'SoundMax', model: 'S2', warrantyMonths: 12 },
      }),
    );

    render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
        businessId='biz_social'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    advanceToMediaStep();

    fireEvent.click(screen.getByRole('button', { name: 'Save as Draft' }));

    expect(
      await screen.findByText(/Enter a valid Facebook link/i),
    ).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Facebook'), {
      target: { value: 'https://www.facebook.com/audiohub' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save as Draft' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          socialFacebook: 'https://www.facebook.com/audiohub',
          socialInstagram: 'https://instagram.com/audiohub',
          socialTiktok: null,
          socialTwitter: 'https://x.com/audiohub',
        }),
        false,
      );
    });
    expect(window.sessionStorage.getItem('marketplace:product-draft:biz_social')).toBeNull();
  });

  it('keeps draft intact when onSave rejects', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('Network error'));
    const draftJson = JSON.stringify({
      name: 'Ceramic Lamp',
      productType: 'physical',
      category: 'furniture',
      description: '<p>Warm bedside ceramic lamp with linen shade.</p>',
      price: '18500',
      compareAtPrice: '',
      trackInventory: true,
      stockQuantity: '2',
      images: [],
      contactPhone: '',
      contactWhatsapp: '',
      purchaseUrl: '',
      socialFacebook: '',
      socialInstagram: '',
      socialTiktok: '',
      socialTwitter: '',
      attributes: { material: 'Ceramic', assemblyRequired: false },
    });
    window.sessionStorage.setItem('marketplace:product-draft:biz_fail', draftJson);

    render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
        businessId='biz_fail'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    advanceToMediaStep();

    fireEvent.click(screen.getByRole('button', { name: 'Save as Draft' }));

    expect(await screen.findByText('Network error')).toBeInTheDocument();
    expect(window.sessionStorage.getItem('marketplace:product-draft:biz_fail')).not.toBeNull();
  });

  it('validates visible plain-text length rather than HTML wrapper characters', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_short',
      JSON.stringify({
        name: 'Short Desc Item',
        productType: 'physical',
        category: 'other',
        description: '<p><strong><em>Short</em></strong></p>',
        price: '5000',
        compareAtPrice: '',
        trackInventory: true,
        stockQuantity: '1',
        images: [],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: {},
      }),
    );

    render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
        businessId='biz_short'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' });
    fireEvent.click(screen.getByRole('button', { name: /Continue to Pricing/i }));

    expect(
      await screen.findByText('Product description must be at least 10 characters.'),
    ).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('ignores backdrop clicks and Escape, closes on top-right X preserving draft, and clears draft on explicit Cancel', async () => {
    const onClose = vi.fn();
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_modal_close',
      JSON.stringify({
        name: 'Typed Name',
        productType: 'physical',
        category: 'fashion',
        description: '<p>Valid description for testing modal dismissal rules.</p>',
        price: '12000',
        compareAtPrice: '',
        trackInventory: true,
        stockQuantity: '2',
        images: [],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: { size: 'M', color: 'Black', gender: 'unisex' },
      }),
    );

    const { rerender } = render(
      <ProductModal
        isOpen
        onClose={onClose}
        onSave={vi.fn().mockResolvedValue(undefined)}
        businessId='biz_modal_close'
      />,
    );

    const dialog = screen.getByRole('dialog');
    // Backdrop overlay is parentElement of dialog
    fireEvent.click(dialog.parentElement!);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();

    // Top-right X closes and leaves draft in sessionStorage for later return
    fireEvent.click(screen.getByRole('button', { name: 'Close modal' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(window.sessionStorage.getItem('marketplace:product-draft:biz_modal_close')).not.toBeNull();

    // Reopen -> restores draft, then explicit Cancel discards draft cleanly
    rerender(
      <ProductModal
        isOpen={false}
        onClose={onClose}
        onSave={vi.fn().mockResolvedValue(undefined)}
        businessId='biz_modal_close'
      />,
    );
    rerender(
      <ProductModal
        isOpen
        onClose={onClose}
        onSave={vi.fn().mockResolvedValue(undefined)}
        businessId='biz_modal_close'
      />,
    );
    expect(screen.getByText('Restored your unsaved draft.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(window.sessionStorage.getItem('marketplace:product-draft:biz_modal_close')).toBeNull();
  });

  it('does not leak submitted Product #1 fields or sessionStorage draft when reopening for Product #2', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    let currentOpen = true;
    const onClose = vi.fn(() => {
      currentOpen = false;
    });

    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_next',
      JSON.stringify({
        name: 'First Submitted Bag',
        productType: 'physical',
        category: 'bags',
        description: '<p>First bag description that meets the minimum characters.</p>',
        price: '45000',
        compareAtPrice: '',
        trackInventory: true,
        stockQuantity: '3',
        images: ['https://res.cloudinary.com/demo/image/upload/v1/bag.jpg'],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: { bagType: 'tote', material: 'Leather' },
      }),
    );

    const { rerender } = render(
      <ProductModal
        isOpen={currentOpen}
        onClose={onClose}
        onSave={onSave}
        businessId='biz_next'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' });
    advanceToMediaStep();
    fireEvent.click(screen.getByRole('button', { name: /Submit for Review/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(window.sessionStorage.getItem('marketplace:product-draft:biz_next')).toBeNull();

    // Parent closes then opens modal for Product #2
    rerender(
      <ProductModal
        isOpen={false}
        onClose={onClose}
        onSave={onSave}
        businessId='biz_next'
      />,
    );
    rerender(
      <ProductModal
        isOpen={true}
        onClose={onClose}
        onSave={onSave}
        businessId='biz_next'
      />,
    );

    await waitFor(() => {
      expect(screen.queryByText('Restored your unsaved draft.')).not.toBeInTheDocument();
    });
    const nameInput = screen.getByPlaceholderText(/Handmade Leather Travel Bag/i) as HTMLInputElement;
    expect(nameInput.value).toBe('');
    expect(window.sessionStorage.getItem('marketplace:product-draft:biz_next')).toBeNull();
  });

  it('keeps ProductModal action buttons enabled without subscription on an expired plan', async () => {
    const prevAuthState = useAuthStore.getState();
    const fetchMeSpy = vi.fn().mockResolvedValue(undefined);

    useAuthStore.setState({
      isAuthenticated: true,
      hasCheckedAuth: true,
      user: {
        id: 'u_exp',
        email: 'expired@test.com',
        role: 'user',
        isVerified: true,
        isActive: true,
        createdAt: '2024-01-01T00:00:00.000Z',
        subscriptionTier: 'starter',
        subscriptionExpiresAt: '2020-01-01T00:00:00.000Z',
        trialEndsAt: '2020-01-01T00:00:00.000Z',
      },
      fetchMe: fetchMeSpy,
    });

    try {
      window.sessionStorage.setItem(
        'marketplace:product-draft:biz_exp',
        JSON.stringify({
          name: 'Marketplace Wallet Test Item',
          category: 'bags',
          description: '<p>Valid rich description exceeding ten chars easily.</p>',
          price: '12000',
          compareAtPrice: '',
          stockQty: '5',
          trackInventory: true,
          productType: 'physical',
          deliveryOptions: ['pickup'],
          tags: 'leather',
          attributes: { bagType: 'backpack', material: 'Leather' },
          images: [],
          socialLinks: {},
          activeTab: 'details',
        }),
      );

      const onSave = vi.fn().mockResolvedValue(undefined);
      render(
        <ProductModal
          isOpen
          onClose={vi.fn()}
          onSave={onSave}
          businessId='biz_exp'
        />,
      );

      await screen.findByRole('button', { name: 'Bold' });
      const continueBtn = screen.getByRole('button', { name: /Continue to Pricing/i });
      expect(continueBtn).not.toBeDisabled();
      expect(fetchMeSpy).not.toHaveBeenCalled();

      advanceToMediaStep();

      const draftBtn = screen.getByRole('button', { name: /Save as Draft/i });
      const submitBtn = screen.getByRole('button', { name: /Submit for Review/i });
      expect(draftBtn).not.toBeDisabled();
      expect(submitBtn).not.toBeDisabled();

      fireEvent.click(draftBtn);
      await waitFor(() => {
        expect(onSave).toHaveBeenCalledTimes(1);
      });
      expect(fetchMeSpy).not.toHaveBeenCalled();
    } finally {
      useAuthStore.setState(prevAuthState);
    }
  });

  it('calls DELETE /marketplace/images when removing an uploaded Cloudinary preview and skips local_data_uri', async () => {
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_img',
      JSON.stringify({
        name: 'Cloudinary Leather Bag',
        productType: 'physical',
        category: 'bags',
        description: '<p>Full grain vegetable tanned leather duffle bag.</p>',
        price: '32000',
        compareAtPrice: '',
        trackInventory: true,
        stockQuantity: '3',
        images: [],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: { bagType: 'duffle', material: 'Leather' },
      }),
    );

    mockUploadImage
      .mockResolvedValueOnce({
        url: 'https://res.cloudinary.com/wallx/image/upload/v1730000000/paymytax/marketplace/biz_img/bag_1.webp',
        publicId: 'paymytax/marketplace/biz_img/bag_1',
      })
      .mockResolvedValueOnce({
        url: 'data:image/png;base64,iVBORw0KGgo=',
        publicId: 'local_data_uri',
      });

    render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={vi.fn().mockResolvedValue(undefined)}
        businessId='biz_img'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    advanceToMediaStep();

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).not.toBeNull();

    const cloudFile = new File(['abc'], 'bag.webp', { type: 'image/webp' });
    const localFile = new File(['def'], 'fallback.png', { type: 'image/png' });

    fireEvent.change(fileInput, { target: { files: [cloudFile, localFile] } });

    await waitFor(() => {
      expect(screen.getByAltText('Product preview 1')).toBeInTheDocument();
      expect(screen.getByAltText('Product preview 2')).toBeInTheDocument();
    });

    const removeButtons = screen.getAllByTitle('Remove image');
    expect(removeButtons).toHaveLength(2);

    // Removing the Cloudinary image triggers deleteImage with its publicId
    fireEvent.click(removeButtons[0]);
    expect(mockDeleteImage).toHaveBeenCalledTimes(1);
    expect(mockDeleteImage).toHaveBeenCalledWith(
      'biz_img',
      'paymytax/marketplace/biz_img/bag_1',
    );

    // Removing the local_data_uri image must NOT call deleteImage
    const remainingRemoveButtons = screen.getAllByTitle('Remove image');
    expect(remainingRemoveButtons).toHaveLength(1);
    fireEvent.click(remainingRemoveButtons[0]);
    expect(mockDeleteImage).toHaveBeenCalledTimes(1);
  });

  it('defers Cloudinary delete for pre-existing Edit images until save and deletes session uploads immediately', async () => {
    mockUploadImage.mockResolvedValueOnce({
      url: 'https://res.cloudinary.com/wallx/image/upload/v1730000001/paymytax/marketplace/biz_edit/new_temp.jpg',
      publicId: 'paymytax/marketplace/biz_edit/new_temp',
    });

    const onSave = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <ProductModal
        isOpen
        onClose={onClose}
        onSave={onSave}
        businessId='biz_edit'
        product={{
          id: 'prod_edit_img',
          businessId: 'biz_edit',
          name: 'Editable Tote',
          slug: 'editable-tote',
          productType: 'physical',
          category: 'bags',
          description: '<p>Full grain leather tote bag with brass hardware.</p>',
          price: 42000,
          compareAtPrice: null,
          currency: 'NGN',
          trackInventory: true,
          stockQuantity: 3,
          attributes: { bagType: 'tote', material: 'Leather' },
          images: [
            'https://res.cloudinary.com/wallx/image/upload/v1730000000/paymytax/marketplace/biz_edit/saved_old.jpg',
          ],
          contactPhone: null,
          contactWhatsapp: null,
          purchaseUrl: null,
          socialFacebook: null,
          socialInstagram: null,
          socialTiktok: null,
          socialTwitter: null,
          status: 'draft',
          rejectionReason: null,
          takedownReason: null,
          submittedAt: null,
          approvedAt: null,
          expiresAt: null,
          soldAt: null,
          archivedAt: null,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        }}
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    fireEvent.click(screen.getByRole('button', { name: /Media & Contact/i }));

    // Upload a new temporary image during Edit
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: { files: [new File(['tmp'], 'tmp.jpg', { type: 'image/jpeg' })] },
    });

    await waitFor(() => {
      expect(screen.getAllByTitle('Remove image')).toHaveLength(2);
    });

    // Remove the pre-existing saved image first -> deferred until save so Cancel won't orphan DB links
    fireEvent.click(screen.getAllByTitle('Remove image')[0]);
    expect(mockDeleteImage).not.toHaveBeenCalled();

    // Remove the newly uploaded session image -> deleted immediately
    fireEvent.click(screen.getAllByTitle('Remove image')[0]);
    expect(mockDeleteImage).toHaveBeenCalledTimes(1);
    expect(mockDeleteImage).toHaveBeenCalledWith(
      'biz_edit',
      'paymytax/marketplace/biz_edit/new_temp',
    );

    // Add a manual URL so Save can proceed cleanly, then Save Draft
    const addUrlToggle = screen.getByRole('button', {
      name: /Or paste direct image URL/i,
    });
    fireEvent.click(addUrlToggle);
    fireEvent.change(
      screen.getByPlaceholderText(/https:\/\/res\.cloudinary\.com/i),
      {
        target: { value: 'https://cdn.example.com/replacement.jpg' },
      },
    );
    fireEvent.click(screen.getByRole('button', { name: /Add URL/i }));

    fireEvent.click(screen.getByRole('button', { name: /Save as Draft/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    expect(mockDeleteImage).toHaveBeenCalledWith(
      'biz_edit',
      'paymytax/marketplace/biz_edit/saved_old',
    );
  });

  it('disables preview remove-image trash button when isSubmitting is true', async () => {
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_submitting',
      JSON.stringify({
        name: 'Submitting Handbag',
        productType: 'physical',
        category: 'bags',
        description: '<p>Handcrafted woven palm handbag with leather trim.</p>',
        price: '21000',
        compareAtPrice: '',
        trackInventory: true,
        stockQuantity: '2',
        images: [
          'https://res.cloudinary.com/wallx/image/upload/v1730000002/paymytax/marketplace/biz_submitting/handbag.jpg',
        ],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: { bagType: 'handbag', material: 'Leather' },
      }),
    );

    const { rerender } = render(
      <ProductModal
        isOpen
        isSubmitting={false}
        onClose={vi.fn()}
        onSave={vi.fn().mockResolvedValue(undefined)}
        businessId='biz_submitting'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    advanceToMediaStep();

    expect(screen.getByTitle('Remove image')).not.toBeDisabled();

    rerender(
      <ProductModal
        isOpen
        isSubmitting
        onClose={vi.fn()}
        onSave={vi.fn().mockResolvedValue(undefined)}
        businessId='biz_submitting'
      />,
    );

    const removeBtn = screen.getByTitle('Remove image');
    expect(removeBtn).toBeDisabled();

    fireEvent.click(removeBtn);
    expect(screen.getByAltText('Product preview 1')).toBeInTheDocument();
    expect(mockDeleteImage).not.toHaveBeenCalled();
  });

  it('allows TipTap HTML past 6000 raw chars when readable text is under 4000, and rejects > 4000 readable chars', async () => {
    const linkSegment =
      '<p><a href="https://example.com/catalog/item" target="_blank" rel="noopener noreferrer nofollow">Shop item</a> details. </p>';
    const richWithOverhead = linkSegment.repeat(55); // ~6930 HTML chars, 1045 readable chars
    expect(richWithOverhead.length).toBeGreaterThan(6000);

    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_richtext_len',
      JSON.stringify({
        name: 'Rich Link Catalog Product',
        productType: 'physical',
        category: 'bags',
        description: richWithOverhead,
        price: '19500',
        compareAtPrice: '',
        trackInventory: true,
        stockQuantity: '4',
        images: ['https://cdn.example.com/item.jpg'],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: { bagType: 'tote', material: 'Canvas' },
      }),
    );

    const onSave = vi.fn().mockResolvedValue(undefined);
    const { unmount } = render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
        businessId='biz_richtext_len'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    advanceToMediaStep();
    fireEvent.click(screen.getByRole('button', { name: /Save as Draft/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    unmount();

    // Now test readable text > 4000 is rejected clearly
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_plain_overflow',
      JSON.stringify({
        name: 'Oversized Copy Bag',
        productType: 'physical',
        category: 'bags',
        description: `<p>${'w'.repeat(4005)}</p>`,
        price: '19500',
        compareAtPrice: '',
        trackInventory: true,
        stockQuantity: '4',
        images: ['https://cdn.example.com/item.jpg'],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: { bagType: 'tote', material: 'Canvas' },
      }),
    );

    const blockedSave = vi.fn().mockResolvedValue(undefined);
    render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={blockedSave}
        businessId='biz_plain_overflow'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    fireEvent.click(screen.getByRole('button', { name: /Continue to Pricing/i }));

    expect(
      await screen.findByText(/Product description cannot exceed 4,000 readable characters\./i),
    ).toBeInTheDocument();
    expect(blockedSave).not.toHaveBeenCalled();
  });

  it('rejects zero or non-numeric price/compareAtPrice values and blocks exponent keys', async () => {
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_price_zero',
      JSON.stringify({
        name: 'Pricing Edge Bag',
        productType: 'physical',
        category: 'bags',
        description: '<p>Full grain vegetable-tanned handbag with solid brass clasp.</p>',
        price: '0',
        compareAtPrice: '0',
        trackInventory: true,
        stockQuantity: '4',
        images: ['https://cdn.example.com/item.jpg'],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: { bagType: 'tote', material: 'Leather' },
      }),
    );

    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
        businessId='biz_price_zero'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    fireEvent.click(screen.getByRole('button', { name: /Continue to Pricing/i }));

    const priceInput = screen.getByPlaceholderText('e.g. 25000');
    const oldPriceInput = screen.getByPlaceholderText('e.g. 35000');

    // Pressing 'e' in number inputs is prevented
    const keyEventPrevented = !fireEvent.keyDown(priceInput, { key: 'e' });
    expect(keyEventPrevented).toBe(true);

    // Price "0" must fail
    fireEvent.click(screen.getByRole('button', { name: /Continue to Specifications/i }));
    expect(
      await screen.findByText('Please enter a valid price greater than 0.'),
    ).toBeInTheDocument();

    // Valid price + "0" old price must fail (never silently coerced or passed)
    fireEvent.change(priceInput, { target: { value: '25000' } });
    expect(
      screen.getByText(/Old price must be a valid number greater than 0, or left blank\./i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continue to Specifications/i }));
    expect(onSave).not.toHaveBeenCalled();

    // Whitespace-only optional old price succeeds cleanly
    fireEvent.change(oldPriceInput, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue to Specifications/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue to Media/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save as Draft/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          price: 25000,
          compareAtPrice: null,
        }),
        false,
      );
    });
  });

  it('rejects non-numeric NaN compareAtPrice restored from draft instead of silently bypassing validation', async () => {
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_price_nan',
      JSON.stringify({
        name: 'Corrupt Draft Price Item',
        productType: 'physical',
        category: 'bags',
        description: '<p>Structured everyday shopper tote with zippered pouch.</p>',
        price: '15000',
        compareAtPrice: '1e',
        trackInventory: true,
        stockQuantity: '2',
        images: ['https://cdn.example.com/bag.jpg'],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: { bagType: 'tote', material: 'Leather' },
      }),
    );

    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
        businessId='biz_price_nan'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    fireEvent.click(screen.getByRole('button', { name: /Media & Contact/i }));

    const errorMatches = await screen.findAllByText(
      /Old price must be a valid number greater than 0, or left blank\./i,
    );
    expect(errorMatches.length).toBeGreaterThanOrEqual(1);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('blocks compareAtPrice equal to price during both step progression and submission', async () => {
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_price_eq',
      JSON.stringify({
        name: 'Equal Compare Price Item',
        productType: 'physical',
        category: 'bags',
        description: '<p>Handcrafted leather clutch with detachable wrist strap.</p>',
        price: '25000',
        compareAtPrice: '25000',
        trackInventory: true,
        stockQuantity: '3',
        images: ['https://cdn.example.com/clutch.jpg'],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: { bagType: 'clutch', material: 'Leather' },
      }),
    );

    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
        businessId='biz_price_eq'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    fireEvent.click(screen.getByRole('button', { name: /Continue to Pricing/i }));

    expect(
      screen.getByText(/Old price must be higher than your price — otherwise no discount shows\./i),
    ).toBeInTheDocument();

    // Continuing past pricing when compareAtPrice === price must fail
    fireEvent.click(screen.getByRole('button', { name: /Continue to Specifications/i }));
    expect(
      await screen.findByText('Old price must be higher than your price.'),
    ).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    // Jumping directly to Media & Contact must also stay blocked
    fireEvent.click(screen.getByRole('button', { name: /Media & Contact/i }));
    expect(onSave).not.toHaveBeenCalled();

    // Updating compareAtPrice > price allows advancing & saving cleanly
    fireEvent.change(screen.getByPlaceholderText('e.g. 35000'), {
      target: { value: '30000' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Continue to Specifications/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue to Media/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save as Draft/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          price: 25000,
          compareAtPrice: 30000,
        }),
        false,
      );
    });
  });

  it('hydrates missing default attribute fields in Edit mode for books, electronics, and furniture while preserving existing keys', async () => {
    const baseEditProduct = {
      businessId: 'biz_attr_edit',
      slug: 'api-item',
      productType: 'physical' as const,
      description: '<p>Cleanly API-created item missing optional UI default attribute keys.</p>',
      price: 25000,
      compareAtPrice: null,
      currency: 'NGN',
      trackInventory: true,
      stockQuantity: 4,
      images: ['https://cdn.example.com/item.jpg'],
      contactPhone: null,
      contactWhatsapp: null,
      purchaseUrl: null,
      socialFacebook: null,
      socialInstagram: null,
      socialTiktok: null,
      socialTwitter: null,
      status: 'draft' as const,
      rejectionReason: null,
      takedownReason: null,
      submittedAt: null,
      approvedAt: null,
      expiresAt: null,
      soldAt: null,
      archivedAt: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };

    const onSaveBooks = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSaveBooks}
        businessId='biz_attr_edit'
        product={{
          ...baseEditProduct,
          id: 'prod_books_1',
          name: 'Half of a Yellow Sun',
          category: 'books',
          attributes: { author: 'Chimamanda Ngozi Adichie' },
        }}
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    fireEvent.click(screen.getByRole('button', { name: /Category Specs/i }));
    expect(screen.getByDisplayValue('Chimamanda Ngozi Adichie')).toBeInTheDocument();
    expect(screen.getByDisplayValue('paperback')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continue to Media/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save as Draft/i }));
    await waitFor(() => {
      expect(onSaveBooks).toHaveBeenCalledWith(
        expect.objectContaining({
          attributes: { author: 'Chimamanda Ngozi Adichie', binding: 'paperback' },
        }),
        false,
      );
    });

    // Electronics item missing model & warrantyMonths
    rerender(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSaveBooks}
        businessId='biz_attr_edit'
        product={{
          ...baseEditProduct,
          id: 'prod_elec_1',
          name: 'Noise Cancelling Headphones',
          category: 'electronics',
          attributes: { brand: 'Sony' },
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Category Specs/i }));
    expect(screen.getByPlaceholderText(/Sony, Apple, Samsung/i)).toHaveValue('Sony');
    expect(screen.getByPlaceholderText(/WH-1000XM5/i)).toHaveValue('');
    expect(screen.getByPlaceholderText('e.g. 12')).toHaveValue(12);

    // Furniture item with custom finish & no material/assemblyRequired defaults
    const onSaveFurniture = vi.fn().mockResolvedValue(undefined);
    rerender(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSaveFurniture}
        businessId='biz_attr_edit'
        product={{
          ...baseEditProduct,
          id: 'prod_furn_1',
          name: 'Writing Desk',
          category: 'furniture',
          attributes: { color: 'Walnut' },
        }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Category Specs/i }));
    expect(screen.getByDisplayValue('Wood')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Walnut')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continue to Media/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save as Draft/i }));
    await waitFor(() => {
      expect(onSaveFurniture).toHaveBeenCalledWith(
        expect.objectContaining({
          attributes: {
            material: 'Wood',
            assemblyRequired: false,
            color: 'Walnut',
          },
        }),
        false,
      );
    });
  });

  it('aligns services/other category payloads and resets productType when switching back from services', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_contract',
      JSON.stringify({
        name: 'Advisory Session',
        productType: 'physical',
        category: 'fashion',
        description: '<p>One-on-one corporate tax audit consultation and filing support.</p>',
        price: '50000',
        compareAtPrice: '',
        trackInventory: true,
        stockQuantity: '1',
        images: ['https://cdn.example.com/service.jpg'],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: { size: 'M', color: 'Black', gender: 'unisex' },
      }),
    );

    const { unmount } = render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
        businessId='biz_contract'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });

    const categorySelect = screen.getByRole('combobox');
    fireEvent.change(categorySelect, { target: { value: 'services' } });

    // Switching away from services resets physical + trackInventory, then back to services
    fireEvent.change(categorySelect, { target: { value: 'fashion' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue to Pricing/i }));
    expect(screen.getByText(/Track Inventory Quantity/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Back to Details/i }));
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'services' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Continue to Pricing/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue to Specifications/i }));

    fireEvent.change(screen.getByPlaceholderText(/Tax Consulting, Design/i), {
      target: { value: 'VAT Compliance Review' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Continue to Media/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save as Draft/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          category: 'services',
          productType: 'service',
          trackInventory: false,
          stockQuantity: null,
          attributes: {
            serviceType: 'VAT Compliance Review',
            deliveryFormat: 'remote',
            estimatedDuration: '60 mins',
          },
        }),
        false,
      );
    });
    unmount();

    // Verify 'other' sends empty object {} instead of null
    const onSaveOther = vi.fn().mockResolvedValue(undefined);
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_other_empty',
      JSON.stringify({
        name: 'Custom Handmade Craft',
        productType: 'physical',
        category: 'other',
        description: '<p>Unique artisanal decor piece made with recycled brass.</p>',
        price: '18000',
        compareAtPrice: '',
        trackInventory: true,
        stockQuantity: '5',
        images: ['https://cdn.example.com/craft.jpg'],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: {},
      }),
    );

    render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSaveOther}
        businessId='biz_other_empty'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    advanceToMediaStep();
    fireEvent.click(screen.getByRole('button', { name: /Save as Draft/i }));

    await waitFor(() => {
      expect(onSaveOther).toHaveBeenCalledWith(
        expect.objectContaining({
          category: 'other',
          attributes: {},
        }),
        false,
      );
    });
  });

  it('blocks advancing past Step 3 when required category attributes are missing and prevents rapid double-submit', async () => {
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_step3_lock',
      JSON.stringify({
        name: 'Wireless Studio Speaker',
        productType: 'physical',
        category: 'electronics',
        description: '<p>Portable wireless stereo speaker with 12-hour battery life.</p>',
        price: '45000',
        compareAtPrice: '',
        trackInventory: true,
        stockQuantity: '5',
        images: ['https://cdn.example.com/speaker.jpg'],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: { brand: '', model: 'Pro-1', warrantyMonths: 12 },
      }),
    );

    let resolveSave!: () => void;
    const onSave = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSave = resolve;
        }),
    );

    render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
        businessId='biz_step3_lock'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    fireEvent.click(screen.getByRole('button', { name: /Continue to Pricing/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue to Specifications/i }));

    // Trying to skip Step 3 without Brand must fail cleanly
    fireEvent.click(screen.getByRole('button', { name: /Continue to Media/i }));
    expect(
      await screen.findByText(/Brand name is required for electronics listings\./i),
    ).toBeInTheDocument();

    // Fill Brand and advance to Step 4
    fireEvent.change(screen.getByPlaceholderText(/Sony, Apple, Samsung/i), {
      target: { value: 'Bose' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Continue to Media/i }));

    const draftBtn = screen.getByRole('button', { name: /Save as Draft/i });
    const submitBtn = screen.getByRole('button', { name: /Submit for Review/i });
    fireEvent.click(draftBtn);
    fireEvent.click(draftBtn); // synchronous second click before promise settles

    // Only Save as Draft shows spinner while Submit for Review stays disabled without spinning (BUG-13)
    expect(draftBtn).toBeDisabled();
    expect(submitBtn).toBeDisabled();
    expect(draftBtn.querySelector('.animate-spin')).not.toBeNull();
    expect(submitBtn.querySelector('.animate-spin')).toBeNull();
    expect(onSave).toHaveBeenCalledTimes(1);
    resolveSave();
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
  });

  it('rejects decimal stockQuantity values like 2.5 rather than truncating via parseInt', async () => {
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_stock_int',
      JSON.stringify({
        name: 'Strict Int Stock Bag',
        productType: 'physical',
        category: 'bags',
        description: '<p>Genuine full-grain structured shoulder bag with lining.</p>',
        price: '28000',
        compareAtPrice: '',
        trackInventory: true,
        stockQuantity: '2.5',
        images: ['https://cdn.example.com/bag.jpg'],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: { bagType: 'shoulder', material: 'Leather' },
      }),
    );

    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
        businessId='biz_stock_int'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    fireEvent.click(screen.getByRole('button', { name: /Continue to Pricing/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue to Specifications/i }));

    expect(
      await screen.findByText(/valid whole-number stock quantity/i),
    ).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText('e.g. 10'), {
      target: { value: '0' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Continue to Specifications/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue to Media/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save as Draft/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ stockQuantity: 0 }),
        false,
      );
    });
  });

  it('validates all selected photos upfront and uploads valid files in parallel preserving successes on partial failure', async () => {
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_parallel',
      JSON.stringify({
        name: 'Parallel Batch Bag',
        productType: 'physical',
        category: 'bags',
        description: '<p>Handcrafted full grain leather bag with reinforced strap.</p>',
        price: '38000',
        compareAtPrice: '',
        trackInventory: true,
        stockQuantity: '5',
        images: [],
        contactPhone: '',
        contactWhatsapp: '',
        purchaseUrl: '',
        socialFacebook: '',
        socialInstagram: '',
        socialTiktok: '',
        socialTwitter: '',
        attributes: { bagType: 'tote', material: 'Leather' },
      }),
    );

    let resolveFirst!: (val: { url: string; publicId: string }) => void;
    let rejectSecond!: (err: Error) => void;

    mockUploadImage
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((_resolve, reject) => {
            rejectSecond = reject;
          }),
      );

    render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={vi.fn().mockResolvedValue(undefined)}
        businessId='biz_parallel'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    advanceToMediaStep();

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).not.toBeNull();

    // If second file is invalid format, NO upload is fired at all
    const okFile = new File(['abc'], 'ok.jpg', { type: 'image/jpeg' });
    const badFile = new File(['gif'], 'anim.gif', { type: 'image/gif' });
    fireEvent.change(fileInput, { target: { files: [okFile, badFile] } });

    expect(await screen.findByText(/is not a supported format/i)).toBeInTheDocument();
    expect(mockUploadImage).not.toHaveBeenCalled();

    // Selecting 2 valid files initiates both uploads concurrently before either settles
    const file1 = new File(['a'], 'photo1.jpg', { type: 'image/jpeg' });
    const file2 = new File(['b'], 'photo2.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file1, file2] } });

    await waitFor(() => {
      expect(mockUploadImage).toHaveBeenCalledTimes(2);
    });

    resolveFirst({
      url: 'https://res.cloudinary.com/wallx/image/upload/v1/photo1.jpg',
      publicId: 'paymytax/marketplace/biz_parallel/photo1',
    });
    rejectSecond(new Error('Network timeout on photo 2'));

    await waitFor(() => {
      expect(screen.getByAltText('Product preview 1')).toBeInTheDocument();
      expect(screen.getByText(/Network timeout on photo 2/i)).toBeInTheDocument();
    });
  });

  it('allows saving a relaxed WIP draft directly from Steps 1-3 and hydrates unpriced drafts cleanly in Edit mode', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
        businessId='biz_wip_draft'
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    fireEvent.change(
      screen.getByPlaceholderText(/Handmade Leather Travel Bag/i),
      { target: { value: 'WIP Audio Mixer' } },
    );
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'electronics' },
    });

    // Save as Draft is directly reachable on Step 1 without description, price, or electronics Brand
    fireEvent.click(screen.getByRole('button', { name: /Save as Draft/i }));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'WIP Audio Mixer',
          category: 'electronics',
          price: 0,
          isDraft: true,
        }),
        false,
      );
    });

    // Hydrating that unpriced (price: 0) draft in Edit mode keeps Price blank rather than displaying "0"
    rerender(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
        businessId='biz_wip_draft'
        product={{
          id: 'prod_wip_1',
          businessId: 'biz_wip_draft',
          name: 'WIP Audio Mixer',
          slug: 'wip-audio-mixer-1',
          productType: 'physical',
          category: 'electronics',
          description: '<p>Compact 6-channel USB mixer ready for studio use.</p>',
          price: 0,
          compareAtPrice: null,
          currency: 'NGN',
          stockQuantity: 1,
          trackInventory: true,
          attributes: {},
          images: [],
          contactPhone: null,
          contactWhatsapp: null,
          purchaseUrl: null,
          status: 'draft',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Continue to Pricing/i }));
    const priceInputs = screen.getAllByRole('spinbutton') as HTMLInputElement[];
    expect(priceInputs[0].value).toBe('');
    // Step 2 also shows Save as Draft button
    expect(screen.getByRole('button', { name: /Save as Draft/i })).toBeInTheDocument();
  });

  it('shows Save Changes (not Save as Draft) on approved listings and warns only when core buyer-visible fields change (BUG-10)', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <ProductModal
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
        businessId='biz_approved_edit'
        product={{
          id: 'prod_live_1',
          businessId: 'biz_approved_edit',
          name: 'Approved Suede Loafers',
          slug: 'approved-suede-loafers',
          productType: 'physical',
          category: 'fashion',
          description: '<p>Handcrafted Nigerian suede loafers with cushioned soles.</p>',
          price: 42000,
          compareAtPrice: 55000,
          currency: 'NGN',
          stockQuantity: 10,
          trackInventory: true,
          attributes: { size: '42', color: 'Brown', gender: 'unisex' },
          images: ['https://cdn.example.com/loafers.jpg'],
          contactPhone: '+2348012345678',
          contactWhatsapp: null,
          purchaseUrl: null,
          status: 'approved',
          version: 3,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }}
      />,
    );

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
    expect(screen.queryByRole('button', { name: /Save as Draft/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Save Changes/i })).toBeInTheDocument();
    expect(screen.queryByText(/send this live listing back for moderation review/i)).not.toBeInTheDocument();

    // Operational stock change stays clean without core-edit warning
    fireEvent.click(screen.getByRole('button', { name: /Continue to Pricing/i }));
    fireEvent.change(screen.getByPlaceholderText('e.g. 10'), { target: { value: '25' } });
    expect(screen.queryByText(/send this live listing back for moderation review/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ stockQuantity: 25 }),
        false,
      );
    });
    expect(onSave.mock.calls[0][0].isDraft).toBeUndefined();
  });

  it('renders custom category definitions, enforces required fields, preserves free-form specs, and retains inactive category options', async () => {
    const prevCategoriesState = useMarketplaceCategoriesStore.getState();
    const customPhoneCategory: MarketplaceCategoryItem = {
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
          placeholder: 'e.g. Apple, Samsung',
          filterable: true,
          sortOrder: 1,
        },
        {
          key: 'warrantyMonths',
          label: 'Warranty (Months)',
          type: 'number',
          required: false,
          integer: true,
          min: 0,
          defaultValue: 12,
          placeholder: 'e.g. 12',
          filterable: false,
          sortOrder: 2,
        },
        {
          key: 'storage',
          label: 'Storage',
          type: 'select',
          required: false,
          options: ['64GB', '128GB', '256GB'],
          defaultValue: '128GB',
          filterable: true,
          sortOrder: 3,
        },
        {
          key: 'isFiveG',
          label: '5G Enabled',
          type: 'boolean',
          required: false,
          filterable: false,
          sortOrder: 4,
        },
      ],
    };

    useMarketplaceCategoriesStore.setState({
      categories: [...DEFAULT_MARKETPLACE_CATEGORIES, customPhoneCategory],
      status: 'loaded',
      error: null,
      fetchCategories: vi
        .fn()
        .mockResolvedValue([...DEFAULT_MARKETPLACE_CATEGORIES, customPhoneCategory]),
    });

    try {
      const onSave = vi.fn().mockResolvedValue(undefined);
      const { rerender } = render(
        <ProductModal
          isOpen
          onClose={vi.fn()}
          onSave={onSave}
          businessId='biz_custom_cat'
        />,
      );

      await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });

      const categorySelect = screen.getByRole('combobox') as HTMLSelectElement;
      expect(categorySelect.value).toBe('fashion');
      expect(
        Array.from(categorySelect.options).some(
          (opt) => opt.value === 'phones-tablets' && opt.text === 'Phones & Tablets',
        ),
      ).toBe(true);

      // Switch to services (sets productType=service), then select custom physical category
      fireEvent.change(categorySelect, { target: { value: 'services' } });
      fireEvent.change(categorySelect, { target: { value: 'phones-tablets' } });

      fireEvent.change(screen.getByPlaceholderText(/Handmade Leather Travel Bag/i), {
        target: { value: 'iPhone 15 Pro' },
      });
      // Wait cleanly with valid pricing + continue
      fireEvent.click(screen.getByRole('button', { name: /Continue to Pricing/i }));
      // Note: description is empty so Step 1 validation stops first; populate rich text or jump via draft-less update isn't needed if we populate via session draft or switch to valid edit!
      expect(
        screen.getByText(/Product description must be at least 10 characters\./i),
      ).toBeInTheDocument();

      // Re-render editing an inactive-category listing to check inactive fallback + custom attribute fields
      rerender(
        <ProductModal
          isOpen
          onClose={vi.fn()}
          onSave={onSave}
          businessId='biz_custom_cat'
          product={{
            id: 'prod_inactive_cat',
            businessId: 'biz_custom_cat',
            name: 'Legacy Retired Phone',
            slug: 'legacy-retired-phone',
            productType: 'physical',
            category: 'retired-phones',
            description: '<p>Clean phone under a previously active custom category.</p>',
            price: 250000,
            compareAtPrice: null,
            currency: 'NGN',
            stockQuantity: 3,
            trackInventory: true,
            attributes: { customCondition: 'Mint' },
            images: ['https://cdn.example.com/phone.jpg'],
            status: 'draft',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          }}
        />,
      );

      const editSelect = screen.getByRole('combobox') as HTMLSelectElement;
      expect(editSelect.value).toBe('retired-phones');
      expect(
        screen.getByRole('option', { name: 'retired-phones (inactive)' }),
      ).toBeInTheDocument();

      // Switch to active custom category 'phones-tablets' and verify Step 3 definition fields + free-form spec adder
      fireEvent.change(editSelect, { target: { value: 'phones-tablets' } });
      fireEvent.click(screen.getByRole('button', { name: /Continue to Pricing/i }));
      expect(screen.getByText(/Track Inventory Quantity/i)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /Continue to Specifications/i }));

      // Attempting Step 3 -> 4 with empty required Brand fails
      fireEvent.click(screen.getByRole('button', { name: /Continue to Media/i }));
      expect(
        await screen.findByText(/Brand is required for Phones & Tablets listings\./i),
      ).toBeInTheDocument();

      // Fill Brand, clear optional numeric Warranty (deletes key), add custom spec, and save
      fireEvent.change(screen.getByPlaceholderText('e.g. Apple, Samsung'), {
        target: { value: 'Apple' },
      });
      fireEvent.change(screen.getByPlaceholderText('e.g. 12'), {
        target: { value: '' },
      });
      fireEvent.change(screen.getByPlaceholderText('e.g. Material'), {
        target: { value: 'color' },
      });
      fireEvent.change(screen.getByPlaceholderText('e.g. Leather'), {
        target: { value: 'Natural Titanium' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Add' }));

      fireEvent.click(screen.getByRole('button', { name: /Continue to Media/i }));
      fireEvent.click(screen.getByRole('button', { name: /Save as Draft/i }));

      await waitFor(() => {
        expect(onSave).toHaveBeenCalledWith(
          expect.objectContaining({
            category: 'phones-tablets',
            productType: 'physical',
            attributes: {
              brand: 'Apple',
              storage: '128GB',
              isFiveG: false,
              color: 'Natural Titanium',
            },
          }),
          false,
        );
      });
    } finally {
      useMarketplaceCategoriesStore.setState(prevCategoriesState);
    }
  });

  it('BUG-4 regression: preserves disabled custom category label and structured field definitions from categoryMeta when editing', async () => {
    const prevCategoriesState = useMarketplaceCategoriesStore.getState();
    useMarketplaceCategoriesStore.setState({
      categories: DEFAULT_MARKETPLACE_CATEGORIES,
      status: 'loaded',
      error: null,
      fetchCategories: vi.fn().mockResolvedValue(DEFAULT_MARKETPLACE_CATEGORIES),
    });

    try {
      render(
        <ProductModal
          isOpen
          onClose={vi.fn()}
          onSave={vi.fn().mockResolvedValue(undefined)}
          businessId='biz_disabled_meta'
          product={{
            id: 'prod_disabled_meta',
            businessId: 'biz_disabled_meta',
            name: 'Disabled Category Smartphone',
            slug: 'disabled-category-smartphone',
            productType: 'physical',
            category: 'phones-tablets',
            categoryMeta: {
              slug: 'phones-tablets',
              label: 'Phones & Tablets',
              description: 'Smartphones',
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
                {
                  key: 'storage',
                  label: 'Storage',
                  type: 'select',
                  required: false,
                  options: ['64GB', '128GB', '256GB'],
                  filterable: true,
                  sortOrder: 2,
                },
              ],
            },
            description: '<p>Editing an approved item whose custom category was later disabled.</p>',
            price: 250000,
            compareAtPrice: null,
            currency: 'NGN',
            stockQuantity: 3,
            trackInventory: true,
            attributes: { brand: 'Samsung', storage: '128GB' },
            images: ['https://cdn.example.com/phone.jpg'],
            status: 'approved',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          }}
        />,
      );

      await screen.findByRole('button', { name: 'Bold' }, { timeout: 10000 });
      expect(
        screen.getByRole('option', { name: 'Phones & Tablets (inactive)' }),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByText('Category Specs'));
      const storageSelect = (await screen.findByRole('combobox', {
        name: /Storage/i,
      })) as HTMLSelectElement;
      expect(storageSelect.value).toBe('128GB');
    } finally {
      useMarketplaceCategoriesStore.setState(prevCategoriesState);
    }
  });
});
