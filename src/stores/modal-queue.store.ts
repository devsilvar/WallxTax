import { create } from 'zustand';

/**
 * Priority modal queue — only one modal shows at a time.
 *
 * Four triggers can overlap in a new user's first session (paywall, trial
 * welcome, free welcome, review prompt). Each site registers when it is
 * ready; `currentModal()` always resolves the highest-priority registered
 * modal. Paywall is never gated behind anything and must never be hidden.
 *
 * Sites must render their modal as `isOpen={ready && currentModal() === 'x'}`
 * and call `notifyClosed('x')` when the user dismisses it, so the next
 * modal in the queue can surface.
 */
export type ModalId = 'paywall' | 'trialWelcome' | 'freeWelcome' | 'reviewPrompt';

const MODAL_PRIORITY: ModalId[] = [
  'paywall',
  'trialWelcome',
  'freeWelcome',
  'reviewPrompt',
];

interface ModalQueueState {
  registered: Partial<Record<ModalId, number>>;
  register: (id: ModalId) => void;
  unregister: (id: ModalId) => void;
  notifyClosed: (id: ModalId) => void;
}

export const useModalQueueStore = create<ModalQueueState>((set) => ({
  registered: {},
  register: (id) =>
    set((s) => ({ registered: { ...s.registered, [id]: 1 } })),
  unregister: (id) =>
    set((s) => {
      const next = { ...s.registered };
      delete next[id];
      return { registered: next };
    }),
  notifyClosed: (id) =>
    set((s) => {
      const next = { ...s.registered };
      delete next[id];
      return { registered: next };
    }),
}));

/**
 * Resolve the highest-priority registered modal id. When no modal is
 * registered we cannot name one, so return a sentinel that can never
 * equal a real ModalId — gating on `currentModal() === id` is safe
 * everywhere. Paywall, however, is never queued: its render site is
 * driven directly by `showPaywall`, not by this queue.
 */
export function currentModal(registered: Partial<Record<ModalId, number>>): ModalId | string {
  for (const id of MODAL_PRIORITY) {
    if (registered[id]) return id;
  }
  return '__none__';
}