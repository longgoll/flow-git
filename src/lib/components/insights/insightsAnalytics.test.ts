import { describe, it, expect } from 'vitest';
import {
  computeContributors,
  computeHeatmapData,
  computePunchCard,
  computeTimeOfDayStats,
  computeWeekdayStats,
  computeMonthlyTimeline,
} from './insightsAnalytics';
import type { CommitNode } from '../../types';

function makeCommit(overrides: Partial<CommitNode>): CommitNode {
  return {
    id: 'abc1234',
    short_id: 'abc1234',
    summary: 'test commit',
    author_name: 'Alice',
    author_email: 'alice@example.com',
    timestamp: Math.floor(new Date('2026-12-21T10:00:00').getTime() / 1000), // Monday 10:00
    parents: [],
    lane: 0,
    refs: [],
    ...overrides,
  };
}

describe('insightsAnalytics', () => {
  it('computes contributors sorted by commit count', () => {
    const commits = [
      makeCommit({ id: '1', author_name: 'Alice', author_email: 'alice@x.com', timestamp: 100 }),
      makeCommit({ id: '2', author_name: 'Bob', author_email: 'bob@x.com', timestamp: 200 }),
      makeCommit({ id: '3', author_name: 'Alice', author_email: 'alice@x.com', timestamp: 300 }),
    ];
    const result = computeContributors(commits);
    expect(result).toHaveLength(2);
    expect(result[0].name).toBe('Alice');
    expect(result[0].count).toBe(2);
    expect(result[0].pct).toBe(67);
    expect(result[1].name).toBe('Bob');
    expect(result[1].count).toBe(1);
  });

  it('computes weekday vs weekend and time-of-day stats', () => {
    const mondayMorning = Math.floor(new Date('2026-12-21T09:00:00').getTime() / 1000);
    const sundayNight = Math.floor(new Date('2026-12-20T22:00:00').getTime() / 1000);
    const commits = [
      makeCommit({ id: '1', timestamp: mondayMorning }),
      makeCommit({ id: '2', timestamp: sundayNight }),
    ];

    const weekday = computeWeekdayStats(commits);
    expect(weekday.weekday).toBe(1);
    expect(weekday.weekend).toBe(1);
    expect(weekday.weekdayPct).toBe(50);

    const tod = computeTimeOfDayStats(commits);
    expect(tod.morning).toBe(1);
    expect(tod.evening).toBe(1);
    expect(tod.morningPct).toBe(50);
    expect(tod.eveningPct).toBe(50);
  });

  it('computes punch card peak and 52-week heatmap streaks', () => {
    const now = new Date('2026-12-25T12:00:00');
    const day1 = Math.floor(new Date('2026-12-24T14:00:00').getTime() / 1000);
    const day2 = Math.floor(new Date('2026-12-25T14:00:00').getTime() / 1000);
    const commits = [
      makeCommit({ id: '1', timestamp: day1 }),
      makeCommit({ id: '2', timestamp: day2 }),
      makeCommit({ id: '3', timestamp: day2 }),
    ];

    const punch = computePunchCard(commits);
    expect(punch.peakCount).toBe(2);
    expect(punch.peakHour).toBe(14);

    const heatmap = computeHeatmapData(commits, now);
    expect(heatmap.weeks.length).toBeGreaterThanOrEqual(52);
    expect(heatmap.streaks.currentStreak).toBe(2);
    expect(heatmap.streaks.longestStreak).toBe(2);
    expect(heatmap.streaks.activeDays).toBe(2);
  });

  it('computes monthly timeline sorted chronologically', () => {
    const oct = Math.floor(new Date('2026-10-10T12:00:00').getTime() / 1000);
    const nov = Math.floor(new Date('2026-11-10T12:00:00').getTime() / 1000);
    const timeline = computeMonthlyTimeline([
      makeCommit({ id: '1', timestamp: nov }),
      makeCommit({ id: '2', timestamp: oct }),
      makeCommit({ id: '3', timestamp: nov }),
    ]);
    expect(timeline.map((t) => t.label)).toEqual(['2026-10', '2026-11']);
    expect(timeline[1].pct).toBe(100);
    expect(timeline[0].pct).toBe(50);
  });
});
