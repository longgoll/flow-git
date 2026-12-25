<script lang="ts">
  import { Sparkles, Layers, Edit3 } from '@lucide/svelte';
  import type { CommitNode } from '../../types';
  import { simulateRebaseDryRun } from '../../utils/rebaseSimulationUtils';
  import { localeState } from '../../state/localeState.svelte';

  type DryRunRebaseResult = ReturnType<typeof simulateRebaseDryRun>;

  interface Props {
    originalCount: number;
    dryRunResult: DryRunRebaseResult;
    ontoCommit: CommitNode;
  }

  let { originalCount, dryRunResult, ontoCommit }: Props = $props();
</script>

<div class="p-6 max-h-[500px] overflow-y-auto space-y-4">
  <!-- Summary Banner -->
  <div class="p-3 rounded-xl bg-cyan-50/70 dark:bg-cyan-950/40 border border-cyan-200/80 dark:border-cyan-900/60 flex items-center justify-between text-xs">
    <div class="flex items-center gap-2">
      <Sparkles class="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
      <span class="font-medium text-cyan-950 dark:text-cyan-200">
        {localeState.t('workflows.rebase.commitsCountDiff', {
          original: originalCount,
          resulting: dryRunResult.resultingCount,
          reduced: dryRunResult.droppedCount + dryRunResult.squashedCount,
        })}
      </span>
    </div>
    <span class="text-[11px] font-mono text-cyan-800 dark:text-cyan-300 font-bold">
      Dry-Run Simulation
    </span>
  </div>

  <!-- Vertical Timeline DAG Graph -->
  <div class="relative pl-6 space-y-3 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-cyan-500 before:via-amber-500 before:to-emerald-500">
    <!-- Simulated Commits (Reverse order: HEAD at top) -->
    {#each [...dryRunResult.commits].reverse() as commit, idx (commit.id + idx)}
      <div class="relative flex items-start gap-3 p-3 rounded-xl border bg-white dark:bg-zinc-950/80 border-zinc-200 dark:border-zinc-800 shadow-xs group hover:border-cyan-400 dark:hover:border-cyan-700 transition-all">
        <div
          class="absolute -left-[19px] top-4 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-zinc-900 shadow-xs flex items-center justify-center {commit.isNewHead
            ? 'bg-cyan-500 ring-2 ring-cyan-400/40'
            : commit.squashCount > 0
              ? 'bg-blue-500'
              : commit.action === 'reword'
                ? 'bg-amber-500'
                : 'bg-emerald-500'}"
        ></div>

        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-mono font-bold text-xs text-cyan-600 dark:text-cyan-400">{commit.short_id}</span>
            <span class="text-[11px] text-zinc-500 truncate">{commit.author}</span>

            {#if commit.isNewHead}
              <span class="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800">
                {localeState.t('workflows.rebase.previewHead')}
              </span>
            {/if}

            {#if commit.squashCount > 0}
              <span class="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-800 flex items-center gap-1">
                <Layers class="w-2.5 h-2.5" />
                {localeState.t('workflows.rebase.squashedCount', { count: commit.squashCount })}
              </span>
            {/if}

            {#if commit.action === 'reword'}
              <span class="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800 flex items-center gap-1">
                <Edit3 class="w-2.5 h-2.5" />
                {localeState.t('workflows.rebase.rewordedBadge')}
              </span>
            {/if}
          </div>

          <p class="text-xs font-sans text-zinc-800 dark:text-zinc-200 mt-1 font-medium">
            {commit.summary}
          </p>

          {#if commit.squashedMessages.length > 0}
            <div class="mt-2 pl-3 border-l-2 border-blue-300 dark:border-blue-800 space-y-1">
              <div class="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400">
                {localeState.t('workflows.rebase.squashedSubMessages')}
              </div>
              {#each commit.squashedMessages as subMsg}
                <div class="text-[11px] text-zinc-600 dark:text-zinc-400 truncate flex items-center gap-1">
                  <span class="text-blue-400">•</span>
                  <span>{subMsg}</span>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      </div>
    {/each}

    <!-- Base Commit (Onto) Node at bottom -->
    <div class="relative flex items-start gap-3 p-3 rounded-xl border bg-zinc-100 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 opacity-80">
      <div class="absolute -left-[19px] top-4 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-zinc-900 bg-purple-500 shadow-xs"></div>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2">
          <span class="font-mono font-bold text-xs text-purple-600 dark:text-purple-400">{ontoCommit.short_id}</span>
          <span class="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-800">
            {localeState.t('workflows.rebase.previewBase')}
          </span>
        </div>
        <p class="text-xs font-sans text-zinc-600 dark:text-zinc-400 mt-1 truncate">
          {ontoCommit.summary}
        </p>
      </div>
    </div>
  </div>
</div>
