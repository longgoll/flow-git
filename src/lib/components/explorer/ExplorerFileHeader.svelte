<script lang="ts">
  import type { FileDeltaStatus } from '../../types';
  import {
    FolderOpen,
    FileCode,
    FileText,
    ChevronDown,
    Copy,
    Check,
    WrapText,
    Map as MapIcon,
    Trash2,
    History,
    UserCheck,
    ExternalLink,
    Code,
    Edit3,
    Eye,
    BookOpen,
    GitCompare,
    Save,
    MoreVertical,
    Sparkles,
    CheckCircle2,
    RotateCcw,
  } from '@lucide/svelte';
  import { localeState } from '../../state/localeState.svelte';

  interface Props {
    selectedFilePath: string;
    pathSegments: string[];
    fileSize: number;
    selectedFileGitStatus: { status: FileDeltaStatus; isStaged: boolean } | null | undefined;
    hasUnsavedChanges: boolean;
    isMarkdownFile: boolean;
    isBinary: boolean;
    editorMode: 'preview' | 'edit' | 'diff';
    markdownViewMode: 'rich' | 'raw';
    isSaving: boolean;
    wordWrap: 'on' | 'off';
    minimap: boolean;
    showBlame: boolean;
    preferredEditor: 'cursor' | 'antigravity' | 'code' | 'zed' | 'default';
    currentEditorMeta: { name: string; icon: any; color: string };
    showEditorDropdown: boolean;
    showMoreDropdown: boolean;
    onCopyPath: (isAbsolute: boolean) => void;
    onCopyContent: () => void;
    onBreadcrumbClick: (index: number) => void;
    onToggleDiffMode: () => void;
    onSave: () => void;
    onToggleBlame: () => void;
    onOpenFileHistory: () => void;
    onOpenInEditor: (editor: 'cursor' | 'antigravity' | 'code' | 'zed' | 'default') => void;
    onRevealInExplorer: () => void;
    onStageFile?: (filePath: string) => Promise<void>;
    onUnstageFile?: (filePath: string) => Promise<void>;
    onDiscardFile?: (filePath: string) => Promise<void>;
    onNukeFile?: (filePath: string) => void;
    formatBytes: (bytes: number) => string;
  }

  let {
    selectedFilePath,
    pathSegments,
    fileSize,
    selectedFileGitStatus,
    hasUnsavedChanges,
    isMarkdownFile,
    isBinary,
    editorMode = $bindable(),
    markdownViewMode = $bindable(),
    isSaving,
    wordWrap = $bindable(),
    minimap = $bindable(),
    showBlame,
    preferredEditor,
    currentEditorMeta,
    showEditorDropdown = $bindable(),
    showMoreDropdown = $bindable(),
    onCopyPath,
    onCopyContent,
    onBreadcrumbClick,
    onToggleDiffMode,
    onSave,
    onToggleBlame,
    onOpenFileHistory,
    onOpenInEditor,
    onRevealInExplorer,
    onStageFile,
    onUnstageFile,
    onDiscardFile,
    onNukeFile,
    formatBytes,
  }: Props = $props();
</script>

<div class="h-10 px-3 border-b border-zinc-200 dark:border-zinc-800/80 bg-zinc-100/70 dark:bg-zinc-900/60 flex items-center justify-between shrink-0 select-none gap-2 overflow-hidden">
  <!-- Interactive Segmented Breadcrumbs & File Details -->
  <div class="flex items-center gap-1.5 truncate min-w-[100px] flex-1">
    <FileCode class="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />

    <div class="flex items-center gap-1 text-xs font-mono truncate">
      {#each pathSegments as segment, idx}
        {#if idx > 0}
          <span class="text-zinc-400 text-[10px] shrink-0">/</span>
        {/if}
        {#if idx === pathSegments.length - 1}
          <span class="font-bold text-zinc-900 dark:text-zinc-100 truncate">{segment}</span>
          <button
            onclick={() => onCopyPath(false)}
            class="p-0.5 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/50 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
            title={localeState.t('explorer.repository.copyPath')}
          >
            <Copy class="w-3 h-3" />
          </button>
        {:else}
          <button
            onclick={() => onBreadcrumbClick(idx)}
            class="text-zinc-500 hover:text-cyan-600 dark:hover:text-cyan-400 hover:underline cursor-pointer transition-colors truncate"
            title={localeState.t('explorer.repository.clickToOpenFolder', { dir: segment })}
          >
            {segment}
          </button>
        {/if}
      {/each}
    </div>

    <!-- File badges -->
    <div class="flex items-center gap-1.5 ml-1 font-mono text-[10px] shrink-0">
      {#if fileSize > 0}
        <span class="px-1.5 py-0.2 rounded bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700/60">
          {formatBytes(fileSize)}
        </span>
      {/if}

      {#if selectedFileGitStatus}
        {#if selectedFileGitStatus.status === 'untracked'}
          <span class="px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 font-bold">
            Untracked
          </span>
        {:else if selectedFileGitStatus.status === 'conflicted'}
          <span class="px-1.5 py-0.2 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/50 font-bold">
            Conflict
          </span>
        {:else if selectedFileGitStatus.isStaged}
          <span class="px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50 font-bold">
            Staged
          </span>
        {:else}
          <span class="px-1.5 py-0.2 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50 font-bold">
            Modified
          </span>
        {/if}
      {/if}

      {#if hasUnsavedChanges}
        <span class="px-1.5 py-0.2 rounded bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 font-bold animate-pulse">
          {localeState.t('explorer.repository.unsavedBadge')}
        </span>
      {/if}
    </div>
  </div>

  <!-- Editor Toolbar Actions -->
  <div class="flex items-center gap-1.5 min-w-0 shrink overflow-x-auto no-scrollbar">
    {#if isMarkdownFile && editorMode === 'preview'}
      <div class="flex items-center bg-purple-100/70 dark:bg-purple-950/50 p-0.5 rounded-lg border border-purple-200/80 dark:border-purple-800/50 text-[11px]">
        <button
          onclick={() => (markdownViewMode = 'rich')}
          class="px-2 py-0.5 rounded-md flex items-center gap-1 cursor-pointer transition-all {markdownViewMode === 'rich' ? 'bg-white dark:bg-zinc-900 text-purple-700 dark:text-purple-300 font-semibold shadow-xs' : 'text-purple-600/70 dark:text-purple-400/70 hover:text-purple-900 dark:hover:text-purple-200'}"
          title={localeState.t('explorer.repository.toggleMarkdownMode')}
        >
          <BookOpen class="w-3 h-3" />
          <span class="hidden @[980px]:inline">{localeState.t('explorer.repository.richPreview')}</span>
        </button>
        <button
          onclick={() => (markdownViewMode = 'raw')}
          class="px-2 py-0.5 rounded-md flex items-center gap-1 cursor-pointer transition-all {markdownViewMode === 'raw' ? 'bg-white dark:bg-zinc-900 text-purple-700 dark:text-purple-300 font-semibold shadow-xs' : 'text-purple-600/70 dark:text-purple-400/70 hover:text-purple-900 dark:hover:text-purple-200'}"
          title={localeState.t('explorer.repository.toggleMarkdownMode')}
        >
          <Code class="w-3 h-3" />
          <span class="hidden @[980px]:inline">{localeState.t('explorer.repository.rawSource')}</span>
        </button>
      </div>
    {/if}

    <div class="flex items-center bg-zinc-200/60 dark:bg-zinc-800/60 p-0.5 rounded-lg text-[11px] font-medium">
      <button
        onclick={() => (editorMode = 'preview')}
        class="px-2 py-0.5 rounded-md flex items-center gap-1 cursor-pointer transition-all {editorMode === 'preview' ? 'bg-white dark:bg-zinc-900 text-cyan-700 dark:text-cyan-300 font-semibold shadow-xs' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'}"
        title={localeState.t('explorer.repository.previewModeTooltip')}
      >
        <Eye class="w-3 h-3" />
        <span class="hidden @[780px]:inline">{localeState.t('explorer.repository.previewMode')}</span>
      </button>
      <button
        onclick={() => (editorMode = 'edit')}
        class="px-2 py-0.5 rounded-md flex items-center gap-1 cursor-pointer transition-all {editorMode === 'edit' ? 'bg-white dark:bg-zinc-900 text-cyan-700 dark:text-cyan-300 font-semibold shadow-xs' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'}"
        title={localeState.t('explorer.repository.editModeTooltip')}
      >
        <Edit3 class="w-3 h-3" />
        <span class="hidden @[780px]:inline">{localeState.t('explorer.repository.editMode')}</span>
      </button>
      <button
        onclick={onToggleDiffMode}
        class="px-2 py-0.5 rounded-md flex items-center gap-1 cursor-pointer transition-all {editorMode === 'diff' ? 'bg-white dark:bg-zinc-900 text-cyan-700 dark:text-cyan-300 font-semibold shadow-xs' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'}"
        title={localeState.t('explorer.repository.diffHeadModeTooltip')}
      >
        <GitCompare class="w-3 h-3" />
        <span class="hidden @[780px]:inline">{localeState.t('explorer.repository.diffHeadMode')}</span>
      </button>
    </div>

    {#if editorMode === 'edit'}
      <button
        onclick={onSave}
        disabled={isSaving || !hasUnsavedChanges}
        class="px-2.5 py-1 rounded-lg flex items-center gap-1 text-[11px] font-semibold transition-all cursor-pointer {hasUnsavedChanges ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed'}"
        title={localeState.t('explorer.repository.saveTooltip')}
      >
        <Save class="w-3 h-3 {isSaving ? 'animate-spin' : ''}" />
        <span>{localeState.t('explorer.repository.saveBtn')}</span>
      </button>
    {/if}

    <div class="h-4 w-px bg-zinc-200 dark:bg-zinc-800"></div>

    <button
      onclick={() => (wordWrap = wordWrap === 'on' ? 'off' : 'on')}
      class="px-1.5 py-1 rounded flex items-center gap-1 text-[11px] border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer {wordWrap === 'on' ? 'text-cyan-700 dark:text-cyan-400 border-cyan-300 dark:border-cyan-800/60 bg-cyan-50 dark:bg-cyan-950/40 font-medium' : 'text-zinc-600 dark:text-zinc-400'}"
      title={localeState.t('explorer.repository.toggleWordWrap')}
    >
      <WrapText class="w-3 h-3" />
    </button>

    <button
      onclick={() => (minimap = !minimap)}
      class="px-1.5 py-1 rounded flex items-center gap-1 text-[11px] border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer {minimap ? 'text-cyan-700 dark:text-cyan-400 border-cyan-300 dark:border-cyan-800/60 bg-cyan-50 dark:bg-cyan-950/40 font-medium' : 'text-zinc-600 dark:text-zinc-400'}"
      title={localeState.t('explorer.repository.toggleMinimap')}
    >
      <MapIcon class="w-3 h-3" />
    </button>

    {#if !isBinary}
      <button
        onclick={onToggleBlame}
        class="px-2 py-1 rounded flex items-center gap-1 text-[11px] border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer {showBlame ? 'text-purple-700 dark:text-purple-400 border-purple-300 dark:border-purple-800/60 bg-purple-50 dark:bg-purple-950/40 font-medium' : 'text-zinc-600 dark:text-zinc-400'}"
        title={localeState.t('explorer.repository.blameTooltip')}
      >
        <UserCheck class="w-3 h-3" />
        <span class="hidden @[980px]:inline">Blame</span>
      </button>

      <button
        onclick={onOpenFileHistory}
        class="px-2 py-1 rounded flex items-center gap-1 text-[11px] border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
        title={localeState.t('explorer.repository.historyTooltip')}
      >
        <History class="w-3 h-3" />
        <span class="hidden @[980px]:inline">History</span>
      </button>
    {/if}

    <div class="h-4 w-px bg-zinc-200 dark:bg-zinc-800"></div>

    <!-- Quick 1-Click IDE Split Button -->
    <div class="relative flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xs">
      <button
        onclick={() => onOpenInEditor(preferredEditor)}
        class="px-2 py-1 rounded-l-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px] flex items-center gap-1.5 cursor-pointer transition-colors font-medium border-r border-zinc-200 dark:border-zinc-800"
        title={localeState.t('explorer.repository.quickOpenIde', { editor: currentEditorMeta.name })}
      >
        <currentEditorMeta.icon class="w-3 h-3 {currentEditorMeta.color}" />
        <span class="hidden @[980px]:inline">{currentEditorMeta.name}</span>
      </button>
      <button
        onclick={() => (showEditorDropdown = !showEditorDropdown)}
        class="px-1 py-1 rounded-r-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 cursor-pointer transition-colors"
        title={localeState.t('explorer.repository.openIdeTooltip')}
      >
        <ChevronDown class="w-2.5 h-2.5" />
      </button>

      {#if showEditorDropdown}
        <div
          class="fixed inset-0 z-40 bg-transparent"
          onclick={() => (showEditorDropdown = false)}
          role="presentation"
        ></div>
        <div class="absolute right-0 top-full mt-1 z-50 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl p-1 w-52 text-xs font-sans">
          <button
            onclick={() => onOpenInEditor('cursor')}
            class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer"
          >
            <div class="flex items-center gap-2">
              <Sparkles class="w-3.5 h-3.5 text-indigo-500" />
              <span>{localeState.t('explorer.repository.openCursor')}</span>
            </div>
            {#if preferredEditor === 'cursor'}
              <Check class="w-3.5 h-3.5 text-cyan-500" />
            {/if}
          </button>
          <button
            onclick={() => onOpenInEditor('antigravity')}
            class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer"
          >
            <div class="flex items-center gap-2">
              <Code class="w-3.5 h-3.5 text-cyan-500" />
              <span>{localeState.t('explorer.repository.openAntigravity')}</span>
            </div>
            {#if preferredEditor === 'antigravity'}
              <Check class="w-3.5 h-3.5 text-cyan-500" />
            {/if}
          </button>
          <button
            onclick={() => onOpenInEditor('code')}
            class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer"
          >
            <div class="flex items-center gap-2">
              <ExternalLink class="w-3.5 h-3.5 text-blue-500" />
              <span>{localeState.t('explorer.repository.openVsCode')}</span>
            </div>
            {#if preferredEditor === 'code'}
              <Check class="w-3.5 h-3.5 text-cyan-500" />
            {/if}
          </button>
          <button
            onclick={() => onOpenInEditor('zed')}
            class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer"
          >
            <div class="flex items-center gap-2">
              <ExternalLink class="w-3.5 h-3.5 text-emerald-500" />
              <span>{localeState.t('explorer.repository.openZed')}</span>
            </div>
            {#if preferredEditor === 'zed'}
              <Check class="w-3.5 h-3.5 text-cyan-500" />
            {/if}
          </button>
          <div class="my-1 border-t border-zinc-200 dark:border-zinc-800"></div>
          <button
            onclick={() => onOpenInEditor('default')}
            class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-between cursor-pointer"
          >
            <div class="flex items-center gap-2">
              <FileText class="w-3.5 h-3.5 text-zinc-500" />
              <span>{localeState.t('explorer.repository.openDefault')}</span>
            </div>
            {#if preferredEditor === 'default'}
              <Check class="w-3.5 h-3.5 text-cyan-500" />
            {/if}
          </button>
          <button
            onclick={() => { showEditorDropdown = false; onRevealInExplorer(); }}
            class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer"
          >
            <FolderOpen class="w-3.5 h-3.5 text-amber-500" />
            <span>{localeState.t('explorer.repository.revealFileExplorer')}</span>
          </button>
        </div>
      {/if}
    </div>

    <!-- More Actions Dropdown (...) -->
    <div class="relative">
      <button
        onclick={() => (showMoreDropdown = !showMoreDropdown)}
        class="p-1 rounded-lg hover:bg-zinc-200/60 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 cursor-pointer"
        title={localeState.t('explorer.repository.moreOptions')}
      >
        <MoreVertical class="w-3.5 h-3.5" />
      </button>

      {#if showMoreDropdown}
        <div
          class="fixed inset-0 z-40 bg-transparent"
          onclick={() => (showMoreDropdown = false)}
          role="presentation"
        ></div>
        <div class="absolute right-0 top-full mt-1 z-50 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl p-1 w-56 text-xs font-sans divide-y divide-zinc-100 dark:divide-zinc-800">
          <div class="py-1">
            <button
              onclick={() => { showMoreDropdown = false; onCopyPath(false); }}
              class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer"
            >
              <Copy class="w-3.5 h-3.5 text-zinc-500" />
              <span>{localeState.t('explorer.repository.copyRelativePath')}</span>
            </button>
            <button
              onclick={() => { showMoreDropdown = false; onCopyPath(true); }}
              class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer"
            >
              <Copy class="w-3.5 h-3.5 text-zinc-500" />
              <span>{localeState.t('explorer.repository.copyAbsolutePath')}</span>
            </button>
            <button
              onclick={() => { showMoreDropdown = false; onCopyContent(); }}
              class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer"
            >
              <Copy class="w-3.5 h-3.5 text-cyan-500" />
              <span>{localeState.t('explorer.repository.copyAllContent')}</span>
            </button>
          </div>

          {#if selectedFileGitStatus}
            <div class="py-1">
              {#if selectedFileGitStatus.isStaged}
                <button
                  onclick={async () => {
                    showMoreDropdown = false;
                    if (selectedFilePath && onUnstageFile) await onUnstageFile(selectedFilePath);
                  }}
                  class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer text-amber-600 dark:text-amber-400"
                >
                  <RotateCcw class="w-3.5 h-3.5" />
                  <span>{localeState.t('explorer.repository.unstageFileAction')}</span>
                </button>
              {:else}
                <button
                  onclick={async () => {
                    showMoreDropdown = false;
                    if (selectedFilePath && onStageFile) await onStageFile(selectedFilePath);
                  }}
                  class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer text-emerald-600 dark:text-emerald-400"
                >
                  <CheckCircle2 class="w-3.5 h-3.5" />
                  <span>{localeState.t('explorer.repository.stageFileAction')}</span>
                </button>
              {/if}

              <button
                onclick={async () => {
                  showMoreDropdown = false;
                  if (selectedFilePath && onDiscardFile) await onDiscardFile(selectedFilePath);
                }}
                class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer text-rose-600 dark:text-rose-400"
              >
                <Trash2 class="w-3.5 h-3.5" />
                <span>{localeState.t('explorer.repository.safeDiscardAction')}</span>
              </button>
            </div>
          {/if}

          {#if onNukeFile && selectedFilePath}
            <div class="py-1">
              <button
                onclick={() => {
                  showMoreDropdown = false;
                  if (selectedFilePath) onNukeFile(selectedFilePath);
                }}
                class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-400 flex items-center gap-2 cursor-pointer"
              >
                <Trash2 class="w-3.5 h-3.5 text-rose-600" />
                <span>{localeState.t('explorer.repository.nukeFileAction')}</span>
              </button>
            </div>
          {/if}
        </div>
      {/if}
    </div>
  </div>
</div>
