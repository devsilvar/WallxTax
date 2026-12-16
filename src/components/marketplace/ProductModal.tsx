import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Modal from '@/components/ui/Modal.tsx';
import { useProductDraft } from '@/hooks/useProductDraft.ts';
import {
  EMPTY_SOCIAL_LINKS,
  normalizeSocialLinksForPayload,
  validateAllSocialLinks,
  validateSocialUrl,
  type SocialLinksErrors,
  type SocialLinksValue,
  type SocialPlatformKey,
} from '@/lib/socialUrls.ts';
import {
  Package,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { useMarketplaceStore } from '@/stores/marketplace.store.ts';
import {
  getCategoryBySlug,
  useMarketplaceCategoriesStore,
} from '@/stores/marketplace-categories.store.ts';
import ProductDetailsTab from '@/components/marketplace/ProductDetailsTab.tsx';
import ProductPricingTab from '@/components/marketplace/ProductPricingTab.tsx';
import ProductAttributesTab from '@/components/marketplace/ProductAttributesTab.tsx';
import ProductMediaTab from '@/components/marketplace/ProductMediaTab.tsx';
import ProductModalFooter from '@/components/marketplace/ProductModalFooter.tsx';
import ProductModalStepper from '@/components/marketplace/ProductModalStepper.tsx';
import {
  DEFAULT_FASHION_ATTRIBUTES,
  TABS,
  extractCloudinaryPublicId,
  getDefaultAttributesForCategory,
  hydrateAttributesWithDefaults,
  isDraftSnapshotEmpty,
  validateCategoryAttributes,
  validateDescriptionField,
  type ProductDraftSnapshot,
  type TabKey,
} from '@/components/marketplace/productModalValidation.ts';
import type {
  MarketplaceProduct,
  MarketplaceCategory,
  ProductType,
  CreateProductPayload,
} from '@/types/index.ts';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  product?: MarketplaceProduct | null;
  onSave: (
    payload: CreateProductPayload,
    submitImmediately: boolean,
  ) => Promise<void>;
  isSubmitting?: boolean;
  businessId?: string;
}

export default function ProductModal({
  isOpen,
  onClose,
  product,
  onSave,
  isSubmitting = false,
  businessId,
}: ProductModalProps) {
  const isEditing = Boolean(product);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadedPublicIdsRef = useRef<Record<string, string>>({});
  const pendingDeletePublicIdsRef = useRef<string[]>([]);
  const submitInFlightRef = useRef(false);
  const prevOpenRef = useRef(isOpen);
  const prevProductIdRef = useRef<string | undefined>(product?.id);
  const [submittingAction, setSubmittingAction] = useState<'draft' | 'submit' | null>(
    null,
  );
  const effectiveSubmitting = isSubmitting || submittingAction !== null;
  const isDraftSpinnerActive =
    submittingAction === 'draft' || (isSubmitting && submittingAction === null);
  const isSubmitSpinnerActive =
    submittingAction === 'submit' || (isSubmitting && submittingAction === null);

  // Form State
  const [activeTab, setActiveTab] = useState<TabKey>('details');
  const [name, setName] = useState('');
  const [productType, setProductType] = useState<ProductType>('physical');
  const [category, setCategory] = useState<MarketplaceCategory>('fashion');
  const [description, setDescription] = useState('');

  const [price, setPrice] = useState<string>('');
  const [compareAtPrice, setCompareAtPrice] = useState<string>('');
  const [trackInventory, setTrackInventory] = useState(true);
  const [stockQuantity, setStockQuantity] = useState<string>('1');

  // Images state
  const [images, setImages] = useState<string[]>([]);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showUrlFallback, setShowUrlFallback] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');

  const [contactPhone, setContactPhone] = useState('');
  const [contactWhatsapp, setContactWhatsapp] = useState('');
  const [purchaseUrl, setPurchaseUrl] = useState('');
  const [socialLinks, setSocialLinks] = useState<SocialLinksValue>(EMPTY_SOCIAL_LINKS);
  const [socialErrors, setSocialErrors] = useState<SocialLinksErrors>({});

  // Category store (kept separate from marketplace.store so logout never wipes definitions)
  const categories = useMarketplaceCategoriesStore((s) => s.categories);
  const fetchCategories = useMarketplaceCategoriesStore((s) => s.fetchCategories);

  // Category attributes dictionary
  const [attributes, setAttributes] = useState<Record<string, unknown>>({});
  const [newAttributeKey, setNewAttributeKey] = useState('');
  const [newAttributeValue, setNewAttributeValue] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const resetCreateDefaults = useCallback(() => {
    const activeCategories = useMarketplaceCategoriesStore.getState().categories;
    const defaultCategory = activeCategories.some((c) => c.slug === 'fashion')
      ? 'fashion'
      : activeCategories[0]?.slug || 'fashion';
    const defaultCategoryDef = getCategoryBySlug(defaultCategory, activeCategories);
    const defaultType: ProductType =
      defaultCategory === 'services' ||
      defaultCategoryDef?.defaultProductType === 'service'
        ? 'service'
        : 'physical';

    setName('');
    setProductType(defaultType);
    setCategory(defaultCategory);
    setDescription('');
    setPrice('');
    setCompareAtPrice('');
    setTrackInventory(defaultType === 'physical');
    setStockQuantity(defaultType === 'physical' ? '1' : '');
    setImages([]);
    setContactPhone('');
    setContactWhatsapp('');
    setPurchaseUrl('');
    setSocialLinks(EMPTY_SOCIAL_LINKS);
    setSocialErrors({});
    setAttributes(
      defaultCategory === 'fashion'
        ? { ...DEFAULT_FASHION_ATTRIBUTES }
        : getDefaultAttributesForCategory(defaultCategory, defaultCategoryDef),
    );
    setActiveTab('details');
    setNewAttributeKey('');
    setNewAttributeValue('');
    setValidationError(null);
    setUploadError(null);
    setShowUrlFallback(false);
    setNewImageUrl('');
    uploadedPublicIdsRef.current = {};
    pendingDeletePublicIdsRef.current = [];
  }, []);

  useEffect(() => {
    if (isOpen) {
      void fetchCategories();
    }
  }, [isOpen, fetchCategories]);

  // Initialize or reset form on open/edit
  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    const prevProductId = prevProductIdRef.current;
    prevOpenRef.current = isOpen;
    prevProductIdRef.current = product?.id;

    if (product) {
      const promotedFromCreateInPlace = wasOpen && !prevProductId;
      uploadedPublicIdsRef.current = {};
      pendingDeletePublicIdsRef.current = [];
      const resolvedCategory = product.category || 'fashion';
      const resolvedCategoryDef =
        getCategoryBySlug(
          resolvedCategory,
          useMarketplaceCategoriesStore.getState().categories,
        ) ??
        product.categoryMeta ??
        undefined;
      setName(product.name || '');
      setProductType(product.productType || 'physical');
      setCategory(resolvedCategory);
      setDescription(product.description || '');
      setPrice(Number(product.price) > 0 ? String(product.price) : '');
      setCompareAtPrice(
        product.compareAtPrice ? String(product.compareAtPrice) : '',
      );
      setTrackInventory(product.trackInventory ?? true);
      setStockQuantity(
        product.stockQuantity !== null && product.stockQuantity !== undefined
          ? String(product.stockQuantity)
          : '',
      );
      setImages(product.images || []);
      setContactPhone(product.contactPhone || '');
      setContactWhatsapp(product.contactWhatsapp || '');
      setPurchaseUrl(product.purchaseUrl || '');
      setSocialLinks({
        socialFacebook: product.socialFacebook || '',
        socialInstagram: product.socialInstagram || '',
        socialTiktok: product.socialTiktok || '',
        socialTwitter: product.socialTwitter || '',
      });
      setSocialErrors({});
      setAttributes(
        hydrateAttributesWithDefaults(
          resolvedCategory,
          product.attributes,
          resolvedCategoryDef,
        ),
      );
      if (!promotedFromCreateInPlace) {
        setActiveTab('details');
        setValidationError(null);
      }
      setNewAttributeKey('');
      setNewAttributeValue('');
      setUploadError(null);
      setShowUrlFallback(false);
      setNewImageUrl('');
    } else if (isOpen) {
      resetCreateDefaults();
    } else {
      resetCreateDefaults();
    }
  }, [product, isOpen, resetCreateDefaults]);

  const draftValue = useMemo<ProductDraftSnapshot>(
    () => ({
      name,
      productType,
      category,
      description,
      price,
      compareAtPrice,
      trackInventory,
      stockQuantity,
      images: images.filter((u) => !u.startsWith('data:')),
      contactPhone,
      contactWhatsapp,
      purchaseUrl,
      socialFacebook: socialLinks.socialFacebook,
      socialInstagram: socialLinks.socialInstagram,
      socialTiktok: socialLinks.socialTiktok,
      socialTwitter: socialLinks.socialTwitter,
      attributes,
    }),
    [
      attributes,
      category,
      compareAtPrice,
      contactPhone,
      contactWhatsapp,
      description,
      images,
      name,
      price,
      productType,
      purchaseUrl,
      socialLinks.socialFacebook,
      socialLinks.socialInstagram,
      socialLinks.socialTiktok,
      socialLinks.socialTwitter,
      stockQuantity,
      trackInventory,
    ],
  );

  const handleRestoreDraft = useCallback((draft: ProductDraftSnapshot) => {
    setName(typeof draft.name === 'string' ? draft.name : '');
    setProductType(draft.productType === 'service' ? 'service' : 'physical');
    setCategory(draft.category || 'fashion');
    setDescription(typeof draft.description === 'string' ? draft.description : '');
    setPrice(typeof draft.price === 'string' ? draft.price : '');
    setCompareAtPrice(typeof draft.compareAtPrice === 'string' ? draft.compareAtPrice : '');
    setTrackInventory(typeof draft.trackInventory === 'boolean' ? draft.trackInventory : true);
    setStockQuantity(typeof draft.stockQuantity === 'string' ? draft.stockQuantity : '1');
    setImages(Array.isArray(draft.images) ? draft.images : []);
    setContactPhone(typeof draft.contactPhone === 'string' ? draft.contactPhone : '');
    setContactWhatsapp(typeof draft.contactWhatsapp === 'string' ? draft.contactWhatsapp : '');
    setPurchaseUrl(typeof draft.purchaseUrl === 'string' ? draft.purchaseUrl : '');
    setSocialLinks({
      socialFacebook: typeof draft.socialFacebook === 'string' ? draft.socialFacebook : '',
      socialInstagram: typeof draft.socialInstagram === 'string' ? draft.socialInstagram : '',
      socialTiktok: typeof draft.socialTiktok === 'string' ? draft.socialTiktok : '',
      socialTwitter: typeof draft.socialTwitter === 'string' ? draft.socialTwitter : '',
    });
    setSocialErrors({});
    setAttributes(
      draft.attributes && typeof draft.attributes === 'object'
        ? { ...draft.attributes }
        : { ...DEFAULT_FASHION_ATTRIBUTES },
    );
  }, []);

  const { hasDraft, clearDraft, storageWarning } = useProductDraft({
    businessId,
    enabled: isOpen && !isEditing,
    value: draftValue,
    isEmpty: isDraftSnapshotEmpty,
    onRestore: handleRestoreDraft,
  });

  const triggerCloudinaryDelete = useCallback(
    (publicId: string | null | undefined) => {
      if (!businessId || !publicId || publicId === 'local_data_uri') return;
      const deleteImageFn = useMarketplaceStore.getState()?.deleteImage;
      if (typeof deleteImageFn !== 'function') return;
      void Promise.resolve(deleteImageFn(businessId, publicId)).catch(
        () => undefined,
      );
    },
    [businessId],
  );

  const cleanupUnsavedCloudinaryImages = useCallback(() => {
    const ids = new Set<string>();
    for (const pubId of Object.values(uploadedPublicIdsRef.current)) {
      if (pubId && pubId !== 'local_data_uri') {
        ids.add(pubId);
      }
    }
    if (!isEditing) {
      for (const url of images) {
        const inferred = extractCloudinaryPublicId(url);
        if (inferred) ids.add(inferred);
      }
    }
    ids.forEach((pubId) => triggerCloudinaryDelete(pubId));
    uploadedPublicIdsRef.current = {};
    pendingDeletePublicIdsRef.current = [];
  }, [images, isEditing, triggerCloudinaryDelete]);

  const handleDiscardDraft = useCallback(() => {
    cleanupUnsavedCloudinaryImages();
    clearDraft();
    resetCreateDefaults();
  }, [cleanupUnsavedCloudinaryImages, clearDraft, resetCreateDefaults]);

  const handleExplicitCancel = useCallback(() => {
    cleanupUnsavedCloudinaryImages();
    if (!isEditing) {
      clearDraft();
      resetCreateDefaults();
    }
    onClose();
  }, [
    cleanupUnsavedCloudinaryImages,
    clearDraft,
    isEditing,
    onClose,
    resetCreateDefaults,
  ]);

  const handleSocialChange = useCallback((key: SocialPlatformKey, value: string) => {
    setSocialLinks((prev) => ({ ...prev, [key]: value }));
    const fieldError = validateSocialUrl(key, value);
    setSocialErrors((prev) => {
      if (!fieldError && !prev[key]) return prev;
      const next = { ...prev };
      if (fieldError) {
        next[key] = fieldError;
      } else {
        delete next[key];
      }
      return next;
    });
  }, []);

  const resolveCategoryDef = useCallback(
    (targetSlug: MarketplaceCategory) =>
      getCategoryBySlug(targetSlug, categories) ??
      (product?.category === targetSlug
        ? (product.categoryMeta ?? undefined)
        : undefined),
    [categories, product],
  );

  // Adjust defaults when category changes
  const handleCategoryChange = (newCat: MarketplaceCategory) => {
    const selectedDef = resolveCategoryDef(newCat);
    setCategory(newCat);
    const nextIsService =
      newCat === 'services' || selectedDef?.defaultProductType === 'service';
    if (nextIsService) {
      setProductType('service');
      setTrackInventory(false);
      setStockQuantity('');
    } else {
      setProductType('physical');
      setTrackInventory(true);
      setStockQuantity((prev) => (prev.trim() ? prev : '1'));
    }
    setAttributes(getDefaultAttributesForCategory(newCat, selectedDef));
  };

  const handleAddAttribute = () => {
    const key = newAttributeKey.trim();
    if (
      !key ||
      key === '__proto__' ||
      key === 'constructor' ||
      key === 'prototype'
    ) {
      return;
    }
    setAttributes({ ...attributes, [key]: newAttributeValue.trim() });
    setNewAttributeKey('');
    setNewAttributeValue('');
  };

  // ── Image Upload Handling (Cloudinary) ──
  const handleFilesChosen = async (files: FileList | File[]) => {
    setUploadError(null);
    setValidationError(null);

    const fileList = Array.from(files);
    if (fileList.length === 0) return;

    if (images.length + fileList.length > 3) {
      setUploadError(
        `You can only have up to 3 images per product. You already have ${images.length}.`,
      );
      return;
    }

    if (!businessId) {
      setUploadError('Business context is required to upload images.');
      return;
    }

    const ALLOWED_IMAGE_MIME_TYPES = new Set([
      'image/jpeg',
      'image/jpg',
      'image/pjpeg',
      'image/png',
      'image/webp',
    ]);

    for (const file of fileList) {
      if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
        setUploadError(
          `"${file.name}" is not a supported format. Please use JPEG, PNG, or WebP.`,
        );
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setUploadError(`"${file.name}" exceeds the 5MB size limit.`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
    }

    const uploadImageFn = useMarketplaceStore.getState().uploadImage;

    setIsUploadingImage(true);
    try {
      const results = await Promise.allSettled(
        fileList.map((file) => uploadImageFn(businessId, file)),
      );

      const uploadedUrls: string[] = [];
      let firstError: string | null = null;

      for (const outcome of results) {
        if (outcome.status === 'fulfilled') {
          const res = outcome.value;
          if (res?.url) {
            uploadedUrls.push(res.url);
            if (res.publicId && res.publicId !== 'local_data_uri') {
              uploadedPublicIdsRef.current[res.url] = res.publicId;
            }
          }
        } else if (!firstError) {
          firstError = outcome.reason?.message || 'Failed to upload image to Cloudinary';
        }
      }

      if (uploadedUrls.length > 0) {
        setImages((prev) => [...prev, ...uploadedUrls]);
      }
      if (firstError) {
        setUploadError(firstError);
      }
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error && err.message
          ? err.message
          : 'Failed to upload image to Cloudinary',
      );
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = (index: number) => {
    if (isUploadingImage || effectiveSubmitting) return;
    const targetUrl = images[index];
    const remainingImages = images.filter((_, idx) => idx !== index);
    setImages(remainingImages);

    if (!targetUrl || remainingImages.includes(targetUrl)) return;

    const sessionPublicId = uploadedPublicIdsRef.current[targetUrl];
    if (sessionPublicId) {
      delete uploadedPublicIdsRef.current[targetUrl];
      triggerCloudinaryDelete(sessionPublicId);
      return;
    }

    const inferredPublicId = extractCloudinaryPublicId(targetUrl);
    if (!inferredPublicId) return;

    if (isEditing) {
      if (!pendingDeletePublicIdsRef.current.includes(inferredPublicId)) {
        pendingDeletePublicIdsRef.current.push(inferredPublicId);
      }
    } else {
      triggerCloudinaryDelete(inferredPublicId);
    }
  };

  const handleAddManualImageUrl = () => {
    if (!newImageUrl.trim()) return;
    if (images.length >= 3) {
      setUploadError('You can add up to 3 product images.');
      return;
    }
    if (
      !newImageUrl.startsWith('http://') &&
      !newImageUrl.startsWith('https://')
    ) {
      setUploadError('Image URL must start with http:// or https://');
      return;
    }
    setImages([...images, newImageUrl.trim()]);
    setNewImageUrl('');
    setUploadError(null);
  };

  const validatePricingFields = (allowMissingPriceForDraft = false): string | null => {
    const pTrimmed = price.trim();
    const cTrimmed = compareAtPrice.trim();
    if (!pTrimmed && allowMissingPriceForDraft) {
      if (cTrimmed !== '') {
        return 'Please enter a selling price before setting an old price.';
      }
      return null;
    }

    const numPrice = Number(pTrimmed);
    if (!pTrimmed || !Number.isFinite(numPrice) || numPrice <= 0) {
      return 'Please enter a valid price greater than 0.';
    }
    if (numPrice > 1_000_000_000) {
      return 'Price cannot exceed ₦1,000,000,000.';
    }

    if (cTrimmed !== '') {
      const numCompare = Number(cTrimmed);
      if (!Number.isFinite(numCompare) || numCompare <= 0) {
        return 'Old price must be a valid number greater than 0, or left blank.';
      }
      if (numCompare > 1_000_000_000) {
        return 'Old price cannot exceed ₦1,000,000,000.';
      }
      if (numCompare <= numPrice) {
        return 'Old price must be higher than your price.';
      }
    }
    return null;
  };

  const validateStockQuantityField = (allowBlankForDraft = false): string | null => {
    if (productType === 'physical' && trackInventory) {
      if (allowBlankForDraft && stockQuantity.trim() === '') {
        return null;
      }
      if (!/^\d+$/.test(stockQuantity.trim())) {
        return 'Please provide a valid whole-number stock quantity (0 or greater).';
      }
    }
    return null;
  };

  // ── Step Validations ──
  const validateCurrentStep = (targetStep: TabKey): boolean => {
    setValidationError(null);
    if (activeTab === 'details') {
      if (!name.trim() || name.trim().length < 3) {
        setValidationError('Product name must be at least 3 characters.');
        return false;
      }
      const descError = validateDescriptionField(description);
      if (descError) {
        setValidationError(descError);
        return false;
      }
    }

    if (
      activeTab === 'pricing' ||
      targetStep === 'attributes' ||
      targetStep === 'media'
    ) {
      const pricingError = validatePricingFields();
      if (pricingError) {
        setValidationError(pricingError);
        setActiveTab('pricing');
        return false;
      }
      const stockError = validateStockQuantityField();
      if (stockError) {
        setValidationError(stockError);
        setActiveTab('pricing');
        return false;
      }
    }

    if (activeTab === 'attributes' || targetStep === 'media') {
      const currentCategoryDef = resolveCategoryDef(category);
      const attrError = validateCategoryAttributes(
        category,
        attributes,
        currentCategoryDef,
      );
      if (attrError) {
        setValidationError(attrError);
        setActiveTab('attributes');
        return false;
      }
    }

    return true;
  };

  const handleContinue = (nextTab: TabKey) => {
    if (validateCurrentStep(nextTab)) {
      setActiveTab(nextTab);
    }
  };

  const canSaveRelaxedDraft =
    !isEditing || product?.status === 'draft' || product?.status === 'rejected';

  const validateAllForSubmission = (submitImmediately: boolean): boolean => {
    setValidationError(null);
    const useDraftRelaxation = !submitImmediately && canSaveRelaxedDraft;

    if (!name.trim() || name.trim().length < 3) {
      setValidationError('Product name must be at least 3 characters.');
      setActiveTab('details');
      return false;
    }
    const descError = validateDescriptionField(description, useDraftRelaxation);
    if (descError) {
      setValidationError(descError);
      setActiveTab('details');
      return false;
    }
    const pricingError = validatePricingFields(useDraftRelaxation);
    if (pricingError) {
      setValidationError(pricingError);
      setActiveTab('pricing');
      return false;
    }
    const stockError = validateStockQuantityField(useDraftRelaxation);
    if (stockError) {
      setValidationError(stockError);
      setActiveTab('pricing');
      return false;
    }
    if (!useDraftRelaxation) {
      const currentCategoryDef = resolveCategoryDef(category);
      const attrError = validateCategoryAttributes(
        category,
        attributes,
        currentCategoryDef,
      );
      if (attrError) {
        setValidationError(attrError);
        setActiveTab('attributes');
        return false;
      }
    }
    if (submitImmediately && images.length === 0) {
      setValidationError(
        'At least one product image is required to submit for marketplace moderation review.',
      );
      setActiveTab('media');
      return false;
    }

    const nextSocialErrors = validateAllSocialLinks(socialLinks);
    if (Object.keys(nextSocialErrors).length > 0) {
      setSocialErrors(nextSocialErrors);
      setValidationError('Please fix the highlighted social media URL(s) before saving.');
      setActiveTab('media');
      return false;
    }

    return true;
  };

  const handleSubmit = async (submitImmediately: boolean) => {
    if (submitInFlightRef.current || effectiveSubmitting) return;
    if (!validateAllForSubmission(submitImmediately)) return;

    const useDraftRelaxation = !submitImmediately && canSaveRelaxedDraft;
    const payload: CreateProductPayload = {
      name: name.trim(),
      productType,
      category,
      description: description.trim(),
      price: price.trim() ? Number(price.trim()) : 0,
      compareAtPrice: compareAtPrice.trim() ? Number(compareAtPrice.trim()) : null,
      currency: 'NGN',
      trackInventory: productType === 'physical' ? trackInventory : false,
      stockQuantity:
        productType === 'physical' && trackInventory && stockQuantity.trim() !== ''
          ? Number.parseInt(stockQuantity.trim(), 10)
          : null,
      attributes: Object.keys(attributes).length > 0 ? { ...attributes } : {},
      images,
      contactPhone: contactPhone.trim() || null,
      contactWhatsapp: contactWhatsapp.trim() || null,
      purchaseUrl: purchaseUrl.trim() || null,
      ...normalizeSocialLinksForPayload(socialLinks),
      ...(useDraftRelaxation ? { isDraft: true } : {}),
    };

    submitInFlightRef.current = true;
    setSubmittingAction(submitImmediately ? 'submit' : 'draft');
    try {
      await onSave(payload, submitImmediately);
      for (const pubId of pendingDeletePublicIdsRef.current) {
        triggerCloudinaryDelete(pubId);
      }
      pendingDeletePublicIdsRef.current = [];
      uploadedPublicIdsRef.current = {};
      if (!isEditing) {
        clearDraft();
        resetCreateDefaults();
      }
      onClose();
    } catch (err: unknown) {
      setValidationError(
        err instanceof Error && err.message ? err.message : 'Failed to save product',
      );
    } finally {
      submitInFlightRef.current = false;
      setSubmittingAction(null);
    }
  };

  // Find step position
  const currentStep = TABS.find((t) => t.key === activeTab)?.step || 1;
  const isEditingLiveOrPending =
    isEditing &&
    (product?.status === 'approved' || product?.status === 'pending_approval');

  const hasCoreFieldChanges = useMemo(() => {
    if (!isEditing || product?.status !== 'approved' || !product) return false;
    const origImages = product.images || [];
    const priceChanged = (Number(price.trim()) || 0) !== (Number(product.price) || 0);
    const nextCompare = compareAtPrice.trim() ? Number(compareAtPrice.trim()) : null;
    const origCompare = product.compareAtPrice != null ? Number(product.compareAtPrice) : null;
    const imagesChanged =
      images.length !== origImages.length ||
      images.some((url, idx) => url !== origImages[idx]);
    return (
      name.trim() !== (product.name || '').trim() ||
      category !== (product.category || 'fashion') ||
      productType !== (product.productType || 'physical') ||
      description.trim() !== (product.description || '').trim() ||
      priceChanged ||
      nextCompare !== origCompare ||
      imagesChanged
    );
  }, [
    category,
    compareAtPrice,
    description,
    images,
    isEditing,
    name,
    price,
    product,
    productType,
  ]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeOnBackdrop={false}
      closeOnEscape={false}
      title={isEditing ? 'Edit Product Listing' : 'Create Marketplace Product'}
      subtitle={
        product?.status === 'approved'
          ? 'Update stock or contact details live, or edit buyer-visible fields for moderation review.'
          : product?.status === 'pending_approval'
            ? 'Update details while your listing awaits moderation review.'
            : isEditing
              ? 'Update details or submit changes for review.'
              : 'Add a product to your active 3-product inventory showcase.'
      }
      icon={<Package className='w-5 h-5 text-purple-600' />}
      size='lg'
      footer={
        <ProductModalFooter
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onExplicitCancel={handleExplicitCancel}
          onContinue={handleContinue}
          onSubmit={handleSubmit}
          effectiveSubmitting={effectiveSubmitting}
          isUploadingImage={isUploadingImage}
          isDraftSpinnerActive={isDraftSpinnerActive}
          isSubmitSpinnerActive={isSubmitSpinnerActive}
          canSaveRelaxedDraft={canSaveRelaxedDraft}
          isEditingLiveOrPending={isEditingLiveOrPending}
          isEditing={isEditing}
        />
      }
    >
      <div className='space-y-6'>
        <ProductModalStepper
          activeTab={activeTab}
          currentStep={currentStep}
          onSelectTab={setActiveTab}
          validateCurrentStep={validateCurrentStep}
        />

        {/* Restored Create-Mode Draft Notice */}
        {!isEditing && hasDraft && (
          <div className='p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between gap-3 text-sm text-blue-800'>
            <div className='flex items-center gap-2'>
              <RotateCcw className='w-4 h-4 text-blue-600 flex-shrink-0' />
              <span>Restored your unsaved draft.</span>
            </div>
            <button
              type='button'
              onClick={handleDiscardDraft}
              className='px-2.5 py-1 rounded border border-blue-300 bg-white text-xs font-medium text-blue-700 hover:bg-blue-100 transition-colors whitespace-nowrap'
            >
              Discard draft
            </button>
          </div>
        )}

        {!isEditing && storageWarning && (
          <div className='p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2 text-xs text-amber-800'>
            <AlertCircle className='w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0' />
            <span>
              Browser draft storage is full. Your current form edits are still active, but may not restore if you close the tab.
            </span>
          </div>
        )}

        {hasCoreFieldChanges && (
          <div className='p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2 text-xs text-amber-800'>
            <AlertCircle className='w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0' />
            <span>
              Editing title, price, category, photos, or description will send this live listing back for moderation review. Stock &amp; contact edits update immediately.
            </span>
          </div>
        )}

        {/* Validation Error Banner */}
        {validationError && (
          <div className='p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-sm text-red-700'>
            <AlertCircle className='w-4 h-4 text-red-500 mt-0.5 flex-shrink-0' />
            <span>{validationError}</span>
          </div>
        )}

        {activeTab === 'details' && (
          <ProductDetailsTab
            category={category}
            categoryDef={resolveCategoryDef(category)}
            onCategoryChange={handleCategoryChange}
            name={name}
            onNameChange={setName}
            description={description}
            onDescriptionChange={setDescription}
            categories={categories}
          />
        )}

        {activeTab === 'pricing' && (
          <ProductPricingTab
            price={price}
            onPriceChange={setPrice}
            compareAtPrice={compareAtPrice}
            onCompareAtPriceChange={setCompareAtPrice}
            productType={productType}
            onSelectPhysical={() => {
              setProductType('physical');
              setTrackInventory(true);
            }}
            onSelectService={() => {
              setProductType('service');
              setTrackInventory(false);
              setStockQuantity('');
            }}
            trackInventory={trackInventory}
            onTrackInventoryChange={setTrackInventory}
            stockQuantity={stockQuantity}
            onStockQuantityChange={setStockQuantity}
          />
        )}

        {activeTab === 'attributes' && (
          <ProductAttributesTab
            category={category}
            categoryDef={resolveCategoryDef(category)}
            categories={categories}
            attributes={attributes}
            setAttributes={setAttributes}
            newAttributeKey={newAttributeKey}
            onNewAttributeKeyChange={setNewAttributeKey}
            newAttributeValue={newAttributeValue}
            onNewAttributeValueChange={setNewAttributeValue}
            onAddAttribute={handleAddAttribute}
          />
        )}

        {activeTab === 'media' && (
          <ProductMediaTab
            images={images}
            uploadError={uploadError}
            isUploadingImage={isUploadingImage}
            effectiveSubmitting={effectiveSubmitting}
            isSubmitting={isSubmitting}
            fileInputRef={fileInputRef}
            showUrlFallback={showUrlFallback}
            onToggleUrlFallback={() => setShowUrlFallback(!showUrlFallback)}
            newImageUrl={newImageUrl}
            onNewImageUrlChange={setNewImageUrl}
            onRemoveImage={handleRemoveImage}
            onFilesChosen={handleFilesChosen}
            onAddManualImageUrl={handleAddManualImageUrl}
            contactPhone={contactPhone}
            onContactPhoneChange={setContactPhone}
            contactWhatsapp={contactWhatsapp}
            onContactWhatsappChange={setContactWhatsapp}
            purchaseUrl={purchaseUrl}
            onPurchaseUrlChange={setPurchaseUrl}
            socialLinks={socialLinks}
            socialErrors={socialErrors}
            onSocialChange={handleSocialChange}
          />
        )}
      </div>
    </Modal>
  );
}
