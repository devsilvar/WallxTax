import { MessageSquare, Plus, Trash2 } from 'lucide-react';
import { relTime, type Chat } from '@/components/ai/aiAssistantHelpers.ts';

interface AiHistorySidebarProps {
  drawerOpen: boolean;
  hasSortedChats: boolean;
  groupedChats: Array<{ label: string; items: Chat[] }>;
  activeId: string | null;
  onStartNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
}

export default function AiHistorySidebar({
  drawerOpen,
  hasSortedChats,
  groupedChats,
  activeId,
  onStartNewChat,
  onSelectChat,
  onDeleteChat,
}: AiHistorySidebarProps) {
  return (
    /* ── Chat history ─────────────────────────────────────────── */
    <aside
      className={`fixed top-app-drawer bottom-[calc(3.5rem_+_env(safe-area-inset-bottom,0px))] left-0 z-50 flex w-72 flex-col border-r border-gray-200 bg-white transition-transform duration-200 lg:relative lg:top-0 lg:bottom-auto lg:z-auto lg:w-60 lg:shrink-0 lg:translate-x-0 ${
        drawerOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full'
      }`}
    >
      <div className='flex h-14 shrink-0 items-center justify-between px-3'>
        <h2 className='text-sm font-semibold tracking-tight text-gray-900'>
          Chats
        </h2>
        <button
          onClick={onStartNewChat}
          className='inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-gray-700'
        >
          <Plus className='h-3.5 w-3.5' />
          New
        </button>
      </div>

      <div className='min-h-0 flex-1 overflow-y-auto px-2 pb-3'>
        {!hasSortedChats ? (
          <p className='px-2 py-8 text-center text-xs leading-relaxed text-gray-400'>
            Your past conversations will appear here.
          </p>
        ) : (
          groupedChats.map((group) => (
            <div key={group.label} className='mb-3'>
              <p className='px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400'>
                {group.label}
              </p>
              <ul className='space-y-0.5'>
                {group.items.map((chat) => {
                  const active = chat.id === activeId;
                  return (
                    <li key={chat.id} className='group/chat relative'>
                      <button
                        onClick={() => onSelectChat(chat.id)}
                        className={`flex w-full items-center gap-2 rounded-lg py-2 pl-2.5 pr-9 text-left transition-colors ${
                          active
                            ? 'bg-gray-100 text-gray-900'
                            : 'text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        <MessageSquare
                          className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-gray-900' : 'text-gray-300'}`}
                        />
                        <span className='min-w-0 flex-1'>
                          <span className='block truncate text-[0.8125rem] font-medium leading-tight'>
                            {chat.title}
                          </span>
                          <span className='mt-0.5 block text-[10px] leading-tight text-gray-400'>
                            {chat.messages.length}{' '}
                            {chat.messages.length === 1
                              ? 'message'
                              : 'messages'}{' '}
                            · {relTime(chat.updatedAt)}
                          </span>
                        </span>
                      </button>
                      <button
                        type='button'
                        onClick={() => onDeleteChat(chat.id)}
                        aria-label={`Delete chat: ${chat.title}`}
                        className='absolute right-1 top-1/2 flex h-9 w-9 sm:h-7 sm:w-7 -translate-y-1/2 items-center justify-center rounded-md text-gray-400 opacity-100 sm:text-gray-300 sm:opacity-0 transition-all hover:bg-rose-50 hover:text-rose-600 focus-visible:opacity-100 group-hover/chat:opacity-100'
                      >
                        <Trash2 className='h-3.5 w-3.5' />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
