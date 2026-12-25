import type { CommitNode } from '../../types';

export interface ContributorStats {
  name: string;
  email: string;
  count: number;
  firstTimestamp: number;
  lastTimestamp: number;
  pct: number;
}

export interface HeatmapDay {
  dateStr: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  dayOfWeek: number;
}

export interface HeatmapWeek {
  days: (HeatmapDay | null)[];
  monthLabel?: string;
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  totalDays: number;
  busiestDay: { date: string; count: number } | null;
}

export interface PunchCardData {
  matrix: number[][];
  maxCount: number;
  peakDay: number;
  peakHour: number;
  peakCount: number;
}

export const DAY_NAMES = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function computeContributors(commits: CommitNode[]): ContributorStats[] {
  if (commits.length === 0) return [];
  const totalCommits = commits.length;
  const map = new Map<string, { name: string; email: string; count: number; first: number; last: number }>();

  for (const c of commits) {
    const key = (c.author_email || c.author_name || 'unknown').toLowerCase().trim();
    const existing = map.get(key);
    const ts = c.timestamp || 0;
    if (existing) {
      existing.count++;
      if (ts > 0) {
        if (ts < existing.first) existing.first = ts;
        if (ts > existing.last) existing.last = ts;
      }
    } else {
      map.set(key, {
        name: c.author_name || 'Unknown',
        email: c.author_email || '',
        count: 1,
        first: ts,
        last: ts,
      });
    }
  }

  const list: ContributorStats[] = [];
  for (const item of map.values()) {
    list.push({
      name: item.name,
      email: item.email,
      count: item.count,
      firstTimestamp: item.first,
      lastTimestamp: item.last,
      pct: totalCommits > 0 ? Math.round((item.count / totalCommits) * 100) : 0,
    });
  }

  return list.sort((a, b) => b.count - a.count);
}

export function computeHeatmapData(
  filteredCommits: CommitNode[],
  now: Date = new Date()
): { weeks: HeatmapWeek[]; streaks: StreakStats } {
  const dayMap = new Map<string, number>();
  for (const c of filteredCommits) {
    if (!c.timestamp) continue;
    const d = new Date(c.timestamp * 1000);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    dayMap.set(key, (dayMap.get(key) || 0) + 1);
  }

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const end = new Date(today);
  const dayOfWeek = end.getDay();
  const daysUntilSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
  end.setDate(end.getDate() + daysUntilSunday);

  const start = new Date(end);
  start.setDate(start.getDate() - 52 * 7 + 1);

  let maxCount = 0;
  for (const count of dayMap.values()) {
    if (count > maxCount) maxCount = count;
  }

  const weeks: HeatmapWeek[] = [];
  let currentWeek: (HeatmapDay | null)[] = [];
  let lastMonth = -1;

  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  let activeDays = 0;
  let totalDays = 0;
  let busiestDay: { date: string; count: number } | null = null;
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const cur = new Date(start);
  while (cur <= end) {
    const y = cur.getFullYear();
    const m = cur.getMonth();
    const dNum = cur.getDate();
    const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`;
    const count = dayMap.get(key) || 0;

    const jsDay = cur.getDay();
    const mappedDay = jsDay === 0 ? 6 : jsDay - 1;

    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (count > 0) {
      if (count >= 10 || (maxCount > 8 && count >= maxCount * 0.75)) level = 4;
      else if (count >= 6 || (maxCount > 5 && count >= maxCount * 0.5)) level = 3;
      else if (count >= 3 || (maxCount > 2 && count >= maxCount * 0.25)) level = 2;
      else level = 1;
    }

    if (cur <= today) {
      totalDays++;
      if (count > 0) {
        activeDays++;
        tempStreak++;
        if (tempStreak > longestStreak) longestStreak = tempStreak;
        if (!busiestDay || count > busiestDay.count) {
          busiestDay = { date: key, count };
        }
      } else {
        tempStreak = 0;
      }
    }

    const isFuture = cur > today;
    currentWeek.push(
      isFuture
        ? null
        : {
            dateStr: key,
            count,
            level,
            dayOfWeek: mappedDay,
          }
    );

    if (mappedDay === 6 || cur.getTime() === end.getTime()) {
      let monthLabel: string | undefined;
      if (m !== lastMonth) {
        monthLabel = monthNames[m];
        lastMonth = m;
      }
      weeks.push({ days: currentWeek, monthLabel });
      currentWeek = [];
    }

    cur.setDate(cur.getDate() + 1);
  }

  currentStreak = tempStreak;

  return {
    weeks,
    streaks: {
      currentStreak,
      longestStreak,
      activeDays,
      totalDays,
      busiestDay,
    },
  };
}

export function computePunchCard(filteredCommits: CommitNode[]): PunchCardData {
  const matrix: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
  let maxCount = 0;
  let peakDay = 0;
  let peakHour = 0;
  let peakCount = 0;

  for (const c of filteredCommits) {
    if (!c.timestamp) continue;
    const d = new Date(c.timestamp * 1000);
    const jsDay = d.getDay();
    const day = jsDay === 0 ? 6 : jsDay - 1;
    const hour = d.getHours();

    matrix[day][hour]++;
    const count = matrix[day][hour];
    if (count > maxCount) maxCount = count;
    if (count > peakCount) {
      peakCount = count;
      peakDay = day;
      peakHour = hour;
    }
  }

  return { matrix, maxCount: maxCount || 1, peakDay, peakHour, peakCount };
}

export function computeTimeOfDayStats(filteredCommits: CommitNode[]) {
  let morning = 0;
  let afternoon = 0;
  let evening = 0;
  let night = 0;

  for (const c of filteredCommits) {
    if (!c.timestamp) continue;
    const hour = new Date(c.timestamp * 1000).getHours();
    if (hour >= 6 && hour < 12) morning++;
    else if (hour >= 12 && hour < 18) afternoon++;
    else if (hour >= 18 && hour < 24) evening++;
    else night++;
  }

  const t = filteredCommits.length || 1;
  return {
    morning,
    morningPct: Math.round((morning / t) * 100),
    afternoon,
    afternoonPct: Math.round((afternoon / t) * 100),
    evening,
    eveningPct: Math.round((evening / t) * 100),
    night,
    nightPct: Math.round((night / t) * 100),
  };
}

export function computeWeekdayStats(filteredCommits: CommitNode[]) {
  let weekday = 0;
  let weekend = 0;

  for (const c of filteredCommits) {
    if (!c.timestamp) continue;
    const day = new Date(c.timestamp * 1000).getDay();
    if (day === 0 || day === 6) weekend++;
    else weekday++;
  }

  const t = filteredCommits.length || 1;
  return {
    weekday,
    weekdayPct: Math.round((weekday / t) * 100),
    weekend,
    weekendPct: Math.round((weekend / t) * 100),
  };
}

export function computeMonthlyTimeline(filteredCommits: CommitNode[]) {
  if (filteredCommits.length === 0) return [];
  const map = new Map<string, number>();

  for (const c of filteredCommits) {
    if (!c.timestamp) continue;
    const d = new Date(c.timestamp * 1000);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    map.set(key, (map.get(key) || 0) + 1);
  }

  const sortedKeys = Array.from(map.keys()).sort();
  const recentKeys = sortedKeys.slice(-12);
  let max = 0;
  for (const k of recentKeys) {
    const v = map.get(k) || 0;
    if (v > max) max = v;
  }

  return recentKeys.map((k) => ({
    label: k,
    count: map.get(k) || 0,
    pct: max > 0 ? Math.round(((map.get(k) || 0) / max) * 100) : 0,
  }));
}

export function getPunchCardCellColor(count: number, max: number) {
  if (count === 0) return 'bg-zinc-100 dark:bg-zinc-800/40 border-transparent';
  const ratio = count / max;
  if (ratio > 0.75) return 'bg-cyan-500 text-white font-bold shadow-xs';
  if (ratio > 0.5) return 'bg-cyan-400 dark:bg-cyan-600/80 text-white';
  if (ratio > 0.25) return 'bg-cyan-200 dark:bg-cyan-900/60 text-cyan-900 dark:text-cyan-200';
  return 'bg-cyan-100/70 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-300';
}

export function getHeatmapCellColor(level: 0 | 1 | 2 | 3 | 4) {
  switch (level) {
    case 4:
      return 'bg-emerald-500 dark:bg-emerald-400 border-emerald-600 dark:border-emerald-300 shadow-2xs';
    case 3:
      return 'bg-emerald-400 dark:bg-emerald-600 border-emerald-500 dark:border-emerald-500';
    case 2:
      return 'bg-emerald-300 dark:bg-emerald-800 border-emerald-400 dark:border-emerald-700';
    case 1:
      return 'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-900/60';
    default:
      return 'bg-zinc-100 dark:bg-zinc-800/40 border-zinc-200/50 dark:border-zinc-800/50';
  }
}
