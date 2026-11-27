/** Key names for per-product optional seller social media URLs. */
export type SocialPlatformKey =
  | 'socialFacebook'
  | 'socialInstagram'
  | 'socialTiktok'
  | 'socialTwitter';

/** Form state mapping each social platform field to a string input value. */
export type SocialLinksValue = Record<SocialPlatformKey, string>;

/** Field-keyed validation error map for social media inputs. */
export type SocialLinksErrors = Partial<Record<SocialPlatformKey, string>>;

type SocialPlatformMeta = {
  key: SocialPlatformKey;
  label: string;
  placeholder: string;
  allowedHosts: readonly string[];
};

export const MAX_SOCIAL_URL_LENGTH = 500;

export const EMPTY_SOCIAL_LINKS: SocialLinksValue = {
  socialFacebook: '',
  socialInstagram: '',
  socialTiktok: '',
  socialTwitter: '',
};

export const SOCIAL_PLATFORMS: readonly SocialPlatformMeta[] = [
  {
    key: 'socialFacebook',
    label: 'Facebook',
    placeholder: 'https://facebook.com/yourpage',
    allowedHosts: ['facebook.com', 'www.facebook.com', 'm.facebook.com', 'fb.com', 'www.fb.com'],
  },
  {
    key: 'socialInstagram',
    label: 'Instagram',
    placeholder: 'https://instagram.com/yourhandle',
    allowedHosts: ['instagram.com', 'www.instagram.com'],
  },
  {
    key: 'socialTiktok',
    label: 'TikTok',
    placeholder: 'https://tiktok.com/@yourhandle',
    allowedHosts: ['tiktok.com', 'www.tiktok.com', 'vm.tiktok.com'],
  },
  {
    key: 'socialTwitter',
    label: 'X / Twitter',
    placeholder: 'https://x.com/yourhandle',
    allowedHosts: ['twitter.com', 'www.twitter.com', 'x.com', 'www.x.com'],
  },
] as const;

const PLATFORM_MAP: Record<SocialPlatformKey, SocialPlatformMeta> = {
  socialFacebook: SOCIAL_PLATFORMS[0],
  socialInstagram: SOCIAL_PLATFORMS[1],
  socialTiktok: SOCIAL_PLATFORMS[2],
  socialTwitter: SOCIAL_PLATFORMS[3],
};

/**
 * Validates a single optional platform social URL. Returns null when empty or valid,
 * or a clear user-facing error message when the protocol/host/length is invalid.
 */
export function validateSocialUrl(key: SocialPlatformKey, rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return null;
  }

  const platform = PLATFORM_MAP[key];
  if (trimmed.length > MAX_SOCIAL_URL_LENGTH) {
    return `${platform.label} URL cannot exceed ${MAX_SOCIAL_URL_LENGTH} characters`;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return `${platform.label} URL must start with https:// or http://`;
    }
    if (!platform.allowedHosts.includes(parsed.hostname.toLowerCase())) {
      return `Enter a valid ${platform.label} link (e.g. ${platform.placeholder})`;
    }
    return null;
  } catch {
    return `Enter a valid ${platform.label} link starting with https://`;
  }
}

/**
 * Validates all four social link inputs and returns a partial map of field errors.
 */
export function validateAllSocialLinks(values: SocialLinksValue): SocialLinksErrors {
  const errors: SocialLinksErrors = {};
  for (const platform of SOCIAL_PLATFORMS) {
    const message = validateSocialUrl(platform.key, values[platform.key]);
    if (message) {
      errors[platform.key] = message;
    }
  }
  return errors;
}

/**
 * Converts form string inputs into nullable API payload values (`""` -> `null`).
 */
export function normalizeSocialLinksForPayload(values: SocialLinksValue): {
  socialFacebook: string | null;
  socialInstagram: string | null;
  socialTiktok: string | null;
  socialTwitter: string | null;
} {
  return {
    socialFacebook: values.socialFacebook.trim() || null,
    socialInstagram: values.socialInstagram.trim() || null,
    socialTiktok: values.socialTiktok.trim() || null,
    socialTwitter: values.socialTwitter.trim() || null,
  };
}
