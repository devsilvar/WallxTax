import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  CheckCheck,
  Check,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useMessageStore } from '@/stores/message.store.ts';
import { useAuthStore } from '@/stores/auth.store.ts';
import { useBusinessStore } from '@/stores/business.store.ts';
import Button from '@/components/ui/Button.tsx';
import MessagesListPane from '@/components/messages/MessagesListPane.tsx';
import MessageDetailPane from '@/components/messages/MessageDetailPane.tsx';
import {
  getMessageCategory,
  type FilterTab,
} from '@/components/messages/messageFormatting.tsx';
import type { UserMessage } from '@/types/index.ts';

export default function Messages() {
  const user = useAuthStore((s) => s.user);
  const biz = useBusinessStore((s) => s.activeBusiness);

  const messages = useMessageStore((s) => s.messages);
  const pagination = useMessageStore((s) => s.pagination);
  const unreadCount = useMessageStore((s) => s.unreadCount);
  const loading = useMessageStore((s) => s.loading);
  const fetch = useMessageStore((s) => s.fetch);
  const fetchUnreadCount = useMessageStore((s) => s.fetchUnreadCount);
  const markRead = useMessageStore((s) => s.markRead);
  const markAllRead = useMessageStore((s) => s.markAllRead);

  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedMessage, setSelectedMessage] = useState<UserMessage | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch messages when tab, page, or search changes
  useEffect(() => {
    fetch({
      page,
      limit: 15,
      unread: activeTab === 'unread' ? true : undefined,
      search: debouncedSearch || undefined,
    });
    fetchUnreadCount();
  }, [activeTab, page, debouncedSearch, fetch, fetchUnreadCount]);

  // Auto-select first message on desktop if none selected
  useEffect(() => {
    if (messages.length > 0 && !selectedMessage) {
      setSelectedMessage(messages[0]);
    }
  }, [messages, selectedMessage]);

  const handleSelectMessage = useCallback(async (message: UserMessage) => {
    setSelectedMessage(message);
    setMobileDetailOpen(true);
    if (!message.isRead) {
      await markRead(message.id);
    }
  }, [markRead]);

  const handleMarkAll = async () => {
    await markAllRead();
    toast.success('All messages marked as read');
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.allSettled([
        fetch({
          page,
          limit: 15,
          unread: activeTab === 'unread' ? true : undefined,
          search: debouncedSearch || undefined,
        }),
        fetchUnreadCount(),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCopyBody = () => {
    if (!selectedMessage) return;
    navigator.clipboard.writeText(`${selectedMessage.title}\n\n${selectedMessage.body}`);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  // Keyboard navigation: j/k or ArrowDown/ArrowUp
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        if (!selectedMessage) {
          if (messages[0]) handleSelectMessage(messages[0]);
          return;
        }
        const currentIndex = messages.findIndex((m) => m.id === selectedMessage.id);
        if (currentIndex < messages.length - 1) {
          handleSelectMessage(messages[currentIndex + 1]);
        }
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        if (!selectedMessage) return;
        const currentIndex = messages.findIndex((m) => m.id === selectedMessage.id);
        if (currentIndex > 0) {
          handleSelectMessage(messages[currentIndex - 1]);
        }
      } else if (e.key === 'Escape') {
        setMobileDetailOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [messages, selectedMessage, handleSelectMessage]);

  const selectedCategory = useMemo(() => {
    if (!selectedMessage) return null;
    return getMessageCategory(selectedMessage.title, selectedMessage.body);
  }, [selectedMessage]);

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* ── Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-gray-200/80 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">
              Messages
            </h1>
            {unreadCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-700 border border-primary-200/80">
                <span className="h-1.5 w-1.5 rounded-full bg-primary-600 animate-pulse" />
                {unreadCount} unread
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200/60">
                <Check className="h-3 w-3 text-emerald-600" />
                All caught up
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Official announcements, FIRS tax compliance advisories, and system notices
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            isLoading={isRefreshing}
            className="text-xs font-medium border-gray-200"
            title="Refresh messages"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkAll}
              className="text-xs font-medium text-gray-700 hover:text-gray-900 border-gray-200 hover:bg-gray-50"
            >
              <CheckCheck className="h-3.5 w-3.5 mr-1.5 text-primary-600" />
              Mark all read
            </Button>
          )}
        </div>
      </div>

      {/* ── Main Studio Container (Master-Detail) ── */}
      <div className="rounded-2xl border border-gray-200/80 bg-white shadow-xs overflow-hidden flex flex-col lg:flex-row h-auto lg:h-[720px] xl:h-[760px]">
        <MessagesListPane
          messages={messages}
          pagination={pagination}
          unreadCount={unreadCount}
          loading={loading}
          activeTab={activeTab}
          onTabChange={(nextTab) => {
            setActiveTab(nextTab);
            setPage(1);
          }}
          search={search}
          debouncedSearch={debouncedSearch}
          onSearchChange={setSearch}
          selectedMessageId={selectedMessage?.id}
          mobileDetailOpen={mobileDetailOpen}
          onSelectMessage={handleSelectMessage}
          onPrevPage={() => setPage((p) => Math.max(1, p - 1))}
          onNextPage={() => setPage((p) => p + 1)}
        />

        <MessageDetailPane
          selectedMessage={selectedMessage}
          selectedCategory={selectedCategory}
          recipientLabel={biz?.businessName || user?.fullName || 'Active Business Account'}
          mobileDetailOpen={mobileDetailOpen}
          onCloseMobileDetail={() => setMobileDetailOpen(false)}
          copied={copied}
          onCopyBody={handleCopyBody}
          onPrint={handlePrint}
        />
      </div>
    </div>
  );
}
