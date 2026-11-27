import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ProductModal from '@/components/marketplace/ProductModal.tsx';

vi.mock('@/stores/marketplace.store.ts', () => ({
  useMarketplaceStore: () => ({
    uploadProductImage: vi.fn(),
  }),
}));

function advanceToMediaStep() {
  fireEvent.click(screen.getByRole('button', { name: /Continue to Pricing/i }));
  fireEvent.click(screen.getByRole('button', { name: /Continue to Specifications/i }));
  fireEvent.click(screen.getByRole('button', { name: /Continue to Media/i }));
}

describe('ProductModal rich text, social links, and sessionStorage draft persistence', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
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

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 4000 });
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

    await screen.findByRole('button', { name: 'Bold' }, { timeout: 4000 });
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
});
