<script lang="ts">
  import {
    Users,
    GitCommit,
    GitBranch,
    Clock,
    Flame,
    Calendar,
    BarChart3,
    Zap,
  } from '@lucide/svelte';
  import { localeState } from '../../state/localeState.svelte';
  import {
    getHeatmapCellColor,
    type HeatmapWeek,
    type StreakStats,
  } from './insightsAnalytics';

  interface Props {
    totalCommits: number;
    contributorsCount: number;
    branchesCount: number;
    repoAgeStr: string;
    selectedAuthorFilter: string | null;
    heatmapData: { weeks: HeatmapWeek[]; streaks: StreakStats };
    monthlyTimeline: { label: string; count: number; pct: number }[];
    showMonthlyTimeline: boolean;
  }

  let {
    totalCommits,
    contributorsCount,
    branchesCount,
    repoAgeStr,
    selectedAuthorFilter,
    heatmapData,
    monthlyTimeline,
    showMonthlyTimeline,
  }: Props = $props();
</script>

<!-- 4 Overview Metric Cards -->
<div class="grid grid-cols-2 md:grid-cols-4 gap-4">
  <div class="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/80 shadow-2xs">
    <div class="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
      <span class="text-xs font-medium">{localeState.t('insights.totalCommits')}</span>
      <GitCommit class="w-4 h-4 text-cyan-500" />
    </div>
    <div class="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-2">
      {totalCommits.toLocaleString()}
    </div>
    <div class="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
      {selectedAuthorFilter ? localeState.t('common.modals.insightsFilterByAuthor', { author: selectedAuthorFilter }) : localeState.t('insights.totalCommitsDesc')}
    </div>
  </div>

  <div class="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/80 shadow-2xs">
    <div class="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
      <span class="text-xs font-medium">{localeState.t('insights.contributors')}</span>
      <Users class="w-4 h-4 text-purple-500" />
    </div>
    <div class="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-2">
      {contributorsCount}
    </div>
    <div class="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
      {localeState.t('insights.contributorsDesc')}
    </div>
  </div>

  <div class="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/80 shadow-2xs">
    <div class="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
      <span class="text-xs font-medium">{localeState.t('insights.activeBranches')}</span>
      <GitBranch class="w-4 h-4 text-emerald-500" />
    </div>
    <div class="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-2">
      {branchesCount}
    </div>
    <div class="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
      {localeState.t('insights.activeBranchesDesc')}
    </div>
  </div>

  <div class="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/80 shadow-2xs">
    <div class="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
      <span class="text-xs font-medium">{localeState.t('insights.repoAge')}</span>
      <Clock class="w-4 h-4 text-amber-500" />
    </div>
    <div class="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-2">
      {repoAgeStr}
    </div>
    <div class="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
      {localeState.t('insights.repoAgeDesc')}
    </div>
  </div>
</div>

<!-- 52-WEEK GITHUB STYLE HEATMAP & STREAKS -->
<div class="p-5 rounded-2xl bg-zinc-50/70 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 shadow-xs space-y-4">
  <div class="flex items-center justify-between flex-wrap gap-2">
    <div>
      <h3 class="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
        <Calendar class="w-4 h-4 text-emerald-500" />
        {localeState.t('insights.heatmapTitle')}
      </h3>
      <p class="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
        {localeState.t('insights.heatmapSubtitle')}
      </p>
    </div>

    <div class="flex items-center gap-2 flex-wrap">
      <div class="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/60 text-[11px] text-emerald-800 dark:text-emerald-300 font-mono flex items-center gap-1.5">
        <Zap class="w-3.5 h-3.5 text-emerald-500" />
        <span>{localeState.t('insights.currentStreak')}:</span>
        <strong class="font-bold">{heatmapData.streaks.currentStreak} {localeState.t('insights.daysCount', { count: '' })}</strong>
      </div>
      <div class="px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-[11px] text-amber-800 dark:text-amber-300 font-mono flex items-center gap-1.5">
        <Flame class="w-3.5 h-3.5 text-amber-500" />
        <span>{localeState.t('insights.longestStreak')}:</span>
        <strong class="font-bold">{heatmapData.streaks.longestStreak} {localeState.t('insights.daysCount', { count: '' })}</strong>
      </div>
    </div>
  </div>

  <div class="overflow-x-auto pb-2">
    <div class="min-w-[780px] space-y-1.5">
      <div class="flex text-[10px] font-mono text-zinc-400 dark:text-zinc-500 pl-7 h-4">
        {#each heatmapData.weeks as week}
          <div class="w-3.5 shrink-0 text-[10px] font-mono truncate">
            {week.monthLabel || ''}
          </div>
        {/each}
      </div>

      <div class="flex gap-1.5 items-start">
        <div class="flex flex-col gap-1 text-[9px] font-mono text-zinc-400 dark:text-zinc-500 pr-1 select-none shrink-0 w-6">
          <span class="h-3 leading-3">T2</span>
          <span class="h-3 leading-3"></span>
          <span class="h-3 leading-3">T4</span>
          <span class="h-3 leading-3"></span>
          <span class="h-3 leading-3">T6</span>
          <span class="h-3 leading-3"></span>
          <span class="h-3 leading-3">CN</span>
        </div>

        <div class="flex gap-1">
          {#each heatmapData.weeks as week}
            <div class="flex flex-col gap-1 shrink-0">
              {#each week.days as day}
                {#if day}
                  <div
                    class="w-3 h-3 rounded-xs transition-all hover:scale-130 cursor-pointer border {getHeatmapCellColor(day.level)}"
                    title={`${day.dateStr}: ${day.count} commits`}
                  ></div>
                {:else}
                  <div class="w-3 h-3 rounded-xs opacity-0"></div>
                {/if}
              {/each}
            </div>
          {/each}
        </div>
      </div>

      <div class="flex items-center justify-end gap-2 pt-2 text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
        <span>{localeState.t('insights.less')}</span>
        <div class="w-2.5 h-2.5 rounded-xs bg-zinc-100 dark:bg-zinc-800/40 border border-zinc-200/50 dark:border-zinc-800/50"></div>
        <div class="w-2.5 h-2.5 rounded-xs bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-900/60"></div>
        <div class="w-2.5 h-2.5 rounded-xs bg-emerald-300 dark:bg-emerald-800 border border-emerald-400 dark:border-emerald-700"></div>
        <div class="w-2.5 h-2.5 rounded-xs bg-emerald-400 dark:bg-emerald-600 border border-emerald-500 dark:border-emerald-500"></div>
        <div class="w-2.5 h-2.5 rounded-xs bg-emerald-500 dark:bg-emerald-400 border border-emerald-600 dark:border-emerald-300"></div>
        <span>{localeState.t('insights.more')}</span>
      </div>
    </div>
  </div>
</div>

{#if showMonthlyTimeline && monthlyTimeline.length > 0}
  <div class="p-5 rounded-2xl bg-zinc-50/70 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 shadow-xs space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <h3 class="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
          <BarChart3 class="w-4 h-4 text-cyan-500" />
          {localeState.t('insights.activityTitle')}
        </h3>
        <p class="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
          {localeState.t('insights.activitySubtitle')}
        </p>
      </div>
    </div>

    <div class="h-32 flex items-end gap-2 pt-4 px-2 border-b border-zinc-200 dark:border-zinc-800">
      {#each monthlyTimeline as item}
        <div class="flex-1 flex flex-col items-center gap-1.5 group relative">
          <div class="absolute -top-8 px-2 py-1 rounded bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-lg z-10 whitespace-nowrap">
            {item.label}: {item.count} commits
          </div>

          <div
            style="height: {Math.max(6, (item.pct / 100) * 88)}px;"
            class="w-full max-w-10 rounded-t-md bg-gradient-to-t from-cyan-600 to-teal-400 dark:from-cyan-500 dark:to-teal-300 transition-all group-hover:brightness-110 shadow-xs"
          ></div>
          <span class="text-[10px] font-mono text-zinc-400 dark:text-zinc-500 truncate w-full text-center">
            {item.label.slice(2)}
          </span>
        </div>
      {/each}
    </div>
  </div>
{/if}
