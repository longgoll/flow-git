<script lang="ts">
  import {
    Sparkles,
    Code,
    ExternalLink,
    FolderOpen,
    Copy,
    History,
    UserCheck,
    RotateCcw,
    CheckCircle2,
    Trash2,
  } from '@lucide/svelte';
  import { localeState } from '../../state/localeState.svelte';
  import { toast } from '../../state/toastState.svelte';

  interface Props {
    contextMenu: { x: number; y: number; path: string };
    gitStatus?: { isStaged: boolean };
    showBlame: boolean;
    onClose: () => void;
    onSelectFile: (path: string) => void;
    onOpenInEditor: (editor: 'cursor' | 'antigravity' | 'code') => void;
    onRevealInExplorer: () => void;
    onViewHistory: (path: string) => void;
    onToggleBlame: () => void;
    onStageFile?: (path: string) => Promise<void>;
    onUnstageFile?: (path: string) => Promise<void>;
    onDiscardFile?: (path: string) => Promise<void>;
    onNukeFile?: (path: string) => void;
  }

  let {
    contextMenu,
    gitStatus,
    showBlame,
    onClose,
    onSelectFile,
    onOpenInEditor,
    onRevealInExplorer,
    onViewHistory,
    onToggleBlame,
    onStageFile,
    onUnstageFile,
    onDiscardFile,
    onNukeFile,
  }: Props = $props();
</script>

<!-- Backdrop to close -->
<div
  class="fixed inset-0 z-50 bg-transparent"
  onclick={onClose}
  oncontextmenu={(e) => {
    e.preventDefault();
    onClose();
  }}
  role="presentation"
></div>
<div
  class="fixed z-50 bg-white/95 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xl p-1 w-60 text-xs text-zinc-800 dark:text-zinc-200 divide-y divide-zinc-200 dark:divide-zinc-800 font-sans backdrop-blur-md"
  style="left: {contextMenu.x}px; top: {contextMenu.y}px;"
>
  <div class="py-1">
    <button
      onclick={() => {
        const p = contextMenu.path;
        onClose();
        onSelectFile(p);
        onOpenInEditor('cursor');
      }}
      class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer"
    >
      <Sparkles class="w-3.5 h-3.5 text-indigo-500" />
      <span>{localeState.t('explorer.repository.openCursor')}</span>
    </button>

    <button
      onclick={() => {
        const p = contextMenu.path;
        onClose();
        onSelectFile(p);
        onOpenInEditor('antigravity');
      }}
      class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer"
    >
      <Code class="w-3.5 h-3.5 text-cyan-500" />
      <span>{localeState.t('explorer.repository.openAntigravity')}</span>
    </button>

    <button
      onclick={() => {
        const p = contextMenu.path;
        onClose();
        onSelectFile(p);
        onOpenInEditor('code');
      }}
      class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer"
    >
      <ExternalLink class="w-3.5 h-3.5 text-blue-500" />
      <span>{localeState.t('explorer.repository.openVsCode')}</span>
    </button>

    <button
      onclick={() => {
        const p = contextMenu.path;
        onClose();
        onSelectFile(p);
        onRevealInExplorer();
      }}
      class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer"
    >
      <FolderOpen class="w-3.5 h-3.5 text-amber-500" />
      <span>{localeState.t('explorer.repository.revealFileExplorer')}</span>
    </button>
  </div>

  <div class="py-1">
    <button
      onclick={() => {
        navigator.clipboard.writeText(contextMenu.path);
        toast.success(localeState.t('explorer.repository.copiedPathToast'), contextMenu.path);
        onClose();
      }}
      class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer transition-colors"
    >
      <Copy class="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
      <span>{localeState.t('explorer.repository.copyPath')}</span>
    </button>

    <button
      onclick={() => {
        const p = contextMenu.path;
        onClose();
        onViewHistory(p);
      }}
      class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer transition-colors"
    >
      <History class="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
      <span>{localeState.t('explorer.repository.viewHistory')}</span>
    </button>

    <button
      onclick={() => {
        const p = contextMenu.path;
        onClose();
        onSelectFile(p);
        if (!showBlame) onToggleBlame();
      }}
      class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer transition-colors"
    >
      <UserCheck class="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
      <span>{localeState.t('explorer.repository.toggleBlame')}</span>
    </button>
  </div>

  {#if gitStatus}
    <div class="py-1">
      {#if gitStatus.isStaged}
        <button
          onclick={async () => {
            const p = contextMenu.path;
            onClose();
            if (onUnstageFile) await onUnstageFile(p);
          }}
          class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer text-amber-600 dark:text-amber-400"
        >
          <RotateCcw class="w-3.5 h-3.5" />
          <span>{localeState.t('explorer.repository.unstageFileAction')}</span>
        </button>
      {:else}
        <button
          onclick={async () => {
            const p = contextMenu.path;
            onClose();
            if (onStageFile) await onStageFile(p);
          }}
          class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer text-emerald-600 dark:text-emerald-400"
        >
          <CheckCircle2 class="w-3.5 h-3.5" />
          <span>{localeState.t('explorer.repository.stageFileAction')}</span>
        </button>
      {/if}

      <button
        onclick={async () => {
          const p = contextMenu.path;
          onClose();
          if (onDiscardFile) await onDiscardFile(p);
        }}
        class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 cursor-pointer text-rose-600 dark:text-rose-400"
      >
        <Trash2 class="w-3.5 h-3.5" />
        <span>{localeState.t('explorer.repository.safeDiscardAction')}</span>
      </button>
    </div>
  {/if}

  {#if onNukeFile}
    <div class="py-1">
      <button
        onclick={() => {
          const p = contextMenu.path;
          onClose();
          onNukeFile(p);
        }}
        class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-400 hover:text-rose-900 dark:hover:text-rose-200 flex items-center gap-2 cursor-pointer transition-colors"
      >
        <Trash2 class="w-3.5 h-3.5 text-rose-600 dark:text-rose-500" />
        <span>{localeState.t('explorer.repository.nukeFileAction')}</span>
      </button>
    </div>
  {/if}
</div>
