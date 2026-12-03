import type { RefObject } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ChartLine,
  Check,
  Copy,
  RotateCcw,
  Send,
} from 'lucide-react';
import {
  clockTime,
  getFollowUps,
  STARTER_QUESTIONS,
  type Message,
} from '@/components/ai/aiAssistantHelpers.ts';
import {
  FormattedMessage,
  TypingDots,
} from '@/components/ai/AiMessageFormatters.tsx';

interface AiChatMessageListProps {
  messages: Message[];
  loading: boolean;
  copiedId: string | null;
  lastAssistantId?: string;
  showScrollBtn: boolean;
  scrollerRef: RefObject<HTMLDivElement | null>;
  bottomRef: RefObject<HTMLDivElement | null>;
  onSendMessage: (question: string) => void;
  onCopyMessage: (msg: Message) => void;
  onRegenerate: () => void;
  onScrollToBottom: () => void;
}

export default function AiChatMessageList({
  messages,
  loading,
  copiedId,
  lastAssistantId,
  showScrollBtn,
  scrollerRef,
  bottomRef,
  onSendMessage,
  onCopyMessage,
  onRegenerate,
  onScrollToBottom,
}: AiChatMessageListProps) {
  return (
    <div className='relative min-h-0 flex-1 overflow-hidden'>
      <div ref={scrollerRef} className='h-full overflow-y-auto'>
        <div className='mx-auto max-w-3xl px-4 py-4 sm:px-6 sm:py-8'>
          {messages.length === 0 ? (
            <div className='flex min-h-full flex-col justify-center py-2 lg:min-h-[60vh]'>
              <div className='mb-8 text-center'>
                <div className='mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gray-900 text-white'>
                  <ChartLine className='h-5 w-5' />
                </div>
                <h2 className='text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl'>
                  What would you like to know?
                </h2>
                <p className='mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-500'>
                  Ask about sales, expenses, margins, debtors or your NRS
                  obligations — answers come straight from your live
                  records.
                </p>
              </div>

              <div className='grid gap-2.5 sm:grid-cols-2'>
                {STARTER_QUESTIONS.map((starter) => {
                  const Icon = starter.icon;
                  return (
                    <button
                      key={starter.intent}
                      onClick={() => onSendMessage(starter.question)}
                      className='group flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-4 text-left transition-colors hover:border-gray-300 hover:bg-gray-50/50'
                    >
                      <div className='mb-2.5 flex items-center gap-2'>
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-md ring-1 ring-inset ${starter.accent}`}
                        >
                          <Icon className='h-3.5 w-3.5' />
                        </span>
                        <span className='text-xs font-semibold text-gray-800'>
                          {starter.title}
                        </span>
                      </div>
                      <div className='flex items-center gap-2 text-[0.875rem] font-medium leading-snug text-gray-700 group-hover:text-gray-900'>
                        <span className='flex-1'>{starter.question}</span>
                        <Send className='h-3.5 w-3.5 shrink-0 text-gray-300 transition-colors group-hover:text-gray-600' />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className='space-y-7'>
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`group flex gap-3 ${isUser ? 'justify-end' : ''}`}
                  >
                    {!isUser && (
                      <div className='mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-white'>
                        <ChartLine className='h-3.5 w-3.5' />
                      </div>
                    )}

                    <div
                      className={
                        isUser ? 'max-w-[85%] min-w-0' : 'min-w-0 flex-1'
                      }
                    >
                      {isUser ? (
                        <>
                          <div className='rounded-[26px] rounded-br-lg bg-gray-900 px-4 py-2.5 text-white'>
                            <p className='text-[0.9375rem] leading-relaxed whitespace-pre-wrap'>
                              {msg.content}
                            </p>
                          </div>
                          <p className='mt-1 pr-1 text-right text-[10px] text-gray-400'>
                            {clockTime(msg.timestamp)}
                          </p>
                        </>
                      ) : (
                        <>
                          {msg.error ? (
                            <div className='flex items-start gap-2.5 rounded-[26px] rounded-tl-lg border border-rose-200 bg-rose-50 px-4 py-3'>
                              <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-rose-600' />
                              <div>
                                <p className='text-sm font-medium text-rose-900'>
                                  Something went wrong
                                </p>
                                <p className='mt-0.5 text-[0.8125rem] leading-relaxed text-rose-700'>
                                  {msg.content}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className='rounded-[26px] rounded-tl-lg border border-gray-200 bg-white px-5 py-4 shadow-sm'>
                              <FormattedMessage content={msg.content} />
                            </div>
                          )}

                          <div className='mt-1.5 flex items-center gap-1 pl-1'>
                            <button
                              onClick={() => onCopyMessage(msg)}
                              className='inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700'
                            >
                              {copiedId === msg.id ? (
                                <Check className='h-3 w-3 text-emerald-600' />
                              ) : (
                                <Copy className='h-3 w-3' />
                              )}
                              {copiedId === msg.id ? 'Copied' : 'Copy'}
                            </button>
                            {!msg.error && msg.id === lastAssistantId && (
                              <button
                                onClick={onRegenerate}
                                disabled={loading}
                                className='inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:opacity-40'
                              >
                                <RotateCcw className='h-3 w-3' />
                                Retry
                              </button>
                            )}
                            <span className='ml-auto pr-1 text-[10px] text-gray-300'>
                              {clockTime(msg.timestamp)}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className='flex gap-3'>
                  <div className='mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-white'>
                    <ChartLine className='h-3.5 w-3.5' />
                  </div>
                  <div className='rounded-[26px] rounded-tl-lg border border-gray-200 bg-white px-5 py-4 shadow-sm'>
                    <TypingDots />
                  </div>
                </div>
              )}

              {!loading && messages.length > 1 && (
                <div className='flex flex-wrap items-center gap-2 pt-1'>
                  <span className='text-[11px] font-medium text-gray-400'>
                    Ask next
                  </span>
                  {getFollowUps(messages).map((f) => (
                    <button
                      key={f}
                      onClick={() => onSendMessage(f)}
                      className='rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-600 transition-colors hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900'
                    >
                      {f}
                    </button>
                  ))}
                </div>
              )}

              <div ref={bottomRef} className='h-px' />
            </div>
          )}
        </div>
      </div>

      {showScrollBtn && messages.length > 0 && (
        <button
          onClick={onScrollToBottom}
          aria-label='Scroll to latest message'
          className='absolute bottom-4 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 shadow-md transition-colors hover:text-gray-900'
        >
          <ArrowDown className='h-4 w-4' />
        </button>
      )}
    </div>
  );
}
