/**
 * Violet gradient hero banner with headline, timestamp and Refresh action.
 */

type HeroBannerProps = {
  title: string;
  paragraph: string;
  timestamp: string;
  onRefresh: () => void;
};

export function HeroBanner({
  title,
  paragraph,
  timestamp,
  onRefresh,
}: HeroBannerProps) {
  return (
    <section className='flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[linear-gradient(110deg,#6d28d9,#3b1473_60%,#2b1055)] p-6 text-white'>
      <div className='min-w-0 flex-1 basis-[300px]'>
        <h1 className='mb-2 text-[24px] font-extrabold'>{title}</h1>
        <p className='text-[13px] leading-[1.6] text-[#e9e3ff]'>{paragraph}</p>
      </div>
      <div className='flex flex-wrap items-center gap-2.5'>
        <span className='text-[12px] text-[#e9e3ff]'>{timestamp}</span>
        <button
          type='button'
          onClick={onRefresh}
          className='min-h-11 rounded-[10px] border border-[#c4b5fd] bg-transparent px-[18px] text-[13px] font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
        >
          Refresh score
        </button>
      </div>
    </section>
  );
}
