<script lang="ts">
  import { Layers } from '@lucide/svelte';
  import type { CommitNode, ConflictSimulationResult } from '../../types';
  import { localeState } from '../../state/localeState.svelte';
  import DragAvatarTooltip from './DragAvatarTooltip.svelte';
  import GraphFloatingDock from './GraphFloatingDock.svelte';

  interface Props {
    commits: CommitNode[];
    isLoadingMore: boolean;
    isDraggingNode: boolean;
    draggedCommit: CommitNode | null;
    hoveredTargetCommit: CommitNode | null;
    dragMousePos: { x: number; y: number };
    simulationResult: ConflictSimulationResult | null;
    isSimulating: boolean;
    activeSelectedIds: string[];
    onSquashCommits?: (commits: CommitNode[]) => void;
    onCompareCommits?: (c1: CommitNode, c2: CommitNode) => void;
    onDeselect: () => void;
  }

  let {
    commits,
    isLoadingMore,
    isDraggingNode,
    draggedCommit,
    hoveredTargetCommit,
    dragMousePos,
    simulationResult,
    isSimulating,
    activeSelectedIds,
    onSquashCommits,
    onCompareCommits,
    onDeselect,
  }: Props = $props();
</script>

<!-- Floating Drag Avatar Tooltip -->
{#if isDraggingNode && draggedCommit}
  <DragAvatarTooltip
    {draggedCommit}
    {hoveredTargetCommit}
    {dragMousePos}
    {simulationResult}
    {isSimulating}
  />
{/if}

<!-- Lazy Loading Indicator -->
{#if isLoadingMore}
  <div
    class="absolute bottom-4 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-neutral-900/90 border border-zinc-200 dark:border-neutral-700 shadow-xl backdrop-blur-md flex items-center gap-2 text-xs text-zinc-700 dark:text-neutral-300 pointer-events-none animate-in fade-in slide-in-from-bottom-2 duration-150"
  >
    <span class="w-3.5 h-3.5 border-2 border-indigo-400/30 border-t-indigo-400 rounded-full animate-spin"></span>
    <span>{localeState.t('graph.canvas.loadingMore')}</span>
  </div>
{/if}

<!-- Multi-commit Floating Action Dock -->
<GraphFloatingDock
  {activeSelectedIds}
  {commits}
  {onSquashCommits}
  {onCompareCommits}
  {onDeselect}
/>

<!-- Empty State -->
{#if commits.length === 0}
  <div class="absolute inset-0 flex flex-col items-center justify-center text-center p-6 select-none pointer-events-none z-10">
    <div class="p-6 rounded-2xl bg-white/95 dark:bg-neutral-900/95 border border-zinc-200 dark:border-neutral-800 shadow-2xl max-w-md pointer-events-auto backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
      <div class="w-12 h-12 mx-auto mb-3.5 rounded-xl bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shadow-inner">
        <Layers class="w-6 h-6" />
      </div>
      <h3 class="text-sm font-semibold text-zinc-900 dark:text-neutral-100">
        {localeState.t('graph.canvas.emptyTitle')}
      </h3>
      <p class="text-xs text-zinc-500 dark:text-neutral-400 mt-2 leading-relaxed">
        {localeState.t('graph.canvas.emptyDesc')}
      </p>
    </div>
  </div>
{/if}
