import type { ReactNode } from 'react';
import { HelpCircle } from 'lucide-react';
import Input from '@/components/ui/Input.tsx';
import type { QuizAnswers } from '@/lib/tax-quiz-engine.ts';

interface QuizOption<V> {
  value: V;
  title: string;
  desc?: string;
}

type QuestionConfigFor<K extends keyof QuizAnswers> = {
  step: number;
  categoryLabel: string;
  question: string;
  tip: ReactNode;
  field: K;
  compact?: boolean;
  options: Array<QuizOption<QuizAnswers[K]>>;
};

type AnyQuestionConfig = {
  [K in keyof QuizAnswers]-?: QuestionConfigFor<K>;
}[keyof QuizAnswers];

const QUESTIONS: AnyQuestionConfig[] = [
  {
    step: 1,
    categoryLabel: 'Legal Structure',
    question: 'How is your business registered in Nigeria?',
    field: 'legalStructure',
    tip: (
      <span>
        <strong>Why this matters:</strong> Companies (LTD/LLC) fall under Federal NRS jurisdiction for Company
        Income Tax (CIT), whereas Business Names and Individuals pay Personal Income Tax (PIT) to their State IRS.
      </span>
    ),
    options: [
      {
        value: 'BUSINESS_NAME',
        title: 'Registered Business Name (Sole Proprietorship / Enterprise)',
        desc: 'Registered with CAC as an enterprise or business name. Subject to Personal Income Tax (State IRS).',
      },
      {
        value: 'LLC',
        title: 'Limited Liability Company (LTD / LLC)',
        desc: 'Incorporated company. Governed by Federal NRS for Corporate Income Tax (CIT).',
      },
      {
        value: 'UNREGISTERED',
        title: 'Unregistered (Freelancer, Personal Hustle)',
        desc: 'Operating without CAC registration. Subject to individual Personal Income Tax (State IRS).',
      },
    ],
  },
  {
    step: 2,
    categoryLabel: 'Annual Revenue',
    question: 'What is your estimated annual turnover (total sales)?',
    field: 'annualTurnover',
    tip: (
      <span>
        <strong>Statutory Thresholds (NTA 2025):</strong> Businesses with turnover under ₦25M are completely{' '}
        <strong>exempt from VAT</strong>. Companies with turnover up to ₦100M enjoy{' '}
        <strong>0% Corporate Income Tax</strong>.
      </span>
    ),
    options: [
      {
        value: 'UNDER_25M',
        title: 'Under ₦25 Million',
        desc: '100% VAT-Exempt under NTA 2025 ss144-188. No monthly VAT remittance required.',
      },
      {
        value: 'M25M_TO_50M',
        title: '₦25 Million to ₦50 Million',
        desc: 'Subject to standard VAT collection. Qualifies for 0% CIT (if corporate and assets ≤ ₦250M).',
      },
      {
        value: 'M50M_TO_100M',
        title: '₦50 Million to ₦100 Million',
        desc: 'Subject to standard VAT collection. Qualifies for 0% Small Company CIT (gazetted NTA 2025 s56).',
      },
      {
        value: 'ABOVE_100M',
        title: 'Above ₦100 Million',
        desc: 'Standard Large Corporate Tax: 30% CIT + 4% Development Levy on profits.',
      },
      {
        value: 'UNKNOWN',
        title: "I don't know yet (New or early-stage business)",
        desc: 'We will apply conservative small business relief and prompt for year-end confirmation.',
      },
    ],
  },
  {
    step: 3,
    categoryLabel: 'Fixed Assets Value',
    question: 'What is the total value of your business fixed assets?',
    field: 'fixedAssetsValue',
    tip: (
      <span>
        <strong>Asset Test:</strong> Total book value of plant, machinery, vehicles, tools, and business property.
        Companies with assets exceeding ₦250 Million are classified as large companies regardless of revenue.
      </span>
    ),
    options: [
      {
        value: 'UNDER_250M',
        title: '₦250 Million or less',
        desc: 'Meets the statutory asset threshold for small company 0% CIT relief.',
      },
      {
        value: 'ABOVE_250M',
        title: 'More than ₦250 Million',
        desc: 'Exceeds asset threshold; standard corporate tax rules apply.',
      },
    ],
  },
  {
    step: 4,
    categoryLabel: 'Industry Classification',
    question: 'What industry best describes your business activity?',
    field: 'businessType',
    compact: true,
    tip: (
      <span>
        <strong>Statutory Exclusions & Incentives:</strong> Primary agriculture qualifies for a 5-year tax holiday.
        Professional services (law, accounting, engineering) are excluded from the 0% small-company CIT rate.
      </span>
    ),
    options: [
      {
        value: 'STANDARD',
        title: 'Retail, Trading, E-commerce, Manufacturing, or Hospitality',
      },
      {
        value: 'PROFESSIONAL',
        title: 'Professional Services (Legal, Accounting, Consulting, Medical, Engineering)',
      },
      {
        value: 'TECH_SOFTWARE',
        title: 'Tech/Software Studio, SaaS, or Digital Agency',
      },
      {
        value: 'AGRICULTURE',
        title: 'Primary Agriculture, Crop Farming, or Agro-Processing (5-Yr Holiday)',
      },
      {
        value: 'REGULATED_FINANCIAL',
        title: 'Regulated Financial Services (Fintech, Lending, Investments)',
      },
      {
        value: 'OTHER',
        title: 'Other Business Activity',
      },
    ],
  },
  {
    step: 5,
    categoryLabel: 'Employee Payroll (PAYE)',
    question: 'Do you have employees earning more than ₦800,000 per year?',
    field: 'hasEmployeesAbove800k',
    tip: (
      <span>
        <strong>NTA 2025 s81 PAYE Threshold:</strong> Employees earning ₦800,000 or less per year (₦66,667/month)
        are tax-free. If you pay any worker above this, you must deduct PAYE monthly and remit by the 10th.
      </span>
    ),
    options: [
      {
        value: false,
        title: 'No, all staff earn ₦800,000 or less (or no staff)',
        desc: 'No monthly PAYE payroll tax deduction or split remittance required.',
      },
      {
        value: true,
        title: 'Yes, at least one employee earns above ₦800,000/year',
        desc: 'Must register with State IRS and remit employee PAYE deductions by the 10th of every month.',
      },
    ],
  },
  {
    step: 6,
    categoryLabel: 'Geographic Presence',
    question: 'Do you have shops, offices, or remote staff in multiple Nigerian states?',
    field: 'isMultiState',
    tip: (
      <span>
        <strong>Multi-Jurisdiction PAYE:</strong> In Nigeria, employee personal tax is owed to the State where
        the employee resides, not where the company is headquartered.
      </span>
    ),
    options: [
      {
        value: false,
        title: 'Single state only',
        desc: 'All business activities and staff are located in one primary Nigerian state.',
      },
      {
        value: true,
        title: 'Multiple states (branches, physical offices, or remote employees)',
        desc: 'Requires multi-state split payroll returns to respective State Internal Revenue Services.',
      },
    ],
  },
  {
    step: 7,
    categoryLabel: 'Digital Assets',
    question: 'Does your business trade, hold, or accept digital assets (crypto, tokens)?',
    field: 'hasDigitalAssets',
    tip: (
      <span>
        <strong>Capital Gains Tax (CGT):</strong> NTA 2025 explicitly recognizes digital asset disposals. Small
        companies qualifying for 0% CIT enjoy 0% CGT, whereas standard companies pay 30%.
      </span>
    ),
    options: [
      {
        value: false,
        title: 'No, we only transact in standard currency (Naira, USD, etc.)',
        desc: 'No specialized digital asset capital gains tax tracking required.',
      },
      {
        value: true,
        title: 'Yes, we trade, buy, or hold digital assets/cryptocurrencies',
        desc: 'Digital asset disposals will be audited for Capital Gains Tax compliance.',
      },
    ],
  },
  {
    step: 8,
    categoryLabel: 'Export Revenue',
    question: 'Does your business generate 100% of its revenue from foreign exports?',
    field: 'isExportOriented',
    tip: (
      <span>
        <strong>Export Incentives:</strong> 100% export businesses selling goods or services abroad may qualify
        for zero-rated VAT and profit tax exemptions (subject to repatriation proof).
      </span>
    ),
    options: [
      {
        value: false,
        title: 'No, we sell to Nigerian customers (or mixed domestic/export)',
        desc: 'Standard domestic Nigerian market tax rules apply.',
      },
      {
        value: true,
        title: 'Yes, 100% of our goods/services are exported abroad',
        desc: 'May qualify for zero-rated VAT and specialized export tax relief.',
      },
    ],
  },
  {
    step: 9,
    categoryLabel: 'Withholding Tax Credits',
    question: 'Do corporate clients deduct Withholding Tax (WHT) before paying your invoices?',
    field: 'hasCorporateClientsWithWHT',
    tip: (
      <span>
        <strong>Tax Credits:</strong> WHT deducted by corporate clients (2% - 10%) is an advance payment of your
        tax. Enabling WHT credit tracking lets you accumulate credit notes to offset against your tax liability.
      </span>
    ),
    options: [
      {
        value: false,
        title: 'No, we sell direct to consumers (B2C) or receive 100% gross payout',
        desc: 'No client withholding credit deductions to track.',
      },
      {
        value: true,
        title: 'Yes, corporate clients deduct WHT (2% to 10%) from our payments',
        desc: 'We will enable WHT credit note tracking to offset your annual tax obligations.',
      },
    ],
  },
  {
    step: 10,
    categoryLabel: 'Free Trade Zone Status',
    question: 'Is your business licensed and physically located inside a Free Trade Zone (FTZ)?',
    field: 'isInFreeTradeZone',
    tip: (
      <span>
        <strong>100% Tax Exemption:</strong> Businesses operating under NEPZA or OGFZA licenses in authorized
        Free Trade Zones (e.g. Lekki Free Zone) enjoy full statutory exemption from CIT, VAT, CGT, and WHT.
      </span>
    ),
    options: [
      {
        value: false,
        title: 'No, we operate in the standard Nigerian tax jurisdiction',
        desc: 'Standard Nigerian tax laws and statutory rates apply.',
      },
      {
        value: true,
        title: 'Yes, we are licensed in an approved Free Trade Zone (e.g. NEPZA, Lekki FTZ)',
        desc: 'Full 100% statutory exemption from Nigerian taxes.',
      },
    ],
  },
];

interface TaxAssessmentStepsProps {
  currentStep: number;
  totalQuestions: number;
  answers: QuizAnswers;
  onUpdateAnswer: <K extends keyof QuizAnswers>(key: K, value: QuizAnswers[K]) => void;
}

function renderStep<K extends keyof QuizAnswers>(
  config: QuestionConfigFor<K>,
  totalQuestions: number,
  answers: QuizAnswers,
  onUpdateAnswer: <Field extends keyof QuizAnswers>(key: Field, value: QuizAnswers[Field]) => void,
) {
  const selectedValue = answers[config.field];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-semibold text-primary-600 uppercase tracking-wider">
        <span>
          Question {config.step} of {totalQuestions}
        </span>
        <span>{config.categoryLabel}</span>
      </div>
      <h3 className="text-lg font-bold text-gray-900">{config.question}</h3>
      <p className="text-xs text-gray-500 bg-blue-50/80 p-3 rounded-lg border border-blue-100 flex items-start gap-2">
        <HelpCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
        {config.tip}
      </p>

      <div className={`${config.compact ? 'space-y-2' : 'space-y-2.5'} pt-2`}>
        {config.options.map((opt) => {
          const isSelected = selectedValue === opt.value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => onUpdateAnswer(config.field, opt.value)}
              className={`w-full text-left ${
                config.compact ? 'p-3.5' : 'p-4'
              } rounded-xl border-2 transition-all flex ${
                config.compact ? 'items-center' : 'items-start'
              } justify-between ${
                isSelected
                  ? config.compact
                    ? 'border-primary-600 bg-primary-50/40 ring-1 ring-primary-500'
                    : 'border-primary-600 bg-primary-50/40 ring-1 ring-primary-500 shadow-xs'
                  : 'border-gray-200 hover:border-gray-300 bg-white'
              }`}
            >
              {opt.desc ? (
                <div>
                  <div className="font-semibold text-sm text-gray-900">{opt.title}</div>
                  <div className="text-xs text-gray-500 mt-1 leading-relaxed">{opt.desc}</div>
                </div>
              ) : (
                <span className="font-semibold text-sm text-gray-900">{opt.title}</span>
              )}
              <div
                className={`w-5 h-5 rounded-full border-2 ${
                  config.compact ? '' : 'mt-0.5 '
                }flex items-center justify-center ${
                  isSelected
                    ? 'border-primary-600 bg-primary-600 text-white'
                    : 'border-gray-300'
                }`}
              >
                {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
              </div>
            </button>
          );
        })}

        {config.field === 'businessType' && answers.businessType === 'OTHER' && (
          <div className="pt-2">
            <Input
              label="Please describe your business activity"
              placeholder="e.g. Creative Photography & Video Studio"
              value={answers.businessTypeOther ?? ''}
              onChange={(e) => onUpdateAnswer('businessTypeOther', e.target.value)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default function TaxAssessmentSteps({
  currentStep,
  totalQuestions,
  answers,
  onUpdateAnswer,
}: TaxAssessmentStepsProps) {
  const config = QUESTIONS.find((q) => q.step === currentStep);
  if (!config) return null;

  return renderStep(
    config as QuestionConfigFor<typeof config.field>,
    totalQuestions,
    answers,
    onUpdateAnswer,
  );
}
