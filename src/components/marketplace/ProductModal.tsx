import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Modal from '@/components/ui/Modal.tsx';
import Button from '@/components/ui/Button.tsx';
import Input from '@/components/ui/Input.tsx';
import { ProductSocialInputs } from '@/components/marketplace/ProductSocialInputs.tsx';
import { useProductDraft } from '@/hooks/useProductDraft.ts';
import { stripHtmlToText } from '@/lib/description.ts';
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
  Layers,
  DollarSign,
  Tag,
  Image as ImageIcon,
  Plus,
  Trash2,
  AlertCircle,
  UploadCloud,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Check,
  Info,
  RotateCcw,
} from 'lucide-react';
import { useMarketplaceStore } from '@/stores/marketplace.store.ts';
import type {
  MarketplaceProduct,
  MarketplaceCategory,
  ProductType,
  CreateProductPayload,
} from '@/types/index.ts';

const LazyRichTextEditor = lazy(() =>
  import('@/components/marketplace/RichTextEditor.tsx').then((mod) => ({
    default: mod.RichTextEditor,
  }))
);

const DEFAULT_FASHION_ATTRIBUTES: Record<string, string> = {
  size: 'M',
  color: 'Black',
  gender: 'unisex',
};

function getDefaultAttributesForCategory(
  cat: MarketplaceCategory,
): Record<string, any> {
  switch (cat) {
    case 'fashion':
      return { ...DEFAULT_FASHION_ATTRIBUTES };
    case 'bags':
      return { bagType: 'backpack', material: 'Leather' };
    case 'electronics':
      return { brand: '', model: '', warrantyMonths: 12 };
    case 'books':
      return { author: '', binding: 'paperback' };
    case 'food':
      return { perishable: false };
    case 'furniture':
      return { material: 'Wood', assemblyRequired: false };
    case 'services':
      return {
        serviceType: '',
        deliveryFormat: 'remote',
        estimatedDuration: '60 mins',
      };
    default:
      return {};
  }
}

function hydrateAttributesWithDefaults(
  cat: MarketplaceCategory,
  existing?: Record<string, any> | null,
): Record<string, any> {
  const merged = getDefaultAttributesForCategory(cat);
  if (existing && typeof existing === 'object') {
    for (const [key, val] of Object.entries(existing)) {
      if (val !== undefined && val !== null) {
        if (cat === 'books' && key === 'format') {
          if (existing.binding === undefined) {
            merged.binding = val;
          }
          continue;
        }
        if (cat === 'services' && key === 'deliveryMethod') {
          if (existing.deliveryFormat === undefined) {
            merged.deliveryFormat = val === 'on_site' ? 'in_person' : val;
          }
          continue;
        }
        if (cat === 'services' && key === 'serviceDurationMinutes') {
          if (existing.estimatedDuration === undefined) {
            merged.estimatedDuration = `${val} mins`;
          }
          continue;
        }
        merged[key] = val;
      }
    }
  }
  return merged;
}
const MIN_PLAIN_DESCRIPTION_LENGTH = 10;
const MAX_PLAIN_DESCRIPTION_LENGTH = 4000;
const MAX_HTML_DESCRIPTION_LENGTH = 16000;

function validateDescriptionField(
  rawHtml: string,
  allowEmptyOrShortDraft = false,
): string | null {
  const plainDescLength = stripHtmlToText(rawHtml).length;
  if (!allowEmptyOrShortDraft && plainDescLength < MIN_PLAIN_DESCRIPTION_LENGTH) {
    return `Product description must be at least ${MIN_PLAIN_DESCRIPTION_LENGTH} characters.`;
  }
  if (plainDescLength > MAX_PLAIN_DESCRIPTION_LENGTH) {
    return `Product description cannot exceed ${MAX_PLAIN_DESCRIPTION_LENGTH.toLocaleString()} readable characters.`;
  }
  if (rawHtml.trim().length > MAX_HTML_DESCRIPTION_LENGTH) {
    return `Formatted description exceeds the ${MAX_HTML_DESCRIPTION_LENGTH.toLocaleString()}-character HTML storage limit.`;
  }
  return null;
}

function validateCategoryAttributes(
  cat: MarketplaceCategory,
  attrs: Record<string, any>,
): string | null {
  const str = (key: string) => String(attrs?.[key] ?? '').trim();
  switch (cat) {
    case 'fashion':
      if (!str('size') || !str('color')) {
        return 'Clothing/shoe size and color are required for fashion listings.';
      }
      return null;
    case 'bags':
      if (!str('material')) {
        return 'Bag material is required (e.g. Leather, Canvas).';
      }
      return null;
    case 'electronics':
      if (!str('brand')) {
        return 'Brand name is required for electronics listings.';
      }
      return null;
    case 'books':
      if (!str('author')) {
        return 'Author name is required for books & stationery listings.';
      }
      return null;
    case 'furniture':
      if (!str('material')) {
        return 'Primary material is required for furniture listings.';
      }
      return null;
    case 'services':
      if (!str('serviceType')) {
        return 'Service type is required for service listings.';
      }
      return null;
    default:
      return null;
  }
}

type ProductDraftSnapshot = {
  name: string;
  productType: ProductType;
  category: MarketplaceCategory;
  description: string;
  price: string;
  compareAtPrice: string;
  trackInventory: boolean;
  stockQuantity: string;
  images: string[];
  contactPhone: string;
  contactWhatsapp: string;
  purchaseUrl: string;
  socialFacebook: string;
  socialInstagram: string;
  socialTiktok: string;
  socialTwitter: string;
  attributes: Record<string, unknown>;
};

function isDraftSnapshotEmpty(draft: ProductDraftSnapshot): boolean {
  const attrs = draft.attributes ?? {};
  const matchesDefaultAttrs =
    Object.keys(attrs).length === 3 &&
    attrs.size === DEFAULT_FASHION_ATTRIBUTES.size &&
    attrs.color === DEFAULT_FASHION_ATTRIBUTES.color &&
    attrs.gender === DEFAULT_FASHION_ATTRIBUTES.gender;

  return (
    !draft.name.trim() &&
    !draft.description.trim() &&
    !draft.price.trim() &&
    !draft.compareAtPrice.trim() &&
    draft.images.length === 0 &&
    !draft.contactPhone.trim() &&
    !draft.contactWhatsapp.trim() &&
    !draft.purchaseUrl.trim() &&
    !draft.socialFacebook.trim() &&
    !draft.socialInstagram.trim() &&
    !draft.socialTiktok.trim() &&
    !draft.socialTwitter.trim() &&
    draft.category === 'fashion' &&
    draft.productType === 'physical' &&
    draft.trackInventory === true &&
    draft.stockQuantity === '1' &&
    matchesDefaultAttrs
  );
}

function extractCloudinaryPublicId(imageUrl: string): string | null {
  if (!imageUrl || imageUrl.startsWith('data:')) return null;
  try {
    const parsed = new URL(imageUrl);
    if (!parsed.hostname.endsWith('cloudinary.com')) return null;
    const uploadMarker = '/image/upload/';
    const idx = parsed.pathname.indexOf(uploadMarker);
    if (idx === -1) return null;
    let remainder = parsed.pathname.slice(idx + uploadMarker.length);
    const versionMatch = remainder.match(/(?:^|.*?\/)v\d+\/(.+)$/);
    if (versionMatch?.[1]) {
      remainder = versionMatch[1];
    } else {
      remainder = remainder.replace(/^(?:[^/]*,[^/]*\/)+/, '');
    }
    const decoded = decodeURIComponent(remainder);
    const withoutExt = decoded.replace(/\.[a-zA-Z0-9]+$/, '');
    return withoutExt || null;
  } catch {
    return null;
  }
}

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

const CATEGORIES: Array<{ value: MarketplaceCategory; label: string }> = [
  { value: 'fashion', label: 'Fashion & Apparel' },
  { value: 'bags', label: 'Bags & Luggage' },
  { value: 'electronics', label: 'Electronics & Gadgets' },
  { value: 'furniture', label: 'Home & Furniture' },
  { value: 'food', label: 'Food & Groceries' },
  { value: 'books', label: 'Books & Stationery' },
  { value: 'services', label: 'Professional Services' },
  { value: 'other', label: 'Other Products' },
];

type TabKey = 'details' | 'pricing' | 'attributes' | 'media';

const TABS: Array<{ key: TabKey; label: string; step: number; icon: any }> = [
  { key: 'details', label: 'Basic Details', step: 1, icon: Layers },
  { key: 'pricing', label: 'Pricing & Stock', step: 2, icon: DollarSign },
  { key: 'attributes', label: 'Category Specs', step: 3, icon: Tag },
  { key: 'media', label: 'Media & Contact', step: 4, icon: ImageIcon },
];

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

  // Live discount preview derived from the two prices (same maths as the public site)
  const priceTrimmed = price.trim();
  const compareTrimmed = compareAtPrice.trim();
  const priceNum = Number(priceTrimmed);
  const compareNum = Number(compareTrimmed);
  const hasValidPrice = priceTrimmed !== '' && Number.isFinite(priceNum) && priceNum > 0;
  const hasOldPriceInput = compareTrimmed !== '';
  const hasValidOldPrice = hasOldPriceInput && Number.isFinite(compareNum) && compareNum > 0;
  const oldPriceInvalid = hasOldPriceInput && !hasValidOldPrice;
  const discountPct =
    hasValidOldPrice && hasValidPrice && compareNum > priceNum
      ? Math.round(((compareNum - priceNum) / compareNum) * 100)
      : null;
  const savings = discountPct !== null ? compareNum - priceNum : null;
  const oldPriceTooLow = hasValidOldPrice && hasValidPrice && compareNum <= priceNum;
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

  // Category attributes dictionary
  const [attributes, setAttributes] = useState<Record<string, any>>({});
  const [newAttributeKey, setNewAttributeKey] = useState('');
  const [newAttributeValue, setNewAttributeValue] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const resetCreateDefaults = useCallback(() => {
    setName('');
    setProductType('physical');
    setCategory('fashion');
    setDescription('');
    setPrice('');
    setCompareAtPrice('');
    setTrackInventory(true);
    setStockQuantity('1');
    setImages([]);
    setContactPhone('');
    setContactWhatsapp('');
    setPurchaseUrl('');
    setSocialLinks(EMPTY_SOCIAL_LINKS);
    setSocialErrors({});
    setAttributes({ ...DEFAULT_FASHION_ATTRIBUTES });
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
        hydrateAttributesWithDefaults(resolvedCategory, product.attributes),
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

  // Adjust defaults when category changes
  const handleCategoryChange = (newCat: MarketplaceCategory) => {
    setCategory(newCat);
    if (newCat === 'services') {
      setProductType('service');
      setTrackInventory(false);
      setStockQuantity('');
    } else {
      setProductType('physical');
      setTrackInventory(true);
      setStockQuantity((prev) => (prev.trim() ? prev : '1'));
    }
    setAttributes(getDefaultAttributesForCategory(newCat));
  };

  const handleAddAttribute = () => {
    const key = newAttributeKey.trim();
    if (!key) return;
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
    } catch (err: any) {
      setUploadError(err.message || 'Failed to upload image to Cloudinary');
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
      const attrError = validateCategoryAttributes(category, attributes);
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
      const attrError = validateCategoryAttributes(category, attributes);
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
    } catch (err: any) {
      setValidationError(err.message || 'Failed to save product');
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
        <div className='flex flex-col sm:flex-row items-center justify-between w-full gap-3 pt-2'>
          {/* Left Action Button */}
          {activeTab === 'details' ? (
            <Button
              variant='ghost'
              subscriptionExempt
              onClick={handleExplicitCancel}
              disabled={effectiveSubmitting || isUploadingImage}
              className='w-full sm:w-auto'
            >
              Cancel
            </Button>
          ) : activeTab === 'pricing' ? (
            <Button
              variant='ghost'
              subscriptionExempt
              onClick={() => setActiveTab('details')}
              disabled={effectiveSubmitting || isUploadingImage}
              className='w-full sm:w-auto'
            >
              <ArrowLeft className='w-4 h-4 mr-1.5' /> Back to Details
            </Button>
          ) : activeTab === 'attributes' ? (
            <Button
              variant='ghost'
              subscriptionExempt
              onClick={() => setActiveTab('pricing')}
              disabled={effectiveSubmitting || isUploadingImage}
              className='w-full sm:w-auto'
            >
              <ArrowLeft className='w-4 h-4 mr-1.5' /> Back to Pricing
            </Button>
          ) : (
            <Button
              variant='ghost'
              subscriptionExempt
              onClick={() => setActiveTab('attributes')}
              disabled={effectiveSubmitting || isUploadingImage}
              className='w-full sm:w-auto'
            >
              <ArrowLeft className='w-4 h-4 mr-1.5' /> Back to Specs
            </Button>
          )}

          {/* Right Action Button(s) */}
          <div className='flex items-center gap-2 w-full sm:w-auto'>
            {(canSaveRelaxedDraft || isEditingLiveOrPending) &&
              activeTab !== 'media' && (
                <Button
                  variant='outline'
                  subscriptionExempt
                  onClick={() => handleSubmit(false)}
                  disabled={effectiveSubmitting || isUploadingImage}
                  isLoading={isDraftSpinnerActive}
                  className='w-full sm:w-auto'
                >
                  {isEditingLiveOrPending ? 'Save Changes' : 'Save as Draft'}
                </Button>
              )}

            {activeTab === 'details' && (
              <Button
                variant='primary'
                subscriptionExempt
                onClick={() => handleContinue('pricing')}
                disabled={effectiveSubmitting}
                className='w-full sm:w-auto'
              >
                Continue to Pricing <ArrowRight className='w-4 h-4 ml-1.5' />
              </Button>
            )}

            {activeTab === 'pricing' && (
              <Button
                variant='primary'
                subscriptionExempt
                onClick={() => handleContinue('attributes')}
                disabled={effectiveSubmitting}
                className='w-full sm:w-auto'
              >
                Continue to Specifications <ArrowRight className='w-4 h-4 ml-1.5' />
              </Button>
            )}

            {activeTab === 'attributes' && (
              <Button
                variant='primary'
                subscriptionExempt
                onClick={() => handleContinue('media')}
                disabled={effectiveSubmitting}
                className='w-full sm:w-auto'
              >
                Continue to Media &amp; Contact{' '}
                <ArrowRight className='w-4 h-4 ml-1.5' />
              </Button>
            )}

            {activeTab === 'media' && isEditingLiveOrPending && (
              <Button
                variant='primary'
                subscriptionExempt
                onClick={() => handleSubmit(false)}
                disabled={effectiveSubmitting || isUploadingImage}
                isLoading={isDraftSpinnerActive}
                className='w-full sm:w-auto'
              >
                <Check className='w-4 h-4 mr-1.5' />
                Save Changes
              </Button>
            )}

            {activeTab === 'media' && !isEditingLiveOrPending && (
              <>
                <Button
                  variant='outline'
                  subscriptionExempt
                  onClick={() => handleSubmit(false)}
                  disabled={effectiveSubmitting || isUploadingImage}
                  isLoading={isDraftSpinnerActive}
                  className='w-full sm:w-auto'
                >
                  Save as Draft
                </Button>
                <Button
                  variant='primary'
                  subscriptionExempt
                  onClick={() => handleSubmit(true)}
                  disabled={effectiveSubmitting || isUploadingImage}
                  isLoading={isSubmitSpinnerActive}
                  className='w-full sm:w-auto'
                >
                  <Check className='w-4 h-4 mr-1.5' />
                  {isEditing ? 'Save & Submit' : 'Submit for Review'}
                </Button>
              </>
            )}
          </div>
        </div>
      }
    >
      <div className='space-y-6'>
        {/* Step Progress & Tab Navigation */}
        <div className='border-b border-gray-200 pb-3'>
          <div className='flex items-center justify-between mb-2'>
            <span className='text-xs font-semibold text-purple-700 uppercase tracking-wider'>
              Step {currentStep} of 4:{' '}
              {TABS.find((t) => t.key === activeTab)?.label}
            </span>
            <span className='text-xs text-gray-400'>
              {currentStep === 4
                ? 'Final Step — Ready for Submission'
                : 'Complete details to proceed'}
            </span>
          </div>

          <div className='flex gap-2'>
            {TABS.map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.key;
              const isPast = tab.step < currentStep;

              return (
                <button
                  key={tab.key}
                  type='button'
                  onClick={() => {
                    if (
                      tab.step < currentStep ||
                      validateCurrentStep(tab.key)
                    ) {
                      setActiveTab(tab.key);
                    }
                  }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-purple-600 text-white shadow-sm'
                      : isPast
                        ? 'bg-purple-50 text-purple-700 hover:bg-purple-100'
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  <TabIcon className='w-3.5 h-3.5' />
                  <span className='hidden sm:inline'>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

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

        {/* ── TAB 1: BASIC DETAILS ── */}
        {activeTab === 'details' && (
          <div className='space-y-4'>
            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>
                Category <span className='text-red-500'>*</span>
              </label>
              <select
                value={category}
                onChange={(e) =>
                  handleCategoryChange(e.target.value as MarketplaceCategory)
                }
                className='w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500'
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>
                Product or Service Name <span className='text-red-500'>*</span>
              </label>
              <Input
                placeholder='e.g. Handmade Leather Travel Bag'
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <p className='text-xs text-gray-400 mt-1'>
                Must be at least 3 characters. A unique URL slug will be
                automatically created.
              </p>
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>
                Description <span className='text-red-500'>*</span>
              </label>
              <Suspense
                fallback={
                  <div
                    aria-label='Loading rich text editor'
                    className='h-48 rounded-lg border border-gray-200 bg-gray-50 animate-pulse'
                  />
                }
              >
                <LazyRichTextEditor
                  value={description}
                  onChange={setDescription}
                  placeholder='Describe your item, key highlights, materials, warranty, or delivery details...'
                  minLength={120}
                  maxPlainLength={MAX_PLAIN_DESCRIPTION_LENGTH}
                  maxLength={MAX_HTML_DESCRIPTION_LENGTH}
                  rows={6}
                />
              </Suspense>
              <p className='text-xs text-purple-600 mt-1 flex items-center gap-1'>
                <Info className='w-3 h-3' />
                Minimum 10 readable characters required to save; 120+ earns full quality score.
              </p>
            </div>
          </div>
        )}

        {/* ── TAB 2: PRICING & STOCK ── */}
        {activeTab === 'pricing' && (
          <div className='space-y-4'>
 <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
 <div>
 <label className='block text-sm font-medium text-gray-700 mb-1'>
 Price (₦) <span className='text-red-500'>*</span>
 </label>
 <Input
 type='number'
 min='1'
 step='any'
 placeholder='e.g. 25000'
 value={price}
 onKeyDown={(e) => {
   if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
 }}
 onChange={(e) => setPrice(e.target.value)}
 required
 />
 <p className='text-xs text-gray-400 mt-1'>
 What your buyer will pay.
 </p>
 </div>

 <div>
 <label className='block text-sm font-medium text-gray-700 mb-1'>
 Old Price (₦) <span className='text-gray-400 font-normal'>— optional</span>
 </label>
 <Input
 type='number'
 min='1'
 step='any'
 placeholder='e.g. 35000'
 value={compareAtPrice}
 onKeyDown={(e) => {
   if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
 }}
 onChange={(e) => setCompareAtPrice(e.target.value)}
 />
 <p className='text-xs text-gray-400 mt-1'>
 What it used to cost. We'll cross it out so buyers see a discount.
 </p>
 {discountPct !== null && savings !== null && (
 <div className='mt-2 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800'>
 <span className='font-semibold'>Buyers will see: {discountPct}% OFF</span>
 <span className='text-emerald-700'>· They save ₦{savings.toLocaleString()}</span>
 <span className='ml-auto text-gray-400 line-through'>₦{compareNum.toLocaleString()}</span>
 </div>
 )}
 {oldPriceInvalid && (
 <p className='text-xs text-red-600 mt-1'>
 Old price must be a valid number greater than 0, or left blank.
 </p>
 )}
 {oldPriceTooLow && (
 <p className='text-xs text-amber-600 mt-1'>
 Old price must be higher than your price — otherwise no discount shows.
 </p>
 )}
 </div>
 </div>

            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>
                Product Offering Type
              </label>
              <div className='flex gap-4'>
                <label className='flex items-center gap-2 text-sm text-gray-700 cursor-pointer'>
                  <input
                    type='radio'
                    name='productType'
                    value='physical'
                    checked={productType === 'physical'}
                    onChange={() => {
                      setProductType('physical');
                      setTrackInventory(true);
                    }}
                    className='text-purple-600 focus:ring-purple-500'
                  />
                  <span>Physical Good (Requires Stock)</span>
                </label>
                <label className='flex items-center gap-2 text-sm text-gray-700 cursor-pointer'>
                  <input
                    type='radio'
                    name='productType'
                    value='service'
                    checked={productType === 'service'}
                    onChange={() => {
                      setProductType('service');
                      setTrackInventory(false);
                      setStockQuantity('');
                    }}
                    className='text-purple-600 focus:ring-purple-500'
                  />
                  <span>Service / Digital</span>
                </label>
              </div>
            </div>

            {productType === 'physical' && (
              <div className='p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-3'>
                <div className='flex items-center justify-between'>
                  <div>
                    <p className='text-sm font-medium text-gray-900'>
                      Track Inventory Quantity
                    </p>
                    <p className='text-xs text-gray-500'>
                      Prevent sales if stock runs out
                    </p>
                  </div>
                  <input
                    type='checkbox'
                    checked={trackInventory}
                    onChange={(e) => setTrackInventory(e.target.checked)}
                    className='w-4 h-4 text-purple-600 rounded focus:ring-purple-500'
                  />
                </div>

                {trackInventory && (
                  <div>
                    <label className='block text-xs font-medium text-gray-700 mb-1'>
                      Available Stock Quantity{' '}
                      <span className='text-red-500'>*</span>
                    </label>
                    <Input
                      type='number'
                      placeholder='e.g. 10'
                      value={stockQuantity}
                      onKeyDown={(e) => {
                        if (['e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault();
                      }}
                      onChange={(e) => setStockQuantity(e.target.value)}
                      min='0'
                      step='1'
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: CATEGORY SPECS ── */}
        {activeTab === 'attributes' && (
          <div className='space-y-4'>
            <div className='p-3 bg-purple-50 border border-purple-200 rounded-lg text-xs text-purple-800'>
              Category specifications for{' '}
              <strong className='capitalize'>{category}</strong> items help
              customers discover and filter your product.
            </div>

            {category === 'fashion' && (
              <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
                <div>
                  <label className='block text-xs font-medium text-gray-700 mb-1'>
                    Size <span className='text-red-500'>*</span>
                  </label>
                  <Input
                    placeholder='e.g. S, M, L, XL, 42'
                    value={attributes.size || ''}
                    onChange={(e) =>
                      setAttributes({ ...attributes, size: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className='block text-xs font-medium text-gray-700 mb-1'>
                    Color <span className='text-red-500'>*</span>
                  </label>
                  <Input
                    placeholder='e.g. Black, Navy, Brown'
                    value={attributes.color || ''}
                    onChange={(e) =>
                      setAttributes({ ...attributes, color: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className='block text-xs font-medium text-gray-700 mb-1'>
                    Gender
                  </label>
                  <select
                    value={attributes.gender || 'unisex'}
                    onChange={(e) =>
                      setAttributes({ ...attributes, gender: e.target.value })
                    }
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white'
                  >
                    <option value='men'>Men</option>
                    <option value='women'>Women</option>
                    <option value='unisex'>Unisex</option>
                    <option value='kids'>Kids</option>
                  </select>
                </div>
              </div>
            )}

            {category === 'bags' && (
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <div>
                  <label className='block text-xs font-medium text-gray-700 mb-1'>
                    Bag Type
                  </label>
                  <Input
                    placeholder='e.g. Backpack, Tote, Duffle'
                    value={attributes.bagType || ''}
                    onChange={(e) =>
                      setAttributes({ ...attributes, bagType: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className='block text-xs font-medium text-gray-700 mb-1'>
                    Material <span className='text-red-500'>*</span>
                  </label>
                  <Input
                    placeholder='e.g. Leather, Canvas, Nylon'
                    value={attributes.material || ''}
                    onChange={(e) =>
                      setAttributes({ ...attributes, material: e.target.value })
                    }
                  />
                </div>
              </div>
            )}

            {category === 'electronics' && (
              <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
                <div>
                  <label className='block text-xs font-medium text-gray-700 mb-1'>
                    Brand <span className='text-red-500'>*</span>
                  </label>
                  <Input
                    placeholder='e.g. Sony, Apple, Samsung'
                    value={attributes.brand || ''}
                    onChange={(e) =>
                      setAttributes({ ...attributes, brand: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className='block text-xs font-medium text-gray-700 mb-1'>
                    Model / Reference
                  </label>
                  <Input
                    placeholder='e.g. WH-1000XM5'
                    value={attributes.model || ''}
                    onChange={(e) =>
                      setAttributes({ ...attributes, model: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className='block text-xs font-medium text-gray-700 mb-1'>
                    Warranty (Months)
                  </label>
                  <Input
                    type='number'
                    min='0'
                    step='1'
                    placeholder='e.g. 12'
                    value={attributes.warrantyMonths ?? ''}
                    onKeyDown={(e) => {
                      if (['e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault();
                    }}
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      if (raw === '') {
                        const next = { ...attributes };
                        delete next.warrantyMonths;
                        setAttributes(next);
                        return;
                      }
                      const parsed = Number(raw);
                      if (Number.isFinite(parsed) && parsed >= 0) {
                        setAttributes({
                          ...attributes,
                          warrantyMonths: Math.floor(parsed),
                        });
                      }
                    }}
                  />
                </div>
              </div>
            )}

            {category === 'services' && (
              <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
                <div>
                  <label className='block text-xs font-medium text-gray-700 mb-1'>
                    Service Type <span className='text-red-500'>*</span>
                  </label>
                  <Input
                    placeholder='e.g. Tax Consulting, Design'
                    value={attributes.serviceType || ''}
                    onChange={(e) =>
                      setAttributes({
                        ...attributes,
                        serviceType: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <label className='block text-xs font-medium text-gray-700 mb-1'>
                    Delivery Format
                  </label>
                  <select
                    value={attributes.deliveryFormat || 'remote'}
                    onChange={(e) =>
                      setAttributes({
                        ...attributes,
                        deliveryFormat: e.target.value,
                      })
                    }
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white'
                  >
                    <option value='remote'>Online / Remote Delivery</option>
                    <option value='in_person'>In-Person / On-Site Visit</option>
                    <option value='hybrid'>Hybrid</option>
                  </select>
                </div>
                <div>
                  <label className='block text-xs font-medium text-gray-700 mb-1'>
                    Estimated Duration
                  </label>
                  <Input
                    placeholder='e.g. 60 mins, 2 days'
                    value={attributes.estimatedDuration ?? ''}
                    onChange={(e) =>
                      setAttributes({
                        ...attributes,
                        estimatedDuration: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
            )}

            {category !== 'fashion' &&
              category !== 'bags' &&
              category !== 'electronics' &&
              category !== 'services' && (
                <div className='space-y-3'>
                  <div className='p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600'>
                    Add the specifications buyers filter on for this category.
                    At least one specification is required for a 100/100
                    listing strength score.
                  </div>

                  {Object.entries(attributes).map(([attrKey, attrValue]) => (
                    <div key={attrKey} className='flex items-center gap-2'>
                      <span className='w-32 shrink-0 truncate text-xs font-medium capitalize text-gray-700'>
                        {attrKey}
                      </span>
                      {typeof attrValue === 'boolean' ? (
                        <label className='flex-1 flex items-center gap-2 text-sm text-gray-700 cursor-pointer py-1.5'>
                          <input
                            type='checkbox'
                            checked={attrValue}
                            onChange={(e) =>
                              setAttributes({
                                ...attributes,
                                [attrKey]: e.target.checked,
                              })
                            }
                            className='w-4 h-4 text-purple-600 rounded focus:ring-purple-500'
                          />
                          <span>{attrValue ? 'Yes' : 'No'}</span>
                        </label>
                      ) : (
                        <input
                          type='text'
                          value={
                            attrValue === null || attrValue === undefined
                              ? ''
                              : String(attrValue)
                          }
                          onChange={(e) =>
                            setAttributes({
                              ...attributes,
                              [attrKey]: e.target.value,
                            })
                          }
                          className='flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500'
                          placeholder={`Enter ${attrKey}`}
                        />
                      )}
                      <button
                        type='button'
                        onClick={() => {
                          const next = { ...attributes };
                          delete next[attrKey];
                          setAttributes(next);
                        }}
                        className='p-2 text-gray-400 hover:text-rose-600 rounded-md hover:bg-rose-50 transition-colors'
                        aria-label={`Remove ${attrKey}`}
                      >
                        <Trash2 className='h-4 w-4' />
                      </button>
                    </div>
                  ))}

                  <div className='flex items-end gap-2'>
                    <div className='w-32 flex-shrink-0'>
                      <label className='mb-1 block text-[11px] font-medium text-gray-500'>
                        Spec name
                      </label>
                      <input
                        type='text'
                        value={newAttributeKey}
                        onChange={(e) => setNewAttributeKey(e.target.value)}
                        className='w-full rounded-lg border border-gray-300 px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500'
                        placeholder='e.g. Material'
                      />
                    </div>
                    <div className='flex-1'>
                      <label className='mb-1 block text-[11px] font-medium text-gray-500'>
                        Spec value
                      </label>
                      <input
                        type='text'
                        value={newAttributeValue}
                        onChange={(e) => setNewAttributeValue(e.target.value)}
                        className='w-full rounded-lg border border-gray-300 px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500'
                        placeholder='e.g. Leather'
                      />
                    </div>
                    <Button
                      subscriptionExempt
                      type='button'
                      variant='secondary'
                      onClick={handleAddAttribute}
                      disabled={!newAttributeKey.trim()}
                    >
                      Add
                    </Button>
                  </div>
                </div>
              )}
          </div>
        )}

        {/* ── TAB 4: MEDIA & CONTACT (FINAL STEP) ── */}
        {activeTab === 'media' && (
          <div className='space-y-5'>
            <div>
              <div className='flex items-center justify-between mb-2'>
                <label className='block text-sm font-medium text-gray-900'>
                  Product Images (Max 3) <span className='text-red-500'>*</span>
                </label>
                <span
                  className={`text-xs font-medium ${
                    images.length >= 2 ? 'text-emerald-600' : 'text-purple-700'
                  }`}
                >
                  {images.length} of 3 images uploaded
                  {images.length < 2 && ' — 2 required for full strength'}
                </span>
              </div>

              {/* Upload Error Banner */}
              {uploadError && (
                <div className='mb-3 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-xs text-red-700'>
                  <AlertCircle className='w-4 h-4 text-red-500 mt-0.5 flex-shrink-0' />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Image Previews Grid */}
              <div className='grid grid-cols-3 gap-3 mb-4'>
                {images.map((url, idx) => (
                  <div
                    key={idx}
                    className='relative aspect-square border border-gray-200 rounded-xl overflow-hidden bg-gray-50 shadow-xs group'
                  >
                    <img
                      src={url}
                      alt={`Product preview ${idx + 1}`}
                      className='w-full h-full object-cover'
                    />
                    <button
                      type='button'
                      onClick={() => handleRemoveImage(idx)}
                      disabled={isUploadingImage || effectiveSubmitting}
                      title='Remove image'
                      className='absolute top-1.5 right-1.5 p-1.5 bg-red-600 text-white rounded-full shadow hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition'
                    >
                      <Trash2 className='w-3.5 h-3.5' />
                    </button>
                    {idx === 0 && (
                      <span className='absolute bottom-1.5 left-1.5 px-2 py-0.5 bg-purple-900 bg-opacity-80 text-white text-[10px] rounded-md font-semibold tracking-wide'>
                        Cover Photo
                      </span>
                    )}
                  </div>
                ))}

                {/* Empty Slot Indicators */}
                {Array.from({ length: Math.max(0, 3 - images.length) }).map(
                  (_, i) => (
                    <div
                      key={i}
                      onClick={() => {
                        if (images.length < 3 && fileInputRef.current) {
                          fileInputRef.current.click();
                        }
                      }}
                      className='aspect-square border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center p-2 text-center text-xs text-gray-400 hover:border-purple-300 hover:bg-purple-50/30 cursor-pointer transition'
                    >
                      <ImageIcon className='w-6 h-6 mb-1 text-gray-300' />
                      <span>Slot {images.length + i + 1} of 3</span>
                    </div>
                  ),
                )}
              </div>

              {/* Cloudinary Drag & Drop Upload Zone */}
              {images.length < 3 && (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (
                      e.dataTransfer.files &&
                      e.dataTransfer.files.length > 0
                    ) {
                      handleFilesChosen(e.dataTransfer.files);
                    }
                  }}
                  className={`border-2 border-dashed rounded-xl p-5 text-center transition cursor-pointer flex flex-col items-center justify-center gap-2 ${
                    isUploadingImage
                      ? 'border-purple-300 bg-purple-50'
                      : 'border-purple-200 bg-purple-50/40 hover:bg-purple-50/80 hover:border-purple-400'
                  }`}
                >
                  <input
                    type='file'
                    ref={fileInputRef}
                    onChange={(e) => {
                      if (e.target.files) handleFilesChosen(e.target.files);
                    }}
                    accept='image/jpeg,image/png,image/webp'
                    multiple
                    className='hidden'
                  />
                  {isUploadingImage ? (
                    <div className='flex flex-col items-center gap-1.5 py-2'>
                      <Loader2 className='w-7 h-7 text-purple-600 animate-spin' />
                      <p className='text-sm font-semibold text-purple-900'>
                        Uploading to Cloudinary...
                      </p>
                      <p className='text-xs text-purple-600'>
                        Optimizing and storing your product image
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className='w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600'>
                        <UploadCloud className='w-5 h-5' />
                      </div>
                      <div>
                        <p className='text-sm font-semibold text-gray-800'>
                          Click to browse or drag &amp; drop product photos
                        </p>
                        <p className='text-xs text-gray-500 mt-0.5'>
                          JPEG, PNG, or WebP up to 5MB (Max 3 images total)
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Secondary URL Input Option */}
              <div className='mt-2 text-right'>
                <button
                  type='button'
                  onClick={() => setShowUrlFallback(!showUrlFallback)}
                  className='text-xs text-purple-600 hover:text-purple-800 hover:underline'
                >
                  {showUrlFallback
                    ? 'Hide URL input'
                    : 'Or paste direct image URL'}
                </button>
              </div>

              {showUrlFallback && images.length < 3 && (
                <div className='flex gap-2 mt-2'>
                  <Input
                    placeholder='https://res.cloudinary.com/... or image link'
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    className='flex-1 text-xs'
                  />
                  <Button
                    subscriptionExempt
                    type='button'
                    variant='outline'
                    onClick={handleAddManualImageUrl}
                    className='flex-shrink-0 text-xs'
                  >
                    <Plus className='w-3.5 h-3.5 mr-1' /> Add URL
                  </Button>
                </div>
              )}
            </div>

            <hr className='border-gray-200' />

            {/* Direct Contact & Inquiry Channels */}
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  Customer Inquiry Phone
                </label>
                <Input
                  placeholder='+234 800 000 0000'
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                />
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-1'>
                  WhatsApp Direct Number
                </label>
                <Input
                  placeholder='+234 800 000 0000'
                  value={contactWhatsapp}
                  onChange={(e) => setContactWhatsapp(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700 mb-1'>
                Direct Checkout / Store Link{' '}
                <span className='text-gray-400 font-normal'>(Optional)</span>
              </label>
              <Input
                placeholder='https://yourstore.com/checkout/item-1'
                value={purchaseUrl}
                onChange={(e) => setPurchaseUrl(e.target.value)}
              />
              <p className='text-xs text-gray-400 mt-1'>
                If provided, buyers on WallX Marketplace will see a direct
                checkout button pointing to your website.
              </p>
            </div>

            <ProductSocialInputs
              values={socialLinks}
              errors={socialErrors}
              onChange={handleSocialChange}
              disabled={isSubmitting}
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
