import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import AIAssistant from '../AIAssistant';
import PermissionGate from '@/components/auth/PermissionGate';
import { useBusinessStore } from '@/stores/business.store';
import { useAuthStore } from '@/stores/auth.store';
import api from '@/lib/axios';
import toast from 'react-hot-toast';
import type { Business, User } from '@/types';

vi.mock('@/lib/axios', () => ({
  default: {
    post: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('AIAssistant Page — Storage Migration, 4 Starters, Permissions, and Error Copy', () => {
  const bizId = 'biz-ai-test';

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();

    useAuthStore.setState({
      user: { id: 'user-1', email: 'owner@test.com', role: 'user' } as User,
      isAuthenticated: true,
    });

    useBusinessStore.setState({
      activeBusiness: {
        id: bizId,
        userId: 'user-1',
        businessName: 'Test Store',
        myRole: 'owner',
        myPermissions: { 'ai.use': true },
      } as unknown as Business,
      businesses: [],
      isLoading: false,
    });
  });

  it('migrates legacy ai_chats_ and ai_active_ keys to v2 and removes old keys', () => {
    const legacyChats = [
      {
        id: 'chat-legacy-1',
        title: 'Tax check',
        createdAt: 1000,
        updatedAt: 2000,
        messages: [{ id: 'm1', role: 'user', content: 'What is my tax?', timestamp: 1000 }],
      },
    ];
    localStorage.setItem(`ai_chats_${bizId}`, JSON.stringify(legacyChats));
    localStorage.setItem(`ai_active_${bizId}`, 'chat-legacy-1');

    render(<AIAssistant />);

    expect(localStorage.getItem(`ai_chats_${bizId}`)).toBeNull();
    expect(localStorage.getItem(`ai_active_${bizId}`)).toBeNull();
    expect(localStorage.getItem(`ai_chats_v2_${bizId}`)).toContain('chat-legacy-1');
    expect(localStorage.getItem(`ai_active_chat_${bizId}`)).toBe('chat-legacy-1');
    expect(screen.getByText('What is my tax?')).toBeInTheDocument();
  });

  it('renders exactly 4 starter questions and writes new chats to ai_chats_v2_ keys', async () => {
    const user = userEvent.setup();
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        success: true,
        data: { reply: 'Sales revenue is ₦100,000 this month.' },
      },
    });

    const { unmount } = render(
      <MemoryRouter>
        <AIAssistant />
      </MemoryRouter>
    );

    const starters = [
      'How is my business performing this month?',
      'Where am I spending the most money?',
      'What is my tax payable and next NRS deadline?',
      'What should I improve in my business?',
    ];

    for (const q of starters) {
      expect(screen.getByRole('button', { name: new RegExp(q, 'i') })).toBeInTheDocument();
    }

    // Old off-set suggestions must not exist
    expect(screen.queryByText(/What is going wrong about my business/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/How much revenue is tied up in unpaid invoices/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /How is my business performing this month/i }));

    await waitFor(() => {
      expect(screen.getByText('Sales revenue is ₦100,000 this month.')).toBeInTheDocument();
    });

    expect(localStorage.getItem(`ai_chats_${bizId}`)).toBeNull();
    expect(localStorage.getItem(`ai_chats_v2_${bizId}`)).toContain('Sales revenue is ₦100,000');
    expect(localStorage.getItem(`ai_active_chat_${bizId}`)).toBeTruthy();

    // Logout clears both v2 keys completely
    unmount();
    await act(async () => {
      await useAuthStore.getState().logout();
    });
    expect(localStorage.getItem(`ai_chats_v2_${bizId}`)).toBeNull();
    expect(localStorage.getItem(`ai_active_chat_${bizId}`)).toBeNull();
  });

  it('renders distinct error copy for 503 AI_DISABLED, 403 AI_QUERY_LIMIT_REACHED, and 403 PERMISSION_DENIED', async () => {
    const user = userEvent.setup();
    vi.mocked(api.post)
      .mockRejectedValueOnce({
        response: {
          status: 503,
          data: { error: { code: 'AI_DISABLED', message: 'Disabled' } },
        },
      })
      .mockRejectedValueOnce({
        response: {
          status: 403,
          data: { error: { code: 'AI_QUERY_LIMIT_REACHED', message: 'Monthly limit reached (30).' } },
        },
      })
      .mockRejectedValueOnce({
        response: {
          status: 403,
          data: { error: { code: 'PERMISSION_DENIED', message: 'Denied' } },
        },
      });

    render(<AIAssistant />);

    const input = screen.getByPlaceholderText(/Ask about sales/i);
    await user.type(input, 'First check{enter}');
    await waitFor(() => {
      expect(screen.getByText('The assistant is temporarily unavailable.')).toBeInTheDocument();
    });
    expect(toast.error).toHaveBeenCalledWith('The assistant is temporarily unavailable.');

    await user.type(input, 'Second check{enter}');
    await waitFor(() => {
      expect(screen.getByText('Monthly limit reached (30).')).toBeInTheDocument();
    });

    await user.type(input, 'Third check{enter}');
    await waitFor(() => {
      expect(screen.getByText('Ask an owner for AI access.')).toBeInTheDocument();
    });
  });

  it('blocks viewer role via PermissionGate fallback instead of mounting AIAssistant', () => {
    useBusinessStore.setState({
      activeBusiness: {
        id: bizId,
        userId: 'other-owner',
        businessName: 'Test Store',
        myRole: 'viewer',
        myPermissions: { 'ai.use': false },
      } as unknown as Business,
    });

    render(
      <PermissionGate
        requires='ai.use'
        fallback={
          <div>
            Your role does not include access to the AI assistant.
            Ask a business owner or manager to grant it.
          </div>
        }
      >
        <AIAssistant />
      </PermissionGate>
    );

    expect(
      screen.getByText(/Your role does not include access to the AI assistant/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/What would you like to know/i)).not.toBeInTheDocument();
  });
});
