import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, HelpCircle, MessageSquare, Send, X } from 'lucide-react';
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
    <div className="fixed bottom-20 right-4 z-40 lg:bottom-6 lg:right-6">
      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="CAC Desk Assistant"
          data-testid="cac-chat-drawer"
          className="mb-3 flex max-h-[70vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-[#dfe3ea] bg-white shadow-xl sm:w-[376px]"
        >
          <div className="flex items-center justify-between border-b border-[#e6e8ec] bg-[#0f1115] px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <HelpCircle className="h-4 w-4 shrink-0 text-primary-400" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate font-heading text-[13px] font-semibold text-white">
                  CAC Filing Desk
                </p>
                <p className="truncate text-[11px] text-gray-300">
                  {targetApp ? targetApp.proposedName : 'Business Name Guidance'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowTopics((v) => !v)}
                className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[11.5px] font-medium text-gray-200 hover:bg-white/10"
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
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[#fafafa] p-4">
            {showTopics ? (
              <div className="space-y-2">
                <p className="text-[11.5px] font-medium text-gray-500">
                  Registration Topics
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
                    className="w-full rounded-lg border border-[#e6e8ec] bg-white p-3 text-left transition-colors hover:border-primary-300"
                  >
                    <p className="text-xs font-semibold text-[#0f1115]">{topic.title}</p>
                    <p className="mt-1 line-clamp-2 text-[11.5px] text-gray-500">{topic.answer}</p>
                  </button>
                ))}
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-[#e6e8ec] bg-white p-3.5">
                  <p className="text-xs font-semibold text-[#0f1115]">{openingReply.title}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-gray-600">{openingReply.body}</p>
                  {openingReply.ctaLabel && openingReply.ctaTo && (
                    <Link
                      to={openingReply.ctaTo}
                      onClick={() => setOpen(false)}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary-700 hover:text-primary-800"
                    >
                      <span>{openingReply.ctaLabel}</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  )}
                </div>

                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-[12px] leading-relaxed ${
                        msg.sender === 'user'
                          ? 'bg-primary-600 text-white'
                          : 'border border-[#e6e8ec] bg-white text-gray-700'
                      }`}
                    >
                      {msg.title && (
                        <p className="mb-1 font-semibold text-[#0f1115]">{msg.title}</p>
                      )}
                      <p>{msg.text}</p>
                      {msg.ctaLabel && msg.ctaTo && (
                        <Link
                          to={msg.ctaTo}
                          onClick={() => setOpen(false)}
                          className="mt-2 inline-flex items-center gap-1 font-medium text-primary-700 hover:text-primary-800"
                        >
                          <span>{msg.ctaLabel}</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={feedEndRef} />
              </>
            )}
          </div>

          <div className="border-t border-[#e6e8ec] bg-white px-3 pt-2.5 pb-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {[
                { label: 'Where is my application?', query: 'Where is my application?' },
                { label: 'Documents needed', query: 'What documents do I need?' },
                { label: 'Prohibited words', query: 'What words are prohibited?' },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => handleAsk(chip.query)}
                  className="rounded-md border border-[#e6e8ec] bg-[#fafafa] px-2.5 py-1 text-[11px] font-medium text-gray-600 transition-colors hover:border-gray-300 hover:text-[#0f1115]"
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
                placeholder="Ask about fees, uploads, or status..."
                aria-label="Ask the CAC Filing Desk"
                className="min-h-[38px] flex-1 rounded-lg border border-gray-300 bg-white px-3 text-xs text-[#0f1115] placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              />
              <button
                type="submit"
                disabled={!inputValue.trim()}
                aria-label="Send question"
                className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg bg-primary-600 text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        data-testid="cac-chat-trigger"
        className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#e6e8ec] bg-white px-4 py-2 text-xs font-medium text-[#0f1115] shadow-md transition-colors hover:border-gray-300 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        <MessageSquare className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
        <span>CAC Help</span>
      </button>
    </div>
  );
}
