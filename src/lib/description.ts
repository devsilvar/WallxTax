import DOMPurify from 'dompurify';

const ALLOWED_HTML_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'h1',
  'h2',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'blockquote',
  'code',
  'pre',
  'hr',
  'a',
];

const ALLOWED_HTML_ATTRS = ['href', 'target', 'rel'];
const ALLOWED_URI_PATTERN = /^(?:https?:|mailto:)/i;
const HTML_MARKUP_PATTERN = /<[a-z!/]/i;
const BLOCK_BREAK_PATTERN = /<\s*br\s*\/?>|<\/\s*(?:p|div|li|h[1-6]|blockquote|pre)\s*>/gi;

/**
 * Returns true if the description appears to contain HTML markup.
 */
export function containsHtmlMarkup(value: string): boolean {
  return HTML_MARKUP_PATTERN.test(value);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#(?:39|x27);/gi, "'")
    .replace(/&amp;/gi, '&');
}

/**
 * Sanitizes rich-text HTML using DOMPurify with an explicit allow-list and
 * hardens anchor tags with `target="_blank"` and `rel="noopener noreferrer nofollow"`.
 */
export function sanitizeRichHtml(dirtyHtml: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return escapeHtml(dirtyHtml);
  }

  const fragment = DOMPurify.sanitize(dirtyHtml, {
    ALLOWED_TAGS: ALLOWED_HTML_TAGS,
    ALLOWED_ATTR: ALLOWED_HTML_ATTRS,
    ALLOWED_URI_REGEXP: ALLOWED_URI_PATTERN,
    RETURN_DOM_FRAGMENT: true,
  });

  const links = fragment.querySelectorAll('a');
  links.forEach((anchor) => {
    anchor.setAttribute('target', '_blank');
    anchor.setAttribute('rel', 'noopener noreferrer nofollow');
  });

  const container = document.createElement('div');
  container.appendChild(fragment);
  return container.innerHTML.trim();
}

/**
 * Converts HTML or legacy plain-text descriptions into readable plain text for
 * visible-character counts, validation messages, and compact card excerpts.
 */
export function stripHtmlToText(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return '';
  }
  if (!containsHtmlMarkup(trimmed)) {
    return trimmed.replace(/\s+/g, ' ');
  }

  const withSpacing = trimmed.replace(BLOCK_BREAK_PATTERN, ' ');
  if (typeof window !== 'undefined') {
    const plain = DOMPurify.sanitize(withSpacing, { ALLOWED_TAGS: [] });
    return decodeHtmlEntities(plain).replace(/\s+/g, ' ').trim();
  }

  return decodeHtmlEntities(withSpacing.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Formats legacy plain-text / lightweight markdown descriptions into safe HTML
 * so TipTap or Preview can render existing pre-WYSIWYG listings legibly.
 */
export function legacyTextToSafeHtml(rawText: string): string {
  const escaped = escapeHtml(rawText.trim());
  if (!escaped) {
    return '';
  }

  const lines = escaped.split(/\r?\n/);
  const blocks: string[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push(`<ul>${listItems.join('')}</ul>`);
      listItems = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushList();
      continue;
    }

    const withInline = trimmed
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+?)`/g, '<code>$1</code>');

    if (trimmed.startsWith('## ')) {
      flushList();
      blocks.push(`<h2>${withInline.slice(3)}</h2>`);
    } else if (trimmed.startsWith('### ')) {
      flushList();
      blocks.push(`<h3>${withInline.slice(4)}</h3>`);
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      listItems.push(`<li>${withInline.slice(2)}</li>`);
    } else if (trimmed.startsWith('&gt; ')) {
      flushList();
      blocks.push(`<blockquote><p>${withInline.slice(5)}</p></blockquote>`);
    } else {
      flushList();
      blocks.push(`<p>${withInline}</p>`);
    }
  }

  flushList();
  return sanitizeRichHtml(blocks.join(''));
}

/**
 * Renders either sanitized rich HTML or legacy markdown/plain text safely for
 * preview panes and product inspectors.
 */
export function renderDescriptionToSafeHtml(rawDescription: string): string {
  const trimmed = rawDescription.trim();
  if (!trimmed) {
    return '';
  }
  if (containsHtmlMarkup(trimmed)) {
    return sanitizeRichHtml(trimmed);
  }
  return legacyTextToSafeHtml(trimmed);
}
