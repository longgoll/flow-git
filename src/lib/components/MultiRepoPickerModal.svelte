<script lang="ts">
  import {
    Check,
    FolderGit2,
    FolderOpen,
    GitBranch,
    Search,
    X,
  } from '@lucide/svelte';
  import type { DiscoveredRepo } from '../types';
  import { localeState } from '../state/localeState.svelte';

  let {
    isOpen = false,
    parentPath = '',
    repos = [],
    onConfirm = (_selected: DiscoveredRepo[]) => {},
    onInitParent = () => {},
    onCancel = () => {},
  }: {
    isOpen: boolean;
    parentPath: string;
    repos: DiscoveredRepo[];
    onConfirm: (selected: DiscoveredRepo[]) => void | Promise<void>;
    onInitParent: () => void;
    onCancel: () => void;
  } = $props();

  let searchQuery = $state('');
  let selectedPaths = $state<Set<string>>(new Set());
  let isOpening = $state(false);

  // Reset selection to all discovered repos whenever modal opens with new data
  $effect(() => {
    if (isOpen) {
      searchQuery = '';
      selectedPaths = new Set(repos.map((r) => r.path));
    }
  });

  let parentName = $derived(() => {
    if (!parentPath) return '';
    const clean = parentPath.replace(/\\/g, '/').replace(/\/+$/, '');
    const parts = clean.split('/');
    return parts[parts.length - 1] || parentPath;
  });

  let filteredRepos = $derived.by(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return repos;
    return repos.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        (r.current_branch && r.current_branch.toLowerCase().includes(q))
    );
  });

  let allFilteredSelected = $derived(
    filteredRepos.length > 0 && filteredRepos.every((r) => selectedPaths.has(r.path))
  );

  let selectedRepos = $derived(repos.filter((r) => selectedPaths.has(r.path)));

  function toggleRepo(path: string) {
    const next = new Set(selectedPaths);
    if (next.has(path)) {
      next.delete(path);
    } else {
      next.add(path);
    }
    selectedPaths = next;
  }

  function toggleSelectAll() {
    const next = new Set(selectedPaths);
    if (allFilteredSelected) {
      for (const r of filteredRepos) {
        next.delete(r.path);
      }
    } else {
      for (const r of filteredRepos) {
        next.add(r.path);
      }
    }
    selectedPaths = next;
  }

  function getRelativeSubpath(repoPath: string): string {
    const normParent = parentPath.replace(/\\/g, '/').replace(/\/+$/, '');
    const normRepo = repoPath.replace(/\\/g, '/').replace(/\/+$/, '');
    if (normRepo.startsWith(normParent + '/')) {
      return normRepo.slice(normParent.length + 1);
    }
    return repoPath;
  }

  async function handleConfirm() {
    if (selectedRepos.length === 0 || isOpening) return;
    isOpening = true;
    try {
      await onConfirm(selectedRepos);
    } finally {
      isOpening = false;
    }
  }
</script>

{#if isOpen}
  <div
    class="fixed inset-0 z-[60] bg-black/50 dark:bg-neutral-950/80 backdrop-blur-xs flex items-center justify-center p-4 select-none animate-in fade-in duration-200"
    role="dialog"
    aria-modal="true"
  >
    <div
      class="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-150 text-neutral-900 dark:text-neutral-100 font-sans"
    >
      <!-- Header -->
      <div class="px-6 pt-5 pb-4 flex items-start justify-between border-b border-neutral-200 dark:border-neutral-800/80 shrink-0">
        <div class="flex items-center gap-3 min-w-0">
          <div class="p-2.5 bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/20 text-cyan-600 dark:text-cyan-400 rounded-xl shrink-0">
            <FolderOpen class="w-5 h-5" />
          </div>
          <div class="min-w-0">
            <h2 class="text-base font-semibold text-neutral-900 dark:text-white tracking-wide flex items-center gap-2 flex-wrap">
              <span>{localeState.t('modals.multiRepo.title')}</span>
              <span class="text-[11px] px-2 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 font-mono font-medium">
                {localeState.t('modals.multiRepo.foundCount', { count: repos.length })}
              </span>
            </h2>
            <p class="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate" title={parentPath}>
              {localeState.t('modals.multiRepo.subtitle', { folder: parentName() })}
            </p>
          </div>
        </div>
        <button
          type="button"
          onclick={onCancel}
          class="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
          title={localeState.t('common.close')}
          disabled={isOpening}
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Search & Select All Bar -->
      <div class="px-6 py-3 border-b border-neutral-100 dark:border-neutral-800/60 flex items-center justify-between gap-3 bg-neutral-50/70 dark:bg-neutral-950/40 shrink-0">
        <div class="relative flex-1">
          <Search class="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            bind:value={searchQuery}
            placeholder={localeState.t('modals.multiRepo.searchPlaceholder')}
            class="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500 text-neutral-900 dark:text-neutral-100"
          />
        </div>
        <button
          type="button"
          onclick={toggleSelectAll}
          class="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer shrink-0"
        >
          {allFilteredSelected
            ? localeState.t('modals.multiRepo.deselectAll')
            : localeState.t('modals.multiRepo.selectAll')}
        </button>
      </div>

      <!-- Repo List -->
      <div class="flex-1 overflow-y-auto px-4 py-3 space-y-1.5 min-h-[180px]">
        {#if filteredRepos.length === 0}
          <div class="py-10 text-center text-xs text-neutral-400 dark:text-neutral-500">
            {localeState.t('modals.multiRepo.noMatches')}
          </div>
        {:else}
          {#each filteredRepos as item (item.path)}
            {const checked = $derived(selectedPaths.has(item.path))}
            <button
              type="button"
              onclick={() => toggleRepo(item.path)}
              class="w-full px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer {checked
                ? 'bg-cyan-50/70 dark:bg-cyan-950/30 border-cyan-300 dark:border-cyan-700/70'
                : 'bg-white dark:bg-neutral-900/60 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/60'}"
            >
              <div class="flex items-center gap-3 min-w-0 flex-1">
                <div
                  class="w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 {checked
                    ? 'bg-cyan-600 border-cyan-600 text-white'
                    : 'border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-950'}"
                >
                  {#if checked}
                    <Check class="w-3 h-3 stroke-[2.5]" />
                  {/if}
                </div>

                <FolderGit2 class="w-4 h-4 shrink-0 {checked ? 'text-cyan-600 dark:text-cyan-400' : 'text-neutral-400'}" />

                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-2">
                    <span class="font-mono text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                      {item.name}
                    </span>
                    {#if item.is_dirty}
                      <span
                        class="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"
                        title={localeState.t('modals.multiRepo.dirtyTooltip')}
                      ></span>
                    {/if}
                  </div>
                  <div class="text-[11px] font-mono text-neutral-400 dark:text-neutral-500 truncate">
                    {getRelativeSubpath(item.path)}
                  </div>
                </div>
              </div>

              {#if item.current_branch}
                <div class="flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700/70 text-[11px] font-mono text-neutral-600 dark:text-neutral-300 shrink-0 max-w-[130px] truncate">
                  <GitBranch class="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span class="truncate">{item.current_branch}</span>
                </div>
              {/if}
            </button>
          {/each}
        {/if}
      </div>

      <!-- Footer -->
      <div class="px-6 py-4 border-t border-neutral-200 dark:border-neutral-800/80 bg-neutral-50/70 dark:bg-neutral-950/40 flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onclick={onInitParent}
          disabled={isOpening}
          class="text-[11px] text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 underline underline-offset-2 cursor-pointer transition-colors text-left"
        >
          {localeState.t('modals.multiRepo.initParentInstead')}
        </button>

        <div class="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onclick={onCancel}
            disabled={isOpening}
            class="px-3.5 py-2 rounded-xl text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            {localeState.t('common.cancel')}
          </button>
          <button
            type="button"
            onclick={handleConfirm}
            disabled={selectedRepos.length === 0 || isOpening}
            class="px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white shadow-sm transition-colors cursor-pointer"
          >
            {isOpening
              ? localeState.t('modals.multiRepo.opening')
              : localeState.t('modals.multiRepo.openSelected', { count: selectedRepos.length })}
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}
