import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, MessageCircle, MessageSquare, X } from 'lucide-react';
import { useCacStore, getDefaultCacFeeNgn } from '@/stores/cac.store.ts';
import {
  WALLX_WHATSAPP_URL,
  resolveCacChatReply,
  type CacChatReply,
} from './cacData.ts';

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  title?: string;
  ctaLabel?: string;
  ctaTo?: string;
}

function ChatCta({ ctaLabel, ctaTo, onNavigate }: { ctaLabel: string; ctaTo: string; onNavigate?: () => void }) {
  const external = ctaTo.startsWith('http');
  const cls =
    'mt-2 inline-flex min-h-[44px] items-center gap-1 text-xs font-medium text-primary-700 hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';
  if (external) {
    return (
      <a href={ctaTo} target="_blank" rel="noopener noreferrer" className={cls}>
        <span>{ctaLabel}</span>
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    );
  }
  return (
    <Link to={ctaTo} onClick={onNavigate} className={cls}>
      <span>{ctaLabel}</span>
      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
    </Link>
  );
}

export default function CacChat() {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const nextMsgSeqRef = useRef(0);

  const config = useCacStore((s) => s.config);
  const activeApplication = useCacStore((s) => s.activeApplication);
  const applications = useCacStore((s) => s.applications);

  const feeAmount = config?.feeAmount ?? getDefaultCacFeeNgn();
  const targetApp = activeApplication ?? applications[0] ?? null;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      feedEndRef.current?.scrollIntoView?.({ behavior: 'smooth' });
    }
  }, [messages, open]);

  function pushReply(prompt: string, reply: CacChatReply) {
    nextMsgSeqRef.current += 2;
    const seq = nextMsgSeqRef.current;
    setMessages((prev) => [
      ...prev,
      { id: `u-${seq - 1}`, sender: 'user', text: prompt },
      {
        id: `a-${seq}`,
        sender: 'assistant',
        title: reply.title,
        text: reply.body,
        ctaLabel: reply.ctaLabel,
        ctaTo: reply.ctaTo,
      },
    ]);
  }

  function handleAsk(question: string) {
    const clean = question.trim();
    if (!clean) return;
    const reply = resolveCacChatReply(clean, activeApplication, applications, feeAmount);
    pushReply(clean, reply);
    setInputValue('');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    handleAsk(inputValue);
  }

  const openingReply = resolveCacChatReply(
    targetApp ? 'where is my application' : 'status',
    activeApplication,
    applications,
    feeAmount,
  );

  const quickChips = [
    { label: 'Where is my filing?', query: 'Where is my application?' },
    { label: 'How long does it take?', query: 'How long does review take?' },
    { label: 'Which 3 photos?', query: 'What documents do I need?' },
    { label: 'What does it cost?', query: 'What is the fee?' },
    { label: 'Name rules', query: 'Which business name words are prohibited?' },
  ];

  return (
    <div className="print:hidden">
      {!open && (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="CAC Help — instant answers"
          aria-expanded={false}
          aria-controls="cac-support-dialog"
          data-testid="cac-chat-trigger"
          className="fixed bottom-6 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary-600 text-white shadow-lg shadow-primary-600/30 transition-transform hover:scale-105 hover:bg-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 sm:right-8"
        >
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
          </span>
          <MessageSquare className="h-6 w-6" aria-hidden="true" />
        </button>
      )}

      {open && (
        <div
          id="cac-support-dialog"
          role="dialog"
          aria-modal="false"
          aria-labelledby="cac-support-title"
          data-testid="cac-chat-drawer"
          className="fixed bottom-24 right-4 z-50 flex max-h-[min(620px,78dvh)] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-hairline-strong bg-white shadow-2xl sm:right-8 sm:w-[380px]"
        >
          <div className="flex items-center justify-between bg-ink px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </span>
              <div className="min-w-0">
                <p
                  id="cac-support-title"
                  className="truncate font-heading text-[13px] font-semibold text-white"
                >
                  CAC Filing Assistant
                </p>
                <p className="truncate text-[11px] text-gray-300">
                  {targetApp
                    ? `${targetApp.proposedName} · instant answers`
                    : 'Quick answers about Business Name registration'}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close CAC assistant"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-gray-200 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div
            className="flex-1 space-y-3 overflow-y-auto bg-canvas p-4"
            role="log"
            aria-live="polite"
          >
            <div className="rounded-xl border border-hairline bg-white p-3.5">
              <p className="text-xs font-semibold text-ink">{openingReply.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">{openingReply.body}</p>
              {openingReply.ctaLabel && openingReply.ctaTo && (
                <ChatCta
                  ctaLabel={openingReply.ctaLabel}
                  ctaTo={openingReply.ctaTo}
                  onNavigate={() => setOpen(false)}
                />
              )}
            </div>

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-primary-600 text-white'
                      : 'border border-hairline bg-white text-ink-muted'
                  }`}
                >
                  {msg.title && (
                    <p className="mb-1 font-semibold text-ink">{msg.title}</p>
                  )}
                  <p>{msg.text}</p>
                  {msg.ctaLabel && msg.ctaTo && (
                    <ChatCta ctaLabel={msg.ctaLabel} ctaTo={msg.ctaTo} />
                  )}
                </div>
              </div>
            ))}
            <div ref={feedEndRef} />
          </div>

          <div className="border-t border-hairline bg-white px-3 pt-2.5 pb-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {quickChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => handleAsk(chip.query)}
                  className="min-h-[36px] rounded-full border border-hairline bg-canvas px-3 py-1.5 text-[11.5px] font-medium text-ink-muted transition-colors hover:border-primary-300 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask about times, uploads, or fees..."
                aria-label="Ask the CAC assistant"
                className="min-h-[44px] flex-1 rounded-full border border-hairline bg-canvas px-4 text-xs text-ink placeholder:text-ink-subtle focus:border-primary-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              />
              <button
                type="submit"
                aria-label="Send question"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-600 text-white transition-colors hover:bg-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <p className="mt-2 text-center text-[11px] text-ink-subtle">
              Didn&apos;t find your answer?{' '}
              <a
                href={WALLX_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
              >
                <MessageCircle className="h-3 w-3" aria-hidden="true" />
                Message us on WhatsApp
              </a>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}