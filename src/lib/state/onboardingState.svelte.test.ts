import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { OnboardingState } from './onboardingState.svelte';

describe('OnboardingState', () => {
  const mockStorage = new Map<string, string>();

  beforeEach(() => {
    mockStorage.clear();
    vi.stubGlobal('window', {});
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => mockStorage.get(key) ?? null,
      setItem: (key: string, val: string) => mockStorage.set(key, val),
      removeItem: (key: string) => mockStorage.delete(key),
      clear: () => mockStorage.clear(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('defaults to essential mode and tracks completed steps', () => {
    const store = new OnboardingState();
    expect(store.experienceMode).toBe('essential');
    expect(store.isPro).toBe(false);
    expect(store.completedCount).toBe(0);
    expect(store.isAllCompleted).toBe(false);

    store.markStepComplete('view_graph');
    store.markStepComplete('view_graph'); // idempotent
    expect(store.completedCount).toBe(1);
    expect(store.isStepCompleted('view_graph')).toBe(true);

    store.markStepComplete('stage_commit');
    store.markStepComplete('sync_push');
    store.markStepComplete('safety_net');
    expect(store.isAllCompleted).toBe(true);
  });

  it('switches experience mode and persists across instances', () => {
    const store1 = new OnboardingState();
    store1.setExperienceMode('pro');
    expect(store1.isPro).toBe(true);

    store1.toggleExperienceMode();
    expect(store1.experienceMode).toBe('essential');

    store1.setExperienceMode('pro');
    const store2 = new OnboardingState();
    expect(store2.experienceMode).toBe('pro');
  });

  it('supports dismiss, reopen, and minimize', () => {
    const store = new OnboardingState();
    expect(store.dismissed).toBe(false);

    store.toggleMinimized();
    expect(store.minimized).toBe(true);

    store.dismissOnboarding();
    expect(store.dismissed).toBe(true);

    store.reopenOnboarding();
    expect(store.dismissed).toBe(false);
    expect(store.minimized).toBe(false);
  });
});
