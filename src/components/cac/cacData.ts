import { formatNgn } from '@/lib/format.ts';
import type {
  CacApplication,
  CacComplianceIssue,
  CacNatureOfBusinessItem,
  CacStatus,
} from '@/types/index.ts';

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
  summary: string;
  badgeClass: string;
  dotClass: string;
}

export const CAC_STATUS_META: Record<CacStatus, CacStatusMeta> = {
  pending_payment: {
    label: 'Awaiting Filing Fee',
    shortLabel: 'Fee Due',
    summary: 'Complete the statutory registration fee to reserve your AV code and unlock the dossier forms.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  awaiting_details: {
    label: 'Payment Confirmed · In Draft',
    shortLabel: 'Paid · Draft',
    summary: 'Your fee is settled. Complete business details, proprietor KYC, and 3 document uploads to submit.',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600',
  },
  submitted: {
    label: 'Submitted to CAC Registry',
    shortLabel: 'Under Review',
    summary: 'Dossier has been transmitted for CAC examiner vetting and BN number issuance.',
    badgeClass: 'bg-primary-50 text-primary-800 border-primary-200',
    dotClass: 'bg-primary-600',
  },
  queried: {
    label: 'Examiner Query Raised',
    shortLabel: 'Queried',
    summary: 'An examiner requested clarification or amendment. Update the flagged detail and resubmit inline.',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-600',
  },
  approved: {
    label: 'Approved · BN Issued',
    shortLabel: 'Approved',
    summary: 'Registration approved. Your Certificate of Registration and Official Status Report are ready.',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600',
  },
  rejected: {
    label: 'Application Declined',
    shortLabel: 'Declined',
    summary: 'This filing could not proceed under the proposed particulars. Review the audit note or open a fresh filing.',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-600',
  },
};

export function getNextRouteForApplication(app: CacApplication): {
  to: string;
  ctaLabel: string;
} {
  switch (app.status) {
    case 'pending_payment':
      return { to: `/cac/pay/${app.id}`, ctaLabel: 'Pay Filing Fee' };
    case 'awaiting_details':
      return { to: `/cac/apply/${app.id}`, ctaLabel: 'Continue Filing' };
    case 'queried':
      return { to: `/cac/track/${app.id}`, ctaLabel: 'Respond to Query' };
    case 'approved':
      return { to: `/cac/track/${app.id}`, ctaLabel: 'View Certificate' };
    case 'submitted':
    case 'rejected':
    default:
      return { to: `/cac/track/${app.id}`, ctaLabel: 'View Status' };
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
      id: 'upfront-fee',
      title: 'Why do I pay after Name Check?',
      answer: `Settling the all-in ${formattedFee} statutory fee locks your AV Name Availability code and opens your Form CAC-BN1 dossier. If you close the browser halfway, your draft and receipt stay saved so you never pay twice.`,
    },
    {
      id: 'required-docs',
      title: 'Which 3 documents are required?',
      answer:
        'Sole proprietors upload: (1) Valid Government ID (NIN slip, Voter card, Driver’s licence, or International passport — PDF/JPG/PNG, max 5 MB), (2) Clear Passport photograph on plain background, and (3) Specimen signature written neatly on plain white paper.',
    },
    {
      id: 'prohibited-words',
      title: 'What words fail CAC name screening?',
      answer:
        'Business Names cannot use corporate endings like "Ltd", "Limited", or "PLC", nor sovereign or regulated words like "Federal", "Nigeria", "Bank", "Microfinance", or "Insurance" without special regulatory consent.',
    },
    {
      id: 'query-resolution',
      title: 'How do CAC Examiner Queries work?',
      answer:
        'If an examiner asks for a clearer signature, an amended business address, or a name tweak, your application moves to Query Raised. You edit only the flagged section on your tracker page and resubmit without any extra fee.',
    },
    {
      id: 'after-approval',
      title: 'What happens after BN approval?',
      answer:
        'Download your Certificate of Registration and Official Status Report directly from your Tracker. You can use your BN Number immediately to request your FIRS TIN and open a Nigerian corporate bank account.',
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
        body: `You do not have an active Business Name application yet. Start with a free name availability check — once clear, the all-in fee is ${formattedFee}.`,
        ctaLabel: 'Search Business Name',
        ctaTo: '/cac/search',
      };
    }

    const next = getNextRouteForApplication(targetApp);
    if (targetApp.status === 'pending_payment') {
      return {
        title: `${targetApp.proposedName} · Awaiting Filing Fee`,
        body: `Your AV reservation code (${targetApp.avCode ?? 'assigned at checkout'}) is staged. Pay ${formatNgn(targetApp.feeAmount)} to unlock the Form CAC-BN1 wizard.`,
        ctaLabel: next.ctaLabel,
        ctaTo: next.to,
      };
    }
    if (targetApp.status === 'awaiting_details') {
      const done = countCompletedWizardSteps(targetApp);
      const uploaded = countUploadedDocuments(targetApp);
      return {
        title: `${targetApp.proposedName} · ${done} of 3 sections ready`,
        body: `Payment is confirmed. You have completed ${done}/3 dossier sections (${uploaded}/3 documents uploaded). Finish the remaining fields to transmit to CAC.`,
        ctaLabel: next.ctaLabel,
        ctaTo: next.to,
      };
    }
    if (targetApp.status === 'queried') {
      return {
        title: `${targetApp.proposedName} · Query Raised`,
        body: targetApp.queryReason
          ? `Examiner note: "${targetApp.queryReason}". Open your tracker to update your particulars and resubmit at no extra charge.`
          : 'An examiner query needs a quick amendment on your tracker before re-review.',
        ctaLabel: next.ctaLabel,
        ctaTo: next.to,
      };
    }
    if (targetApp.status === 'approved') {
      return {
        title: `${targetApp.proposedName} · Approved (${targetApp.bnNumber ?? 'BN Issued'})`,
        body: 'Your Business Name certificate and Official Status Report are ready for download and bank/TIN onboarding.',
        ctaLabel: 'Open Certificate',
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

  if (q.includes('doc') || q.includes('upload') || q.includes('passport') || q.includes('signature') || q.includes('id')) {
    return {
      title: 'Documents required for Sole Proprietors',
      body: 'Prepare 3 clear files (max 5 MB each, JPG, PNG, WebP, or PDF): 1) Government ID (NIN slip, Voter card, Driver’s licence, or Passport), 2) Passport photograph on a plain background, and 3) Signature on plain white paper.',
    };
  }

  if (q.includes('word') || q.includes('prohibit') || q.includes('reject') || q.includes('name') || q.includes('rule')) {
    return {
      title: 'CAC Business Name screening rules',
      body: 'Avoid "Ltd", "Limited", or "PLC" (those belong to Incorporated Companies), as well as "Federal", "Nigeria", "Bank", "Microfinance", or "Insurance". Descriptive local modifiers like "Ventures", "Enterprises", or "Studios" approve fastest.',
      ctaLabel: 'Check a Name',
      ctaTo: '/cac/search',
    };
  }

  if (q.includes('query') || q.includes('fix') || q.includes('amend')) {
    return {
      title: 'Resolving a CAC Examiner Query',
      body: 'Queries do not forfeit your fee. Open the application tracker, read the exact examiner note, edit the requested field or business name, and click Resubmit.',
      ctaLabel: targetApp ? 'Open Tracker' : undefined,
      ctaTo: targetApp ? `/cac/track/${targetApp.id}` : undefined,
    };
  }

  if (q.includes('fee') || q.includes('price') || q.includes('cost') || q.includes('pay') || q.includes('upfront')) {
    return {
      title: `All-in Business Name Fee: ${formattedFee}`,
      body: `Covers Name Availability screening (${targetApp?.avCode ? 'already allocated' : 'AV code'}), statutory CAC Business Name filing, Certificate of Registration, and Official Status Report. No hidden agent surcharges.`,
    };
  }

  if (q.includes('tin') || q.includes('tax') || q.includes('bank') || q.includes('certificate')) {
    return {
      title: 'Using your BN Certificate for Tax & Banking',
      body: 'Once your BN number is issued, present your downloaded Certificate and Status Report to any Nigerian bank to open a business account, or link the registered business inside WallX ERP for automated VAT/PIT tracking.',
    };
  }

  return {
    title: 'CAC Registration Desk',
    body: `Business Name registration costs ${formattedFee} all-in and moves in 4 steps: Name Check -> Statutory Fee -> Form CAC-BN1 & KYC Uploads -> CAC Review & Certificate. Ask about documents, name rules, queries, or your current status.`,
  };
}

export const SAMPLE_SEARCH_PRESETS: ReadonlyArray<{
  label: string;
  proposedName: string;
  tag: string;
}> = [
  {
    label: 'Amina Fresh Spices Enterprises',
    proposedName: 'Amina Fresh Spices Enterprises',
    tag: 'Clear',
  },
  {
    label: 'Lagos Global Ventures',
    proposedName: 'Lagos Global Ventures',
    tag: 'Caution',
  },
  {
    label: 'WallX',
    proposedName: 'WallX',
    tag: 'Conflict',
  },
  {
    label: 'National Trust Bank Ltd',
    proposedName: 'National Trust Bank Ltd',
    tag: 'Blocked',
  },
];

export const SAMPLE_BUSINESS_INFO = {
  email: 'hello@adewalesolar.ng',
  phone: '08035550192',
  address: 'Plot 14 Allen Avenue, Suite 2B',
  city: 'Ikeja',
  state: 'Lagos',
  commencementDate: '2026-06-15',
} as const;

export const SAMPLE_PROPRIETOR_INFO = {
  fullName: 'Adewale Babatunde Okafor',
  formerNames: '',
  nationality: 'Nigerian',
  dateOfBirth: '1991-08-22',
  sex: 'male' as const,
  email: 'adewale@adewalesolar.ng',
  phone: '08035550192',
  address: '22 Bode Thomas Street, Surulere',
  city: 'Surulere',
  state: 'Lagos',
  occupation: 'Solar & Electrical Engineer',
  idType: 'nin_slip' as const,
  idNumberLast4: '4819',
};

const VALID_1X1_PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
]);

export async function createSampleKycFile(
  kind: 'idDocument' | 'passportPhoto' | 'signature',
): Promise<File> {
  const specs = {
    idDocument: {
      filename: 'sample-nin-slip.png',
      heading: 'FEDERAL REPUBLIC OF NIGERIA · NIN SLIP',
      line1: 'NAME: ADEWALE BABATUNDE OKAFOR',
      line2: 'ID LAST 4: ****4819  |  STATUS: VERIFIED SAMPLE',
      accent: '#0f1115',
    },
    passportPhoto: {
      filename: 'sample-passport-photo.png',
      heading: 'PROPRIETOR PASSPORT SPECIMEN',
      line1: 'ADEWALE BABATUNDE OKAFOR',
      line2: 'STANDARD PLAIN BACKGROUND PORTRAIT',
      accent: '#047857',
    },
    signature: {
      filename: 'sample-specimen-signature.png',
      heading: 'FORM CAC-BN1 SPECIMEN SIGNATURE',
      line1: 'A. B. Okafor',
      line2: 'SIGNED FOR PROPRIETOR ATTESTATION',
      accent: '#7c3aed',
    },
  }[kind];

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 420;
    canvas.height = 180;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#d1d5db';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
      ctx.fillStyle = specs.accent;
      ctx.fillRect(4, 4, canvas.width - 8, 38);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px Arial, sans-serif';
      ctx.fillText(specs.heading, 18, 28);

      ctx.fillStyle = '#0f1115';
      ctx.font = kind === 'signature' ? 'italic bold 30px Georgia, serif' : 'bold 16px Arial, sans-serif';
      ctx.fillText(specs.line1, 18, 96);

      ctx.fillStyle = '#4b5563';
      ctx.font = '12px Arial, sans-serif';
      ctx.fillText(specs.line2, 18, 136);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png'),
      );
      if (blob) {
        return new File([blob], specs.filename, { type: 'image/png' });
      }
    }
  } catch {
    // Fallback to valid 1x1 PNG buffer below
  }

  return new File([VALID_1X1_PNG_BYTES], specs.filename, { type: 'image/png' });
}
