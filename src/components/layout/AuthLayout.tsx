import { useLayoutEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  TrendingUp,
  Zap,
  BadgeCheck,
  Lock,
  Receipt,
  HandCoins,
  FileText,
  BarChart3,
} from 'lucide-react';
import OptimizedLogo from '@/components/ui/OptimizedLogo.tsx';

const highlights = [
  { icon: TrendingUp, title: 'Real-Time Business Management' },
  { icon: Zap, title: 'Fast Tax Calculation' },
  { icon: Receipt, title: 'Sales & Expense Mgt' },
  { icon: HandCoins, title: 'Debtors Mgt' },
  { icon: FileText, title: 'e-Invoice/Receipts' },
  { icon: BarChart3, title: 'CRM and Business Performance Reporting Tool' },
  { icon: ShieldCheck, title: 'Data Encryption Security' },
  { icon: BadgeCheck, title: 'A.I Powered Virtual CFO' },
];

export default function AuthLayout() {
  const location = useLocation();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.pathname]);

  return (
    <div className='type-brand min-h-screen min-h-dvh w-full flex flex-col lg:flex-row bg-gray-50/70'>
      {/* Left panel — branding & value proposition (strictly 55% width on desktop, joined in whole-page flow) */}
      <div className='hidden lg:flex lg:w-[55%] min-h-screen min-h-dvh relative overflow-hidden flex-col justify-between p-8 xl:p-12 2xl:p-16' style={{ backgroundColor: '#31117f', backgroundImage: 'linear-gradient(90deg, #7c3aed 0%, #31117f 50%, #230e49 100%)' }}>
        {/* Quiet dot-grid texture — single authored surface treatment */}
        <div
          className='absolute inset-0 opacity-[0.35] pointer-events-none'
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.055) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        />

        {/* Content container */}
        <div className='relative z-10 flex flex-col justify-between h-full w-full max-w-xl xl:max-w-2xl mx-auto'>
          {/* Top: Brand Logo */}
          <div className='shrink-0'>
            <Link
              to='/'
              className='inline-block focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-xl transition-transform hover:scale-[1.02] duration-200'
            >
              <OptimizedLogo
                size='lg'
                className='h-14 xl:h-16 w-auto brightness-0 invert object-contain drop-shadow-sm'
                fetchPriority='high'
              />
            </Link>
          </div>

          {/* Center: Hero Messaging & Highlights */}
          <div className='my-auto py-5 xl:py-7'>
            {/* Status indicator badge */}
            <div className='inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-violet-100/90 text-xs font-semibold tracking-wide w-fit mb-4 xl:mb-5'>
              <span className='h-2 w-2 rounded-full bg-emerald-400 animate-pulse' />
              <span>Endorsed By Various Business Support Groups</span>
            </div>

            <h2 className='text-3xl sm:text-4xl xl:text-[42px] 2xl:text-5xl font-bold text-white leading-[1.15] tracking-tight'>
              Seamless Business
              <br />
                Compliance Tools for SMBs.
            </h2>

            <p className='mt-3 xl:mt-4 max-w-lg text-sm xl:text-base text-violet-100/70 leading-relaxed'>
              Join thousands of African SMEs managing sales, computing accurate
              tax liabilities, and staying penalty-free with confidence.
            </p>

            {/* Core Features — Clean, boxless, neatly aligned icon + title */}
            <div className='mt-6 xl:mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-6 xl:gap-x-7 gap-y-3 xl:gap-y-3.5'>
              {highlights.map(({ icon: Icon, title }) => (
                <div
                  key={title}
                  className='flex items-center gap-3 xl:gap-3.5 py-0.5'
                >
                  <div
                    className='flex h-10 w-10 xl:h-11 xl:w-11 shrink-0 items-center justify-center rounded-full bg-white/5 ring-1 ring-white/10 text-violet-300'
                  >
                    <Icon
                      className='h-4.5 w-4.5 xl:h-5 xl:w-5'
                      strokeWidth={2.2}
                    />
                  </div>
                  <span className='font-semibold text-white text-[13px] sm:text-[13.5px] xl:text-[14px] 2xl:text-[15px] tracking-tight leading-snug'>
                    {title}
                  </span>
                </div>
              ))}
            </div>

            {/* 60-Day Free Trial Callout */}
            <div className='mt-6 xl:mt-7 rounded-2xl bg-white/5 border border-white/10 px-4 py-3 xl:px-5 xl:py-4'>
              <div className='relative flex items-center justify-between gap-3'>
                <div className='flex items-center gap-2.5'>
                  <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400/15 ring-1 ring-amber-300/30'>
                    <span className='text-sm font-black text-amber-300 leading-none'>
                      60
                    </span>
                  </span>
                  <div>
                    <p className='text-[13px] xl:text-sm font-extrabold text-white tracking-tight leading-snug'>
                      60-Day Free Trial
                    </p>
                    <p className='text-[11px] text-violet-100/60 font-medium leading-tight mt-0.5'>
                      Full access · No credit card · Zero risk
                    </p>
                  </div>
                </div>
                <span className='shrink-0 rounded-full bg-emerald-400/10 border border-emerald-300/30 px-2.5 py-1 text-[10px] font-bold text-emerald-300 tracking-wide uppercase'>
                  FREE
                </span>
              </div>
            </div>

            {/* SME Trust metrics bar */}
            <div className='mt-5 xl:mt-6 pt-5 xl:pt-6 border-t border-white/10 flex flex-wrap items-center gap-4 sm:gap-6 text-violet-100/60 text-xs sm:text-sm font-medium'>
              <span className='flex items-center gap-1.5'>
                <span className='text-white font-bold'>₦700M+</span> Volume
                Tracked
              </span>
              <span className='h-1 w-1 rounded-full bg-white/20 hidden sm:inline-block' />
              <span className='flex items-center gap-1.5'>
                <span className='text-white font-bold'>100%</span> NRS Compliant
              </span>
              <span className='h-1 w-1 rounded-full bg-white/20 hidden sm:inline-block' />
              <span className='flex items-center gap-1.5'>
                <span className='text-white font-bold'>&lt; 5 min</span> Filing
                Time
              </span>
            </div>
          </div>

          {/* Bottom Footer */}
          <div className='flex items-center justify-between pt-6 border-t border-white/10 shrink-0'>
            <p className='text-xs text-violet-100/50'>
              &copy; {new Date().getFullYear()} WallXERP by WallX. Built for
              Nigerian businesses.
            </p>
            <div className='hidden xl:flex items-center gap-2 text-xs text-violet-100/50'>
              <Lock className='h-3.5 w-3.5 text-violet-200/60' />
              <span>Bank-grade 256-bit encryption</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel — form (strictly 45% width on desktop, full width on mobile, joined in whole-page flow) */}
      <div className='flex flex-1 lg:flex-none lg:w-[45%] w-full min-h-screen min-h-dvh flex-col items-center justify-between px-6 sm:px-10 lg:px-8 xl:px-12 pt-8 pb-[calc(2rem_+_env(safe-area-inset-bottom,0px))] sm:pt-12 sm:pb-[calc(3rem_+_env(safe-area-inset-bottom,0px))] bg-gray-50/70'>
        {/* Mobile logo header */}
        <div className='mb-8 sm:mb-10 lg:hidden text-center shrink-0'>
          <Link
            to='/'
            className='inline-block focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded-xl transition-transform hover:scale-[1.02] duration-200'
          >
            <OptimizedLogo
              size='lg'
              className='h-12 sm:h-14 w-auto mx-auto object-contain drop-shadow-sm'
              fetchPriority='high'
            />
          </Link>
          <p className='mt-3 text-sm text-gray-500'>
            Simple tax management for African businesses
          </p>
        </div>

        {/* Form container — my-auto naturally centers when space permits, py-4 preserves bounds when scrolling */}
        <div className='w-full max-w-[420px] sm:max-w-[440px] my-auto py-4 shrink-0'>
          <Outlet />
        </div>

        {/* Mobile footer note */}
        <div className='mt-8 lg:hidden text-center shrink-0'>
          <p className='text-xs text-gray-500'>
            &copy; {new Date().getFullYear()} WallXERP by WallX
          </p>
        </div>
      </div>
    </div>
  );
}
