<script lang="ts">
  import type { BlameHunkItem } from '../../types';
  import { RefreshCw, UserCheck } from '@lucide/svelte';
  import { localeState } from '../../state/localeState.svelte';

  interface Props {
    blameHunks: BlameHunkItem[];
    isBlameLoading: boolean;
    onSelectCommit?: (commitId: string) => void;
    formatRelativeDate: (timestamp: number) => string;
  }

  let { blameHunks, isBlameLoading, onSelectCommit, formatRelativeDate }: Props = $props();
</script>

<div class="w-80 bg-zinc-50/80 dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800/80 shrink-0 flex flex-col font-mono text-xs select-none">
  <div class="px-3 py-1.5 bg-zinc-100 dark:bg-zinc-900/90 border-b border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-600 dark:text-zinc-400 font-semibold flex items-center justify-between">
    <div class="flex items-center gap-1.5 text-purple-700 dark:text-purple-300">
      <UserCheck class="w-3.5 h-3.5" />
      <span>{localeState.t('explorer.repository.blameTitle')}</span>
    </div>
    <span class="text-[10px] text-zinc-400 dark:text-zinc-500">{localeState.t('explorer.repository.blameHunksCount', { count: blameHunks.length })}</span>
  </div>
  <div class="flex-1 overflow-y-auto divide-y divide-zinc-200 dark:divide-zinc-800/50">
    {#if isBlameLoading}
      <div class="p-6 flex flex-col items-center justify-center gap-2 text-zinc-500">
        <RefreshCw class="w-4 h-4 animate-spin text-purple-600 dark:text-purple-400" />
        <span class="text-[11px]">{localeState.t('explorer.repository.blameLoading')}</span>
      </div>
    {:else if blameHunks.length === 0}
      <div class="p-4 text-center text-zinc-400 dark:text-zinc-500 text-[11px]">
        {localeState.t('explorer.repository.blameEmpty')}
      </div>
    {:else}
      {#each blameHunks as hunk}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div
          class="px-2.5 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-900/80 transition-colors cursor-pointer group"
          onclick={() => onSelectCommit?.(hunk.final_commit_id)}
          title={localeState.t('common.ui.blameTitle', {
            id: hunk.final_commit_id,
            author: hunk.author_name,
            email: hunk.author_email,
            start: hunk.final_start_line,
            end: hunk.final_start_line + hunk.lines_in_hunk - 1,
            summary: hunk.summary,
          })}
        >
          <div class="flex items-center justify-between text-[11px]">
            <span class="text-purple-700 dark:text-purple-400 font-bold group-hover:underline">
              {hunk.final_short_id}
            </span>
            <span class="text-zinc-500 text-[10px]">
              {localeState.t('explorer.repository.blameLines', { line: hunk.final_start_line, count: hunk.lines_in_hunk })}
            </span>
          </div>
          <div class="flex items-center justify-between text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
            <span class="truncate max-w-[140px] text-zinc-800 dark:text-zinc-300 font-medium">
              {hunk.author_name}
            </span>
            <span class="text-zinc-400 dark:text-zinc-500">
              {formatRelativeDate(hunk.timestamp)}
            </span>
          </div>
          <p class="text-[10px] text-zinc-500 truncate mt-0.5 group-hover:text-zinc-800 dark:group-hover:text-zinc-300">
            {hunk.summary || localeState.t('explorer.repository.noCommitMsg')}
          </p>
        </div>
      {/each}
    {/if}
  </div>
</div>
