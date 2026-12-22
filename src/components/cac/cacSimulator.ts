import type {
  CacApplication,
  CacBusinessInfo,
  CacCheckoutInit,
  CacConfig,
  CacDocumentKind,
  CacDocuments,
  CacNameMatch,
  CacProprietorInfo,
  CacSearchResult,
  CacStatus,
  CacUploadedDocument,
} from '@/types/index.ts';
import {
  DEFAULT_NATURE_OF_BUSINESS_CATALOG,
  evaluateClientNamePrecheck,
} from './cacData.ts';

const SIM_STORAGE_KEY = 'wallx_cac_simulation_v1';

interface SeedMatchEntry {
  normalized: string;
  name: string;
  rcNumber: string;
  natureOfBusiness: string;
}

const KNOWN_REGISTRY_CONFLICTS: readonly SeedMatchEntry[] = [
  {
    normalized: 'wallx',
    name: 'WALLX FINANCIAL TECHNOLOGIES',
    rcNumber: 'RC-1849201',
    natureOfBusiness: 'Information Technology & Software Services',
  },
  {
    normalized: 'paymytax',
    name: 'PAYMYTAX ADVISORY ENTERPRISES',
    rcNumber: 'BN-4920184',
    natureOfBusiness: 'Business Consulting & Advisory',
  },
  {
    normalized: 'flutterwave',
    name: 'FLUTTERWAVE PAYMENTS',
    rcNumber: 'RC-1402991',
    natureOfBusiness: 'Information Technology & Software Services',
  },
  {
    normalized: 'paystack',
    name: 'PAYSTACK PAYMENTS',
    rcNumber: 'RC-1299804',
    natureOfBusiness: 'Information Technology & Software Services',
  },
  {
    normalized: 'zion foods',
    name: 'ZION FOODS & LOGISTICS',
    rcNumber: 'BN-3104822',
    natureOfBusiness: 'Food, Catering & Confectionery',
  },
  {
    normalized: 'greenleaf farms',
    name: 'GREENLEAF AGRO FARMS VENTURES',
    rcNumber: 'BN-3902114',
    natureOfBusiness: 'Agriculture & Agro-Processing',
  },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeName(input: string): string {
  return input
    .toLowerCase()
    .replace(/\b(enterprises|enterprise|ventures|venture|services|service|solutions|trading|stores|store|studios|studio|nigeria|nig)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const hex = '0123456789abcdef';
  const parts = [8, 4, 4, 4, 12].map((len, groupIdx) => {
    let out = '';
    for (let i = 0; i < len; i += 1) {
      if (groupIdx === 2 && i === 0) out += '4';
      else if (groupIdx === 3 && i === 0) out += '8';
      else out += hex[Math.floor(Math.random() * 16)];
    }
    return out;
  });
  return parts.join('-');
}

function randomCode(prefix: string, len = 6): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${out}`;
}

function buildSeedDocPreview(label: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="140" viewBox="0 0 240 140"><rect width="240" height="140" rx="8" fill="#f7f8fa" stroke="#e6e8ec"/><rect x="12" y="12" width="216" height="24" rx="4" fill="${accent}"/><text x="20" y="28" font-family="Arial,sans-serif" font-size="11" font-weight="bold" fill="#ffffff">${escapeXml(label)}</text><line x1="16" y1="56" x2="180" y2="56" stroke="#cbd5e1" stroke-width="6" stroke-linecap="round"/><line x1="16" y1="76" x2="150" y2="76" stroke="#cbd5e1" stroke-width="6" stroke-linecap="round"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function createInitialSimSeed(feeAmount: number): CacApplication[] {
  const now = Date.now();
  const isoAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

  return [
    {
      id: '11111111-1111-4111-8111-111111111001',
      userId: 'sim-user',
      businessId: null,
      entityType: 'business_name',
      proposedName: 'Adewale Solar & Technical Ventures',
      alternateName: 'Adewale Power Solutions',
      natureOfBusiness: 'Electrical, Solar & Technical Installations',
      status: 'awaiting_details',
      avCode: 'AV-BN-2026-8814',
      feeAmount,
      paystackRef: 'CACPAY-SIM-8814',
      paymentStatus: 'paid',
      businessInfo: {
        email: 'hello@adewalesolar.ng',
        phone: '08035550192',
        address: '14 Allen Avenue, Ikeja',
        city: 'Ikeja',
        state: 'Lagos',
        commencementDate: '2026-06-15',
      },
      proprietors: null,
      documents: { idDocument: null, passportPhoto: null, signature: null },
      queryReason: null,
      externalId: 'SIM-RES-8814',
      bnNumber: null,
      approvedAt: null,
      submittedAt: null,
      timeline: [
        {
          status: 'pending_payment',
          title: 'Application created & name reserved',
          detail: 'Availability code AV-BN-2026-8814 assigned.',
          timestamp: isoAgo(180),
          actor: 'system',
        },
        {
          status: 'awaiting_details',
          title: 'Upfront payment confirmed',
          detail: 'Statutory fee settled. Business particulars saved; Proprietor KYC & documents remaining.',
          timestamp: isoAgo(45),
          actor: 'system',
        },
      ],
      createdAt: isoAgo(180),
      updatedAt: isoAgo(45),
    },
    {
      id: '11111111-1111-4111-8111-111111111002',
      userId: 'sim-user',
      businessId: null,
      entityType: 'business_name',
      proposedName: 'Oluwaseun Catering & Foods Services',
      alternateName: 'Seun Kitchen Enterprises',
      natureOfBusiness: 'Food, Catering & Confectionery',
      status: 'queried',
      avCode: 'AV-BN-2026-7391',
      feeAmount,
      paystackRef: 'CACPAY-SIM-7391',
      paymentStatus: 'paid',
      businessInfo: {
        email: 'orders@oluwaseuncatering.ng',
        phone: '08094418820',
        address: '28 Awolowo Road, Ikoyi',
        city: 'Ikoyi',
        state: 'Lagos',
        commencementDate: '2026-05-01',
      },
      proprietors: [
        {
          fullName: 'Oluwaseun Temitope Adeyemi',
          nationality: 'Nigerian',
          dateOfBirth: '1990-09-12',
          sex: 'female',
          email: 'seun@oluwaseuncatering.ng',
          phone: '08094418820',
          address: '11 Glover Road, Ikoyi',
          city: 'Ikoyi',
          state: 'Lagos',
          occupation: 'Chef & Caterer',
          idType: 'nin_slip',
          idNumberLast4: '7204',
        },
      ],
      documents: {
        idDocument: {
          key: 'sim/idDocument',
          filename: 'nin-slip-adeyemi.png',
          mimeType: 'image/png',
          sizeBytes: 124_800,
          uploadedAt: isoAgo(1440),
          previewDataUrl: buildSeedDocPreview('NIN SLIP · ****7204', '#0f1115'),
        },
        passportPhoto: {
          key: 'sim/passportPhoto',
          filename: 'passport-adeyemi.png',
          mimeType: 'image/png',
          sizeBytes: 98_400,
          uploadedAt: isoAgo(1440),
          previewDataUrl: buildSeedDocPreview('PASSPORT PHOTO', '#047857'),
        },
        signature: {
          key: 'sim/signature',
          filename: 'signature-adeyemi.png',
          mimeType: 'image/png',
          sizeBytes: 54_200,
          uploadedAt: isoAgo(1440),
          previewDataUrl: buildSeedDocPreview('SPECIMEN SIGNATURE', '#7c3aed'),
        },
      },
      queryReason:
        'Examiner Note: Principal street address requires a specific plot/suite number before final BN sign-off.',
      externalId: 'SIM-CAC-739100',
      bnNumber: null,
      approvedAt: null,
      submittedAt: isoAgo(1400),
      timeline: [
        {
          status: 'submitted',
          title: 'Application transmitted to CAC',
          detail: 'Dossier submitted for Corporate Affairs Commission vetting.',
          timestamp: isoAgo(1400),
          actor: 'applicant',
        },
        {
          status: 'queried',
          title: 'CAC examiner raised a query',
          detail: 'Principal street address requires a specific plot/suite number.',
          timestamp: isoAgo(120),
          actor: 'cac_registry',
        },
      ],
      createdAt: isoAgo(2880),
      updatedAt: isoAgo(120),
    },
    {
      id: '11111111-1111-4111-8111-111111111003',
      userId: 'sim-user',
      businessId: null,
      entityType: 'business_name',
      proposedName: 'Zuri Craft & Apparel Studios',
      alternateName: 'Zuri Lagos Textiles',
      natureOfBusiness: 'Fashion, Apparel & Accessories',
      status: 'approved',
      avCode: 'AV-BN-2026-49C2',
      feeAmount,
      paystackRef: 'CACPAY-SIM-49C2',
      paymentStatus: 'paid',
      businessInfo: {
        email: 'studio@zuricraft.ng',
        phone: '08023309911',
        address: 'Plot 7 Admiralty Way, Lekki Phase 1',
        city: 'Eti-Osa',
        state: 'Lagos',
        commencementDate: '2026-04-02',
      },
      proprietors: [
        {
          fullName: 'Chidinma Grace Okafor',
          nationality: 'Nigerian',
          dateOfBirth: '1993-02-19',
          sex: 'female',
          email: 'chidinma@zuricraft.ng',
          phone: '08023309911',
          address: '19 Freedom Way, Lekki Phase 1',
          city: 'Eti-Osa',
          state: 'Lagos',
          occupation: 'Fashion Designer',
          idType: 'international_passport',
          idNumberLast4: '9012',
        },
      ],
      documents: {
        idDocument: {
          key: 'sim/approved/idDocument',
          filename: 'intl-passport-okafor.png',
          mimeType: 'image/png',
          sizeBytes: 142_000,
          uploadedAt: isoAgo(4320),
          previewDataUrl: buildSeedDocPreview('INTL PASSPORT · ****9012', '#0f1115'),
        },
        passportPhoto: {
          key: 'sim/approved/passportPhoto',
          filename: 'passport-okafor.png',
          mimeType: 'image/png',
          sizeBytes: 112_000,
          uploadedAt: isoAgo(4320),
          previewDataUrl: buildSeedDocPreview('PASSPORT PHOTO', '#047857'),
        },
        signature: {
          key: 'sim/approved/signature',
          filename: 'signature-okafor.png',
          mimeType: 'image/png',
          sizeBytes: 62_000,
          uploadedAt: isoAgo(4320),
          previewDataUrl: buildSeedDocPreview('SIGNATURE · C. G. OKAFOR', '#7c3aed'),
        },
      },
      queryReason: null,
      externalId: 'SIM-CAC-49C200',
      bnNumber: 'BN-7842109',
      approvedAt: isoAgo(300),
      submittedAt: isoAgo(4200),
      timeline: [
        {
          status: 'submitted',
          title: 'Application transmitted to CAC',
          detail: 'Dossier submitted for Corporate Affairs Commission vetting.',
          timestamp: isoAgo(4200),
          actor: 'applicant',
        },
        {
          status: 'approved',
          title: 'CAC registration approved (BN-7842109)',
          detail: 'Certificate of Registration and Certified Status Report are ready for download.',
          timestamp: isoAgo(300),
          actor: 'cac_registry',
        },
      ],
      createdAt: isoAgo(4400),
      updatedAt: isoAgo(300),
    },
    {
      id: '11111111-1111-4111-8111-111111111004',
      userId: 'sim-user',
      businessId: null,
      entityType: 'business_name',
      proposedName: 'Kolawole Fresh Mart Enterprises',
      alternateName: 'Kolawole Agro Stores',
      natureOfBusiness: 'General Trading & Merchandising',
      status: 'pending_payment',
      avCode: 'AV-BN-2026-104A',
      feeAmount,
      paystackRef: 'CACPAY-SIM-104A',
      paymentStatus: 'pending',
      businessInfo: null,
      proprietors: null,
      documents: { idDocument: null, passportPhoto: null, signature: null },
      queryReason: null,
      externalId: 'SIM-RES-104A',
      bnNumber: null,
      approvedAt: null,
      submittedAt: null,
      timeline: [
        {
          status: 'pending_payment',
          title: 'Application created & name reserved',
          detail: 'Availability code AV-BN-2026-104A assigned pending statutory fee payment.',
          timestamp: isoAgo(720),
          actor: 'system',
        },
      ],
      createdAt: isoAgo(720),
      updatedAt: isoAgo(720),
    },
  ];
}

let inMemoryFallback: CacApplication[] | null = null;

function readSimApplications(feeAmount: number): CacApplication[] {
  try {
    const raw = window.localStorage.getItem(SIM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CacApplication[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        inMemoryFallback = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore storage failures
  }

  if (!inMemoryFallback) {
    inMemoryFallback = createInitialSimSeed(feeAmount);
    writeSimApplications(inMemoryFallback);
  }
  return inMemoryFallback;
}

function writeSimApplications(list: CacApplication[]): void {
  inMemoryFallback = list;
  try {
    window.localStorage.setItem(SIM_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

export function simGetConfig(feeAmount: number): CacConfig {
  return {
    provider: 'mock',
    feeAmount,
    currency: 'NGN',
    entityType: 'business_name',
    natureOfBusinessCatalog: [...DEFAULT_NATURE_OF_BUSINESS_CATALOG],
  };
}

export function simSearchName(
  proposedName: string,
  natureOfBusiness?: string,
): CacSearchResult {
  const cleanQuery = proposedName.trim();
  const normalized = normalizeName(cleanQuery);
  const complianceIssues = evaluateClientNamePrecheck(cleanQuery);
  const matches: CacNameMatch[] = [];

  for (const existing of KNOWN_REGISTRY_CONFLICTS) {
    if (normalized && existing.normalized === normalized) {
      matches.push({
        name: existing.name,
        rcNumber: existing.rcNumber,
        severity: 'exact',
        similarityScore: 0.99,
        reason: 'Matches an active registration on the Nigerian registry.',
        natureOfBusiness: existing.natureOfBusiness,
      });
    } else if (
      normalized.length >= 4 &&
      (existing.normalized.includes(normalized) || normalized.includes(existing.normalized))
    ) {
      matches.push({
        name: existing.name,
        rcNumber: existing.rcNumber,
        severity: 'close',
        similarityScore: 0.82,
        reason: `Close root name registered under ${existing.natureOfBusiness}.`,
        natureOfBusiness: existing.natureOfBusiness,
      });
    }
  }

  if (/\b(taken|conflict)\b/i.test(cleanQuery) && matches.length === 0) {
    matches.push({
      name: `${cleanQuery.toUpperCase()} NIGERIA`,
      rcNumber: 'BN-4401928',
      severity: 'exact',
      similarityScore: 0.96,
      reason: 'Simulated exact name conflict for testing unavailable handling.',
      natureOfBusiness: natureOfBusiness || 'General Trading & Merchandising',
    });
  } else if (/\bsimilar\b/i.test(cleanQuery) && matches.length === 0) {
    matches.push({
      name: `${cleanQuery.replace(/\bsimilar\b/i, '').trim().toUpperCase()} VENTURES`,
      rcNumber: 'BN-3908142',
      severity: 'close',
      similarityScore: 0.78,
      reason: 'Phonetic/root overlap with an existing Business Name.',
      natureOfBusiness: natureOfBusiness || 'General Trading & Merchandising',
    });
  }

  const hasBlocker = complianceIssues.some((i) => i.severity === 'blocker');
  const hasExactMatch = matches.some((m) => m.severity === 'exact');
  const hasCaution =
    complianceIssues.some((i) => i.severity === 'warning') ||
    matches.some((m) => m.severity === 'close');

  const available = !hasBlocker && !hasExactMatch;
  const verdict: CacSearchResult['verdict'] = !available
    ? 'unavailable'
    : hasCaution
      ? 'caution'
      : 'available';

  const baseRoot = cleanQuery
    .replace(/\b(ltd|limited|plc|llc|inc|federal|national|nigeria|bank|trust|microfinance|insurance)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim() || 'Amina Harvest';

  const suggestions = available
    ? []
    : [
        `${baseRoot} Ventures`,
        `${baseRoot} Enterprises`,
        `Prime ${baseRoot} Services`,
      ];

  return {
    query: cleanQuery,
    normalizedQuery: normalized,
    available,
    verdict,
    matches,
    complianceIssues,
    suggestions,
    checkedAt: new Date().toISOString(),
  };
}

export function simListApplications(feeAmount: number): CacApplication[] {
  return readSimApplications(feeAmount)
    .slice()
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function simGetApplication(id: string, feeAmount: number): CacApplication | null {
  return readSimApplications(feeAmount).find((item) => item.id === id) ?? null;
}

export function simCreateApplication(
  feeAmount: number,
  payload: {
    proposedName: string;
    alternateName?: string;
    natureOfBusiness: string;
    businessId?: string | null;
  },
): CacCheckoutInit {
  const id = generateUuid();
  const now = new Date().toISOString();
  const avCode = randomCode(`AV-BN-${new Date().getFullYear()}`, 6);
  const paystackRef = `CACPAY-${id}`;

  const application: CacApplication = {
    id,
    userId: 'sim-user',
    businessId: payload.businessId ?? null,
    entityType: 'business_name',
    proposedName: payload.proposedName.trim(),
    alternateName: payload.alternateName?.trim() || null,
    natureOfBusiness: payload.natureOfBusiness.trim(),
    status: 'pending_payment',
    avCode,
    feeAmount,
    paystackRef,
    paymentStatus: 'pending',
    businessInfo: null,
    proprietors: null,
    documents: { idDocument: null, passportPhoto: null, signature: null },
    queryReason: null,
    externalId: randomCode('SIM-RES', 6),
    bnNumber: null,
    approvedAt: null,
    submittedAt: null,
    timeline: [
      {
        status: 'pending_payment',
        title: 'Application created & name reserved',
        detail: `Availability code ${avCode} assigned. Complete the statutory fee to unlock Form CAC-BN1.`,
        timestamp: now,
        actor: 'system',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  const list = readSimApplications(feeAmount);
  writeSimApplications([application, ...list]);

  return {
    application,
    payment: {
      reference: paystackRef,
      amount: feeAmount,
      currency: 'NGN',
      mode: 'mock',
      authorizationUrl: `/cac/pay/${id}?reference=${encodeURIComponent(paystackRef)}&verified=1`,
      accessCode: randomCode('SIM_ACCESS', 6),
    },
  };
}

export function simVerifyPayment(id: string, feeAmount: number): {
  alreadyPaid: boolean;
  application: CacApplication;
} {
  const list = readSimApplications(feeAmount);
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) throw new Error('Simulated CAC application not found');
  const existing = list[idx];

  if (existing.paymentStatus === 'paid' && existing.status !== 'pending_payment') {
    return { alreadyPaid: true, application: existing };
  }

  const now = new Date().toISOString();
  const updated: CacApplication = {
    ...existing,
    paymentStatus: 'paid',
    status: 'awaiting_details',
    updatedAt: now,
    timeline: [
      ...existing.timeline,
      {
        status: 'awaiting_details',
        title: 'Upfront payment confirmed',
        detail: `Reference ${existing.paystackRef} settled. Filing dossier unlocked.`,
        timestamp: now,
        actor: 'system',
      },
    ],
  };

  const next = list.slice();
  next[idx] = updated;
  writeSimApplications(next);
  return { alreadyPaid: false, application: updated };
}

export function simSaveWizardStep(
  id: string,
  feeAmount: number,
  patch: {
    businessInfo?: Partial<CacBusinessInfo>;
    proprietors?: Array<Partial<CacProprietorInfo>>;
    documents?: Partial<CacDocuments>;
  },
): CacApplication {
  const list = readSimApplications(feeAmount);
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) throw new Error('Simulated CAC application not found');
  const app = list[idx];

  const updated: CacApplication = {
    ...app,
    businessInfo: patch.businessInfo
      ? ({ ...(app.businessInfo ?? {}), ...patch.businessInfo } as CacBusinessInfo)
      : app.businessInfo,
    proprietors:
      patch.proprietors && patch.proprietors.length > 0
        ? [
            {
              ...(app.proprietors?.[0] ?? {}),
              ...patch.proprietors[0],
            } as CacProprietorInfo,
          ]
        : app.proprietors,
    documents: patch.documents
      ? { ...(app.documents ?? {}), ...patch.documents }
      : app.documents,
    updatedAt: new Date().toISOString(),
  };

  const next = list.slice();
  next[idx] = updated;
  writeSimApplications(next);
  return updated;
}

async function readPreviewDataUrl(file: File): Promise<string | undefined> {
  if (!file.type.startsWith('image/') || file.size > 250 * 1024) {
    return undefined;
  }
  return new Promise((resolve) => {
    try {
      const reader = new FileReader();
      reader.onload = () =>
        resolve(typeof reader.result === 'string' ? reader.result : undefined);
      reader.onerror = () => resolve(undefined);
      reader.readAsDataURL(file);
    } catch {
      resolve(undefined);
    }
  });
}

export async function simUploadDocument(
  id: string,
  feeAmount: number,
  docKind: CacDocumentKind,
  file: File,
): Promise<CacApplication> {
  const list = readSimApplications(feeAmount);
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) throw new Error('Simulated CAC application not found');
  const app = list[idx];
  const now = new Date().toISOString();
  const previewDataUrl = await readPreviewDataUrl(file);

  const docMeta: CacUploadedDocument = {
    key: `sim/${id}/${docKind}`,
    filename: file.name,
    mimeType: file.type || 'image/png',
    sizeBytes: file.size,
    uploadedAt: now,
    ...(previewDataUrl ? { previewDataUrl } : {}),
  };

  const updated: CacApplication = {
    ...app,
    documents: {
      ...(app.documents ?? {}),
      [docKind]: docMeta,
    },
    updatedAt: now,
  };

  const next = list.slice();
  next[idx] = updated;
  writeSimApplications(next);
  return updated;
}

export function simSubmitApplication(id: string, feeAmount: number): CacApplication {
  const list = readSimApplications(feeAmount);
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) throw new Error('Simulated CAC application not found');
  const app = list[idx];
  const now = new Date().toISOString();
  const externalId = app.externalId?.startsWith('SIM-CAC-')
    ? app.externalId
    : randomCode('SIM-CAC', 8);

  const updated: CacApplication = {
    ...app,
    status: 'submitted',
    externalId,
    submittedAt: now,
    updatedAt: now,
    timeline: [
      ...app.timeline,
      {
        status: 'submitted',
        title: 'Application submitted to CAC',
        detail: `Dossier transmitted with external ref ${externalId} for examiner vetting.`,
        timestamp: now,
        actor: 'applicant',
      },
    ],
  };

  const next = list.slice();
  next[idx] = updated;
  writeSimApplications(next);
  return updated;
}

export function simResubmitApplication(
  id: string,
  feeAmount: number,
  payload: {
    resolutionNote?: string;
    proposedName?: string;
    businessInfo?: CacBusinessInfo;
    proprietors?: CacProprietorInfo[];
  },
): CacApplication {
  const list = readSimApplications(feeAmount);
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) throw new Error('Simulated CAC application not found');
  const app = list[idx];
  const now = new Date().toISOString();

  const updated: CacApplication = {
    ...app,
    proposedName: payload.proposedName?.trim() || app.proposedName,
    businessInfo: payload.businessInfo ?? app.businessInfo,
    proprietors: payload.proprietors ?? app.proprietors,
    status: 'submitted',
    queryReason: null,
    updatedAt: now,
    timeline: [
      ...app.timeline,
      {
        status: 'submitted',
        title: 'Query response submitted',
        detail: payload.resolutionNote?.trim() || 'Amended dossier submitted for CAC re-review.',
        timestamp: now,
        actor: 'applicant',
      },
    ],
  };

  const next = list.slice();
  next[idx] = updated;
  writeSimApplications(next);
  return updated;
}

export function simMockTransition(
  id: string,
  feeAmount: number,
  status: Exclude<CacStatus, 'pending_payment' | 'awaiting_details'>,
  queryReason?: string,
): CacApplication {
  const list = readSimApplications(feeAmount);
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) throw new Error('Simulated CAC application not found');
  const app = list[idx];
  const now = new Date().toISOString();

  const bnNumber =
    status === 'approved'
      ? app.bnNumber || `BN-${Math.floor(1000000 + Math.random() * 8999999)}`
      : app.bnNumber ?? null;

  const title =
    status === 'approved'
      ? `CAC registration approved (${bnNumber})`
      : status === 'queried'
        ? 'CAC examiner raised a query'
        : 'Application status updated';

  const detail =
    status === 'approved'
      ? 'Certificate of Registration and Certified Status Report are ready for download.'
      : status === 'queried'
        ? queryReason?.trim() || 'Clarification requested by CAC examiner.'
        : 'Examiner vetting state updated.';

  const updated: CacApplication = {
    ...app,
    status,
    queryReason: status === 'queried' ? detail : null,
    bnNumber,
    approvedAt: status === 'approved' ? now : app.approvedAt,
    updatedAt: now,
    timeline: [
      ...app.timeline,
      {
        status,
        title,
        detail,
        timestamp: now,
        actor: 'cac_registry',
      },
    ],
  };

  const next = list.slice();
  next[idx] = updated;
  writeSimApplications(next);
  return updated;
}

export function simBuildOfficialSvg(
  app: CacApplication,
  docKind: 'certificate' | 'status-report',
): Blob {
  const heading =
    docKind === 'certificate'
      ? 'CERTIFICATE OF REGISTRATION OF BUSINESS NAME'
      : 'CERTIFIED STATUS REPORT — BUSINESS NAME';
  const safeName = escapeXml(app.proposedName.toUpperCase());
  const safeBn = escapeXml(app.bnNumber || 'BN-7842109');
  const safeAv = escapeXml(app.avCode || 'AV-BN-MOCK');
  const safeProp = escapeXml(app.proprietors?.[0]?.fullName || 'Recorded Sole Proprietor');
  const safeAddr = escapeXml(
    app.businessInfo
      ? `${app.businessInfo.address}, ${app.businessInfo.city}, ${app.businessInfo.state}`
      : 'Lagos, Nigeria',
  );

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="620" viewBox="0 0 900 620">
  <rect width="900" height="620" fill="#fdfcf9"/>
  <rect x="28" y="28" width="844" height="564" fill="none" stroke="#0a5c36" stroke-width="2"/>
  <rect x="38" y="38" width="824" height="544" fill="none" stroke="#0f1115" stroke-width="1"/>
  <text x="450" y="96" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#0a5c36" letter-spacing="2">FEDERAL REPUBLIC OF NIGERIA · CORPORATE AFFAIRS COMMISSION</text>
  <text x="450" y="130" text-anchor="middle" font-family="Georgia, serif" font-size="22" font-weight="bold" fill="#0f1115">${heading}</text>
  <text x="450" y="196" text-anchor="middle" font-family="Courier New, monospace" font-size="24" font-weight="bold" fill="#0a5c36">${safeBn}</text>
  <line x1="120" y1="226" x2="780" y2="226" stroke="#e3dfd4" stroke-width="1.5"/>
  <text x="450" y="274" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" fill="#525866">THIS IS TO CERTIFY UNDER CAMA 2020 THAT</text>
  <text x="450" y="320" text-anchor="middle" font-family="Georgia, serif" font-size="28" font-weight="bold" fill="#0f1115">${safeName}</text>
  <text x="110" y="420" font-family="Arial, sans-serif" font-size="12" fill="#6b7280">SOLE PROPRIETOR</text>
  <text x="110" y="442" font-family="Arial, sans-serif" font-size="15" font-weight="bold" fill="#0f1115">${safeProp}</text>
  <text x="110" y="492" font-family="Arial, sans-serif" font-size="12" fill="#6b7280">PRINCIPAL BUSINESS ADDRESS</text>
  <text x="110" y="514" font-family="Arial, sans-serif" font-size="14" fill="#0f1115">${safeAddr}</text>
  <text x="640" y="420" font-family="Arial, sans-serif" font-size="12" fill="#6b7280">AV RESERVATION CODE</text>
  <text x="640" y="442" font-family="Courier New, monospace" font-size="14" font-weight="bold" fill="#0f1115">${safeAv}</text>
</svg>`;

  return new Blob([svg], { type: 'image/svg+xml' });
}
