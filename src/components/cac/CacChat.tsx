import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  HelpCircle,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import { useCacStore } from '@/stores/cac.store.ts';
import {
  getCacFaqTopics,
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

export default function CacChat() {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [showTopics, setShowTopics] = useState(false);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const nextMsgSeqRef = useRef(0);

  const config = useCacStore((s) => s.config);
  const activeApplication = useCacStore((s) => s.activeApplication);
  const applications = useCacStore((s) => s.applications);

  const feeAmount = config?.feeAmount ?? 35000;
  const targetApp = activeApplication ?? applications[0] ?? null;
  const faqTopics = getCacFaqTopics(feeAmount);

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
    setShowTopics(false);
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

  return (
    <div className="print:hidden">
      <div className="relative overflow-hidden rounded-2xl bg-ink px-5 py-5 sm:px-6">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-primary-600/25 blur-2xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <div className="min-w-0">
            <p className="flex items-center gap-2 font-heading text-[14px] font-semibold text-white">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Stuck or unsure? A real specialist has your back.
            </p>
            <p className="mt-1.5 max-w-[46ch] text-[12.5px] leading-relaxed text-gray-300">
              Get instant answers from the CAC guide, or message the WallXERP
              team — a human replies, usually within one working day.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/messages"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-xs font-medium text-white transition-colors hover:border-white/50 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
            >
              <span>Message our team</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              ref={triggerRef}
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              aria-expanded={open}
              aria-controls="cac-support-dialog"
              data-testid="cac-chat-trigger"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary-600 px-4 py-2 text-xs font-medium text-white shadow-sm transition-colors hover:bg-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>CAC Help</span>
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/25 p-0 sm:items-end sm:justify-end sm:bg-transparent sm:p-6">
          <div
            id="cac-support-dialog"
            role="dialog"
            aria-modal="false"
            aria-labelledby="cac-support-title"
            data-testid="cac-chat-drawer"
            className="flex max-h-[82dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-hairline-strong bg-white shadow-xl sm:w-[390px] sm:rounded-xl"
          >
            <div className="flex items-center justify-between border-b border-hairline bg-ink px-4 py-3 text-white">
              <div className="flex min-w-0 items-center gap-2.5">
                <HelpCircle className="h-4 w-4 shrink-0 text-primary-300" aria-hidden="true" />
                <div className="min-w-0">
                  <p id="cac-support-title" className="truncate font-heading text-[13px] font-semibold text-white">
                    CAC Filing Guide
                  </p>
                  <p className="truncate text-[11px] text-gray-300">
                    {targetApp ? targetApp.proposedName : 'Quick answers & specialist support'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowTopics((v) => !v)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-gray-200 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Topics</span>
                </button>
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
            </div>

            <div
              className="flex-1 space-y-3 overflow-y-auto bg-canvas p-4"
              role="log"
              aria-live="polite"
            >
              {showTopics ? (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-ink-muted">
                    Common questions
                  </p>
                  {faqTopics.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() =>
                        pushReply(topic.title, {
                          title: topic.title,
                          body: topic.answer,
                        })
                      }
                      className="min-h-[44px] w-full rounded-lg border border-hairline bg-white p-3 text-left transition-colors hover:border-primary-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      <p className="text-xs font-semibold text-ink">{topic.title}</p>
                      <p className="mt-1 line-clamp-2 text-[11.5px] text-ink-subtle">{topic.answer}</p>
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  <div className="rounded-xl border border-hairline bg-white p-3.5">
                    <p className="text-xs font-semibold text-ink">{openingReply.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">{openingReply.body}</p>
                    {openingReply.ctaLabel && openingReply.ctaTo && (
                      <Link
                        to={openingReply.ctaTo}
                        onClick={() => setOpen(false)}
                        className="mt-2 inline-flex min-h-[44px] items-center gap-1 text-xs font-medium text-primary-700 hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                      >
                        <span>{openingReply.ctaLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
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
                          <Link
                            to={msg.ctaTo}
                            onClick={() => setOpen(false)}
                            className="mt-2 inline-flex min-h-[44px] items-center gap-1 font-medium text-primary-700 hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                          >
                            <span>{msg.ctaLabel}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                  <div ref={feedEndRef} />
                </>
              )}
            </div>

            <div className="border-t border-hairline bg-white px-3 pt-2.5 pb-safe">
              <div className="mb-2 flex flex-wrap gap-1.5">
                {[
                  { label: 'Where is my filing?', query: 'Where is my application?' },
                  { label: 'How long does it take?', query: 'How long does review take?' },
                  { label: '3 uploads needed', query: 'What documents do I need?' },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => handleAsk(chip.query)}
                    className="min-h-[44px] rounded-md border border-hairline bg-canvas px-3 py-1.5 text-[11.5px] font-medium text-ink-muted transition-colors hover:border-hairline-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="flex items-center gap-2 pb-3">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Ask about times, uploads, or fees..."
                  aria-label="Ask a question about CAC registration"
                  className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 text-sm text-ink placeholder:text-gray-500 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
                <button
                  type="submit"
                  disabled={!inputValue.trim()}
                  aria-label="Send question"
                  className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-lg bg-primary-600 text-white transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
