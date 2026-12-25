<script lang="ts">
  import { Trophy, X } from '@lucide/svelte';
  import { localeState } from '../../state/localeState.svelte';
  import { getAuthorColor, getAuthorInitials } from '../../utils/graphRenderer';

  export interface ContributorStats {
    name: string;
    email: string;
    count: number;
    firstTimestamp: number;
    lastTimestamp: number;
    pct: number;
  }

  interface Props {
    contributors: ContributorStats[];
    selectedAuthorFilter: string | null;
    onSelectAuthor: (key: string | null) => void;
    formatDate: (ts: number) => string;
  }

  let { contributors, selectedAuthorFilter, onSelectAuthor, formatDate }: Props = $props();

  function getAuthorKey(author: ContributorStats): string {
    return (author.email || author.name).toLowerCase().trim();
  }
</script>

<div class="p-5 rounded-2xl bg-zinc-50/70 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 shadow-xs space-y-4">
  <div class="flex items-center justify-between flex-wrap gap-2">
    <div>
      <h3 class="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
        <Trophy class="w-4 h-4 text-amber-500" />
        {localeState.t('insights.contributorsTitle')}
      </h3>
      <p class="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
        {localeState.t('insights.contributorsSubtitle')}
      </p>
    </div>

    {#if selectedAuthorFilter}
      <button
        onclick={() => onSelectAuthor(null)}
        class="px-2.5 py-1 rounded-lg bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5 cursor-pointer transition-colors"
      >
        <span>{localeState.t('common.modals.insightsFilteringLabel')} <strong>{selectedAuthorFilter}</strong></span>
        <X class="w-3 h-3" />
      </button>
    {/if}
  </div>

  <div class="space-y-2">
    {#each contributors as author, idx}
      <button
        type="button"
        onclick={() => {
          const key = getAuthorKey(author);
          onSelectAuthor(selectedAuthorFilter === key ? null : key);
        }}
        class="w-full text-left p-3 rounded-xl bg-white dark:bg-zinc-900 border transition-all cursor-pointer shadow-2xs flex items-center justify-between gap-4 {selectedAuthorFilter === getAuthorKey(author)
          ? 'border-cyan-500 ring-2 ring-cyan-500/20 bg-cyan-50/20 dark:bg-cyan-950/20'
          : 'border-zinc-200 dark:border-zinc-800/80 hover:border-cyan-500/40'}"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-6 text-center font-bold text-xs font-mono text-zinc-400 dark:text-zinc-500">
            {#if idx === 0}
              🥇
            {:else if idx === 1}
              🥈
            {:else if idx === 2}
              🥉
            {:else}
              #{idx + 1}
            {/if}
          </div>

          <div
            style="background-color: {getAuthorColor(author.name)};"
            class="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-xs shrink-0"
          >
            {getAuthorInitials(author.name)}
          </div>

          <div class="min-w-0">
            <div class="font-semibold text-xs text-zinc-900 dark:text-zinc-100 truncate">
              {author.name}
            </div>
            <div class="text-[11px] font-mono text-zinc-400 truncate">
              {author.email}
            </div>
          </div>
        </div>

        <div class="w-48 shrink-0 flex flex-col items-end gap-1">
          <div class="flex items-center gap-2">
            <span class="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
              {author.count.toLocaleString()} commits
            </span>
            <span class="text-[11px] font-mono font-semibold text-cyan-600 dark:text-cyan-400">
              ({author.pct}%)
            </span>
          </div>
          <div class="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div
              style="width: {author.pct}%;"
              class="h-full bg-gradient-to-r from-cyan-500 to-teal-400 rounded-full"
            ></div>
          </div>
          <div class="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">
            {formatDate(author.firstTimestamp)} ➔ {formatDate(author.lastTimestamp)}
          </div>
        </div>
      </button>
    {/each}
  </div>
</div>
