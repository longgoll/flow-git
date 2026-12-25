<script lang="ts">
  import type { FileStatusItem, WorkingTreeStatus } from '../../types';
  import WorkingTreeFileRow from './WorkingTreeFileRow.svelte';
  import WorkingTreeSmartGitignoreBanner from './WorkingTreeSmartGitignoreBanner.svelte';
  import {
    Plus,
    Minus,
    Trash2,
    ChevronDown,
    ChevronRight,
    AlertTriangle,
    Search,
    X,
    CheckCircle2,
    GitGraph,
    Split,
  } from '@lucide/svelte';
  import { localeState } from '../../state/localeState.svelte';

  interface Props {
    status: WorkingTreeStatus | null;
    selectedFilePath: string | null;
    selectedFileIsStaged: boolean;
    fileSearchQuery: string;
    detectedHeavyFolders: string[];
    filteredConflicted: FileStatusItem[];
    filteredStaged: FileStatusItem[];
    filteredUnstaged: FileStatusItem[];
    filteredUntrackedAll: FileStatusItem[];
    visibleUntracked: FileStatusItem[];
    totalUntracked: number;
    hasMoreUntracked: boolean;
    untrackedLimit: number;
    getStatusBadge: (item: FileStatusItem) => { label: string; class: string };
    onSelectFile: (item: FileStatusItem, isStaged: boolean) => void;
    onContextMenu: (
      e: MouseEvent,
      filePath: string,
      isStaged: boolean,
      isUntracked: boolean,
      isConflicted: boolean
    ) => void;
    onStageFile: (filePath: string) => Promise<void>;
    onUnstageFile: (filePath: string) => Promise<void>;
    onStageAll: () => Promise<void>;
    onUnstageAll: () => Promise<void>;
    onDiscardFile: (filePath: string) => Promise<void>;
    onDiscardAll: () => Promise<void>;
    onAddToGitignore?: (pattern: string) => Promise<void>;
    onGenerateGitignore?: () => Promise<void>;
    onGoToGraph?: () => void;
    onOpenConflictResolver?: () => void;
  }

  let {
    status,
    selectedFilePath,
    selectedFileIsStaged,
    fileSearchQuery = $bindable(),
    detectedHeavyFolders,
    filteredConflicted,
    filteredStaged,
    filteredUnstaged,
    filteredUntrackedAll,
    visibleUntracked,
    totalUntracked,
    hasMoreUntracked,
    untrackedLimit = $bindable(),
    getStatusBadge,
    onSelectFile,
    onContextMenu,
    onStageFile,
    onUnstageFile,
    onStageAll,
    onUnstageAll,
    onDiscardFile,
    onDiscardAll,
    onAddToGitignore,
    onGenerateGitignore,
    onGoToGraph,
    onOpenConflictResolver,
  }: Props = $props();

  let showConflictedSection = $state(true);
  let showStagedSection = $state(true);
  let showUnstagedSection = $state(true);
  let showUntrackedSection = $state(true);
</script>

<!-- Quick File Search / Filter Box -->
<div class="px-2.5 py-1.5 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50 dark:bg-zinc-950 shrink-0">
  <div class="relative flex items-center">
    <Search class="w-3.5 h-3.5 absolute left-2.5 text-zinc-400 pointer-events-none" />
    <input
      type="text"
      placeholder={localeState.t('workingTree.filterPlaceholder')}
      bind:value={fileSearchQuery}
      class="w-full pl-8 pr-7 py-1 text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/20 transition-all font-sans"
    />
    {#if fileSearchQuery}
      <button
        type="button"
        onclick={() => (fileSearchQuery = '')}
        class="absolute right-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
        title={localeState.t('workingTree.clearFilter')}
      >
        <X class="w-3 h-3" />
      </button>
    {/if}
  </div>
</div>

<!-- Scrollable Files List -->
<div class="flex-1 overflow-y-auto p-2 space-y-3 font-sans text-xs">
  {#if (status?.total_dirty_count || 0) === 0}
    <div class="h-48 flex flex-col items-center justify-center p-4 text-center select-none space-y-2">
      <div class="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-2xs">
        <CheckCircle2 class="w-5 h-5" />
      </div>
      <div>
        <h4 class="font-bold text-xs text-zinc-800 dark:text-zinc-200">{localeState.t('workingTree.cleanTitle')}</h4>
        <p class="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 max-w-[220px]">{localeState.t('workingTree.cleanSubtitle')}</p>
      </div>
      {#if onGoToGraph}
        <button
          type="button"
          onclick={onGoToGraph}
          class="mt-1 px-3 py-1.5 rounded-lg bg-cyan-50 dark:bg-cyan-950/50 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 border border-cyan-200 dark:border-cyan-800/50 text-cyan-700 dark:text-cyan-300 text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <GitGraph class="w-3.5 h-3.5" />
          <span>{localeState.t('workingTree.viewGraphBtn')}</span>
        </button>
      {/if}
    </div>
  {/if}

  {#if detectedHeavyFolders.length > 0 || totalUntracked > 100}
    <WorkingTreeSmartGitignoreBanner
      {detectedHeavyFolders}
      {totalUntracked}
      {onAddToGitignore}
      {onGenerateGitignore}
    />
  {/if}

  <!-- CONFLICTED FILES -->
  {#if filteredConflicted.length > 0}
    <div class="rounded-xl border border-rose-300 dark:border-rose-800/80 bg-rose-50/80 dark:bg-rose-950/30 p-2 space-y-1.5 shadow-xs">
      <div class="flex items-center justify-between px-1">
        <button
          type="button"
          onclick={() => (showConflictedSection = !showConflictedSection)}
          class="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-rose-700 dark:text-rose-300 cursor-pointer"
        >
          {#if showConflictedSection}
            <ChevronDown class="w-3.5 h-3.5 text-rose-500" />
          {:else}
            <ChevronRight class="w-3.5 h-3.5 text-rose-500" />
          {/if}
          <AlertTriangle class="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{localeState.t('workingTree.conflictedFiles')}</span>
          <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-200 dark:bg-rose-900/80 font-mono font-bold text-rose-800 dark:text-rose-200">
            {filteredConflicted.length}
          </span>
        </button>

        {#if onOpenConflictResolver}
          <button
            type="button"
            onclick={onOpenConflictResolver}
            class="px-2 py-0.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-semibold flex items-center gap-1 shadow-xs cursor-pointer transition-colors"
            title={localeState.t('workingTree.resolveConflictsTooltip')}
          >
            <Split class="w-2.5 h-2.5" />
            <span>{localeState.t('workingTree.resolveConflictsBtn')}</span>
          </button>
        {/if}
      </div>

      {#if showConflictedSection}
        <div class="space-y-0.5 pl-1">
          {#each filteredConflicted as item (item.path)}
            {const badge = $derived(getStatusBadge(item))}
            <div
              class="group w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs transition-colors cursor-pointer {selectedFilePath === item.path ? 'bg-rose-100 dark:bg-rose-900/50 border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-100 shadow-xs font-semibold' : 'hover:bg-rose-100/60 dark:hover:bg-rose-950/60 text-zinc-800 dark:text-zinc-200'}"
              onclick={() => onSelectFile(item, false)}
              oncontextmenu={(e) => onContextMenu(e, item.path, false, false, true)}
              role="button"
              tabindex="0"
              onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelectFile(item, false); }}
            >
              <div class="flex items-center gap-2 truncate pr-1 min-w-0">
                <span class="w-4 h-4 rounded text-[10px] font-mono font-bold flex items-center justify-center border shrink-0 {badge.class}">
                  {badge.label}
                </span>
                <span class="font-mono text-[11px] truncate text-rose-800 dark:text-rose-300 font-medium">{item.path}</span>
              </div>

              <div class="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onclick={(e) => { e.stopPropagation(); onStageFile(item.path); }}
                  class="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-medium flex items-center gap-1 shadow-xs cursor-pointer"
                  title={localeState.t('workingTree.markResolved')}
                >
                  <Plus class="w-2.5 h-2.5" />
                  <span>{localeState.t('workingTree.stage')}</span>
                </button>
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  {/if}

  <!-- STAGED CHANGES -->
  <div>
    <div class="flex items-center justify-between px-2 py-1">
      <button
        type="button"
        onclick={() => (showStagedSection = !showStagedSection)}
        class="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
      >
        {#if showStagedSection}
          <ChevronDown class="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
        {:else}
          <ChevronRight class="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
        {/if}
        <span class="text-emerald-600 dark:text-emerald-400 font-semibold">{localeState.t('workingTree.stagedChanges')}</span>
        <span class="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">({filteredStaged.length})</span>
      </button>

      {#if (status?.staged.length || 0) > 0}
        <button
          type="button"
          onclick={onUnstageAll}
          class="text-[10px] font-mono px-2 py-0.5 rounded bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
          title={localeState.t('workingTree.unstageAll')}
        >
          <Minus class="w-2.5 h-2.5" />
          <span>{localeState.t('workingTree.unstageAll')}</span>
        </button>
      {/if}
    </div>

    {#if showStagedSection}
      <div class="mt-1 space-y-0.5 pl-1">
        {#each filteredStaged as item (item.path)}
          <WorkingTreeFileRow
            {item}
            isSelected={selectedFilePath === item.path && selectedFileIsStaged}
            mode="staged"
            badge={getStatusBadge(item)}
            onSelect={() => onSelectFile(item, true)}
            onContextMenu={(e) => onContextMenu(e, item.path, true, false, false)}
            onPrimaryAction={() => onUnstageFile(item.path)}
          />
        {/each}

        {#if filteredStaged.length === 0}
          <div class="px-2 py-1 text-[11px] text-zinc-400 dark:text-zinc-600 italic">
            {fileSearchQuery ? localeState.t('workingTree.noMatchingFiles') : localeState.t('workingTree.noStaged')}
          </div>
        {/if}
      </div>
    {/if}
  </div>

  <!-- UNSTAGED CHANGES -->
  <div>
    <div class="flex items-center justify-between px-2 py-1">
      <button
        type="button"
        onclick={() => (showUnstagedSection = !showUnstagedSection)}
        class="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
      >
        {#if showUnstagedSection}
          <ChevronDown class="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
        {:else}
          <ChevronRight class="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
        {/if}
        <span class="text-amber-600 dark:text-amber-400 font-semibold">{localeState.t('workingTree.unstagedChanges')}</span>
        <span class="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">({filteredUnstaged.length})</span>
      </button>

      {#if (status?.unstaged.length || 0) > 0 || (status?.untracked.length || 0) > 0}
        <div class="flex items-center gap-1">
          <button
            type="button"
            onclick={onStageAll}
            class="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-300 flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
            title={localeState.t('workingTree.stageAll')}
          >
            <Plus class="w-2.5 h-2.5" />
            <span>{localeState.t('workingTree.stageAll')}</span>
          </button>
          <button
            type="button"
            onclick={onDiscardAll}
            class="text-[10px] font-mono p-1 rounded bg-white dark:bg-zinc-900 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 dark:hover:text-rose-400 border border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 cursor-pointer transition-colors shadow-2xs"
            title={localeState.t('workingTree.discardAllProtected')}
          >
            <Trash2 class="w-2.5 h-2.5" />
          </button>
        </div>
      {/if}
    </div>

    {#if showUnstagedSection}
      <div class="mt-1 space-y-0.5 pl-1">
        {#each filteredUnstaged as item (item.path)}
          <WorkingTreeFileRow
            {item}
            isSelected={selectedFilePath === item.path && !selectedFileIsStaged}
            mode="unstaged"
            badge={getStatusBadge(item)}
            onSelect={() => onSelectFile(item, false)}
            onContextMenu={(e) => onContextMenu(e, item.path, false, false, false)}
            onPrimaryAction={() => onStageFile(item.path)}
            onDiscard={() => onDiscardFile(item.path)}
          />
        {/each}

        {#if filteredUnstaged.length === 0}
          <div class="px-2 py-1 text-[11px] text-zinc-400 dark:text-zinc-600 italic">
            {fileSearchQuery ? localeState.t('workingTree.noMatchingFiles') : localeState.t('workingTree.noUnstaged')}
          </div>
        {/if}
      </div>
    {/if}
  </div>

  <!-- UNTRACKED FILES -->
  {#if filteredUntrackedAll.length > 0}
    <div>
      <button
        type="button"
        onclick={() => (showUntrackedSection = !showUntrackedSection)}
        class="w-full flex items-center justify-between px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
      >
        <div class="flex items-center gap-1.5">
          {#if showUntrackedSection}
            <ChevronDown class="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
          {:else}
            <ChevronRight class="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
          {/if}
          <span class="text-purple-600 dark:text-purple-400 font-semibold">{localeState.t('workingTree.untrackedFiles')}</span>
          <span class="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">({filteredUntrackedAll.length})</span>
        </div>
      </button>

      {#if showUntrackedSection}
        <div class="mt-1 space-y-0.5 pl-1">
          {#each visibleUntracked as item (item.path)}
            <WorkingTreeFileRow
              {item}
              isSelected={selectedFilePath === item.path && !selectedFileIsStaged}
              mode="untracked"
              badge={getStatusBadge(item)}
              onSelect={() => onSelectFile(item, false)}
              onContextMenu={(e) => onContextMenu(e, item.path, false, true, false)}
              onPrimaryAction={() => onStageFile(item.path)}
              onDiscard={() => onDiscardFile(item.path)}
            />
          {/each}

          {#if hasMoreUntracked}
            <div class="p-2 rounded-xl bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800/80 flex flex-col gap-1.5 items-center justify-center text-center mt-2 shadow-xs">
              <div class="text-[11px] text-zinc-600 dark:text-zinc-400">
                {localeState.t('common.ui.showingFilesOf')} <span class="text-zinc-900 dark:text-zinc-200 font-mono font-semibold">{visibleUntracked.length}</span> / <span class="text-purple-600 dark:text-purple-400 font-mono font-semibold">{totalUntracked.toLocaleString()}</span> {localeState.t('common.ui.filesUnit')}
              </div>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  onclick={() => (untrackedLimit += 200)}
                  class="px-2.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-[10px] font-mono font-medium cursor-pointer transition-colors"
                >
                  {localeState.t('common.ui.loadMore200')}
                </button>
                <button
                  type="button"
                  onclick={() => (untrackedLimit = totalUntracked)}
                  class="px-2.5 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950/40 hover:bg-purple-200 dark:hover:bg-purple-900/60 border border-purple-300 dark:border-purple-800/50 text-purple-800 dark:text-purple-300 text-[10px] font-mono font-medium cursor-pointer transition-colors"
                >
                  {localeState.t('common.ui.showAllCount', { count: totalUntracked })}
                </button>
              </div>
            </div>
          {/if}
        </div>
      {/if}
    </div>
  {/if}
</div>
