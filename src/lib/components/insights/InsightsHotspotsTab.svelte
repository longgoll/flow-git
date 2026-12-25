<script lang="ts">
  import { Flame, Search, RefreshCw, FileText, FileCode } from '@lucide/svelte';
  import type { FileChurnInfo } from '../../types';
  import { localeState } from '../../state/localeState.svelte';

  interface Props {
    hotspots: FileChurnInfo[];
    isLoading: boolean;
    maxChanges: number;
    searchQuery: string;
    onSearchChange: (q: string) => void;
    onRefresh: () => void;
  }

  let { hotspots, isLoading, maxChanges, searchQuery, onSearchChange, onRefresh }: Props = $props();

  function getFileExtension(path: string): string {
    const parts = path.split('.');
    return parts.length > 1 ? parts.pop()?.toLowerCase() || '' : '';
  }
</script>

<div class="p-5 rounded-2xl bg-zinc-50/70 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 shadow-xs space-y-4">
  <div class="flex items-center justify-between flex-wrap gap-3">
    <div>
      <h3 class="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
        <Flame class="w-4 h-4 text-orange-500" />
        {localeState.t('insights.hotspotsTitle')}
      </h3>
      <p class="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
        {localeState.t('insights.hotspotsSubtitle')}
      </p>
    </div>

    <div class="flex items-center gap-2">
      <div class="relative w-56">
        <Search class="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          value={searchQuery}
          oninput={(e) => onSearchChange(e.currentTarget.value)}
          placeholder={localeState.t('common.modals.insightsFilterFilesPlaceholder')}
          class="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 focus:outline-hidden focus:border-cyan-500 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400"
        />
      </div>

      <button
        onclick={onRefresh}
        disabled={isLoading}
        class="p-2 rounded-lg bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer disabled:opacity-50"
        title={localeState.t('common.modals.insightsRescanChurn')}
      >
        <RefreshCw class="w-3.5 h-3.5 {isLoading ? 'animate-spin text-cyan-500' : ''}" />
      </button>
    </div>
  </div>

  {#if isLoading}
    <div class="py-12 flex flex-col items-center justify-center gap-3 text-zinc-400 text-xs">
      <RefreshCw class="w-6 h-6 animate-spin text-cyan-500" />
      <span>{localeState.t('insights.loadingHotspots')}</span>
    </div>
  {:else if hotspots.length === 0}
    <div class="py-12 flex flex-col items-center justify-center gap-2 text-zinc-400 text-xs">
      <FileText class="w-8 h-8 opacity-40" />
      <span>{localeState.t('insights.hotspotEmpty')}</span>
    </div>
  {:else}
    <div class="space-y-2">
      {#each hotspots as hotspot, idx}
        <div class="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 shadow-2xs hover:border-orange-500/40 transition-colors flex items-center justify-between gap-4">
          <div class="flex items-center gap-3 min-w-0 flex-1">
            <div class="w-6 text-center font-bold text-xs font-mono text-zinc-400">
              #{idx + 1}
            </div>

            <div class="p-1.5 rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 shrink-0">
              <FileCode class="w-4 h-4" />
            </div>

            <div class="min-w-0 flex-1">
              <div class="text-xs font-mono font-medium text-zinc-900 dark:text-zinc-100 truncate" title={hotspot.path}>
                {hotspot.path}
              </div>
              <div class="flex items-center gap-3 text-[10px] font-mono text-zinc-400 mt-0.5">
                <span class="text-emerald-600 dark:text-emerald-400 font-semibold">+{hotspot.additions.toLocaleString()}</span>
                <span class="text-rose-600 dark:text-rose-400 font-semibold">-{hotspot.deletions.toLocaleString()}</span>
                <span class="text-zinc-400">({getFileExtension(hotspot.path).toUpperCase() || 'FILE'})</span>
              </div>
            </div>
          </div>

          <div class="w-44 shrink-0 flex flex-col items-end gap-1.5">
            <div class="flex items-center gap-2">
              <span class="font-mono text-xs font-bold text-orange-600 dark:text-orange-400">
                {hotspot.changes_count}
              </span>
              <span class="text-[11px] text-zinc-500 dark:text-zinc-400">
                {localeState.t('common.modals.insightsTimesModified')}
              </span>
            </div>
            <div class="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <div
                style="width: {Math.round((hotspot.changes_count / maxChanges) * 100)}%;"
                class="h-full bg-gradient-to-r from-amber-500 to-rose-500 rounded-full"
              ></div>
            </div>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>
