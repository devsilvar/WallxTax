import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Send,
  Plus,
  ChartLine,
  PanelLeft,
  Loader2,
} from 'lucide-react';
import AiHistorySidebar from '@/components/ai/AiHistorySidebar.tsx';
import AiChatMessageList from '@/components/ai/AiChatMessageList.tsx';
import {
  activeKey,
  chatsKey,
  dayBucket,
  deriveTitle,
  MAX_MESSAGES,
  readChats,
  type Chat,
  type Message,
} from '@/components/ai/aiAssistantHelpers.ts';
import { useBusinessStore } from '@/stores/business.store';
import api from '@/lib/axios';
import toast from 'react-hot-toast';
import NoBusinessPrompt from '@/components/NoBusinessPrompt';
import { useSubscriptionWriteGate } from '@/hooks/useSubscriptionWriteGate';

export default function AIAssistant() {
  const biz = useBusinessStore((s) => s.activeBusiness);
  const bizId = biz?.id ?? '';
  const { blockIfNeeded, writesBlocked } = useSubscriptionWriteGate();

  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!bizId) {
      setChats([]);
      setActiveId(null);
      return;
    }
    const loaded = readChats(bizId);
    setChats(loaded);
    const storedActive = localStorage.getItem(activeKey(bizId));
    setActiveId(
      loaded.some((c) => c.id === storedActive)
        ? storedActive
        : (loaded[0]?.id ?? null),
    );
    setInput('');
    setShowScrollBtn(false);
    setHydrated(true);
  }, [bizId]);

  useEffect(() => {
    if (!bizId || !hydrated) return;
    localStorage.setItem(chatsKey(bizId), JSON.stringify(chats));
    if (activeId) localStorage.setItem(activeKey(bizId), activeId);
  }, [chats, activeId, bizId, hydrated]);

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeId) ?? null,
    [chats, activeId],
  );
  const messages = useMemo(() => activeChat?.messages ?? [], [activeChat]);

  const sortedChats = useMemo(
    () => [...chats].sort((a, b) => b.updatedAt - a.updatedAt),
    [chats],
  );

  const groupedChats = useMemo(() => {
    const groups: Array<{ label: string; items: Chat[] }> = [];
    for (const chat of sortedChats) {
      const label = dayBucket(chat.updatedAt);
      const last = groups[groups.length - 1];
      if (last && last.label === label) last.items.push(chat);
      else groups.push({ label, items: [chat] });
    }
    return groups;
  }, [sortedChats]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    bottomRef.current?.scrollIntoView({ behavior, block: 'end' });
  }, []);

  // Follow the thread only while already near the bottom, so reading back
  // through earlier answers isn't yanked away.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 180) {
      scrollToBottom(messages.length === 0 ? 'auto' : 'smooth');
    }
  }, [messages, loading, scrollToBottom]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const onScroll = () =>
      setShowScrollBtn(el.scrollHeight - el.scrollTop - el.clientHeight > 400);
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    const next = Math.min(ta.scrollHeight, 160);
    ta.style.height = `${next}px`;
    setExpanded(next > 48);
  }, [input]);

  const patchChat = useCallback((chatId: string, fn: (chat: Chat) => Chat) => {
    setChats((prev) => prev.map((c) => (c.id === chatId ? fn(c) : c)));
  }, []);

  const sendMessage = async (text: string, base?: Message[]) => {
    if (blockIfNeeded()) return;
    if (!text.trim() || !bizId || loading) return;

    const query = text.trim();
    const now = Date.now();
    const history = base ?? messages;

    let chatId = activeId;
    if (!chatId) {
      chatId = crypto.randomUUID();
      setChats((prev) => [
        ...prev,
        {
          id: chatId as string,
          title: query.slice(0, 46),
          createdAt: now,
          updatedAt: now,
          messages: [],
        },
      ]);
      setActiveId(chatId);
    }

    const userMessage: Message = {
      id: `${now}-u`,
      role: 'user',
      content: query,
      timestamp: now,
    };
    patchChat(chatId, (c) => ({
      ...c,
      title: c.messages.length ? c.title : deriveTitle([userMessage]),
      updatedAt: now,
      messages: [...c.messages, userMessage],
    }));

    setInput('');
    setLoading(true);

    try {
      const response = await api.post(`/businesses/${bizId}/ai/chat`, {
        message: query,
        history: history
          .slice(-6)
          .map((m) => ({ role: m.role, content: m.content })),
      });

      const reply =
        response.data.data?.reply ||
        response.data.reply ||
        'I read your records but could not produce an answer. Please rephrase and try again.';

      const replyMessage: Message = {
        id: `${Date.now()}-a`,
        role: 'assistant',
        content: reply,
        timestamp: Date.now(),
      };
      patchChat(chatId, (c) => ({
        ...c,
        updatedAt: Date.now(),
        messages: [...c.messages, replyMessage].slice(-MAX_MESSAGES),
      }));
    } catch (err: any) {
      const status = err.response?.status;
      const code = err.response?.data?.error?.code;
      let msg =
        err.response?.data?.error?.message ||
        'Something went wrong reaching the analysis service.';
      let toastMsg = 'Could not reach the assistant';

      if (status === 503 && code === 'AI_DISABLED') {
        msg = 'The assistant is temporarily unavailable.';
        toastMsg = 'The assistant is temporarily unavailable.';
      } else if (status === 403 && code === 'AI_QUERY_LIMIT_REACHED') {
        msg =
          err.response?.data?.error?.message ||
          "You've reached your monthly AI query limit. Upgrade your plan for more queries.";
        toastMsg = 'Monthly AI query limit reached';
      } else if (status === 403 && (code === 'PERMISSION_DENIED' || code === 'FORBIDDEN')) {
        msg = 'Ask an owner for AI access.';
        toastMsg = 'Ask an owner for AI access.';
      }

      const errorMessage: Message = {
        id: `${Date.now()}-a`,
        role: 'assistant',
        content: msg,
        timestamp: Date.now(),
        error: true,
      };
      patchChat(chatId, (c) => ({
        ...c,
        messages: [...c.messages, errorMessage].slice(-MAX_MESSAGES),
      }));
      toast.error(toastMsg);
    } finally {
      setLoading(false);
    }
  };

  const regenerate = () => {
    if (!activeChat) return;
    const lastUser = [...activeChat.messages]
      .reverse()
      .find((m) => m.role === 'user');
    if (!lastUser) return;
    const history = activeChat.messages.slice(
      0,
      activeChat.messages.lastIndexOf(lastUser),
    );
    patchChat(activeChat.id, (c) => ({ ...c, messages: history }));
    sendMessage(lastUser.content, history);
  };

  const copyMessage = async (msg: Message) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((c) => (c === msg.id ? null : c)), 1800);
    } catch {
      toast.error('Clipboard unavailable');
    }
  };

  const startNewChat = () => {
    setActiveId(null);
    setInput('');
    setShowScrollBtn(false);
    setDrawerOpen(false);
    textareaRef.current?.focus();
  };

  const deleteChat = (id: string) => {
    setChats((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (id === activeId) setActiveId(next[0]?.id ?? null);
      return next;
    });
    toast.success('Chat deleted');
  };

  const selectChat = (id: string) => {
    setActiveId(id);
    setShowScrollBtn(false);
    setDrawerOpen(false);
  };

  if (!biz) return <NoBusinessPrompt />;

  const lastAssistantId = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant')?.id;

  return (
    <div className='flex h-ai-chat-shell min-h-[240px] lg:min-h-[380px] overflow-hidden rounded-xl border border-gray-200/80 bg-gray-50/70'>
      {drawerOpen && (
        <div
          className='fixed inset-0 z-30 bg-gray-900/20 lg:hidden'
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <AiHistorySidebar
        drawerOpen={drawerOpen}
        hasSortedChats={sortedChats.length > 0}
        groupedChats={groupedChats}
        activeId={activeId}
        onStartNewChat={startNewChat}
        onSelectChat={selectChat}
        onDeleteChat={deleteChat}
      />
      {/* ── Conversation ────────────────────────────────────────── */}
      <div className='flex min-h-0 min-w-0 flex-1 flex-col'>
        <header className='shrink-0 border-b border-gray-200 bg-white/80 backdrop-blur-sm'>
          <div className='flex h-14 items-center justify-between gap-2 px-3 sm:px-5'>
            <div className='flex min-w-0 items-center gap-2 sm:gap-2.5'>
              <button
                type='button'
                onClick={() => setDrawerOpen((d) => !d)}
                aria-label='Toggle chat history'
                className='-ml-1.5 flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 lg:hidden'
              >
                <PanelLeft className='h-5 w-5' />
              </button>
              <div className='flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-white'>
                <ChartLine className='h-4 w-4' />
              </div>
              <div className='min-w-0'>
                <h1 className='truncate text-sm font-semibold leading-tight tracking-tight text-gray-900'>
                  Financial Assistant
                </h1>
                <p className='truncate text-[11px] leading-tight text-gray-500'>
                  {biz.businessName}
                </p>
              </div>
            </div>
            <button
              type='button'
              onClick={startNewChat}
              className='inline-flex min-h-[40px] sm:min-h-0 shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900'
            >
              <Plus className='h-3.5 w-3.5' />
              <span className='hidden sm:inline'>New chat</span>
            </button>
          </div>
        </header>

        <AiChatMessageList
          messages={messages}
          loading={loading}
          copiedId={copiedId}
          lastAssistantId={lastAssistantId}
          showScrollBtn={showScrollBtn}
          scrollerRef={scrollerRef}
          bottomRef={bottomRef}
          onSendMessage={sendMessage}
          onCopyMessage={copyMessage}
          onRegenerate={regenerate}
          onScrollToBottom={() => scrollToBottom()}
        />
        {/* ── Composer ───────────────────────────────────────────── */}
        <div className='shrink-0 border-t border-gray-200 bg-white/80 backdrop-blur-sm'>
          <div className='mx-auto max-w-3xl px-3 py-2.5 sm:px-6 sm:py-3.5'>
            <div
              className={`flex items-end gap-2 border border-gray-200 bg-white p-1.5 sm:p-2 transition-all duration-150 focus-within:border-gray-400 ${
                expanded ? 'rounded-3xl' : 'rounded-full'
              }`}
            >
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(input);
                  }
                }}
                rows={1}
                disabled={loading || writesBlocked}
                placeholder={writesBlocked ? 'Subscription expired — renew to ask AI questions' : 'Ask about sales, expenses, margins, debtors or tax…'}
                className='max-h-40 min-h-[2.25rem] flex-1 resize-none bg-transparent px-3 py-1.5 text-[0.9375rem] leading-relaxed text-gray-900 placeholder:text-gray-400 focus:outline-hidden disabled:opacity-60'
              />
              <button
                type='button'
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || loading || writesBlocked}
                aria-label='Send message'
                className='flex h-11 w-11 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-gray-900 text-white transition-all hover:bg-gray-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400'
              >
                {loading ? (
                  <Loader2 className='h-4 w-4 animate-spin' />
                ) : (
                  <Send className='h-3.5 w-3.5' />
                )}
              </button>
            </div>
            <p className='mt-2 text-center text-[11px] text-gray-400'>
              Enter to send · Shift + Enter for a new line · Verify figures with
              your tax consultant
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
