<script lang="ts">
  import { Flame, Calendar, Sun, Moon, Sunrise, Sunset } from '@lucide/svelte';
  import { localeState } from '../../state/localeState.svelte';
  import { DAY_NAMES, getPunchCardCellColor, type PunchCardData } from './insightsAnalytics';

  interface Props {
    punchCard: PunchCardData;
    timeOfDayStats: {
      morning: number;
      morningPct: number;
      afternoon: number;
      afternoonPct: number;
      evening: number;
      eveningPct: number;
      night: number;
      nightPct: number;
    };
    weekdayStats: {
      weekday: number;
      weekdayPct: number;
      weekend: number;
      weekendPct: number;
    };
  }

  let { punchCard, timeOfDayStats, weekdayStats }: Props = $props();
</script>

<!-- Commit Punch Card Heatmap -->
<div class="p-5 rounded-2xl bg-zinc-50/70 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 shadow-xs space-y-4">
  <div class="flex items-center justify-between flex-wrap gap-2">
    <div>
      <h3 class="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
        <Flame class="w-4 h-4 text-amber-500" />
        {localeState.t('insights.punchCardTitle')}
      </h3>
      <p class="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
        {localeState.t('insights.punchCardSubtitle')}
      </p>
    </div>

    {#if punchCard.peakCount > 0}
      <div class="px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-[11px] text-amber-800 dark:text-amber-300 font-mono flex items-center gap-1.5">
        <Flame class="w-3.5 h-3.5 text-amber-500" />
        <span>{localeState.t('insights.peakHour')}</span>
        <strong class="font-bold">{localeState.t('common.modals.insightsPeakSummary', { day: DAY_NAMES[punchCard.peakDay], hour: punchCard.peakHour, count: punchCard.peakCount })}</strong>
      </div>
    {/if}
  </div>

  <!-- 7 x 24 Grid -->
  <div class="overflow-x-auto">
    <div class="min-w-[620px] space-y-1">
      <div class="flex items-center text-[10px] font-mono text-zinc-400 dark:text-zinc-500 pl-8">
        {#each Array(24) as _, h}
          <div class="flex-1 text-center truncate">
            {h % 3 === 0 ? `${h}h` : ''}
          </div>
        {/each}
      </div>

      {#each DAY_NAMES as dayName, dayIdx}
        <div class="flex items-center gap-1">
          <span class="w-7 text-[11px] font-mono text-zinc-500 dark:text-zinc-400 shrink-0 font-medium">
            {dayName}
          </span>
          <div class="flex-1 flex items-center gap-1">
            {#each Array(24) as _, hour}
              {const count = $derived(punchCard.matrix[dayIdx][hour])}
              <div
                class="flex-1 h-5 rounded-xs flex items-center justify-center text-[9px] font-mono transition-all hover:scale-115 cursor-pointer {getPunchCardCellColor(count, punchCard.maxCount)}"
                title={localeState.t('common.modals.insightsCellTitle', { day: dayName, hour, count })}
              >
                {count > 0 && count >= punchCard.maxCount * 0.4 ? count : ''}
              </div>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  </div>
</div>

<!-- Work Habits (Time of Day & Weekday vs Weekend) -->
<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
  <div class="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/80 shadow-2xs space-y-3">
    <h4 class="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
      <Sunrise class="w-4 h-4 text-amber-500" />
      {localeState.t('insights.distributionTitle')}
    </h4>
    <div class="space-y-2 text-xs">
      <div class="flex items-center justify-between">
        <span class="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
          <Sun class="w-3.5 h-3.5 text-amber-500" />
          {localeState.t('insights.timeOfDay.morning')}
        </span>
        <span class="font-mono font-semibold text-zinc-900 dark:text-zinc-100">{timeOfDayStats.morningPct}% ({timeOfDayStats.morning})</span>
      </div>
      <div class="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
        <div style="width: {timeOfDayStats.morningPct}%;" class="h-full bg-amber-500 rounded-full"></div>
      </div>

      <div class="flex items-center justify-between pt-1">
        <span class="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
          <Sunset class="w-3.5 h-3.5 text-orange-500" />
          {localeState.t('insights.timeOfDay.afternoon')}
        </span>
        <span class="font-mono font-semibold text-zinc-900 dark:text-zinc-100">{timeOfDayStats.afternoonPct}% ({timeOfDayStats.afternoon})</span>
      </div>
      <div class="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
        <div style="width: {timeOfDayStats.afternoonPct}%;" class="h-full bg-orange-500 rounded-full"></div>
      </div>

      <div class="flex items-center justify-between pt-1">
        <span class="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
          <Moon class="w-3.5 h-3.5 text-indigo-400" />
          {localeState.t('insights.timeOfDay.evening')}
        </span>
        <span class="font-mono font-semibold text-zinc-900 dark:text-zinc-100">{timeOfDayStats.eveningPct}% ({timeOfDayStats.evening})</span>
      </div>
      <div class="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
        <div style="width: {timeOfDayStats.eveningPct}%;" class="h-full bg-indigo-500 rounded-full"></div>
      </div>

      <div class="flex items-center justify-between pt-1">
        <span class="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
          <Moon class="w-3.5 h-3.5 text-purple-400" />
          {localeState.t('insights.timeOfDay.night')}
        </span>
        <span class="font-mono font-semibold text-zinc-900 dark:text-zinc-100">{timeOfDayStats.nightPct}% ({timeOfDayStats.night})</span>
      </div>
      <div class="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
        <div style="width: {timeOfDayStats.nightPct}%;" class="h-full bg-purple-500 rounded-full"></div>
      </div>
    </div>
  </div>

  <div class="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/80 shadow-2xs space-y-3 flex flex-col justify-between">
    <div>
      <h4 class="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
        <Calendar class="w-4 h-4 text-cyan-500" />
        {localeState.t('insights.workdaysVsWeekend.title')}
      </h4>
      <p class="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">
        {localeState.t('common.modals.insightsWeekendDesc')}
      </p>
    </div>

    <div class="space-y-3">
      <div class="flex items-center justify-between text-xs">
        <span class="font-medium text-emerald-600 dark:text-emerald-400">
          {localeState.t('insights.workdaysVsWeekend.workdays')}
        </span>
        <span class="font-mono font-bold text-emerald-700 dark:text-emerald-300">
          {weekdayStats.weekdayPct}% ({weekdayStats.weekday} commits)
        </span>
      </div>
      <div class="w-full h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden flex">
        <div style="width: {weekdayStats.weekdayPct}%;" class="h-full bg-emerald-500"></div>
        <div style="width: {weekdayStats.weekendPct}%;" class="h-full bg-amber-500"></div>
      </div>
      <div class="flex items-center justify-between text-xs">
        <span class="font-medium text-amber-600 dark:text-amber-400">
          {localeState.t('insights.workdaysVsWeekend.weekend')}
        </span>
        <span class="font-mono font-bold text-amber-700 dark:text-amber-300">
          {weekdayStats.weekendPct}% ({weekdayStats.weekend} commits)
        </span>
      </div>
    </div>
  </div>
</div>
