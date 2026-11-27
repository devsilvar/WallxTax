import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useProductDraft } from '@/hooks/useProductDraft.ts';

type SampleDraft = {
  name: string;
  description: string;
};

const EMPTY_DRAFT: SampleDraft = {
  name: '',
  description: '',
};

const isSampleEmpty = (draft: SampleDraft) => !draft.name.trim() && !draft.description.trim();

describe('useProductDraft', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('skips saving empty forms and saves non-empty form values after 500ms debounce', () => {
    const onRestore = vi.fn();
    const { rerender } = renderHook(
      ({ value }: { value: SampleDraft }) =>
        useProductDraft({
          businessId: 'biz_1',
          enabled: true,
          value,
          isEmpty: isSampleEmpty,
          onRestore,
        }),
      { initialProps: { value: EMPTY_DRAFT } }
    );

    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(window.sessionStorage.getItem('marketplace:product-draft:biz_1')).toBeNull();

    rerender({ value: { name: 'Leather Tote', description: '<p>Full grain leather</p>' } });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(window.sessionStorage.getItem('marketplace:product-draft:biz_1')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(150);
    });
    const stored = window.sessionStorage.getItem('marketplace:product-draft:biz_1');
    expect(stored).not.toBeNull();
    expect(JSON.parse(stored!)).toEqual({
      name: 'Leather Tote',
      description: '<p>Full grain leather</p>',
    });
  });

  it('restores existing draft once on open and clears on clearDraft()', () => {
    window.sessionStorage.setItem(
      'marketplace:product-draft:biz_1',
      JSON.stringify({ name: 'Restored Shoe', description: '<p>Handmade shoe</p>' })
    );

    const onRestore = vi.fn();
    const { result } = renderHook(() =>
      useProductDraft({
        businessId: 'biz_1',
        enabled: true,
        value: EMPTY_DRAFT,
        isEmpty: isSampleEmpty,
        onRestore,
      })
    );

    expect(result.current.hasDraft).toBe(true);
    expect(onRestore).toHaveBeenCalledTimes(1);
    expect(onRestore).toHaveBeenCalledWith({
      name: 'Restored Shoe',
      description: '<p>Handmade shoe</p>',
    });

    act(() => {
      result.current.clearDraft();
    });

    expect(result.current.hasDraft).toBe(false);
    expect(window.sessionStorage.getItem('marketplace:product-draft:biz_1')).toBeNull();
  });

  it('flushes dirty pending draft on unmount before debounce expires', () => {
    const { rerender, unmount } = renderHook(
      ({ value }: { value: SampleDraft }) =>
        useProductDraft({
          businessId: 'biz_2',
          enabled: true,
          value,
          isEmpty: isSampleEmpty,
          onRestore: vi.fn(),
        }),
      { initialProps: { value: EMPTY_DRAFT } }
    );

    rerender({ value: { name: 'Quick Draft', description: '' } });
    unmount();

    const stored = window.sessionStorage.getItem('marketplace:product-draft:biz_2');
    expect(stored).not.toBeNull();
    expect(JSON.parse(stored!).name).toBe('Quick Draft');
  });

  it('does not write in edit mode (enabled=false) or when businessId is undefined', () => {
    const { rerender } = renderHook(
      ({ enabled, businessId, value }: { enabled: boolean; businessId?: string; value: SampleDraft }) =>
        useProductDraft({
          businessId,
          enabled,
          value,
          isEmpty: isSampleEmpty,
          onRestore: vi.fn(),
        }),
      {
        initialProps: {
          enabled: false,
          businessId: 'biz_1',
          value: { name: 'Edited', description: 'Details' },
        },
      }
    );

    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(window.sessionStorage.length).toBe(0);

    rerender({
      enabled: true,
      businessId: undefined,
      value: { name: 'No Biz', description: 'Details' },
    });
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(window.sessionStorage.length).toBe(0);
  });

  it('handles QuotaExceededError and malformed JSON silently without crashing', () => {
    window.sessionStorage.setItem('marketplace:product-draft:biz_quota', '{bad json');

    const { result, rerender } = renderHook(
      ({ value }: { value: SampleDraft }) =>
        useProductDraft({
          businessId: 'biz_quota',
          enabled: true,
          value,
          isEmpty: isSampleEmpty,
          onRestore: vi.fn(),
        }),
      { initialProps: { value: EMPTY_DRAFT } }
    );

    expect(result.current.hasDraft).toBe(false);
    expect(window.sessionStorage.getItem('marketplace:product-draft:biz_quota')).toBeNull();

    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    rerender({ value: { name: 'Heavy Draft', description: 'Body' } });
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(setItemSpy).toHaveBeenCalledTimes(1);
  });
});
