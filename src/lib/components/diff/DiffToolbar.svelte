<script lang="ts">
  import type { FileDiffDetail } from '../../types';
  import { localeState } from '../../state/localeState.svelte';
  import { toast } from '../../state/toastState.svelte';
  import {
    Columns2,
    AlignJustify,
    Plus,
    Minus,
    Trash2,
    FileCode,
    FileText,
    GitCompare,
    Check,
    Copy,
    Sparkles,
    ListOrdered,
    ArrowLeft,
    PanelLeftOpen,
    PanelLeftClose,
    Maximize2,
    Minimize2,
  } from '@lucide/svelte';

  interface Props {
    diffDetail: FileDiffDetail | null;
    contentMode: 'diff' | 'full';
    viewMode: 'unified' | 'split';
    diffEngine: 'monaco' | 'hunks';
    ignoreWhitespace: boolean;
    isMaximized: boolean;
    isPanelCollapsed: boolean;
    isMobileView: boolean;
    fullFileLineCount: number;
    copiedFullContent: boolean;
    hasStageHandlers: boolean;
    onTogglePanel?: () => void;
    onBackToFiles?: () => void;
    onToggleIgnoreWhitespace?: () => void;
    onStageFile?: () => void;
    onUnstageFile?: () => void;
    onDiscardFile?: () => void;
    onCopyFullFile: () => void;
  }

  let {
    diffDetail,
    contentMode = $bindable(),
    viewMode = $bindable(),
    diffEngine = $bindable(),
    ignoreWhitespace = $bindable(),
    isMaximized = $bindable(),
    isPanelCollapsed,
    isMobileView,
    fullFileLineCount,
    copiedFullContent,
    hasStageHandlers,
    onTogglePanel,
    onBackToFiles,
    onToggleIgnoreWhitespace,
    onStageFile,
    onUnstageFile,
    onDiscardFile,
    onCopyFullFile,
  }: Props = $props();
</script>

<div
  class="h-10 px-2 sm:px-3 border-b border-zinc-200 dark:border-zinc-800/80 bg-zinc-100/70 dark:bg-zinc-900/60 flex items-center justify-between gap-2 select-none shrink-0 overflow-hidden"
>
  <div class="flex items-center gap-1.5 min-w-[100px] flex-1 overflow-hidden">
    {#if isMobileView && onBackToFiles}
      <button
        type="button"
        onclick={onBackToFiles}
        class="flex items-center gap-1 px-2 py-1 rounded-md bg-cyan-100 dark:bg-cyan-950/60 hover:bg-cyan-200 dark:hover:bg-cyan-900/80 border border-cyan-300 dark:border-cyan-800/60 text-cyan-800 dark:text-cyan-300 text-[11px] font-sans font-semibold transition-colors cursor-pointer shrink-0"
        title={localeState.t('workingTree.backToFiles')}
      >
        <ArrowLeft class="w-3.5 h-3.5" />
        <span class="hidden xs:inline">
          {localeState.t('workingTree.backToFiles')}
        </span>
      </button>
    {:else if onTogglePanel}
      <button
        type="button"
        onclick={onTogglePanel}
        class="group p-1 rounded-md hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-all active:scale-95 cursor-pointer shrink-0"
        title={isPanelCollapsed
          ? localeState.t('workingTree.expandPanel')
          : localeState.t('workingTree.collapsePanel')}
      >
        {#if isPanelCollapsed}
          <PanelLeftOpen class="w-4 h-4 text-cyan-600 dark:text-cyan-400 flow-btn-icon group-hover:translate-x-0.5" />
        {:else}
          <PanelLeftClose class="w-4 h-4 flow-btn-icon group-hover:-translate-x-0.5" />
        {/if}
      </button>
    {/if}

    <FileCode class="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
    {#if diffDetail}
      <button
        type="button"
        onclick={() => {
          if (diffDetail?.path) {
            navigator.clipboard.writeText(diffDetail.path);
            toast.info(localeState.t('diff.copyFullFileTooltip'), diffDetail.path);
          }
        }}
        class="font-bold text-zinc-900 dark:text-zinc-100 truncate min-w-0 text-left hover:underline cursor-pointer"
        title="{diffDetail.path} (Click to copy)"
      >
        {diffDetail.path}
      </button>
      {#if diffDetail.old_path}
        <span
          class="text-zinc-500 text-[11px] truncate min-w-0 shrink hidden lg:inline"
          title={diffDetail.old_path}
        >
          {localeState.t('diff.renamedFrom', { path: diffDetail.old_path })}
        </span>
      {/if}

      <div class="flex items-center gap-1 ml-1 text-[11px] font-mono shrink-0">
        {#if diffDetail.additions > 0}
          <span class="text-emerald-600 dark:text-emerald-400 font-semibold">
            +{diffDetail.additions}
          </span>
        {/if}
        {#if diffDetail.deletions > 0}
          <span class="text-rose-600 dark:text-rose-400 font-semibold">
            -{diffDetail.deletions}
          </span>
        {/if}
      </div>
    {:else}
      <span class="text-zinc-400 dark:text-zinc-500 italic truncate">
        {localeState.t('diff.noFileSelected')}
      </span>
    {/if}
  </div>

  {#if diffDetail}
    <div class="flex items-center gap-1.5 select-none min-w-0 overflow-x-auto no-scrollbar shrink">
      <!-- Content Mode: Diff vs Full File -->
      <div class="flex items-center bg-zinc-200/80 dark:bg-zinc-950 border border-zinc-300/80 dark:border-zinc-800 rounded-lg p-0.5 text-xs shrink-0 shadow-2xs">
        <button
          onclick={() => (contentMode = 'diff')}
          class="px-1.5 xl:px-2 py-0.5 rounded-md flex items-center gap-1 text-[11px] whitespace-nowrap transition-colors cursor-pointer {contentMode === 'diff'
            ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white font-semibold shadow-xs'
            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
          title={localeState.t('diff.viewDiffTooltip')}
        >
          <GitCompare class="w-3 h-3 text-cyan-600 dark:text-cyan-400 shrink-0" />
          <span class="hidden xl:inline">{localeState.t('diff.viewDiff')}</span>
        </button>
        <button
          onclick={() => (contentMode = 'full')}
          class="px-1.5 xl:px-2 py-0.5 rounded-md flex items-center gap-1 text-[11px] whitespace-nowrap transition-colors cursor-pointer {contentMode === 'full'
            ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white font-semibold shadow-xs'
            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
          title={localeState.t('diff.viewFullFileTooltip')}
        >
          <FileText class="w-3 h-3 text-indigo-500 dark:text-indigo-400 shrink-0" />
          <span class="hidden xl:inline">{localeState.t('diff.viewFullFile')}</span>
        </button>
      </div>

      <div class="h-4 w-px bg-zinc-200 dark:bg-zinc-800 shrink-0"></div>

      {#if contentMode === 'diff'}
        <!-- Engine Switcher -->
        <div class="flex items-center bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 text-xs shrink-0">
          <button
            onclick={() => (diffEngine = 'monaco')}
            class="px-1.5 xl:px-2 py-0.5 rounded flex items-center gap-1 text-[11px] whitespace-nowrap transition-colors cursor-pointer {diffEngine === 'monaco'
              ? 'bg-white dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300 border border-zinc-200 dark:border-cyan-800/60 font-medium shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
            title={localeState.t('diff.vsCodeTooltip')}
          >
            <Sparkles class="w-3 h-3 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <span class="hidden xl:inline">{localeState.t('diff.vsCodeEngine')}</span>
          </button>
          <button
            onclick={() => (diffEngine = 'hunks')}
            class="px-1.5 xl:px-2 py-0.5 rounded flex items-center gap-1 text-[11px] whitespace-nowrap transition-colors cursor-pointer {diffEngine === 'hunks'
              ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white font-medium shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
            title={localeState.t('diff.hunksTooltip')}
          >
            <ListOrdered class="w-3 h-3 shrink-0" />
            <span class="hidden xl:inline">{localeState.t('diff.hunksEngine')}</span>
          </button>
        </div>

        <div class="h-4 w-px bg-zinc-200 dark:bg-zinc-800 shrink-0"></div>

        <!-- Mode Switcher -->
        <div class="flex items-center bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 text-xs shrink-0">
          <button
            onclick={() => (viewMode = 'unified')}
            class="px-1.5 2xl:px-2 py-0.5 rounded flex items-center gap-1 text-[11px] whitespace-nowrap transition-colors cursor-pointer {viewMode === 'unified'
              ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white font-medium shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
            title={localeState.t('diff.unifiedTooltip')}
          >
            <AlignJustify class="w-3 h-3 shrink-0" />
            <span class="hidden 2xl:inline">{localeState.t('diff.unifiedMode')}</span>
          </button>
          <button
            onclick={() => (viewMode = 'split')}
            class="px-1.5 2xl:px-2 py-0.5 rounded flex items-center gap-1 text-[11px] whitespace-nowrap transition-colors cursor-pointer {viewMode === 'split'
              ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white font-medium shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
            title={localeState.t('diff.splitTooltip')}
          >
            <Columns2 class="w-3 h-3 shrink-0" />
            <span class="hidden 2xl:inline">{localeState.t('diff.splitMode')}</span>
          </button>
        </div>

        <!-- Whitespace Toggle -->
        <button
          onclick={() => {
            if (onToggleIgnoreWhitespace) {
              onToggleIgnoreWhitespace();
            } else {
              ignoreWhitespace = !ignoreWhitespace;
            }
          }}
          class="px-1.5 2xl:px-2 py-0.5 rounded-lg flex items-center gap-1 text-[11px] whitespace-nowrap transition-colors cursor-pointer border shrink-0 {ignoreWhitespace
            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700/60 font-medium'
            : 'bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-200'}"
          title={localeState.t('diff.ignoreSpaceTooltip')}
        >
          <span class="font-mono text-[10px] opacity-70">␣</span>
          <span class="hidden sm:inline">{localeState.t('diff.ignoreSpace')}</span>
        </button>

        {#if hasStageHandlers}
          <div class="h-4 w-px bg-zinc-200 dark:bg-zinc-800 shrink-0"></div>
          <div class="flex items-center gap-1 shrink-0">
            {#if diffDetail.is_staged}
              {#if onUnstageFile}
                <button
                  onclick={onUnstageFile}
                  class="group px-2.5 py-1 rounded bg-white dark:bg-zinc-800 hover:bg-amber-100 dark:hover:bg-amber-950/60 hover:text-amber-800 dark:hover:text-amber-300 hover:border-amber-300 dark:hover:border-amber-700/50 border border-zinc-200 dark:border-zinc-700/60 text-zinc-700 dark:text-zinc-300 text-[11px] flex items-center gap-1 cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                  title={localeState.t('diff.unstageFile')}
                >
                  <Minus class="w-3 h-3 text-amber-500 dark:text-amber-400 shrink-0 flow-btn-icon group-hover:scale-110" />
                  <span class="hidden @[980px]:inline">{localeState.t('diff.unstageFile')}</span>
                </button>
              {/if}
            {:else}
              {#if onStageFile}
                <button
                  onclick={onStageFile}
                  class="group px-2.5 py-1 rounded bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-[11px] flex items-center gap-1 font-medium cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                  title={localeState.t('diff.stageFile')}
                >
                  <Plus class="w-3 h-3 shrink-0 flow-btn-icon group-hover:rotate-90" />
                  <span class="hidden @[980px]:inline">{localeState.t('diff.stageFile')}</span>
                </button>
              {/if}
              {#if onDiscardFile}
                <button
                  onclick={onDiscardFile}
                  class="group p-1 rounded bg-white dark:bg-zinc-900 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 dark:hover:text-rose-400 border border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 text-[11px] cursor-pointer transition-all active:scale-95 shrink-0"
                  title={localeState.t('diff.discardFileTooltip')}
                >
                  <Trash2 class="w-3.5 h-3.5 flow-btn-icon group-hover:-rotate-12" />
                </button>
              {/if}
            {/if}
          </div>
        {/if}
      {:else}
        <div class="flex items-center gap-1.5 shrink-0">
          <span class="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 px-1.5 py-0.5 rounded bg-zinc-200/60 dark:bg-zinc-800/60">
            {localeState.t('diff.linesCount', { count: fullFileLineCount })}
          </span>
          <button
            onclick={onCopyFullFile}
            class="group px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px] flex items-center gap-1 cursor-pointer transition-all active:scale-95 shadow-2xs whitespace-nowrap"
            title={localeState.t('diff.copyFullFileTooltip')}
          >
            {#if copiedFullContent}
              <Check class="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0 flow-icon-pop" />
              <span class="hidden @[780px]:inline text-emerald-600 dark:text-emerald-400">{localeState.t('common.copied')}</span>
            {:else}
              <Copy class="w-3 h-3 shrink-0 flow-btn-icon group-hover:scale-110" />
              <span class="hidden @[780px]:inline">{localeState.t('common.copy')}</span>
            {/if}
          </button>
        </div>
      {/if}

      <div class="h-4 w-px bg-zinc-200 dark:bg-zinc-800 shrink-0"></div>

      <button
        type="button"
        onclick={() => (isMaximized = !isMaximized)}
        class="group p-1 rounded-md bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer transition-all active:scale-95 shrink-0 shadow-2xs"
        title={isMaximized ? localeState.t('workingTree.restoreDiff') : localeState.t('workingTree.maximizeDiff')}
      >
        {#if isMaximized}
          <Minimize2 class="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 flow-btn-icon group-hover:scale-90" />
        {:else}
          <Maximize2 class="w-3.5 h-3.5 flow-btn-icon group-hover:scale-110" />
        {/if}
      </button>
    </div>
  {/if}
</div>
