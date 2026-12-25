<script lang="ts">
  import type { DiffLine, FileDiffDetail } from '../../types';
  import { localeState } from '../../state/localeState.svelte';
  import { toast } from '../../state/toastState.svelte';
  import { Plus, Minus, Copy } from '@lucide/svelte';

  interface Props {
    diffDetail: FileDiffDetail;
    viewMode: 'unified' | 'split';
    onStageHunk?: (hunkIndex: number) => void;
    onUnstageHunk?: (hunkIndex: number) => void;
  }

  let { diffDetail, viewMode, onStageHunk, onUnstageHunk }: Props = $props();
</script>

<div class="divide-y divide-zinc-200 dark:divide-zinc-900 font-mono text-[11px] leading-relaxed">
  {#each diffDetail.hunks as hunk (hunk.hunk_index)}
    <div class="group/hunk">
      <!-- Hunk Header Bar -->
      <div
        class="sticky top-0 z-10 px-3 py-1 bg-cyan-50/80 dark:bg-cyan-950/30 backdrop-blur-md border-y border-cyan-200 dark:border-cyan-900/30 text-cyan-800 dark:text-cyan-400 flex items-center justify-between select-none"
      >
        <span class="font-bold tracking-tight">{hunk.header}</span>
        {#if onStageHunk || onUnstageHunk}
          <div class="flex items-center gap-1.5 opacity-80 group-hover/hunk:opacity-100 transition-opacity">
            {#if diffDetail.is_staged}
              {#if onUnstageHunk}
                <button
                  onclick={() => onUnstageHunk?.(hunk.hunk_index)}
                  class="px-2 py-0.5 rounded bg-white dark:bg-zinc-900/80 hover:bg-amber-100 dark:hover:bg-amber-950/80 hover:text-amber-800 dark:hover:text-amber-300 border border-zinc-200 dark:border-zinc-700/60 text-zinc-700 dark:text-zinc-300 text-[10px] flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Minus class="w-2.5 h-2.5 text-amber-500 dark:text-amber-400" />
                  <span>{localeState.t('diff.unstageHunk')}</span>
                </button>
              {/if}
            {:else if onStageHunk}
              <button
                onclick={() => onStageHunk?.(hunk.hunk_index)}
                class="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/80 border border-emerald-300 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-[10px] flex items-center gap-1 font-medium cursor-pointer transition-colors whitespace-nowrap"
              >
                <Plus class="w-2.5 h-2.5" />
                <span>{localeState.t('diff.stageHunk')}</span>
              </button>
            {/if}
          </div>
        {/if}
      </div>

      <!-- Hunk Lines (Unified View) -->
      {#if viewMode === 'unified'}
        <div class="w-full">
          {#each hunk.lines as line}
            <div
              class="flex items-stretch hover:bg-zinc-100/80 dark:hover:bg-white/5 transition-colors group/line relative {line.line_type === 'addition'
                ? 'bg-emerald-50/70 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-200'
                : line.line_type === 'deletion'
                  ? 'bg-rose-50/70 dark:bg-rose-950/20 text-rose-900 dark:text-rose-300'
                  : 'text-zinc-600 dark:text-zinc-400'}"
            >
              <div class="w-12 px-2 py-0.5 text-right text-zinc-400 dark:text-zinc-600 select-none border-r border-zinc-200 dark:border-zinc-900 shrink-0 font-mono text-[10px]">
                {line.old_lineno ?? ''}
              </div>
              <div class="w-12 px-2 py-0.5 text-right text-zinc-400 dark:text-zinc-600 select-none border-r border-zinc-200 dark:border-zinc-900 shrink-0 font-mono text-[10px]">
                {line.new_lineno ?? ''}
              </div>
              <div
                class="w-5 text-center select-none shrink-0 py-0.5 font-bold {line.line_type === 'addition'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : line.line_type === 'deletion'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-transparent'}"
              >
                {line.line_type === 'addition' ? '+' : line.line_type === 'deletion' ? '-' : ' '}
              </div>
              <div class="flex-1 px-2 py-0.5 whitespace-pre overflow-x-auto pr-16">
                {line.content}
              </div>

              <!-- Quick Hover Action Bar on Line -->
              <div class="absolute right-2 top-0.5 bottom-0.5 hidden group-hover/line:flex items-center gap-1 bg-white/95 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-700/60 rounded px-1 backdrop-blur-xs select-none z-10 shadow-xs">
                {#if line.line_type === 'addition' || line.line_type === 'deletion'}
                  {#if diffDetail.is_staged}
                    <button
                      onclick={(e) => {
                        e.stopPropagation();
                        onUnstageHunk?.(hunk.hunk_index);
                      }}
                      class="px-1 py-0.5 text-[9px] rounded bg-amber-100 dark:bg-amber-950/70 hover:bg-amber-200 dark:hover:bg-amber-900 text-amber-800 dark:text-amber-300 flex items-center gap-0.5 cursor-pointer"
                      title={localeState.t('diff.unstageHunkTooltip')}
                    >
                      <Minus class="w-2.5 h-2.5" />
                      <span>{localeState.t('workingTree.unstage')}</span>
                    </button>
                  {:else}
                    <button
                      onclick={(e) => {
                        e.stopPropagation();
                        onStageHunk?.(hunk.hunk_index);
                      }}
                      class="px-1 py-0.5 text-[9px] rounded bg-emerald-100 dark:bg-emerald-950/80 hover:bg-emerald-200 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 flex items-center gap-0.5 cursor-pointer font-medium"
                      title={localeState.t('diff.stageHunkTooltip')}
                    >
                      <Plus class="w-2.5 h-2.5" />
                      <span>{localeState.t('workingTree.stage')}</span>
                    </button>
                  {/if}
                {/if}

                <button
                  onclick={(e) => {
                    e.stopPropagation();
                    navigator.clipboard.writeText(line.content);
                    toast.info(localeState.t('common.success'), localeState.t('diff.copiedLineToast'));
                  }}
                  class="p-0.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  title={localeState.t('diff.copyLineTooltip')}
                >
                  <Copy class="w-2.5 h-2.5" />
                </button>
              </div>
            </div>
          {/each}
        </div>
      {:else}
        <!-- Split (Side-by-Side) View -->
        <div class="w-full grid grid-cols-2 divide-x divide-zinc-200 dark:divide-zinc-800/80">
          <div class="w-full">
            {#each hunk.lines.filter((l: DiffLine) => l.line_type !== 'addition') as line}
              <div
                class="flex items-stretch {line.line_type === 'deletion'
                  ? 'bg-rose-50/70 dark:bg-rose-950/25 text-rose-900 dark:text-rose-300'
                  : 'text-zinc-600 dark:text-zinc-400'}"
              >
                <div class="w-10 px-2 py-0.5 text-right text-zinc-400 dark:text-zinc-600 select-none border-r border-zinc-200 dark:border-zinc-900 shrink-0 text-[10px]">
                  {line.old_lineno ?? ''}
                </div>
                <div
                  class="w-4 text-center select-none shrink-0 py-0.5 font-bold {line.line_type === 'deletion'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-transparent'}"
                >
                  {line.line_type === 'deletion' ? '-' : ' '}
                </div>
                <div class="flex-1 px-2 py-0.5 whitespace-pre overflow-x-auto">
                  {line.content}
                </div>
              </div>
            {/each}
          </div>

          <div class="w-full">
            {#each hunk.lines.filter((l: DiffLine) => l.line_type !== 'deletion') as line}
              <div
                class="flex items-stretch {line.line_type === 'addition'
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-900 dark:text-emerald-200'
                  : 'text-zinc-600 dark:text-zinc-400'}"
              >
                <div class="w-10 px-2 py-0.5 text-right text-zinc-400 dark:text-zinc-600 select-none border-r border-zinc-200 dark:border-zinc-900 shrink-0 text-[10px]">
                  {line.new_lineno ?? ''}
                </div>
                <div
                  class="w-4 text-center select-none shrink-0 py-0.5 font-bold {line.line_type === 'addition'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-transparent'}"
                >
                  {line.line_type === 'addition' ? '+' : ' '}
                </div>
                <div class="flex-1 px-2 py-0.5 whitespace-pre overflow-x-auto">
                  {line.content}
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  {/each}
</div>
