import type { FormEvent } from 'react';
import { Save, CheckCircle2, Calendar, Percent } from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import Input from '@/components/ui/Input.tsx';
import LogoUploadCard from '@/components/settings/LogoUploadCard.tsx';
import VoucherBonusCard from '@/components/voucher/VoucherBonusCard.tsx';
import VoucherThresholdCard from '@/components/voucher/VoucherThresholdCard.tsx';
import {
  BUSINESS_TYPES,
  fieldInputClass,
  Card,
  FieldShell,
  Select,
} from '@/components/settings/SettingsWidgets.tsx';
import { NIGERIAN_STATES } from '@/config/states.ts';

export interface BusinessPanelProps {
  bizName: string;
  setBizName: (v: string) => void;
  ownerName: string;
  setOwnerName: (v: string) => void;
  bizType: string;
  setBizType: (v: string) => void;
  taxId: string;
  setTaxId: (v: string) => void;
  address: string;
  setAddress: (v: string) => void;
  city: string;
  setCity: (v: string) => void;
  state: string;
  setState: (v: string) => void;
  profitMargin: number;
  setProfitMargin: (v: number) => void;
  taxReminderDay: number;
  setTaxReminderDay: (v: number) => void;
  logoUrl?: string | null;
  logoUploading: boolean;
  onUploadLogo: (file: File) => void;
  onRemoveLogo: () => void;
  isDirty: boolean;
  savingBiz: boolean;
  onSubmit: (e: FormEvent) => void;
  onReset: () => void;
  businessId: string;
  voucherBonusPct?: number;
  voucherAdjustmentThreshold?: number;
  isManagerOrOwner: boolean;
}

export default function BusinessPanel(props: BusinessPanelProps) {
  return (
    <div className='space-y-7'>
      <LogoUploadCard
        logoUrl={props.logoUrl}
        uploading={props.logoUploading}
        onUpload={props.onUploadLogo}
        onRemove={props.onRemoveLogo}
      />
      <VoucherBonusCard
        businessId={props.businessId}
        initialPct={props.voucherBonusPct ?? 0}
        onSaved={() =>
          import('@/stores/business.store.ts').then((m) =>
            m.useBusinessStore.getState().fetchBusinesses(true),
          )
        }
      />
      <VoucherThresholdCard
        businessId={props.businessId}
        initialThreshold={props.voucherAdjustmentThreshold ?? 50000}
        isManagerOrOwner={props.isManagerOrOwner}
        onSaved={() =>
          import('@/stores/business.store.ts').then((m) =>
            m.useBusinessStore.getState().fetchBusinesses(true),
          )
        }
      />

      <form onSubmit={props.onSubmit} className='space-y-7'>
        {/* Basic information */}
        <Card title='Basic information' subtitle='Core identifying details'>
          <div className='grid grid-cols-1 gap-4 px-5 pb-6 sm:grid-cols-2'>
            <Input
              label='Business name'
              value={props.bizName}
              onChange={(e) => props.setBizName(e.target.value)}
              required
            />
            <Input
              label='Owner name'
              value={props.ownerName}
              onChange={(e) => props.setOwnerName(e.target.value)}
              required
            />
            <FieldShell label='Business type' required>
              <Select
                value={props.bizType}
                onChange={(v) => props.setBizType(v)}
                required
              >
                <option value=''>Select type</option>
                {BUSINESS_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </FieldShell>
            <Input
              label='Tax ID / TIN'
              value={props.taxId}
              onChange={(e) => props.setTaxId(e.target.value)}
              placeholder='Optional'
              maxLength={50}
            />
          </div>
        </Card>

        {/* Location */}
        <Card title='Location' subtitle='Where this business operates'>
          <div className='grid grid-cols-1 gap-4 px-5 pb-6 sm:grid-cols-3'>
            <div className='sm:col-span-3'>
              <Input
                label='Address'
                value={props.address}
                onChange={(e) => props.setAddress(e.target.value)}
                placeholder='Street address (optional)'
              />
            </div>
            <Input
              label='City'
              value={props.city}
              onChange={(e) => props.setCity(e.target.value)}
              placeholder='e.g. Lagos'
            />
            <FieldShell label='State'>
              <Select value={props.state} onChange={(v) => props.setState(v)}>
                <option value=''>Select state</option>
                {NIGERIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </FieldShell>
          </div>
        </Card>

        {/* Tax configuration */}
        <Card
          title='Tax configuration'
          subtitle='Anomaly detection and filing reminders'
        >
          <div className='grid grid-cols-1 gap-4 px-5 pb-6 sm:grid-cols-2'>
            <FieldShell
              label='Expected profit margin'
              iconLeft={<Percent className='h-3.5 w-3.5 text-gray-400' />}
              hint='Used to detect anomalies in monthly numbers'
            >
              <div className='relative'>
                <input
                  type='number'
                  min={0}
                  max={100}
                  step={1}
                  value={props.profitMargin}
                  onChange={(e) =>
                    props.setProfitMargin(Number(e.target.value))
                  }
                  className={fieldInputClass + ' pr-9'}
                />
                <span className='absolute right-3 top-1/2 -translate-y-1/2 text-[13px] font-medium text-gray-400'>
                  %
                </span>
              </div>
            </FieldShell>
            <FieldShell
              label='Tax reminder day'
              iconLeft={<Calendar className='h-3.5 w-3.5 text-gray-400' />}
              hint='Day of month for filing reminders (1–28)'
            >
              <input
                type='number'
                min={1}
                max={28}
                value={props.taxReminderDay}
                onChange={(e) =>
                  props.setTaxReminderDay(Number(e.target.value))
                }
                className={fieldInputClass}
              />
            </FieldShell>
          </div>
        </Card>

        {/* Sticky save bar - editorial strip */}
        <div className='sticky bottom-0 z-10 -mx-4 sm:mx-0'>
          <div
            className={`mx-4 flex items-center justify-between gap-3 bg-white border-y px-5 py-3.5 backdrop-blur transition-all sm:mx-0 ${
              props.isDirty
                ? 'border-amber-400 bg-amber-50/90'
                : 'border-gray-200/80'
            }`}
          >
            <div className='flex items-center gap-2.5 text-[13px]'>
              {props.isDirty ? (
                <>
                  <span className='flex h-1.5 w-1.5 rounded-full bg-amber-500' />
                  <span className='text-amber-900 font-medium'>
                    Unsaved changes
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2
                    className='h-[15px] w-[15px] text-emerald-600'
                    strokeWidth={2}
                  />
                  <span className='text-gray-600'>Changes saved</span>
                </>
              )}
            </div>
            <div className='flex items-center gap-2'>
              <button
                type='button'
                onClick={props.onReset}
                disabled={!props.isDirty || props.savingBiz}
                className='px-3 py-1.5 text-[13px] font-medium text-gray-700 transition-colors hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-gray-700'
              >
                Discard
              </button>
              <Button
                type='submit'
                size='sm'
                isLoading={props.savingBiz}
                disabled={!props.isDirty}
              >
                <Save className='h-3.5 w-3.5' />
                Save
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
