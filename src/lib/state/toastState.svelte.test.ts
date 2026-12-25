import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ToastState } from './toastState.svelte';

describe('ToastState', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('caps concurrent toasts at 4 and supports dismiss/clear', () => {
    const store = new ToastState();
    store.info('t1', undefined, undefined, 0);
    store.success('t2', undefined, undefined, 0);
    store.warning('t3', undefined, undefined, 0);
    const id4 = store.error('t4', 'err msg', undefined, 0);
    store.info('t5', undefined, undefined, 0);

    expect(store.items).toHaveLength(4);
    expect(store.items.map((t) => t.title)).toEqual(['t2', 't3', 't4', 't5']);

    store.dismiss(id4);
    expect(store.items).toHaveLength(3);

    store.clear();
    expect(store.items).toHaveLength(0);
  });

  it('auto-dismisses toast after duration', () => {
    const store = new ToastState();
    store.success('Auto dismiss', 'bye', undefined, 2000);
    expect(store.items).toHaveLength(1);

    vi.advanceTimersByTime(2000);
    expect(store.items).toHaveLength(0);
  });
});
