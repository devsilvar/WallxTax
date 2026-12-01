import type { ReactNode } from 'react';

// ── Inline markdown: **bold**, *italic*, `code` ──────────────────────
function renderInline(text: string, keyPrefix: string) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={key} className='font-semibold text-gray-900'>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={key}
          className='rounded bg-gray-100 px-1 py-0.5 font-mono text-[0.85em] text-primary-800'
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={key} className='italic text-gray-700'>
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={key}>{part}</span>;
  });
}

export function FormattedMessage({ content }: { content: string }) {
  const blocks = content.split('\n');
  const out: ReactNode[] = [];
  let bullets: string[] = [];
  let ordered: string[] = [];

  const flushBullets = () => {
    if (!bullets.length) return;
    out.push(
      <ul key={`ul-${out.length}`} className='my-2 space-y-1.5'>
        {bullets.map((b, i) => (
          <li
            key={i}
            className='flex gap-2.5 text-[0.9375rem] leading-relaxed text-gray-700'
          >
            <span className='mt-[0.5rem] h-1 w-1 shrink-0 rounded-full bg-gray-300' />
            <span>{renderInline(b, `b-${out.length}-${i}`)}</span>
          </li>
        ))}
      </ul>,
    );
    bullets = [];
  };

  const flushOrdered = () => {
    if (!ordered.length) return;
    out.push(
      <ol key={`ol-${out.length}`} className='my-2 space-y-1.5'>
        {ordered.map((o, i) => (
          <li
            key={i}
            className='flex gap-2.5 text-[0.9375rem] leading-relaxed text-gray-700'
          >
            <span className='mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-100 text-[11px] font-semibold tabular-nums text-gray-600'>
              {i + 1}
            </span>
            <span>{renderInline(o, `o-${out.length}-${i}`)}</span>
          </li>
        ))}
      </ol>,
    );
    ordered = [];
  };

  blocks.forEach((raw, i) => {
    const line = raw.trim();
    if (!line) {
      flushBullets();
      flushOrdered();
      return;
    }

    const bulletMatch = line.match(/^[-•*]\s+(.*)$/);
    const orderedMatch = line.match(/^(\d+)[.)]\s+(.*)$/);

    if (bulletMatch) {
      flushOrdered();
      bullets.push(bulletMatch[1]);
      return;
    }
    if (orderedMatch) {
      flushBullets();
      ordered.push(orderedMatch[2]);
      return;
    }

    flushBullets();
    flushOrdered();

    if (line.startsWith('#### ')) {
      out.push(
        <h4 key={i} className='mt-4 mb-1.5 text-sm font-semibold text-gray-900'>
          {renderInline(line.slice(5), `h4-${i}`)}
        </h4>,
      );
      return;
    }
    if (line.startsWith('### ') || line.startsWith('## ')) {
      out.push(
        <h3
          key={i}
          className='mt-5 mb-2 text-base font-semibold tracking-tight text-gray-900'
        >
          {renderInline(line.replace(/^#{2,3}\s+/, ''), `h3-${i}`)}
        </h3>,
      );
      return;
    }

    out.push(
      <p
        key={i}
        className='my-1.5 text-[0.9375rem] leading-relaxed text-gray-700'
      >
        {renderInline(line, `p-${i}`)}
      </p>,
    );
  });

  flushBullets();
  flushOrdered();
  return <div>{out}</div>;
}

export function TypingDots() {
  return (
    <div className='flex items-center gap-1.5 py-1.5'>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className='h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400'
          style={{ animationDelay: `${i * 140}ms`, animationDuration: '1s' }}
        />
      ))}
      <span className='ml-2.5 text-xs text-gray-400'>
        Analysing your books…
      </span>
    </div>
  );
}
