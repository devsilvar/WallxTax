import { formatNgn } from '@/lib/format.ts';
import type {
  CacApplication,
  CacComplianceIssue,
  CacNatureOfBusinessItem,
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

export const DEFAULT_NATURE_OF_BUSINESS_CATALOG: readonly CacNatureOfBusinessItem[] = [
  {
    code: 'BN-01',
    category: 'Commerce & Retail',
    label: 'General Trading & Merchandising',
    description: 'Wholesale and retail sale of consumer goods, provisions, and general merchandise.',
  },
  {
    code: 'BN-02',
    category: 'Commerce & Retail',
    label: 'Fashion, Apparel & Accessories',
    description: 'Clothing design, tailoring, footwear, fabrics, and lifestyle retail.',
  },
  {
    code: 'BN-03',
    category: 'Food & Hospitality',
    label: 'Food, Catering & Confectionery',
    description: 'Restaurant operations, outdoor catering, packaged foods, and bakery services.',
  },
  {
    code: 'BN-04',
    category: 'Technology',
    label: 'Information Technology & Software Services',
    description: 'Software development, digital consulting, IT support, and e-commerce platforms.',
  },
  {
    code: 'BN-05',
    category: 'Transport & Supply Chain',
    label: 'Logistics, Dispatch & Haulage',
    description: 'Last-mile delivery, freight forwarding, warehousing, and courier services.',
  },
  {
    code: 'BN-06',
    category: 'Personal Services',
    label: 'Beauty, Salon & Personal Care',
    description: 'Skincare, cosmetics retail, barbing, hairdressing, and wellness grooming.',
  },
  {
    code: 'BN-07',
    category: 'Agriculture',
    label: 'Agriculture & Agro-Processing',
    description: 'Crop farming, livestock, poultry, aquaculture, and agricultural produce trading.',
  },
  {
    code: 'BN-08',
    category: 'Professional Services',
    label: 'Business Consulting & Advisory',
    description: 'Management consulting, brand strategy, bookkeeping support, and administrative services.',
  },
  {
    code: 'BN-09',
    category: 'Real Estate & Built Environment',
    label: 'Real Estate Agency & Facility Management',
    description: 'Property letting, facility maintenance, interior decor, and building finishing.',
  },
  {
    code: 'BN-10',
    category: 'Creative & Media',
    label: 'Media, Photography & Digital Marketing',
    description: 'Content production, event coverage, graphic design, and social media marketing.',
  },
  {
    code: 'BN-11',
    category: 'Education',
    label: 'Training, Tutoring & Vocational Academy',
    description: 'Skills acquisition, corporate workshops, exam coaching, and educational services.',
  },
  {
    code: 'BN-12',
    category: 'Engineering & Artisan',
    label: 'Electrical, Solar & Technical Installations',
    description: 'Solar inverter systems, electrical maintenance, plumbing, and mechanical repairs.',
  },
];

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
    label: 'Waiting for payment',
    shortLabel: 'Payment due',
    headline: 'One quick payment before we start',
    summary: 'Pay your registration fee once to reserve this business name and unlock your simple form.',
    badgeClass: 'bg-warning-50 text-warning-800 border-warning-200',
    dotClass: 'bg-warning-500',
  },
  awaiting_details: {
    label: 'Almost done',
    shortLabel: 'Almost done',
    headline: 'Your turn — finish your form',
    summary: 'Your payment is confirmed and your name is held. Fill in your details and upload 3 photos so we can start.',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600',
  },
  submitted: {
    label: 'With our specialist',
    shortLabel: 'With specialist',
    headline: 'With our specialist',
    summary: 'Our CAC specialist is reviewing your details personally and preparing your registration. Expected time: 5–7 working days. Nothing needed from you right now.',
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
      return { to: `/cac/pay/${app.id}`, ctaLabel: 'Complete payment' };
    case 'awaiting_details':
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

export function isProprietorInfoComplete(app: CacApplication | null): boolean {
  const p = app?.proprietors?.[0];
  if (!p) return false;
  return Boolean(
    p.fullName?.trim() &&
      p.nationality?.trim() &&
      p.dateOfBirth?.trim() &&
      p.sex &&
      p.email?.trim() &&
      p.phone?.trim() &&
      p.address?.trim() &&
      p.city?.trim() &&
      p.state?.trim() &&
      p.occupation?.trim() &&
      p.idType &&
      p.idNumberLast4?.trim().length === 4,
  );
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

export function getResumeWizardStep(app: CacApplication | null): 1 | 2 | 3 | 4 {
  if (!isBusinessInfoComplete(app)) return 1;
  if (!isProprietorInfoComplete(app)) return 2;
  if (!areDocumentsComplete(app)) return 3;
  return 4;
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
      title: 'Why do I pay after Name Check?',
      answer: `Settling the all-in ${formattedFee} fee holds your chosen business name and unlocks the registration form. Your progress saves automatically so you never pay twice.`,
    },
    {
      id: 'required-docs',
      title: 'Which 3 photos are required?',
      answer:
        'Upload: (1) Valid Government ID (NIN slip, voter card, driver’s licence, or passport), (2) Clear passport photo on a plain background, and (3) Your signature on plain white paper.',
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
        body: `You have not started a Business Name filing yet. Check your name for free first — once clear, the all-in fee is ${formattedFee}.`,
        ctaLabel: 'Search Business Name',
        ctaTo: '/cac/search',
      };
    }

    const next = getNextRouteForApplication(targetApp);
    if (targetApp.status === 'pending_payment') {
      return {
        title: `${targetApp.proposedName} · Waiting for payment`,
        body: `Your name check cleared (${targetApp.avCode ?? 'reserved at payment'}). Complete the ${formatNgn(targetApp.feeAmount)} fee to unlock your form.`,
        ctaLabel: next.ctaLabel,
        ctaTo: next.to,
      };
    }
    if (targetApp.status === 'awaiting_details') {
      const done = countCompletedWizardSteps(targetApp);
      const uploaded = countUploadedDocuments(targetApp);
      return {
        title: `${targetApp.proposedName} · Almost done (${done}/3 parts)`,
        body: `Payment is confirmed. You have finished ${done}/3 parts (${uploaded}/3 documents uploaded). Complete the rest so our specialist can begin.`,
        ctaLabel: next.ctaLabel,
        ctaTo: next.to,
      };
    }
    if (targetApp.status === 'submitted') {
      return {
        title: `${targetApp.proposedName} · With our specialist`,
        body: 'Nothing is needed from you right now. Our CAC specialist reviews every filing personally (usually 5–7 working days).',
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
      body: 'Upload: (1) Valid Government ID (NIN slip, Voter card, Driver’s licence, or Passport), (2) Clear passport photo on a plain background, and (3) Your signature on plain white paper. Photos over 5 MB are shrunk automatically.',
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

export interface CacNameGuideRule {
  id: string;
  rule: string;
  detail: string;
}

export const CAC_NAME_GUIDE_RULES: readonly CacNameGuideRule[] = [
  {
    id: 'unique-word',
    rule: 'Start with a unique word',
    detail: 'A coined word, your own name, or an unusual combination — this is what makes a name approvable.',
  },
  {
    id: 'add-what-you-do',
    rule: 'Add what you do',
    detail: 'Like "Zumora Foods" or "Adekemi Tailoring Services" — distinctive word first, trade second.',
  },
  {
    id: 'avoid-generic',
    rule: 'Avoid generic names',
    detail: 'Names like "Best Business Ventures" blend into thousands already on the register.',
  },
  {
    id: 'no-copying',
    rule: "Don't copy or tweak an existing name",
    detail:
      'Changing a spelling or adding "Nigeria" may not be enough — CAC can reject names that closely resemble an existing one.',
  },
  {
    id: 'restricted-words',
    rule: 'Avoid restricted words',
    detail:
      'Federal, National, Regional, State, Government, Cooperative, Group and Holding need CAC\'s written consent.',
  },
  {
    id: 'no-brand',
    rule: "Don't use another company's brand",
    detail: 'Borrowed trademarks get rejected and can carry legal liability.',
  },
  {
    id: 'no-misleading',
    rule: "Don't mislead",
    detail:
      'No words suggesting you are a bank, university, or government body if you are not one.',
  },
];

export const CAC_NAME_GUIDE_EXAMPLES: readonly { weak: string; better: string }[] = [
  { weak: 'Global Ventures', better: 'Tovira Global Ventures' },
  { weak: 'National Food Hub', better: 'Kemvora Food Hub' },
  { weak: 'Dangotee Stores', better: 'Your own distinctive word + Stores' },
];
