<script lang="ts">
  import type { FileDeltaStatus, FileGrepMatch, TreeEntryItem } from '../../types';
  import {
    Folder,
    FolderOpen,
    Search,
    ChevronRight,
    ChevronDown,
    ArrowLeft,
    LocateFixed,
    RefreshCw,
    GitCommit,
    FolderGit2,
    PanelLeftClose,
    PanelLeftOpen,
  } from '@lucide/svelte';
  import { localeState } from '../../state/localeState.svelte';

  interface Props {
    treeWidth: number;
    isTreeCollapsed: boolean;
    isDraggingSplitter: boolean;
    explorerTab: 'tree' | 'search';
    selectedCommitOid: string | null;
    selectedRefLabel: string;
    isTreeLoading: boolean;
    directoryEntries: Record<string, TreeEntryItem[]>;
    expandedDirs: Set<string>;
    dirtyFolders: Set<string>;
    treeSearchQuery: string;
    grepQuery: string;
    grepCaseSensitive: boolean;
    grepResults: FileGrepMatch[];
    isGrepSearching: boolean;
    selectedFilePath: string | null;
    gitStatusMap: Map<string, { status: FileDeltaStatus; isStaged: boolean }>;
    onOpenRefPicker: () => void;
    onSelectCommit?: (commitId: string) => void;
    onRevealFile: (path: string) => void;
    onRefreshTree: () => void;
    onToggleDirectory: (dirPath: string) => void;
    onSelectFile: (filePath: string, jumpToLine?: number, autoReveal?: boolean) => void;
    onContextMenu: (e: MouseEvent, path: string) => void;
    onRunGrepSearch: () => void;
    onStartDraggingSplitter: (e: MouseEvent) => void;
    getFileIcon: (fileName: string) => any;
    formatBytes: (bytes: number) => string;
  }

  let {
    treeWidth,
    isTreeCollapsed = $bindable(),
    isDraggingSplitter,
    explorerTab = $bindable(),
    selectedCommitOid = $bindable(),
    selectedRefLabel = $bindable(),
    isTreeLoading,
    directoryEntries,
    expandedDirs,
    dirtyFolders,
    treeSearchQuery = $bindable(),
    grepQuery = $bindable(),
    grepCaseSensitive = $bindable(),
    grepResults,
    isGrepSearching,
    selectedFilePath,
    gitStatusMap,
    onOpenRefPicker,
    onSelectCommit,
    onRevealFile,
    onRefreshTree,
    onToggleDirectory,
    onSelectFile,
    onContextMenu,
    onRunGrepSearch,
    onStartDraggingSplitter,
    getFileIcon,
    formatBytes,
  }: Props = $props();
</script>

{#if !isTreeCollapsed}
  <div
    class="h-full border-r border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-950/80 flex flex-col shrink-0 relative transition-none"
    style="width: {treeWidth}px"
  >
    <!-- Explorer Header: Target Ref Picker & Actions -->
    <div class="p-2.5 border-b border-zinc-200 dark:border-zinc-800/80 bg-zinc-100/70 dark:bg-zinc-900/40 flex flex-col gap-2 shrink-0">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-1.5 min-w-0">
          <FolderGit2 class="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
          <span class="font-bold text-xs text-zinc-900 dark:text-zinc-100 truncate">Explorer</span>
        </div>

        <div class="flex items-center gap-1">
          {#if selectedFilePath}
            <button
              onclick={() => onRevealFile(selectedFilePath!)}
              class="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-cyan-600 dark:text-zinc-400 dark:hover:text-cyan-400 transition-colors cursor-pointer"
              title={localeState.t('explorer.repository.locateActiveFile')}
            >
              <LocateFixed class="w-3.5 h-3.5" />
            </button>
          {/if}
          <button
            onclick={onRefreshTree}
            class="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 transition-colors cursor-pointer"
            title={localeState.t('explorer.repository.reloadTreeTooltip')}
          >
            <RefreshCw class="w-3.5 h-3.5 {isTreeLoading ? 'animate-spin text-cyan-600 dark:text-cyan-400' : ''}" />
          </button>
          <button
            onclick={() => (isTreeCollapsed = true)}
            class="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 transition-colors cursor-pointer"
            title={localeState.t('explorer.repository.collapseTreeTooltip')}
          >
            <PanelLeftClose class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <!-- Target Ref Selector Button -->
      <button
        onclick={onOpenRefPicker}
        class="w-full flex items-center justify-between px-2 py-1.5 rounded-lg bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 hover:border-cyan-500/50 text-left transition-all cursor-pointer shadow-2xs group"
        title={localeState.t('explorer.repository.refPickerButtonTooltip')}
      >
        <div class="flex items-center gap-1.5 truncate min-w-0">
          {#if selectedCommitOid === null}
            <span class="w-2 h-2 rounded-full bg-emerald-500 shrink-0 animate-pulse"></span>
            <span class="text-xs font-semibold text-emerald-700 dark:text-emerald-400 truncate">{localeState.t('explorer.repository.workingTreeLive')}</span>
          {:else}
            <GitCommit class="w-3 h-3 text-indigo-500 shrink-0" />
            <span class="text-xs font-mono font-medium text-indigo-700 dark:text-indigo-400 truncate">{selectedRefLabel}</span>
          {/if}
        </div>
        <ChevronDown class="w-3 h-3 text-zinc-400 group-hover:text-cyan-500 transition-colors shrink-0 ml-1" />
      </button>

      {#if selectedCommitOid}
        <div class="flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 text-[11px]">
          {#if onSelectCommit}
            <button
              onclick={() => onSelectCommit(selectedCommitOid!)}
              class="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-100 font-medium cursor-pointer truncate"
              title={localeState.t('explorer.repository.backToCommitTooltip', { sha: selectedCommitOid.slice(0, 7) })}
            >
              <ArrowLeft class="w-3.5 h-3.5 shrink-0" />
              <span class="truncate">{localeState.t('explorer.repository.backToCommit', { sha: selectedCommitOid.slice(0, 7) })}</span>
            </button>
          {/if}
          <button
            onclick={() => {
              selectedCommitOid = null;
              selectedRefLabel = localeState.t('explorer.repository.workingTreeLabel');
            }}
            class="text-[10px] text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 underline cursor-pointer shrink-0 ml-auto"
            title={localeState.t('explorer.repository.switchToLive')}
          >
            Live
          </button>
        </div>
      {/if}

      <!-- Subtabs: File Tree vs Grep Search -->
      <div class="flex items-center gap-1 bg-zinc-200/50 dark:bg-zinc-950 p-0.5 rounded-lg text-[11px] font-medium">
        <button
          onclick={() => (explorerTab = 'tree')}
          class="flex-1 py-1 rounded-md flex items-center justify-center gap-1 cursor-pointer transition-all {explorerTab === 'tree' ? 'bg-white dark:bg-zinc-800 text-cyan-700 dark:text-cyan-300 font-semibold shadow-xs' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'}"
        >
          <Folder class="w-3 h-3" />
          <span>{localeState.t('explorer.repository.filesTab')}</span>
        </button>
        <button
          onclick={() => (explorerTab = 'search')}
          class="flex-1 py-1 rounded-md flex items-center justify-center gap-1 cursor-pointer transition-all {explorerTab === 'search' ? 'bg-white dark:bg-zinc-800 text-cyan-700 dark:text-cyan-300 font-semibold shadow-xs' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'}"
        >
          <Search class="w-3 h-3" />
          <span>{localeState.t('explorer.repository.findInRepo')}</span>
        </button>
      </div>

      {#if explorerTab === 'tree'}
        <div class="relative w-full">
          <Search class="w-3 h-3 text-zinc-400 dark:text-zinc-500 absolute left-2.5 top-2 pointer-events-none" />
          <input
            type="text"
            bind:value={treeSearchQuery}
            placeholder={localeState.t('explorer.repository.filterFileNames')}
            class="w-full bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 rounded-lg pl-7 pr-2 py-1 text-xs text-zinc-900 dark:text-zinc-300 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-cyan-500 font-mono"
          />
        </div>
      {:else}
        <div class="flex flex-col gap-1.5">
          <div class="relative w-full">
            <Search class="w-3 h-3 text-zinc-400 dark:text-zinc-500 absolute left-2.5 top-2.5 pointer-events-none" />
            <input
              type="text"
              bind:value={grepQuery}
              onkeydown={(e) => {
                if (e.key === 'Enter') onRunGrepSearch();
              }}
              placeholder={localeState.t('explorer.repository.findCodePlaceholder')}
              class="w-full bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 rounded-lg pl-7 pr-7 py-1 text-xs text-zinc-900 dark:text-zinc-300 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-cyan-500 font-mono"
            />
            <button
              onclick={onRunGrepSearch}
              class="absolute right-1.5 top-1 px-1.5 py-0.5 rounded text-[10px] bg-cyan-600 hover:bg-cyan-500 text-white font-medium cursor-pointer"
            >
              {localeState.t('explorer.repository.grepBtn')}
            </button>
          </div>
          <div class="flex items-center justify-between text-[10px] text-zinc-500 px-1">
            <label class="flex items-center gap-1 cursor-pointer select-none">
              <input
                type="checkbox"
                bind:checked={grepCaseSensitive}
                onchange={onRunGrepSearch}
                class="rounded text-cyan-600 focus:ring-0 w-3 h-3"
              />
              <span>{localeState.t('explorer.repository.caseSensitive')}</span>
            </label>
            {#if grepResults.length > 0}
              <span class="text-cyan-600 dark:text-cyan-400 font-mono">{localeState.t('explorer.repository.resultsCount', { count: grepResults.length })}</span>
            {/if}
          </div>
        </div>
      {/if}
    </div>

    <!-- Left Tab Body -->
    <div class="flex-1 overflow-y-auto p-1.5 text-xs font-mono">
      {#if explorerTab === 'tree'}
        {#if isTreeLoading && !directoryEntries['']}
          <div class="h-32 flex items-center justify-center text-zinc-500 text-xs gap-2">
            <div class="w-4 h-4 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin"></div>
            <span>{localeState.t('explorer.repository.readingTree')}</span>
          </div>
        {:else}
          {#snippet renderTree(dirPath: string, depth: number)}
            {const entries = $derived(directoryEntries[dirPath] || [])}
            {const filtered = $derived(treeSearchQuery.trim()
              ? entries.filter((e) => e.name.toLowerCase().includes(treeSearchQuery.toLowerCase()) || e.is_dir)
              : entries)}

            {#each filtered as item (item.path)}
              {#if item.is_dir}
                {const isExpanded = $derived(expandedDirs.has(item.path))}
                {const hasDirtyChild = $derived(dirtyFolders.has(item.path))}
                <div>
                  <button
                    onclick={() => onToggleDirectory(item.path)}
                    data-tree-path={item.path}
                    class="w-full flex items-center justify-between py-1 px-1.5 rounded hover:bg-zinc-200/60 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer text-left group"
                    style="padding-left: {depth * 14 + 6}px"
                  >
                    <div class="flex items-center gap-1.5 truncate min-w-0">
                      {#if isExpanded}
                        <ChevronDown class="w-3 h-3 text-zinc-400 dark:text-zinc-500 shrink-0" />
                        <FolderOpen class="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0" />
                      {:else}
                        <ChevronRight class="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 shrink-0" />
                        <Folder class="w-3.5 h-3.5 text-amber-500/80 dark:text-amber-400/80 shrink-0" />
                      {/if}
                      <span class="truncate font-medium text-[11px]">{item.name}</span>
                    </div>
                    {#if hasDirtyChild}
                      <span class="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 mr-1" title={localeState.t('common.ui.folderHasChanges')}></span>
                    {/if}
                  </button>

                  {#if isExpanded}
                    {#if directoryEntries[item.path]}
                      {@render renderTree(item.path, depth + 1)}
                    {:else}
                      <div class="py-1 text-[10px] text-zinc-400 dark:text-zinc-600 italic" style="padding-left: {(depth + 1) * 14 + 6}px">
                        Loading...
                      </div>
                    {/if}
                  {/if}
                </div>
              {:else}
                {const isSelected = $derived(selectedFilePath === item.path)}
                {const IconComponent = $derived(getFileIcon(item.name))}
                {const gitStatus = $derived(gitStatusMap.get(item.path))}
                <button
                  onclick={() => onSelectFile(item.path, undefined, false)}
                  data-tree-path={item.path}
                  oncontextmenu={(e) => {
                    e.preventDefault();
                    onContextMenu(e, item.path);
                  }}
                  class="w-full flex items-center justify-between py-1 px-1.5 rounded text-left transition-colors cursor-pointer {isSelected ? 'bg-cyan-100 dark:bg-cyan-950/60 text-cyan-950 dark:text-cyan-300 font-semibold border border-cyan-300 dark:border-cyan-800/50 shadow-xs' : 'hover:bg-zinc-200/60 dark:hover:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'}"
                  style="padding-left: {depth * 14 + 20}px"
                >
                  <div class="flex items-center gap-1.5 truncate min-w-0">
                    <IconComponent class="w-3.5 h-3.5 {isSelected ? 'text-cyan-600 dark:text-cyan-400' : 'text-zinc-400 dark:text-zinc-500'} shrink-0" />
                    <span class="truncate text-[11px] {gitStatus ? (gitStatus.status === 'untracked' ? 'text-emerald-600 dark:text-emerald-400 font-medium' : gitStatus.status === 'conflicted' ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-amber-600 dark:text-amber-400 font-medium') : ''}">
                      {item.name}
                    </span>
                  </div>

                  <div class="flex items-center gap-1 shrink-0 pl-1">
                    {#if gitStatus}
                      {#if gitStatus.status === 'untracked'}
                        <span class="px-1 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] font-bold">U</span>
                      {:else if gitStatus.status === 'conflicted'}
                        <span class="px-1 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[9px] font-bold">!</span>
                      {:else if gitStatus.isStaged}
                        <span class="px-1 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] font-bold">S</span>
                      {:else}
                        <span class="px-1 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[9px] font-bold">M</span>
                      {/if}
                    {/if}
                    {#if item.size !== undefined && item.size !== null}
                      <span class="text-[9px] text-zinc-400 dark:text-zinc-600">{formatBytes(item.size)}</span>
                    {/if}
                  </div>
                </button>
              {/if}
            {/each}
          {/snippet}

          {@render renderTree('', 0)}
        {/if}
      {:else}
        {#if isGrepSearching}
          <div class="h-32 flex flex-col items-center justify-center text-zinc-500 text-xs gap-2">
            <div class="w-4 h-4 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin"></div>
            <span>{localeState.t('explorer.repository.grepScanning')}</span>
          </div>
        {:else if grepResults.length === 0}
          <div class="p-6 text-center text-zinc-400 text-xs">
            {grepQuery ? localeState.t('explorer.repository.noGrepResults') : localeState.t('explorer.repository.grepPrompt')}
          </div>
        {:else}
          <div class="space-y-1">
            {#each grepResults as match}
              <button
                onclick={() => onSelectFile(match.file_path, match.line_number)}
                class="w-full text-left p-2 rounded-lg hover:bg-zinc-200/60 dark:hover:bg-zinc-900 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 transition-colors cursor-pointer group"
              >
                <div class="flex items-center justify-between text-[11px]">
                  <span class="text-cyan-700 dark:text-cyan-400 font-semibold truncate group-hover:underline">{match.file_path}</span>
                  <span class="text-[10px] text-zinc-400 font-mono shrink-0 ml-1">L{match.line_number}</span>
                </div>
                <div class="text-[10px] text-zinc-600 dark:text-zinc-400 truncate mt-0.5 font-mono bg-zinc-100 dark:bg-zinc-950 px-1.5 py-0.5 rounded">
                  {match.line_content}
                </div>
              </button>
            {/each}
          </div>
        {/if}
      {/if}
    </div>
  </div>

  <!-- Draggable Splitter Divider -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    onmousedown={onStartDraggingSplitter}
    class="w-1.5 h-full cursor-col-resize hover:bg-cyan-500/40 active:bg-cyan-500 transition-colors z-10 shrink-0 select-none {isDraggingSplitter ? 'bg-cyan-500' : 'bg-transparent'}"
    title={localeState.t('explorer.repository.dragSplitterTooltip')}
  ></div>
{:else}
  <button
    onclick={() => (isTreeCollapsed = false)}
    class="absolute left-2 top-2 z-20 p-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-md text-zinc-600 dark:text-zinc-300 hover:text-cyan-600 cursor-pointer"
    title={localeState.t('explorer.repository.expandTreeTooltip')}
  >
    <PanelLeftOpen class="w-4 h-4" />
  </button>
{/if}
