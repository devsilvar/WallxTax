export interface PlanOption {
  id: 'free' | 'starter' | 'business' | 'scale';
  name: string;
  priceMonth: number;
  priceQuarter: number;
  priceAnnual: number;
  tagline: string;
  popular?: boolean;
  trialBadge?: string;
  savingsBadge?: string;
  features: string[];
}

export interface PlanPricingDetails {
  amount: number;
  period: string;
  cycle: string;
  billingLabel: string;
  termLabel: string;
  subtext: string;
}

export const PLANS: PlanOption[] = [
  {
    id: 'free',
    name: '60-days FREE Trial (Freemiums)',
    priceMonth: 0,
    priceQuarter: 0,
    priceAnnual: 0,
    trialBadge: '60-Day Free Trial',
    tagline: 'Full exploratory trial for growing businesses and sole vendors.',
    features: ['Everything in Starter, Business and ScaleUp'],
  },
  {
    id: 'starter',
    name: 'Monthly (Starter)',
    priceMonth: 5000,
    priceQuarter: 15000,
    priceAnnual: 50000,
    tagline: 'Monthly Plan for essential store operations and sales records.',
    features: [
      'Up to 3 Team Members',
      'Sales Management',
      'Dedicated Virtual Bank Acc (DVA)',
      'Manage Up to 2 businesses/branches',
      'Unlimited invoices (custom branding) & Auto Collection',
      'Excel & CSV bulk sales import',
      '30 AI CFO queries / month',
      'Payment/Debtors/ Mgt & Reminders',
      'Business Profit/Loss Summary',
      'Expense Management',
      'Generate Reports',
      'FIR/NRS Tax Calculation & Filling',
      'Customer Retention & Loyalty Program',
    ],
  },
  {
    id: 'business',
    name: 'Quarterly (Business)',
    priceMonth: 5000,
    priceQuarter: 12000,
    priceAnnual: 45000,
    popular: true,
    trialBadge: 'Saving ₦3,000',
    savingsBadge: 'Saving ₦3,000',
    tagline:
      'Quarterly Plan for scaling SMEs with customer credit and automated triggers.',
    features: [
      'Everything in Starter Plan',
      'Sales Management',
      'Dedicated Virtual Bank Acc (DVA)',
      'Up to 10 team members',
      'Manage Up to 5 businesses/branches',
      'Unlimited invoices (custom branding) & Auto Collection',
      'Unlimited Receipt',
      'Excel & CSV bulk sales & expense import',
      '30 AI CFO queries / month',
      'Payment/Debtors/ Mgt & Reminders',
      'Business Profit/Loss Summary',
      'Customer Credit Management (BNPL)',
      'Expense Management',
      'Generate Reports',
      '19 Automated Reminders & Triggers',
      'FIR/NRS Tax Calculation & Filling',
      'Business Intelligence Reports/Analytics',
      'Customer Retention & Loyalty Program',
    ],
  },
  {
    id: 'scale',
    name: 'Annual (Scale-Up)',
    priceMonth: 5000,
    priceQuarter: 12000,
    priceAnnual: 45000,
    trialBadge: 'Saving ₦15,000',
    savingsBadge: 'Saving ₦15,000',
    tagline:
      'Annual Plan for high-volume enterprises with unlimited operations.',
    features: [
      'Everything in Business Plan',
      'Unlimited team members',
      'Unlimited Sales Management',
      'Dedicated Virtual Bank Acc (DVA)',
      'Manage Up to Unlimited businesses/branches',
      'Unlimited invoices (custom branding) & Auto Collection',
      'Bulk Invoicing & Receipting',
      'Unlimited Receipt',
      'Excel & CSV bulk sales & expense import',
      '30 AI CFO queries / month',
      'Payment/Debtors/ Mgt & Reminders',
      'Business Profit/Loss Summary',
      'Customer Credit Management (BNPL)',
      'Expense Management',
      'Generate Reports',
      '30 Automated Reminders & Triggers',
      'Business Intelligence Reports/Analytics',
      'FIR/NRS Tax Calculation & Filling',
      'Customer Retention & Loyalty Program',
    ],
  },
];

export const BANK_DETAILS = {
  bankName: 'Zenith Bank Plc',
  accountNumber: '1214382269',
  accountName: 'WallX Africa Limited',
  sortCode: '057150013',
};

export const WHATSAPP_NUMBER = '2348147490832';

export function getPlanPricingDetails(plan: PlanOption): PlanPricingDetails {
  if (plan.id === 'starter') {
    return {
      amount: 5000,
      period: '/mo',
      cycle: 'monthly',
      billingLabel: 'Monthly',
      termLabel: 'Monthly Plan',
      subtext: 'Billed monthly at ₦5,000/mo',
    };
  }
  if (plan.id === 'business') {
    return {
      amount: 12000,
      period: '/quarter',
      cycle: 'quarterly',
      billingLabel: 'Quarterly',
      termLabel: 'Quarterly Plan',
      subtext: 'Billed quarterly · Saving ₦3,000',
    };
  }
  if (plan.id === 'scale') {
    return {
      amount: 45000,
      period: '/yr',
      cycle: 'annual',
      billingLabel: 'Annual',
      termLabel: 'Annual Plan',
      subtext: 'Billed annually · Saving ₦15,000',
    };
  }
  return {
    amount: 0,
    period: '',
    cycle: 'trial',
    billingLabel: '60-Day Free Trial',
    termLabel: '60-Day Free Trial',
    subtext: 'Free for 60 days',
  };
}
