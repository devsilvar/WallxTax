import { ChevronLeft, ChevronRight, Inbox, Search, X } from 'lucide-react';
import Button from '@/components/ui/Button.tsx';
import { Skeleton } from '@/components/ui/Skeleton.tsx';
import {
  formatShortDate,
  getMessageCategory,
  type FilterTab,
} from '@/components/messages/messageFormatting.tsx';
import type { Pagination, UserMessage } from '@/types/index.ts';

interface MessagesListPaneProps {
  messages: UserMessage[];
  pagination: Pagination | null;
  unreadCount: number;
  loading: boolean;
  activeTab: FilterTab;
  onTabChange: (tab: FilterTab) => void;
  search: string;
  debouncedSearch: string;
  onSearchChange: (val: string) => void;
  selectedMessageId?: string;
  mobileDetailOpen: boolean;
  onSelectMessage: (message: UserMessage) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
}

export default function MessagesListPane({
  messages,
  pagination,
  unreadCount,
  loading,
  activeTab,
  onTabChange,
  search,
  debouncedSearch,
  onSearchChange,
  selectedMessageId,
  mobileDetailOpen,
  onSelectMessage,
  onPrevPage,
  onNextPage,
}: MessagesListPaneProps) {
  return (
    <div
      className={`w-full lg:w-[360px] xl:w-[390px] flex-shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-gray-200/80 bg-gray-50/40 ${
        mobileDetailOpen ? 'hidden lg:flex' : 'flex'
      }`}
    >
      {/* Controls Bar: Tabs + Search */}
      <div className="p-3.5 sm:p-4 border-b border-gray-200/80 space-y-3 bg-white">
        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search messages..."
            aria-label="Search messages"
            className="w-full rounded-lg border border-gray-200 bg-gray-50/60 pl-9 pr-8 py-1.5 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/15 transition-all"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Segmented Filter Pills */}
        <div className="flex items-center gap-1.5 bg-gray-100/80 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => onTabChange('all')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'all'
                ? 'bg-white text-gray-900 shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <span>All Messages</span>
            {pagination?.total !== undefined && pagination.total > 0 && (
              <span className="text-[10px] text-gray-400 font-mono">
                ({pagination.total})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onTabChange('unread')}
            aria-label={`Unread ${unreadCount > 0 ? `(${unreadCount})` : ''}`}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'unread'
                ? 'bg-white text-gray-900 shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <span>Unread</span>
            {unreadCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                  activeTab === 'unread'
                    ? 'bg-primary-100 text-primary-800'
                    : 'bg-primary-50 text-primary-700 border border-primary-200/60'
                }`}
              >
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Scrollable Message List: Tag, Date, Title only */}
      <div className="flex-1 overflow-y-auto divide-y divide-gray-100/80 scrollbar-thin">
        {loading && messages.length === 0 ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="p-3 bg-white rounded-xl border border-gray-100 space-y-2">
                <div className="flex items-center justify-between">
                  <Skeleton width={60} height={14} rounded="full" />
                  <Skeleton width={40} height={12} />
                </div>
                <Skeleton width="90%" height={16} />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100/80 text-gray-400 mb-3.5">
              <Inbox className="h-6 w-6 stroke-[1.75]" />
            </div>
            <h3 className="text-sm font-semibold text-gray-900">
              {activeTab === 'unread' ? 'No unread messages' : 'Inbox is empty'}
            </h3>
            <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto leading-relaxed">
              {debouncedSearch
                ? 'No messages matched your search query. Try searching with different terms.'
                : activeTab === 'unread'
                ? 'You are all caught up! When new notices arrive, they will appear here.'
                : 'System notices and compliance announcements will be delivered to this inbox.'}
            </p>
            {debouncedSearch && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onSearchChange('')}
                className="mt-4 text-xs"
              >
                Clear search filter
              </Button>
            )}
          </div>
        ) : (
          <div>
            {messages.map((m) => {
              const isSelected = selectedMessageId === m.id;
              const cat = getMessageCategory(m.title, m.body);

              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMessage(m)}
                  className={`w-full text-left px-4 py-3.5 transition-all relative border-l-3 cursor-pointer ${
                    isSelected
                      ? 'bg-white border-primary-600 shadow-xs'
                      : !m.isRead
                      ? 'bg-primary-50/25 hover:bg-white border-primary-400/80'
                      : 'bg-transparent hover:bg-white/80 border-transparent'
                  }`}
                >
                  {/* Top Row: Tag (e.g. Update) & Date (e.g. Sun) */}
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${cat.badgeClass}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${cat.dotClass}`} />
                      {cat.label}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-gray-400 font-medium whitespace-nowrap">
                        {formatShortDate(m.createdAt)}
                      </span>
                      {!m.isRead && (
                        <span
                          className="h-2 w-2 rounded-full bg-primary-600 ring-2 ring-primary-100"
                          title="Unread message"
                        />
                      )}
                    </div>
                  </div>

                  {/* Main Title Only (Description snippet omitted per instructions) */}
                  <h3
                    className={`text-xs sm:text-sm line-clamp-2 leading-snug ${
                      !m.isRead ? 'font-bold text-gray-950' : 'font-medium text-gray-800'
                    }`}
                  >
                    {m.title}
                  </h3>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* List Footer: Compact Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="p-3 border-t border-gray-200/80 bg-white flex items-center justify-between text-xs text-gray-500">
          <span className="text-[11px] font-medium text-gray-600">
            Page {pagination.page} of {pagination.totalPages}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!pagination.hasPrev}
              onClick={onPrevPage}
              className="p-1 rounded-md hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-gray-600 cursor-pointer"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={!pagination.hasNext}
              onClick={onNextPage}
              className="p-1 rounded-md hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors text-gray-600 cursor-pointer"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
