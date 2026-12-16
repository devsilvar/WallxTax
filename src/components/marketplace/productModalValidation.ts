import {
  DollarSign,
  Image as ImageIcon,
  Layers,
  Tag,
  type LucideIcon,
} from 'lucide-react';
import { stripHtmlToText } from '@/lib/description.ts';
import { DEFAULT_MARKETPLACE_CATEGORIES } from '@/stores/marketplace-categories.store.ts';
import type {
  AttributeDefinition,
  MarketplaceCategory,
  MarketplaceCategoryItem,
  ProductType,
} from '@/types/index.ts';

export const DEFAULT_FASHION_ATTRIBUTES: Record<string, string> = {
  size: 'M',
  color: 'Black',
  gender: 'unisex',
};

function buildDefaultsFromDefinitions(
  definitions: AttributeDefinition[],
): Record<string, unknown> {
  const defaults: Record<string, unknown> = {};
  for (const def of definitions) {
    if (def.defaultValue !== undefined) {
      defaults[def.key] = def.defaultValue;
    } else if (def.type === 'boolean') {
      defaults[def.key] = false;
    } else if (def.type === 'text' && def.required) {
      defaults[def.key] = '';
    }
  }
  return defaults;
}

/**
 * Returns default category specification values for built-in or custom
 * marketplace categories while preserving built-in UX parity.
 */
export function getDefaultAttributesForCategory(
  cat: MarketplaceCategory,
  categoryDef?: MarketplaceCategoryItem,
): Record<string, unknown> {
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
    case 'other':
      return {};
    default:
      return categoryDef
        ? buildDefaultsFromDefinitions(categoryDef.attributeDefinitions)
        : {};
  }
}

/**
 * Hydrates saved product attributes with category defaults and normalizes legacy
 * built-in attribute aliases (`books.format`, `services.deliveryMethod`).
 */
export function hydrateAttributesWithDefaults(
  cat: MarketplaceCategory,
  existing?: Record<string, unknown> | null,
  categoryDef?: MarketplaceCategoryItem,
): Record<string, unknown> {
  const merged = getDefaultAttributesForCategory(cat, categoryDef);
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

export const MIN_PLAIN_DESCRIPTION_LENGTH = 10;
export const MAX_PLAIN_DESCRIPTION_LENGTH = 4000;
export const MAX_HTML_DESCRIPTION_LENGTH = 16000;

export function validateDescriptionField(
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

function isMissingAttributeValue(
  def: AttributeDefinition,
  rawVal: unknown,
): boolean {
  if (rawVal === undefined || rawVal === null) {
    return true;
  }
  if (def.type === 'text' || def.type === 'select') {
    return String(rawVal).trim().length === 0;
  }
  if (def.type === 'number') {
    return typeof rawVal === 'string' && rawVal.trim().length === 0;
  }
  return false;
}

function validateDefinitionValue(
  def: AttributeDefinition,
  rawVal: unknown,
  categoryLabel: string,
): string | null {
  if (def.required && isMissingAttributeValue(def, rawVal)) {
    return `${def.label} is required for ${categoryLabel} listings.`;
  }

  if (rawVal === undefined || rawVal === null) {
    return null;
  }

  if (def.type === 'text') {
    const trimmed = String(rawVal).trim();
    if (!trimmed) return null;
    const maxLen = def.maxLength ?? 100;
    if (trimmed.length > maxLen) {
      return `${def.label} cannot exceed ${maxLen} characters.`;
    }
  } else if (def.type === 'number') {
    if (typeof rawVal === 'string' && rawVal.trim() === '') return null;
    const parsed = typeof rawVal === 'number' ? rawVal : Number(String(rawVal).trim());
    if (!Number.isFinite(parsed)) {
      return `${def.label} must be a valid number.`;
    }
    if (def.integer && !Number.isInteger(parsed)) {
      return `${def.label} must be a whole number.`;
    }
    if (def.min !== undefined && parsed < def.min) {
      return `${def.label} must be at least ${def.min}.`;
    }
    if (def.max !== undefined && parsed > def.max) {
      return `${def.label} cannot exceed ${def.max}.`;
    }
  } else if (def.type === 'select') {
    const strVal = String(rawVal).trim();
    if (!strVal) return null;
    if (def.options && def.options.length > 0 && !def.options.includes(strVal)) {
      return `${def.label} must be one of: ${def.options.join(', ')}.`;
    }
  }

  return null;
}

/**
 * Validates category specifications using exact built-in required-field messages
 * alongside definition-driven checks for numeric bounds, lengths, and selects.
 */
export function validateCategoryAttributes(
  cat: MarketplaceCategory,
  attrs: Record<string, unknown>,
  categoryDef?: MarketplaceCategoryItem,
): string | null {
  const str = (key: string) => String(attrs?.[key] ?? '').trim();
  switch (cat) {
    case 'fashion':
      if (!str('size') || !str('color')) {
        return 'Clothing/shoe size and color are required for fashion listings.';
      }
      break;
    case 'bags':
      if (!str('material')) {
        return 'Bag material is required (e.g. Leather, Canvas).';
      }
      break;
    case 'electronics':
      if (!str('brand')) {
        return 'Brand name is required for electronics listings.';
      }
      break;
    case 'books':
      if (!str('author')) {
        return 'Author name is required for books & stationery listings.';
      }
      break;
    case 'furniture':
      if (!str('material')) {
        return 'Primary material is required for furniture listings.';
      }
      break;
    case 'services':
      if (!str('serviceType')) {
        return 'Service type is required for service listings.';
      }
      break;
    default:
      break;
  }

  if (categoryDef && categoryDef.attributeDefinitions.length > 0) {
    for (const def of categoryDef.attributeDefinitions) {
      const defError = validateDefinitionValue(
        def,
        attrs?.[def.key],
        categoryDef.label,
      );
      if (defError) {
        return defError;
      }
    }
  }

  return null;
}

export type ProductDraftSnapshot = {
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

export function isDraftSnapshotEmpty(draft: ProductDraftSnapshot): boolean {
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

export function extractCloudinaryPublicId(imageUrl: string): string | null {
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

export const CATEGORIES: Array<{ value: MarketplaceCategory; label: string }> =
  DEFAULT_MARKETPLACE_CATEGORIES.map((category) => ({
    value: category.slug,
    label: category.label,
  }));

export type TabKey = 'details' | 'pricing' | 'attributes' | 'media';

export const TABS: Array<{ key: TabKey; label: string; step: number; icon: LucideIcon }> = [
  { key: 'details', label: 'Basic Details', step: 1, icon: Layers },
  { key: 'pricing', label: 'Pricing & Stock', step: 2, icon: DollarSign },
  { key: 'attributes', label: 'Category Specs', step: 3, icon: Tag },
  { key: 'media', label: 'Media & Contact', step: 4, icon: ImageIcon },
];
