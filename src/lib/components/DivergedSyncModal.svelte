<script lang="ts">
  import { GitBranch, GitMerge, GitPullRequestArrow, AlertTriangle, CheckCircle2, X, Loader2 } from '@lucide/svelte';
  import { executeMerge, executeRebase } from '../api';
  import { localeState } from '../state/localeState.svelte';
  import { toast } from '../state/toastState.svelte';
  import type { ConflictSimulationResult, ViewMode } from '../types';

  interface DivergedSyncInfo {
    repoPath: string;
    branchName: string;
    remoteName: string;
    upstreamName: string;
    localCommitId: string;
    upstreamCommitId: string;
    simulation: ConflictSimulationResult | null;
    isSimulating: boolean;
  }

  interface Props {
    info: DivergedSyncInfo;
    onClose: () => void;
    onSuccess: () => Promise<void>;
    onConflict: () => Promise<void>;
    onChangeViewMode?: (mode: ViewMode) => void;
  }

  let { info, onClose, onSuccess, onConflict }: Props = $props();
  let isProcessing = $state(false);

  async function handleRebase() {
    isProcessing = true;
    try {
      const res = await executeRebase(info.repoPath, info.upstreamName);
      if (res.status === 'completed') {
        toast.success(res.message);
        onClose();
        await onSuccess();
      } else if (res.status === 'conflict') {
        toast.warning(res.message);
        onClose();
        await onConflict();
      }
    } catch (e: any) {
      toast.error(localeState.t('actions.rebase.failed', { error: e?.message || String(e) }));
    } finally {
      isProcessing = false;
    }
  }

  async function handleMerge() {
    isProcessing = true;
    try {
      const newSha = await executeMerge(info.repoPath, info.upstreamCommitId);
      toast.success(localeState.t('actions.merge.successStatus', { sha: newSha.slice(0, 7) }));
      onClose();
      await onSuccess();
    } catch (e: any) {
      const errMsg = e?.message || String(e);
      if (errMsg.toLowerCase().includes('conflict')) {
        toast.warning(localeState.t('actions.merge.conflictTitle'), localeState.t('actions.merge.conflictMsg'));
        onClose();
        await onConflict();
      } else {
        toast.error(localeState.t('actions.merge.failed'), errMsg);
      }
    } finally {
      isProcessing = false;
    }
  }
</script>

<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 font-sans select-none">
  <div class="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
    <!-- Header -->
    <div class="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-start justify-between gap-3 bg-amber-50/60 dark:bg-amber-950/20">
      <div class="flex items-start gap-3">
        <div class="p-2 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 shrink-0">
          <GitBranch class="w-5 h-5" />
        </div>
        <div>
          <h3 class="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            {localeState.t('modals.divergedSync.title')}
          </h3>
          <p class="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 leading-relaxed">
            {localeState.t('modals.divergedSync.subtitle', { branch: info.branchName, upstream: info.upstreamName })}
          </p>
        </div>
      </div>
      <button
        type="button"
        onclick={onClose}
        disabled={isProcessing}
        class="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        title={localeState.t('common.close')}
      >
        <X class="w-4 h-4" />
      </button>
    </div>

    <!-- Dry-Run Simulation Box -->
    <div class="p-5 space-y-4">
      <div class="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 p-3">
        <div class="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
          {localeState.t('modals.divergedSync.dryRunTitle')}
        </div>

        {#if info.isSimulating}
          <div class="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 py-1">
            <Loader2 class="w-3.5 h-3.5 animate-spin text-cyan-500" />
            <span>{localeState.t('modals.divergedSync.simulating')}</span>
          </div>
        {:else if info.simulation && info.simulation.has_conflicts}
          <div class="space-y-2">
            <div class="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
              <AlertTriangle class="w-4 h-4 shrink-0" />
              <span>{localeState.t('modals.divergedSync.conflictPreview', { count: info.simulation.conflict_files.length })}</span>
            </div>
            <ul class="max-h-28 overflow-y-auto space-y-1 pl-1">
              {#each info.simulation.conflict_files as file}
                <li class="text-[11px] font-mono text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded truncate" title={file}>
                  {file}
                </li>
              {/each}
            </ul>
          </div>
        {:else}
          <div class="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 class="w-4 h-4 shrink-0" />
            <span>{localeState.t('modals.divergedSync.cleanPreview')}</span>
          </div>
        {/if}
      </div>

      <!-- 1-Click Actions -->
      <div class="space-y-2">
        <button
          type="button"
          onclick={handleRebase}
          disabled={isProcessing}
          class="w-full p-3 rounded-xl border border-cyan-300 dark:border-cyan-700/60 bg-cyan-50/80 dark:bg-cyan-950/40 hover:bg-cyan-100 dark:hover:bg-cyan-900/50 text-left flex items-start gap-3 transition-all cursor-pointer disabled:opacity-50"
        >
          <GitPullRequestArrow class="w-4 h-4 text-cyan-600 dark:text-cyan-400 mt-0.5 shrink-0" />
          <div class="min-w-0 flex-1">
            <div class="text-xs font-bold text-cyan-950 dark:text-cyan-100">
              {isProcessing ? localeState.t('modals.divergedSync.processing') : localeState.t('modals.divergedSync.rebaseBtn')}
            </div>
            <div class="text-[11px] text-cyan-800/80 dark:text-cyan-300/80 mt-0.5">
              {localeState.t('modals.divergedSync.rebaseDesc')}
            </div>
          </div>
        </button>

        <button
          type="button"
          onclick={handleMerge}
          disabled={isProcessing}
          class="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 text-left flex items-start gap-3 transition-all cursor-pointer disabled:opacity-50"
        >
          <GitMerge class="w-4 h-4 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
          <div class="min-w-0 flex-1">
            <div class="text-xs font-bold text-zinc-900 dark:text-zinc-100">
              {isProcessing ? localeState.t('modals.divergedSync.processing') : localeState.t('modals.divergedSync.mergeBtn')}
            </div>
            <div class="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              {localeState.t('modals.divergedSync.mergeDesc')}
            </div>
          </div>
        </button>
      </div>
    </div>

    <!-- Footer -->
    <div class="px-5 py-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40 flex justify-end">
      <button
        type="button"
        onclick={onClose}
        disabled={isProcessing}
        class="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
      >
        {localeState.t('modals.divergedSync.laterBtn')}
      </button>
    </div>
  </div>
</div>
