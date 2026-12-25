import { localeState } from '../state/localeState.svelte';

export function formatRelativeTime(dateInput: string | number | Date): string {
  if (!dateInput) return '';

  const date = typeof dateInput === 'string' || typeof dateInput === 'number'
    ? new Date(dateInput)
    : dateInput;

  if (isNaN(date.getTime())) return '';

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);

  if (diffSec < 45) {
    return localeState.t('common.time.justNow');
  }
  if (diffSec < 90) {
    return localeState.t('common.time.oneMinuteAgo');
  }

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return localeState.t('common.time.minutesAgo', { count: diffMin });
  }

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return localeState.t('common.time.hoursAgo', { count: diffHours });
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) {
    return localeState.t('common.time.yesterday');
  }
  if (diffDays < 30) {
    return localeState.t('common.time.daysAgo', { count: diffDays });
  }

  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) {
    return localeState.t('common.time.monthsAgo', { count: diffMonths });
  }

  const diffYears = Math.floor(diffDays / 365);
  return localeState.t('common.time.yearsAgo', { count: diffYears });
}
