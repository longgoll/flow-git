import { describe, it, expect } from 'vitest';
import { LocaleState } from './localeState.svelte';

describe('LocaleState', () => {
  it('switches between vi and en and translates keys', () => {
    const state = new LocaleState();
    state.setLocale('en');
    expect(state.isEnglish).toBe(true);
    expect(state.isVietnamese).toBe(false);
    const enError = state.t('common.error');
    expect(enError).toBeTruthy();

    state.setLocale('vi');
    expect(state.isVietnamese).toBe(true);
    const viError = state.t('common.error');
    expect(viError).toBeTruthy();
    expect(viError).not.toBe(enError);
  });
});
