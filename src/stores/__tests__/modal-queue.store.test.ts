import { beforeEach, describe, expect, it } from 'vitest';
import {
  useModalQueueStore,
  currentModal,
  type ModalId,
} from '@/stores/modal-queue.store.ts';

describe('modal queue store', () => {
  beforeEach(() => {
    useModalQueueStore.setState({ registered: {} });
  });

  it('resolves nothing when empty', () => {
    expect(currentModal({})).toBe('__none__');
  });

  it('respects priority order regardless of registration order', () => {
    const store = useModalQueueStore.getState();
    store.register('reviewPrompt');
    store.register('freeWelcome');
    store.register('trialWelcome');
    expect(currentModal(useModalQueueStore.getState().registered)).toBe('trialWelcome');
    useModalQueueStore.getState().notifyClosed('trialWelcome');
    expect(currentModal(useModalQueueStore.getState().registered)).toBe('freeWelcome');
    useModalQueueStore.getState().notifyClosed('freeWelcome');
    expect(currentModal(useModalQueueStore.getState().registered)).toBe('reviewPrompt');
  });

  it('paywall outranks everything when registered', () => {
    const store = useModalQueueStore.getState();
    store.register('reviewPrompt');
    store.register('trialWelcome');
    store.register('paywall');
    expect(currentModal(useModalQueueStore.getState().registered)).toBe('paywall');
  });

  it('unregister removes without affecting others', () => {
    const store = useModalQueueStore.getState();
    store.register('trialWelcome');
    store.register('reviewPrompt');
    store.unregister('trialWelcome');
    expect(currentModal(useModalQueueStore.getState().registered)).toBe('reviewPrompt');
  });

  it('closing the last modal empties the queue', () => {
    const store = useModalQueueStore.getState();
    (['paywall', 'trialWelcome', 'freeWelcome', 'reviewPrompt'] as ModalId[]).forEach((id) =>
      store.register(id),
    );
    useModalQueueStore.getState().notifyClosed('paywall');
    useModalQueueStore.getState().notifyClosed('trialWelcome');
    useModalQueueStore.getState().notifyClosed('freeWelcome');
    useModalQueueStore.getState().notifyClosed('reviewPrompt');
    expect(currentModal(useModalQueueStore.getState().registered)).toBe('__none__');
  });
});