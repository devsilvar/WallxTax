import { formatNgn } from '@/lib/format.ts';
import { CAC_CATALOG_ENTRIES } from './cac-catalog.ts';
import type {
  CacApplication,
  CacComplianceIssue,
  CacNatureItem,
  CacNatureOfBusinessItem,
  CacNaturesFile,
  CacProprietorInfo,
  CacStatus,
} from '@/types/index.ts';

export const WALLX_WHATSAPP_URL =
  'https://wa.me/2348147490832?text=Hello%20WallXERP%2C%20I%20need%20help%20with%20my%20CAC%20Business%20Name%20filing.';

export const NIGERIAN_STATES: readonly string[] = [
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'FCT Abuja',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
];

export const DEFAULT_NATURE_OF_BUSINESS_CATALOG: readonly CacNatureOfBusinessItem[] =
  CAC_CATALOG_ENTRIES;

interface ClientRestrictedRule {
  pattern: RegExp;
  term: string;
  code: string;
  severity: 'blocker' | 'warning';
  message: string;
}

const CLIENT_RESTRICTED_RULES: readonly ClientRestrictedRule[] = [
  {
    pattern: /\b(federal|national|nigeria|government|ministry|senate|presidential)\b/i,
    term: 'Federal / National / Nigeria / Government',
    code: 'RESTRICTED_SOVEREIGN_TERM',
    severity: 'blocker',
    message:
      'Words implying federal or sovereign patronage require ministerial consent under CAMA and are blocked for standard Business Names.',
  },
  {
    pattern: /\b(bank|banking|microfinance|insurance|assurance|trust|mortgage|bureau de change)\b/i,
    term: 'Bank / Insurance / Trust / Mortgage',
    code: 'REGULATED_FINANCIAL_TERM',
    severity: 'blocker',
    message:
      'Financial regulated terms require CBN or NAICOM approval and cannot be registered as a Business Name.',
  },
  {
    pattern: /\b(chamber of commerce|chartered|co-?operative|imperial|royal)\b/i,
    term: 'Chamber / Chartered / Co-operative',
    code: 'RESTRICTED_INSTITUTIONAL_TERM',
    severity: 'blocker',
    message:
      'Institutional designations require prior Registrar-General consent.',
  },
  {
    pattern: /\b(ltd|limited|plc|inc|incorporated|llc|gmbh)\b/i,
    term: 'Limited / PLC / LLC Suffix',
    code: 'ENTITY_SUFFIX_MISMATCH',
    severity: 'blocker',
    message:
      'Business Names cannot include corporate suffixes like "Ltd", "Limited", or "PLC". Try "Ventures", "Enterprises", or "Services".',
  },
  {
    pattern: /\b(group|holdings|international|global)\b/i,
    term: 'Group / Holdings / International',
    code: 'CONSENT_ADVISED_TERM',
    severity: 'warning',
    message:
      'Terms like "Group", "Holdings", or "International" often trigger examiner queries without linked entities.',
  },
];

export function evaluateClientNamePrecheck(name: string): CacComplianceIssue[] {
  const trimmed = name.trim();
  if (trimmed.length < 3) return [];
  const issues: CacComplianceIssue[] = [];
  for (const rule of CLIENT_RESTRICTED_RULES) {
    if (rule.pattern.test(trimmed)) {
      issues.push({
        code: rule.code,
        severity: rule.severity,
        term: rule.term,
        message: rule.message,
      });
    }
  }
  return issues;
}

export interface CacStatusMeta {
  label: string;
  shortLabel: string;
  headline: string;
  summary: string;
  badgeClass: string;
  dotClass: string;
}

export const CAC_STATUS_META: Record<CacStatus, CacStatusMeta> = {
  pending_payment: {
    label: 'In progress',
    shortLabel: 'In progress',
    headline: 'Finish your form, then confirm payment',
    summary: 'Complete your company details, owner information, and 3 document uploads, then settle the registration fee at the final step.',
    badgeClass: 'bg-warning-50 text-warning-800 border-warning-200',
    dotClass: 'bg-warning-500',
  },
  awaiting_details: {
    label: 'Almost done',
    shortLabel: 'Almost done',
    headline: 'Ready to send to our specialist',
    summary: 'Your filing fee is confirmed. Finish any final check below and send your application to our specialist desk.',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600',
  },
  submitted: {
    label: 'With our specialist',
    shortLabel: 'With specialist',
    headline: 'Submitted — awaiting specialist review',
    summary: 'Nothing is reserved or registered with CAC yet. Our specialist is reviewing your submission and will process CAC name reservation and filing — please await updates here and by email (typically 5–7 working days).',
    badgeClass: 'bg-primary-50 text-primary-800 border-primary-200',
    dotClass: 'bg-primary-600',
  },
  queried: {
    label: '1 thing to fix',
    shortLabel: '1 thing to fix',
    headline: '1 thing to fix',
    summary: 'Our specialist spotted something to update before sending your filing to CAC. Fix it now — no extra fee.',
    badgeClass: 'bg-danger-50 text-danger-800 border-danger-200',
    dotClass: 'bg-danger-600',
  },
  approved: {
    label: 'Approved — certificate ready',
    shortLabel: 'Certificate ready',
    headline: 'Approved — certificate ready',
    summary: 'Your Business Name is officially registered with CAC. Download your certificate and status report below.',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600',
  },
  rejected: {
    label: 'Not approved',
    shortLabel: 'Not approved',
    headline: 'This application could not proceed',
    summary: 'Read the specialist note below to see what happened and how to start fresh.',
    badgeClass: 'bg-danger-50 text-danger-800 border-danger-200',
    dotClass: 'bg-danger-600',
  },
};

export function getNextRouteForApplication(app: CacApplication): {
  to: string;
  ctaLabel: string;
} {
  switch (app.status) {
    case 'pending_payment':
      if (!app.natureOfBusiness || !isBusinessInfoComplete(app)) {
        return { to: `/cac/info/${app.id}`, ctaLabel: 'Complete company info' };
      }
      if (!isProprietorInfoComplete(app) || !areDocumentsComplete(app)) {
        return { to: `/cac/apply/${app.id}`, ctaLabel: 'Continue form' };
      }
      return { to: `/cac/pay/${app.id}`, ctaLabel: 'Complete payment' };
    case 'awaiting_details':
      if (isProprietorInfoComplete(app) && areDocumentsComplete(app)) {
        return { to: `/cac/apply/${app.id}`, ctaLabel: 'Review & send' };
      }
      return { to: `/cac/apply/${app.id}`, ctaLabel: 'Continue form' };
    case 'queried':
      return { to: `/cac/track/${app.id}`, ctaLabel: 'Fix now' };
    case 'approved':
      return { to: `/cac/track/${app.id}`, ctaLabel: 'Open certificate' };
    case 'submitted':
    case 'rejected':
    default:
      return { to: `/cac/track/${app.id}`, ctaLabel: 'View progress' };
  }
}

export function isBusinessInfoComplete(app: CacApplication | null): boolean {
  const b = app?.businessInfo;
  if (!b) return false;
  return Boolean(
    b.email?.trim() &&
      b.phone?.trim() &&
      b.address?.trim() &&
      b.city?.trim() &&
      b.state?.trim() &&
      b.commencementDate?.trim(),
  );
}

function isValidProprietorIdNumber(p: CacProprietorInfo): boolean {
  const value = (p.idNumberLast4 ?? '').trim();
  if (!p.idType || p.idType === 'nin_slip') {
    return /^\d{11}$/.test(value);
  }
  return /^\d{4}$/.test(value);
}

export function isSingleProprietorComplete(
  p: CacProprietorInfo | null | undefined,
): boolean {
  if (!p) return false;
  const hasName = Boolean(
    p.fullName?.trim() || (p.surname?.trim() && p.firstName?.trim()),
  );
  const hasStreet = Boolean(
    (p.streetNumber?.trim() && p.address?.trim()) || p.address?.trim(),
  );
  return Boolean(
    hasName &&
      p.nationality?.trim() &&
      p.dateOfBirth?.trim() &&
      p.sex &&
      p.email?.trim() &&
      p.phone?.trim() &&
      hasStreet &&
      p.city?.trim() &&
      p.state?.trim() &&
      p.occupation?.trim() &&
      isValidProprietorIdNumber(p),
  );
}

export function isProprietorInfoComplete(app: CacApplication | null): boolean {
  const list = app?.proprietors ?? [];
  const minCount = app?.entityType === 'partnership' ? 2 : 1;
  if (list.length < minCount) return false;
  return list.every((p) => isSingleProprietorComplete(p));
}

export function countUploadedDocuments(app: CacApplication | null): number {
  if (!app?.documents) return 0;
  let count = 0;
  if (app.documents.idDocument) count += 1;
  if (app.documents.passportPhoto) count += 1;
  if (app.documents.signature) count += 1;
  return count;
}

export function areDocumentsComplete(app: CacApplication | null): boolean {
  return countUploadedDocuments(app) === 3;
}

export function countCompletedWizardSteps(app: CacApplication | null): number {
  let done = 0;
  if (isBusinessInfoComplete(app)) done += 1;
  if (isProprietorInfoComplete(app)) done += 1;
  if (areDocumentsComplete(app)) done += 1;
  return done;
}

export function getResumeWizardStep(app: CacApplication | null): 1 | 2 | 3 {
  if (!isProprietorInfoComplete(app)) return 1;
  if (!areDocumentsComplete(app)) return 2;
  return 3;
}

export function formatTimeClock(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });
}

export interface CacFaqTopic {
  id: string;
  title: string;
  answer: string;
}

export function getCacFaqTopics(feeAmount: number): CacFaqTopic[] {
  const formattedFee = formatNgn(feeAmount);
  return [
    {
      id: 'how-long',
      title: 'How long does registration take?',
      answer:
        'Every filing is reviewed by a real person, not a bot. Once you submit your details and 3 uploads, our specialist typically finishes review and CAC preparation within 5–7 working days.',
    },
    {
      id: 'upfront-fee',
      title: 'When do I pay the registration fee?',
      answer: `You enter your names, company info, owner details, and 3 photos first — then settle the all-in ${formattedFee} fee on the final step right before submitting to our CAC specialist.`,
    },
    {
      id: 'required-docs',
      title: 'Which 3 photos are required?',
      answer:
        'Upload: (1) Clear scan or photo of your NIN slip, (2) Clear passport photo on a plain background, and (3) Your signature on plain white paper.',
    },
    {
      id: 'query-resolution',
      title: 'What if something needs to be fixed?',
      answer:
        'If our specialist spots a blurry signature or an address tweak, your status updates to "1 thing to fix" and we notify your email and Messages. Updating it costs nothing extra.',
    },
  ];
}

export interface CacChatReply {
  title: string;
  body: string;
  ctaLabel?: string;
  ctaTo?: string;
}

export function resolveCacChatReply(
  rawQuery: string,
  activeApp: CacApplication | null,
  applications: CacApplication[],
  feeAmount: number,
): CacChatReply {
  const q = rawQuery.trim().toLowerCase();
  const formattedFee = formatNgn(feeAmount);
  const targetApp = activeApp ?? applications[0] ?? null;

  if (
    q.includes('status') ||
    q.includes('where') ||
    q.includes('my application') ||
    q.includes('next') ||
    q.includes('progress')
  ) {
    if (!targetApp) {
      return {
        title: 'No CAC filing started yet',
        body: `You have not started a Business Name filing yet. Check your name for free, fill your form & upload your 3 documents first, and settle the all-in ${formattedFee} fee at the final step.`,
        ctaLabel: 'Search Business Name',
        ctaTo: '/cac/search',
      };
    }

    const next = getNextRouteForApplication(targetApp);
    if (targetApp.status === 'pending_payment') {
      const done = countCompletedWizardSteps(targetApp);
      const uploaded = countUploadedDocuments(targetApp);
      return {
        title: `${targetApp.proposedName} · ${done}/3 sections ready`,
        body: `Your initial name screen cleared (nothing is reserved with CAC yet). Complete your form & 3 uploads (${uploaded}/3 attached), then settle ${formatNgn(targetApp.feeAmount)} on the final step before specialist review.`,
        ctaLabel: next.ctaLabel,
        ctaTo: next.to,
      };
    }
    if (targetApp.status === 'awaiting_details') {
      const done = countCompletedWizardSteps(targetApp);
      const uploaded = countUploadedDocuments(targetApp);
      return {
        title: `${targetApp.proposedName} · Almost done (${done}/3 parts)`,
        body: `Payment is confirmed. You have finished ${done}/3 parts (${uploaded}/3 documents uploaded). Submit your form so our specialist desk can begin.`,
        ctaLabel: next.ctaLabel,
        ctaTo: next.to,
      };
    }
    if (targetApp.status === 'submitted') {
      return {
        title: `${targetApp.proposedName} · With our specialist`,
        body: 'Nothing is reserved with CAC yet — please await review. Our specialist reviews your filing personally and processes CAC reservation and filing (typically 5–7 working days).',
        ctaLabel: next.ctaLabel,
        ctaTo: next.to,
      };
    }
    if (targetApp.status === 'queried') {
      return {
        title: `${targetApp.proposedName} · 1 thing to fix`,
        body: targetApp.queryReason
          ? `Specialist note: "${targetApp.queryReason}". Update your form or photo right away with no extra fee.`
          : 'Our specialist asked for a quick update before completing your filing.',
        ctaLabel: next.ctaLabel,
        ctaTo: next.to,
      };
    }
    if (targetApp.status === 'approved') {
      return {
        title: `${targetApp.proposedName} · Approved — certificate ready`,
        body: `Your BN number (${targetApp.bnNumber ?? 'Issued'}) and certificate are ready to download and use for banking or FIRS TIN.`,
        ctaLabel: next.ctaLabel,
        ctaTo: next.to,
      };
    }
    return {
      title: `${targetApp.proposedName} · ${CAC_STATUS_META[targetApp.status].label}`,
      body: CAC_STATUS_META[targetApp.status].summary,
      ctaLabel: next.ctaLabel,
      ctaTo: next.to,
    };
  }

  if (
    q.includes('time') ||
    q.includes('long') ||
    q.includes('day') ||
    q.includes('wait') ||
    q.includes('moved') ||
    q.includes('slow')
  ) {
    return {
      title: 'Expected timeline: 5–7 working days',
      body: 'Every filing is reviewed by a real specialist rather than an automated script. We email you and post to Messages in WallXERP the moment your filing is approved or if anything needs a tweak.',
      ctaLabel: targetApp ? 'Check Messages' : undefined,
      ctaTo: targetApp ? '/messages' : undefined,
    };
  }

  if (q.includes('doc') || q.includes('upload') || q.includes('passport') || q.includes('signature') || q.includes('id')) {
    return {
      title: '3 uploads required before review',
      body: 'Upload: (1) Clear scan or photo of your NIN slip, (2) Clear passport photo on a plain background, and (3) Your signature on plain white paper. Photos over 5 MB are shrunk automatically.',
    };
  }

  if (q.includes('word') || q.includes('prohibit') || q.includes('reject') || q.includes('name') || q.includes('rule')) {
    return {
      title: 'Names that clear fastest',
      body: 'Avoid "Ltd", "Limited", or "PLC" (reserved for limited companies), as well as "Federal", "Nigeria", "Bank", "Microfinance", or "Insurance". Everyday endings like "Ventures", "Enterprises", or "Studios" approve fastest.',
      ctaLabel: 'Check a Name',
      ctaTo: '/cac/search',
    };
  }

  if (q.includes('query') || q.includes('fix') || q.includes('amend')) {
    return {
      title: 'Fixing something costs nothing extra',
      body: 'If our specialist flags something, your tracker shows a red "1 thing to fix" card. Click "Fix now" to update the exact detail or photo with zero extra fee.',
      ctaLabel: targetApp ? 'Open Tracker' : undefined,
      ctaTo: targetApp ? `/cac/track/${targetApp.id}` : undefined,
    };
  }

  if (q.includes('fee') || q.includes('price') || q.includes('cost') || q.includes('pay') || q.includes('upfront')) {
    return {
      title: `All-in Business Name Fee: ${formattedFee}`,
      body: `Covers Name Availability screening, statutory CAC Business Name filing, Certificate of Registration, and Status Report. No hidden agent surcharges.`,
    };
  }

  if (q.includes('tin') || q.includes('tax') || q.includes('bank') || q.includes('certificate')) {
    return {
      title: 'Using your Certificate for Tax & Banking',
      body: 'Once approved, download your Certificate and Status Report to open a Nigerian business bank account or generate your FIRS Tax ID, or connect your BN inside WallXERP.',
    };
  }

  return {
    title: 'Let us help on WhatsApp',
    body: `That question is not covered here yet. Registration costs ${formattedFee} all-in and is reviewed personally in 5–7 working days — but for anything else, message our team on WhatsApp and a specialist will reply shortly.`,
    ctaLabel: 'Message us on WhatsApp',
    ctaTo: WALLX_WHATSAPP_URL,
  };
}

export type CacNameGuideRule = {
  id: string;
  text: string;
};

export const NAME_QUALIFIERS = [
  'ENTERPRISE',
  'ENTERPRISES',
  'VENTURES',
  'TRADING',
  'SERVICES',
  'SOLUTIONS',
  'ASSOCIATES',
  'HOLDINGS',
] as const;

export const CAC_NAME_GUIDE_RULES: readonly CacNameGuideRule[] = [
  {
    id: 'unique-word',
    text: 'Start with a unique or distinctive word, such as a coined name or an unusual combination.',
  },
  {
    id: 'activity-and-ending',
    text: 'Add your business activity and an appropriate ending, such as Enterprises, and Ventures.',
  },
  {
    id: 'avoid-similar',
    text: 'Avoid generic, copied or closely similar names, as well as existing company brands and trademarks.',
  },
  {
    id: 'avoid-restricted',
    text: 'Do not use restricted, misleading or government-related words e.g, Federal, National, Regional, State, Government, Cooperative, Group and Holding without the required CAC approval.',
  },
];

export const CAC_LINE_OF_BUSINESS_OPTIONS: ReadonlyArray<{
  label: string;
  value: string;
}> = Array.from(
  new Map(
    CAC_CATALOG_ENTRIES.map((entry) => [
      entry.category,
      { label: entry.category, value: entry.cacLineOfBusiness || entry.category },
    ]),
  ).values(),
).sort((a, b) => a.label.localeCompare(b.label));

/** Builds a synchronous fallback CAC nature map from static catalog entries before /cac-natures.json loads. */
export function buildFallbackNaturesFromCatalog(): CacNaturesFile {
  const grouped: CacNaturesFile = {};
  const seenByCat = new Map<string, Set<string>>();

  for (const entry of CAC_CATALOG_ENTRIES) {
    const categoryKey = (entry.cacLineOfBusiness || entry.category).trim();
    const natureLabel = entry.label.trim();
    if (!categoryKey || !natureLabel) continue;

    if (!grouped[categoryKey]) {
      grouped[categoryKey] = { specificNatureOfBusiness: [], categoryValue: '' };
      seenByCat.set(categoryKey, new Set());
    }
    const seen = seenByCat.get(categoryKey)!;
    const norm = natureLabel.toLowerCase();
    if (!seen.has(norm)) {
      seen.add(norm);
      const item: CacNatureItem = {
        id: seen.size,
        name: natureLabel,
        category: '',
      };
      grouped[categoryKey].specificNatureOfBusiness.push(item);
    }
  }

  return grouped;
}

/** Extracts sorted, trimmed, deduplicated specific nature names for a chosen line of business. */
export function getSpecificNaturesForCategory(
  natures: CacNaturesFile,
  lineOfBusiness: string,
): string[] {
  const group = natures[lineOfBusiness];
  if (!group) return [];

  const seen = new Set<string>();
  const names: string[] = [];
  for (const item of group.specificNatureOfBusiness) {
    const trimmed = item.name.trim();
    if (trimmed && !seen.has(trimmed.toLowerCase())) {
      seen.add(trimmed.toLowerCase());
      names.push(trimmed);
    }
  }
  return names.sort((a, b) => a.localeCompare(b));
}

/** Remembers a chosen Stage 1 Line of Business category so Stage 2 Company Info pre-selects it cleanly. */
export function saveSelectedLineOfBusinessCategory(appId: string, category: string): void {
  if (!appId || !category.trim()) return;
  try {
    sessionStorage.setItem(`cac_lob_cat_${appId}`, category.trim());
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

/** Reads a previously chosen Stage 1 Line of Business category for Stage 2 prefill. */
export function readSelectedLineOfBusinessCategory(appId: string): string {
  if (!appId) return '';
  try {
    return sessionStorage.getItem(`cac_lob_cat_${appId}`) || '';
  } catch {
    return '';
  }
}

/** Remembers a chosen Stage 1 Specific Nature of Business so Stage 2 Company Info pre-selects it cleanly. */
export function saveSelectedSpecificNature(appId: string, specificNature: string): void {
  if (!appId || !specificNature.trim()) return;
  try {
    sessionStorage.setItem(`cac_specific_nature_${appId}`, specificNature.trim());
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

/** Reads a previously chosen Stage 1 Specific Nature of Business for Stage 2 prefill. */
export function readSelectedSpecificNature(appId: string): string {
  if (!appId) return '';
  try {
    return sessionStorage.getItem(`cac_specific_nature_${appId}`) || '';
  } catch {
    return '';
  }
}
