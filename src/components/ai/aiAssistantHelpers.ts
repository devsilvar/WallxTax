import {
  AlertTriangle,
  Lightbulb,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  error?: boolean;
}

export interface Chat {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
}

export interface StarterQuestion {
  intent: 'health' | 'expenses' | 'tax' | 'improve';
  title: string;
  icon: typeof TrendingUp;
  accent: string;
  question: string;
}

export const STARTER_QUESTIONS: StarterQuestion[] = [
  {
    intent: 'health',
    title: 'Business health',
    icon: TrendingUp,
    accent: 'text-emerald-700 bg-emerald-50 ring-emerald-700/10',
    question: 'How is my business performing this month?',
  },
  {
    intent: 'expenses',
    title: 'Expenses & spending',
    icon: AlertTriangle,
    accent: 'text-rose-700 bg-rose-50 ring-rose-700/10',
    question: 'Where am I spending the most money?',
  },
  {
    intent: 'tax',
    title: 'Tax & compliance',
    icon: ShieldCheck,
    accent: 'text-primary-700 bg-primary-50 ring-primary-700/10',
    question: 'What is my tax payable and next NRS deadline?',
  },
  {
    intent: 'improve',
    title: 'Growth & advice',
    icon: Lightbulb,
    accent: 'text-amber-700 bg-amber-50 ring-amber-700/10',
    question: 'What should I improve in my business?',
  },
];

function detectClientIntent(query: string): StarterQuestion['intent'] {
  const q = query.toLowerCase();
  if (/(tax|firs|nrs|deadline|due|remit|payable|owe|vat)/.test(q)) return 'tax';
  if (/(spend|spending|expense|cost|biggest|most money|where am i)/.test(q)) return 'expenses';
  if (/(improve|better|fix|advice|grow|recommend|should i)/.test(q)) return 'improve';
  return 'health';
}

export function getFollowUps(messages: Message[]): string[] {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
  const currentIntent = detectClientIntent(lastUser);
  return STARTER_QUESTIONS.filter((s) => s.intent !== currentIntent).map((s) => s.question);
}

export const MAX_MESSAGES = 40;
export const chatsKey = (id: string) => `ai_chats_v2_${id}`;
export const activeKey = (id: string) => `ai_active_chat_${id}`;

export function deriveTitle(messages: Message[]) {
  const first = messages.find((m) => m.role === 'user')?.content ?? '';
  const flat = first.replace(/\s+/g, ' ').trim();
  if (!flat) return 'Untitled chat';
  return flat.length > 46 ? `${flat.slice(0, 46)}…` : flat;
}

export function dayBucket(ts: number) {
  const d = new Date(ts);
  const now = new Date();
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const b = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const days = Math.round((b - a) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return 'Previous 7 days';
  return 'Earlier';
}

export function relTime(ts: number) {
  const mins = Math.floor((Date.now() - ts) / 60_000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return new Date(ts).toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
  });
}

export function clockTime(ts: number) {
  return new Date(ts).toLocaleTimeString('en-NG', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function readChats(bizId: string): Chat[] {
  // One-time migration from the pre-v2 keys, which logout() never cleared.
  const migratedKey = chatsKey(bizId);
  if (!localStorage.getItem(migratedKey)) {
    const legacyChats = localStorage.getItem(`ai_chats_${bizId}`);
    const legacyActive = localStorage.getItem(`ai_active_${bizId}`);
    if (legacyChats) localStorage.setItem(migratedKey, legacyChats);
    if (legacyActive) localStorage.setItem(activeKey(bizId), legacyActive);
  }
  localStorage.removeItem(`ai_chats_${bizId}`);
  localStorage.removeItem(`ai_active_${bizId}`);

  const key = chatsKey(bizId);
  const raw = localStorage.getItem(key);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      localStorage.removeItem(key);
    }
  }

  // Migrate the pre-history single-thread key so nobody loses a conversation.
  const legacy = localStorage.getItem(`ai_chat_${bizId}`);
  if (legacy) {
    try {
      const messages = JSON.parse(legacy);
      if (Array.isArray(messages) && messages.length) {
        const chat: Chat = {
          id: crypto.randomUUID(),
          title: deriveTitle(messages),
          createdAt: messages[0].timestamp,
          updatedAt: messages[messages.length - 1].timestamp,
          messages,
        };
        localStorage.setItem(key, JSON.stringify([chat]));
        localStorage.removeItem(`ai_chat_${bizId}`);
        return [chat];
      }
    } catch {
      localStorage.removeItem(`ai_chat_${bizId}`);
    }
  }

  return [];
}
