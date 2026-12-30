/**
 * Mock data for the Business Health / Credit Score page.
 * Translated from the design reference (public/business-health/bh2.html).
 * Shaped like the future API response — swap this module for a real
 * fetch when the backend lands; components should not need to change.
 */

import type {
  BusinessHealthPillar,
  FollowUpCustomer,
  ScoreBand,
} from '@/types/businessHealth.ts';

export const BUSINESS_HEALTH_PILLARS: BusinessHealthPillar[] = [
  {
    id: 'cash',
    name: 'Cash flow and liquidity',
    weight: 25,
    value: 62,
    dataSource: 'Bank account inflow and outflow, expenses',
    improvementTip: 'Keep at least 3 months of expenses in your account.',
    metrics: [
      { label: 'Net cash flow', value: '+₦86,400' },
      { label: 'Months of expenses covered', value: '2.1' },
      { label: 'Low-balance days this month', value: '6' },
    ],
  },
  {
    id: 'profit',
    name: 'Profitability',
    weight: 25,
    value: 88,
    dataSource: 'Sales, invoicing and expense records',
    improvementTip:
      'These also show on your dashboard. Record every expense so your margin is accurate.',
    metrics: [
      { label: 'Gross margin', value: '64%' },
      { label: 'Net margin', value: '92%' },
      { label: 'Expense-to-revenue', value: '8%' },
    ],
  },
  {
    id: 'sales',
    name: 'Sales performance',
    weight: 20,
    value: 45,
    dataSource: 'Sales, storefront, marketplace ads, sales targets',
    improvementTip: 'Log sales as they happen and set a target you can reach.',
    metrics: [
      { label: 'Revenue growth', value: '−95%' },
      { label: 'Consistent months', value: '3 of 6' },
      { label: 'Target achieved', value: '14%' },
    ],
  },
  {
    id: 'debt',
    name: 'Debtors',
    weight: 15,
    value: 70,
    dataSource: 'Debtors management and invoicing',
    improvementTip:
      'Follow up overdue invoices and avoid relying on a few debtors.',
    metrics: [
      { label: 'Collection days', value: '24' },
      { label: 'Overdue', value: '18%' },
      { label: 'Top 3 debtor share', value: '80%' },
      { label: 'Recovery rate', value: '72%' },
    ],
  },
  {
    id: 'customers',
    name: 'Customers',
    weight: 10,
    value: 64,
    dataSource: 'Sales records and loyalty vouchers',
    improvementTip: 'Issue loyalty vouchers to bring customers back.',
    metrics: [
      { label: 'Repeat purchase rate', value: '38%' },
      { label: 'Retention', value: '55%' },
      { label: 'Top customer share', value: '31%' },
      { label: 'Inventory turnover', value: '3.2×' },
    ],
  },
  {
    id: 'tax',
    name: 'Compliance',
    weight: 5,
    value: 100,
    dataSource: 'Tax calculator and filing status',
    improvementTip: 'Keep recording each filing status.',
    metrics: [
      { label: 'Taxes estimated', value: 'Yes' },
      { label: 'Set aside', value: 'Yes' },
      { label: 'Filed on time', value: 'Yes' },
    ],
  },
];

export const SCORE_BANDS: ScoreBand[] = [
  {
    min: 1,
    max: 34,
    range: '1–34%',
    label: 'Poor business performance',
    confidenceNote: 'No confidence',
    ink: '#b91c1c',
    activeBackground: '#fef2f2',
  },
  {
    min: 35,
    max: 49,
    range: '35–49%',
    label: 'Requires improvement (Fair)',
    confidenceNote: 'Fairly confident',
    ink: '#b45309',
    activeBackground: '#fffbeb',
  },
  {
    min: 50,
    max: 55,
    range: '50–55%',
    label: 'Good performance',
    confidenceNote: '',
    ink: '#6d28d9',
    activeBackground: '#f5f3ff',
  },
  {
    min: 56,
    max: 65,
    range: '56–65%',
    label: 'Average performance',
    confidenceNote: '',
    ink: '#6d28d9',
    activeBackground: '#f5f3ff',
  },
  {
    min: 66,
    max: 79,
    range: '66–79%',
    label: 'Above average',
    confidenceNote: '',
    ink: '#6d28d9',
    activeBackground: '#f5f3ff',
  },
  {
    min: 80,
    max: 89,
    range: '80–89%',
    label: 'Very good',
    confidenceNote: '',
    ink: '#047857',
    activeBackground: '#ecfdf5',
  },
  {
    min: 90,
    max: 100,
    range: '90%+',
    label: 'Excellent',
    confidenceNote: 'Highly confident and fundable',
    ink: '#047857',
    activeBackground: '#ecfdf5',
  },
];

export const FOLLOW_UP_CUSTOMERS: FollowUpCustomer[] = [
  { id: 'c1', name: 'Customer 1', overdueAmount: 48000, daysLate: 34 },
  { id: 'c2', name: 'Customer 2', overdueAmount: 31500, daysLate: 27 },
  { id: 'c3', name: 'Customer 3', overdueAmount: 22000, daysLate: 19 },
  { id: 'c4', name: 'Customer 4', overdueAmount: 15750, daysLate: 12 },
  { id: 'c5', name: 'Customer 5', overdueAmount: 9200, daysLate: 8 },
];

export const BUSINESS_HEALTH_COPY = {
  heroTitle: 'Know your business health and improve access to finance',
  heroParagraph:
    'Your Business Health and Credit rating shows how your business is performing overall, as a single score out of 100%. It is built on records of money actually moving: bank transactions, sales and invoices, customers, marketplace, compliance, expenses and debtors.',
  defaultTimestamp: 'Last computed 30 Dec 2026, 12:16 PM',
  refreshedTimestamp: 'Updated just now',
  scoreCardTitle: 'Credit-confidence score',
  whereYouStand: 'Where you stand',
  eligibilityTitle: 'Your financing eligibility',
  eligibilityEstimate:
    'An estimate based on your score today. Lenders may apply their own standards when you request financing.',
  requestFinancing: 'Request financing',
  downloadReport: 'Download Business Performance Report',
  financingNotice: 'Request started. We will review your records.',
  reportNotice: 'Preparing your report…',
  scoreDropNote: '▼ 8 points since last score',
  scoreDropBody:
    'Your overdue invoices doubled. Follow up with these five customers.',
  scoreDropLink: 'See the five customers →',
  pillarHeadTitle: 'Why is my score this? How we score your business from Day 1',
  pillarHeadHint: 'Select a pillar for detail',
  pillarFooter:
    'These weights are a proposed starting point to improve your access to finance over time. Industry standards may still apply when you request financing.',
  followUpTitle: 'Follow up with these customers',
  followUpSubtitle: 'Collecting overdue invoices lifts your Debtors score.',
  sendReminder: 'Send reminder',
} as const;

/** Scored-state eligibility figures (mock — future API response fields). */
export const ELIGIBILITY_SAMPLE = {
  amount: '₦704,905',
  averageMonthlyInflow: '₦212,400',
  rating: 'Above average',
  summary:
    'You are 12 points from Very good. Sales performance is holding you back the most.',
} as const;

/** Day-1 (new business) state copy. */
export const DAY_ONE_COPY = {
  rating: 'Not scored yet',
  summary:
    'Connect your bank account and record sales and expenses to get your first score.',
  amount: 'Not yet available',
  inflow: '—',
} as const;
