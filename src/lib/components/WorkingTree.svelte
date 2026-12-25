<script lang="ts">
  import type { FileDiffDetail, FileStatusItem, WorkingTreeStatus } from '../types';
  import DiffViewer from './DiffViewer.svelte';
  import CommitBox from './CommitBox.svelte';
  import WorkingTreeContextMenu from './WorkingTreeContextMenu.svelte';
  import WorkingTreeFileList from './working-tree/WorkingTreeFileList.svelte';
  import GitignoreManagerModal from './GitignoreManagerModal.svelte';
  import FileHistoryModal from './FileHistoryModal.svelte';
  import {
    Trash2,
    FolderGit2,
    ShieldCheck,
    FileCode,
    Anchor,
    RefreshCw,
    MoreVertical,
    PanelLeftClose,
    GitCompare,
  } from '@lucide/svelte';
  import { localeState } from '../state/localeState.svelte';
  import { modalState } from '../state/modalState.svelte';

  interface Props {
    status: WorkingTreeStatus | null;
    selectedFilePath: string | null;
    selectedFileIsStaged: boolean;
    diffDetail: FileDiffDetail | null;
    isDiffLoading: boolean;
    isCommitLoading: boolean;
    currentBranch?: string;
    repoPath?: string;
    onRefresh?: () => Promise<void>;
    onSelectFile: (file: FileStatusItem, isStaged: boolean) => void;
    onStageFile: (filePath: string) => Promise<void>;
    onUnstageFile: (filePath: string) => Promise<void>;
    onStageAll: () => Promise<void>;
    onUnstageAll: () => Promise<void>;
    onStageHunk: (hunkIndex: number) => Promise<void>;
    onUnstageHunk: (hunkIndex: number) => Promise<void>;
    onDiscardFile: (filePath: string) => Promise<void>;
    onDiscardAll: () => Promise<void>;
    ignoreWhitespace?: boolean;
    onToggleIgnoreWhitespace?: () => void;
    onCommit: (message: string, amend: boolean, noVerify?: boolean) => Promise<void>;
    onOpenTrash: () => void;
    trashCount?: number;
    onCreateBranch?: (baseBranch: string) => void;
    onAddToGitignore?: (pattern: string) => Promise<void>;
    onGenerateGitignore?: () => Promise<void>;
    onGoToGraph?: () => void;
    onOpenConflictResolver?: () => void;
    onOpenAI?: () => void;
    headCommitSummary?: string;
  }

  let {
    status,
    selectedFilePath,
    selectedFileIsStaged,
    diffDetail,
    isDiffLoading,
    isCommitLoading,
    ignoreWhitespace = false,
    onToggleIgnoreWhitespace,
    currentBranch = '',
    repoPath = '',
    onRefresh,
    onSelectFile,
    onStageFile,
    onUnstageFile,
    onStageAll,
    onUnstageAll,
    onStageHunk,
    onUnstageHunk,
    onDiscardFile,
    onDiscardAll,
    onCommit,
    onOpenTrash,
    trashCount = 0,
    onCreateBranch,
    onAddToGitignore,
    onGenerateGitignore,
    onGoToGraph,
    onOpenConflictResolver,
    onOpenAI,
    headCommitSummary = '',
  }: Props = $props();

  let fileSearchQuery = $state('');
  let windowWidth = $state(typeof window !== 'undefined' ? window.innerWidth : 1200);
  let isMobileView = $derived(windowWidth < 860);
  let activeMobileTab = $state<'files' | 'diff'>('files');
  let isPanelCollapsed = $state(false);
  let showMoreMenu = $state(false);

  $effect(() => {
    if (!selectedFilePath && status && status.total_dirty_count > 0) {
      const first =
        status.unstaged[0] ||
        status.staged[0] ||
        status.conflicted[0] ||
        status.untracked[0];
      if (first) {
        const isStaged = status.staged.some((s) => s.path === first.path);
        onSelectFile(first, isStaged);
      }
    }
  });

  function handleSelectFileWithResponsive(item: FileStatusItem, isStaged: boolean) {
    onSelectFile(item, isStaged);
    if (isMobileView) {
      activeMobileTab = 'diff';
    }
  }

  let contextMenuData = $state<{
    x: number;
    y: number;
    filePath: string;
    isStaged: boolean;
    isUntracked: boolean;
    isConflicted: boolean;
  } | null>(null);

  let showGitignoreModal = $state<boolean>(false);
  let fileHistoryTarget = $state<string | null>(null);

  function handleContextMenu(
    e: MouseEvent,
    filePath: string,
    isStaged: boolean,
    isUntracked: boolean,
    isConflicted: boolean = false
  ) {
    e.preventDefault();
    e.stopPropagation();
    contextMenuData = { x: e.clientX, y: e.clientY, filePath, isStaged, isUntracked, isConflicted };
  }

  function filterList(items: FileStatusItem[] | undefined): FileStatusItem[] {
    if (!items) return [];
    if (!fileSearchQuery.trim()) return items;
    const q = fileSearchQuery.trim().toLowerCase();
    return items.filter((it) => it.path.toLowerCase().includes(q));
  }

  let filteredConflicted = $derived(filterList(status?.conflicted));
  let filteredStaged = $derived(filterList(status?.staged));
  let filteredUnstaged = $derived(filterList(status?.unstaged));
  let filteredUntrackedAll = $derived(filterList(status?.untracked));

  let untrackedLimit = $state(100);
  let visibleUntracked = $derived(filteredUntrackedAll.slice(0, untrackedLimit));
  let totalUntracked = $derived(filteredUntrackedAll.length);
  let hasMoreUntracked = $derived(totalUntracked > untrackedLimit);

  const HEAVY_DIR_PATTERNS = [
    'node_modules', 'target', 'dist', '.svelte-kit', '.next',
    '.turbo', '.venv', 'venv', '__pycache__', 'build', 'vendor',
  ];

  let detectedHeavyFolders = $derived.by(() => {
    if (!status?.untracked) return [];
    const found = new Set<string>();
    for (const item of status.untracked) {
      for (const pattern of HEAVY_DIR_PATTERNS) {
        if (
          item.path === pattern ||
          item.path === `${pattern}/` ||
          item.path.startsWith(`${pattern}/`) ||
          item.path.includes(`/${pattern}/`)
        ) {
          found.add(pattern);
        }
      }
    }
    return Array.from(found);
  });

  function getStatusBadge(item: FileStatusItem) {
    switch (item.status) {
      case 'added':
        return { label: 'A', class: 'text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800/40' };
      case 'modified':
        return { label: 'M', class: 'text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800/40' };
      case 'deleted':
        return { label: 'D', class: 'text-rose-700 dark:text-rose-400 bg-rose-100 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800/40' };
      case 'renamed':
        return { label: 'R', class: 'text-purple-700 dark:text-purple-400 bg-purple-100 dark:bg-purple-950/60 border-purple-300 dark:border-purple-800/40' };
      case 'untracked':
        return { label: 'U', class: 'text-purple-700 dark:text-purple-400 bg-purple-100 dark:bg-purple-950/60 border-purple-300 dark:border-purple-800/40' };
      case 'conflicted':
        return { label: 'C', class: 'text-orange-700 dark:text-orange-400 bg-orange-100 dark:bg-orange-950/60 border-orange-300 dark:border-orange-800/40 animate-pulse' };
      default:
        return { label: '•', class: 'text-zinc-600 dark:text-zinc-400 bg-zinc-200 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-800' };
    }
  }

  let panelWidth = $state<number>(384);
  let isResizingWidth = $state<boolean>(false);
  let resizeStartX = 0;
  let resizeStartWidth = 0;

  function handleStartResizeWidth(e: MouseEvent) {
    isResizingWidth = true;
    resizeStartX = e.clientX;
    resizeStartWidth = panelWidth;

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (!isResizingWidth) return;
      panelWidth = Math.max(260, Math.min(680, resizeStartWidth + (moveEvent.clientX - resizeStartX)));
    };
    const onMouseUp = () => {
      isResizingWidth = false;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }
</script>

<svelte:window onresize={() => (windowWidth = window.innerWidth)} />

<div class="h-full w-full flex flex-col overflow-hidden bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 select-none relative">
  {#if isMobileView}
    <div class="h-10 px-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/90 dark:bg-zinc-900/90 flex items-center justify-between shrink-0 shadow-2xs">
      <div class="flex items-center bg-zinc-200/80 dark:bg-zinc-800/80 p-0.5 rounded-lg text-xs">
        <button
          type="button"
          onclick={() => (activeMobileTab = 'files')}
          class="px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer {activeMobileTab === 'files' ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-semibold shadow-xs' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
        >
          <FolderGit2 class="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
          <span>{localeState.t('workingTree.viewFilesTab')}</span>
          {#if (status?.total_dirty_count || 0) > 0}
            <span class="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-cyan-100 dark:bg-cyan-900/60 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800/50">
              {status?.total_dirty_count}
            </span>
          {/if}
        </button>

        <button
          type="button"
          onclick={() => (activeMobileTab = 'diff')}
          class="px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer {activeMobileTab === 'diff' ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-semibold shadow-xs' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
        >
          <GitCompare class="w-3.5 h-3.5 text-indigo-500" />
          <span>{localeState.t('workingTree.viewDiffTab')}</span>
        </button>
      </div>

      <button
        type="button"
        onclick={onOpenTrash}
        class="flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300 text-[11px] font-medium transition-colors cursor-pointer"
        title={localeState.t('workingTree.openSafeDiscardTrash')}
      >
        <ShieldCheck class="w-3 h-3" />
        {#if trashCount > 0}
          <span class="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-emerald-200 dark:bg-emerald-800/80 text-emerald-900 dark:text-emerald-200">
            {trashCount}
          </span>
        {/if}
      </button>
    </div>
  {/if}

  <div class="flex-1 flex overflow-hidden w-full relative">
    <!-- Left Column -->
    <div
      style={isMobileView ? (activeMobileTab === 'files' ? 'width: 100%;' : 'display: none;') : isPanelCollapsed ? 'display: none;' : `width: ${panelWidth}px;`}
      class="@container h-full border-r border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/80 dark:bg-zinc-950/60 flex flex-col shrink-0 overflow-hidden transition-[width] duration-75"
    >
      <!-- Header Summary -->
      <div class="p-2.5 border-b border-zinc-200 dark:border-zinc-800/80 bg-zinc-100/70 dark:bg-zinc-900/40 flex items-center justify-between gap-1 shrink-0">
        <div class="flex items-center gap-2 min-w-0">
          <FolderGit2 class="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
          <span class="font-bold text-xs text-zinc-900 dark:text-zinc-100 truncate">{localeState.t('workingTree.title')}</span>
          {#if (status?.total_dirty_count || 0) > 0}
            <span class="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800/60 shrink-0">
              {status?.total_dirty_count}
            </span>
          {/if}
        </div>

        <div class="flex items-center gap-1 shrink-0">
          {#if onRefresh}
            <button
              type="button"
              onclick={onRefresh}
              class="p-1 rounded-md hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              title={localeState.t('workingTree.refreshStatus')}
            >
              <RefreshCw class="w-3.5 h-3.5" />
            </button>
          {/if}

          <button
            type="button"
            onclick={onOpenTrash}
            class="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300 text-[11px] font-medium transition-colors cursor-pointer"
            title={localeState.t('workingTree.openSafeDiscardTrash')}
          >
            <ShieldCheck class="w-3 h-3" />
            <span class="hidden @[340px]:inline">{localeState.t('workingTree.safeDiscard')}</span>
            {#if trashCount > 0}
              <span class="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-emerald-200 dark:bg-emerald-800/80 text-emerald-900 dark:text-emerald-200">
                {trashCount}
              </span>
            {/if}
          </button>

          <div class="relative">
            <button
              type="button"
              onclick={() => (showMoreMenu = !showMoreMenu)}
              class="p-1 rounded-md hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              title={localeState.t('workingTree.moreOptions')}
            >
              <MoreVertical class="w-3.5 h-3.5" />
            </button>

            {#if showMoreMenu}
              <button
                type="button"
                class="fixed inset-0 z-30 cursor-default bg-transparent border-0 w-full h-full"
                onclick={() => (showMoreMenu = false)}
                aria-label="Close menu"
                tabindex="-1"
              ></button>
              <div class="absolute right-0 top-full mt-1 w-48 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xl py-1 z-40 text-xs">
                <button
                  type="button"
                  onclick={() => { showGitignoreModal = true; showMoreMenu = false; }}
                  class="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  <FileCode class="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                  <span>{localeState.t('workingTree.openGitignoreManager')}</span>
                </button>
                <button
                  type="button"
                  onclick={() => { modalState.openGitHooks(); showMoreMenu = false; }}
                  class="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  <Anchor class="w-3.5 h-3.5 text-amber-500" />
                  <span>{localeState.t('gitHooks.title')}</span>
                </button>
                {#if (status?.unstaged.length || 0) > 0}
                  <div class="my-1 border-t border-zinc-200 dark:border-zinc-800"></div>
                  <button
                    type="button"
                    onclick={() => { onDiscardAll(); showMoreMenu = false; }}
                    class="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-400 cursor-pointer"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                    <span>{localeState.t('workingTree.discardAllProtected')}</span>
                  </button>
                {/if}
              </div>
            {/if}
          </div>

          {#if !isMobileView}
            <button
              type="button"
              onclick={() => (isPanelCollapsed = true)}
              class="p-1 rounded-md hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              title={localeState.t('workingTree.collapsePanel')}
            >
              <PanelLeftClose class="w-3.5 h-3.5" />
            </button>
          {/if}
        </div>
      </div>

      <WorkingTreeFileList
        {status}
        {selectedFilePath}
        {selectedFileIsStaged}
        bind:fileSearchQuery
        {detectedHeavyFolders}
        {filteredConflicted}
        {filteredStaged}
        {filteredUnstaged}
        {filteredUntrackedAll}
        {visibleUntracked}
        {totalUntracked}
        {hasMoreUntracked}
        bind:untrackedLimit
        {getStatusBadge}
        onSelectFile={handleSelectFileWithResponsive}
        onContextMenu={handleContextMenu}
        {onStageFile}
        {onUnstageFile}
        {onStageAll}
        {onUnstageAll}
        {onDiscardFile}
        {onDiscardAll}
        {onAddToGitignore}
        {onGenerateGitignore}
        {onGoToGraph}
        {onOpenConflictResolver}
      />

      <CommitBox
        stagedCount={status?.staged.length || 0}
        unstagedCount={(status?.unstaged.length || 0) + (status?.untracked.length || 0)}
        stagedFiles={status?.staged || []}
        {currentBranch}
        {repoPath}
        {headCommitSummary}
        isLoading={isCommitLoading}
        {onCommit}
        {onStageAll}
        {onCreateBranch}
        {onAddToGitignore}
        {onOpenAI}
        onUnstageFiles={async (files) => {
          for (const f of files) {
            await onUnstageFile(f);
          }
        }}
      />
    </div>

    {#if !isMobileView && !isPanelCollapsed}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_no_noninteractive_tabindex -->
      <div
        role="separator"
        aria-orientation="vertical"
        tabindex="-1"
        onmousedown={handleStartResizeWidth}
        class="w-1.5 h-full bg-zinc-200/80 dark:bg-zinc-800/80 hover:bg-cyan-500 active:bg-cyan-600 cursor-col-resize transition-colors flex items-center justify-center shrink-0 group relative z-10 select-none {isResizingWidth ? 'bg-cyan-500!' : ''}"
        title={localeState.t('common.ui.dragResizeFileList')}
      >
        <div class="w-0.5 h-10 rounded-full bg-zinc-400 dark:bg-zinc-600 group-hover:bg-white transition-colors"></div>
      </div>
    {/if}

    <!-- Right Column: Interactive Diff Viewer -->
    <div
      style={isMobileView ? (activeMobileTab === 'diff' ? 'width: 100%;' : 'display: none;') : 'flex: 1;'}
      class="h-full overflow-hidden flex flex-col"
    >
      <DiffViewer
        {diffDetail}
        isLoading={isDiffLoading}
        {ignoreWhitespace}
        {repoPath}
        {isPanelCollapsed}
        {isMobileView}
        onTogglePanel={() => (isPanelCollapsed = !isPanelCollapsed)}
        onBackToFiles={() => (activeMobileTab = 'files')}
        {onToggleIgnoreWhitespace}
        onStageHunk={(idx) => onStageHunk(idx)}
        onUnstageHunk={(idx) => onUnstageHunk(idx)}
        onStageFile={() => selectedFilePath && onStageFile(selectedFilePath)}
        onUnstageFile={() => selectedFilePath && onUnstageFile(selectedFilePath)}
        onDiscardFile={() => selectedFilePath && onDiscardFile(selectedFilePath)}
      />
    </div>
  </div>
</div>

{#if contextMenuData}
  <WorkingTreeContextMenu
    x={contextMenuData.x}
    y={contextMenuData.y}
    filePath={contextMenuData.filePath}
    isStaged={contextMenuData.isStaged}
    isUntracked={contextMenuData.isUntracked}
    isConflicted={contextMenuData.isConflicted}
    {repoPath}
    onClose={() => (contextMenuData = null)}
    onStage={async (p) => { await onStageFile(p); }}
    onUnstage={async (p) => { await onUnstageFile(p); }}
    onDiscard={async (p) => { await onDiscardFile(p); }}
    onAddToGitignore={onAddToGitignore}
    onOpenFileHistory={(p) => { fileHistoryTarget = p; }}
  />
{/if}

{#if showGitignoreModal}
  <GitignoreManagerModal
    {repoPath}
    onClose={() => (showGitignoreModal = false)}
    onUpdated={async () => {
      if (onGenerateGitignore) await onGenerateGitignore();
    }}
  />
{/if}

{#if fileHistoryTarget}
  <FileHistoryModal
    isOpen={true}
    {repoPath}
    filePath={fileHistoryTarget}
    onClose={() => (fileHistoryTarget = null)}
  />
{/if}
