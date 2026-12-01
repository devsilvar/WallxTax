import { useMemo } from 'react';
import { ArrowUpRight } from 'lucide-react';

export type FilterTab = 'all' | 'unread';

export interface MessageCategory {
  label: string;
  badgeClass: string;
  dotClass: string;
}

/**
 * Intelligent categorization tags for the list view and detail view.
 */
export function getMessageCategory(title: string, body: string): MessageCategory {
  const text = `${title} ${body}`.toLowerCase();

  if (text.includes('tax') || text.includes('vat') || text.includes('firs') || text.includes('cit') || text.includes('remit')) {
    return {
      label: 'Tax',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200/80',
      dotClass: 'bg-amber-500',
    };
  }

  if (text.includes('settlement') || text.includes('payout') || text.includes('wallet') || text.includes('transfer') || text.includes('bank') || text.includes('withdraw')) {
    return {
      label: 'Treasury',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
      dotClass: 'bg-emerald-500',
    };
  }

  if (text.includes('security') || text.includes('pin') || text.includes('password') || text.includes('login') || text.includes('bvn') || text.includes('verification')) {
    return {
      label: 'Security',
      badgeClass: 'bg-purple-50 text-purple-800 border-purple-200/80',
      dotClass: 'bg-purple-500',
    };
  }

  if (text.includes('invoice') || text.includes('debtor') || text.includes('credit') || text.includes('receipt') || text.includes('billing')) {
    return {
      label: 'Billing',
      badgeClass: 'bg-blue-50 text-blue-800 border-blue-200/80',
      dotClass: 'bg-blue-500',
    };
  }

  return {
    label: 'Update',
    badgeClass: 'bg-gray-100 text-gray-700 border-gray-200/80',
    dotClass: 'bg-gray-500',
  };
}

export function formatStamp(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-NG', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return d.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return d.toLocaleDateString('en-NG', { weekday: 'short' });
  } else {
    return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
  }
}

/**
 * Editorial formatted text renderer:
 * Clean, breathable paragraph flow with auto-detected links.
 */
export function NeatFormattedText({ text }: { text: string }) {
  const paragraphs = useMemo(() => {
    return text.split(/\n\n+/).filter(Boolean);
  }, [text]);

  const renderWithLinks = (line: string) => {
    const urlPattern = /(https?:\/\/[^\s]+)/g;
    const parts = line.split(urlPattern);

    return parts.map((part, idx) => {
      if (part.match(urlPattern)) {
        return (
          <a
            key={idx}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary-700 underline font-medium hover:text-primary-900 transition-colors inline-flex items-center gap-0.5"
          >
            <span>{part}</span>
            <ArrowUpRight className="h-3 w-3 inline" />
          </a>
        );
      }
      return part;
    });
  };

  return (
    <div className="space-y-4 text-gray-800 text-[15px] sm:text-base leading-[1.8] font-normal font-sans">
      {paragraphs.map((p, idx) => (
        <p key={idx} className="whitespace-pre-line">
          {renderWithLinks(p)}
        </p>
      ))}
    </div>
  );
}
