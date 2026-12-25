<script lang="ts">
  import type { BranchInfo, TagInfo, ViewMode } from '../types';
  import { localeState } from '../state/localeState.svelte';
  import { modalState } from '../state/modalState.svelte';
  import {
    BookOpen,
    Search,
    GitBranch,
    GitCommit,
    Layers,
    FileDiff,
    ShieldCheck,
    History,
    Bug,
    Split,
    FolderGit2,
    Undo2,
    Redo2,
    Tag,
    RefreshCw,
    PlusCircle,
    Upload,
    CloudDownload,
    LifeBuoy,
    Archive,
    Activity,
    Anchor,
    Workflow,
  } from '@lucide/svelte';

  interface PaletteItem {
    id: string;
    title: string;
    category: 'View' | 'Action' | 'Branch' | 'Tag' | 'Help' | 'Tools';
    icon: any;
    shortcut?: string;
    action: () => void;
  }

  interface Props {
    isOpen: boolean;
    branches: BranchInfo[];
    tags: TagInfo[];
    onSelectBranch: (branch: BranchInfo) => void;
    onSelectTag?: (tag: TagInfo) => void;
    onChangeViewMode: (mode: ViewMode) => void;
    onOpenTrash: () => void;
    onOpenWorktrees: () => void;
    onOpenBisect: () => void;
    onOpenTimeMachine: () => void;
    onOpenLostAndFound?: () => void;
    onOpenStashShelf?: () => void;
    onSmartSync: () => void;
    onStageAll: () => void;
    onUnstageAll: () => void;
    onDiscardAll: () => void;
    onUndo: () => void;
    onRedo: () => void;
    onPush?: () => void;
    onPull?: () => void;
    onFetch?: () => void;
    onOpenGuide?: () => void;
    onOpenInsights?: () => void;
    onOpenGitHooks?: () => void;
    onClose: () => void;
  }

  let {
    isOpen,
    branches = [],
    tags = [],
    onSelectBranch,
    onSelectTag,
    onChangeViewMode,
    onOpenTrash,
    onOpenWorktrees,
    onOpenBisect,
    onOpenTimeMachine,
    onOpenLostAndFound,
    onOpenStashShelf,
    onSmartSync,
    onStageAll,
    onUnstageAll,
    onDiscardAll,
    onUndo,
    onRedo,
    onPush,
    onPull,
    onFetch,
    onOpenGuide,
    onOpenInsights,
    onOpenGitHooks,
    onClose,
  }: Props = $props();

  let query = $state<string>('');
  let selectedIndex = $state<number>(0);

  let allItems = $derived.by<PaletteItem[]>(() => {
    const list: PaletteItem[] = [
      // Views
      {
        id: 'view-graph',
        title: localeState.t('assistant.commandPalette.items.viewGraph'),
        category: 'View',
        icon: GitCommit,
        shortcut: 'Ctrl + 1',
        action: () => {
          onChangeViewMode('graph');
          onClose();
        },
      },
      {
        id: 'help-playbook',
        title: localeState.t('common.ui.playbookCommandTitle'),
        category: 'Help',
        icon: BookOpen,
        shortcut: 'F1',
        action: () => {
          onClose();
          onOpenGuide?.();
        },
      },{
        id: 'view-changes',
        title: localeState.t('assistant.commandPalette.items.viewChanges'),
        category: 'View',
        icon: FileDiff,
        shortcut: 'Ctrl + 2',
        action: () => { onChangeViewMode('changes'); onClose(); },
      },
      {
        id: 'view-conflict',
        title: localeState.t('assistant.commandPalette.items.viewConflict'),
        category: 'View',
        icon: Split,
        action: () => { onChangeViewMode('conflict'); onClose(); },
      },
      {
        id: 'view-actions',
        title: localeState.t('assistant.commandPalette.items.viewActions'),
        category: 'View',
        icon: Workflow,
        action: () => { onChangeViewMode('actions'); onClose(); },
      },
      {
        id: 'open-bisect',
        title: localeState.t('assistant.commandPalette.items.openBisect'),
        category: 'View',
        icon: Bug,
        action: () => { onOpenBisect(); onClose(); },
      },
      {
        id: 'open-timemachine',
        title: localeState.t('assistant.commandPalette.items.openTimeMachine'),
        category: 'View',
        icon: History,
        shortcut: 'Ctrl + Z',
        action: () => { onOpenTimeMachine(); onClose(); },
      },
      {
        id: 'open-lost-and-found',
        title: localeState.t('assistant.commandPalette.items.openLostAndFound'),
        category: 'View',
        icon: LifeBuoy,
        action: () => { onOpenLostAndFound?.(); onClose(); },
      },
      {
        id: 'open-trash',
        title: localeState.t('assistant.commandPalette.items.openTrash'),
        category: 'View',
        icon: ShieldCheck,
        action: () => { onOpenTrash(); onClose(); },
      },
      {
        id: 'open-worktrees',
        title: localeState.t('assistant.commandPalette.items.openWorktrees'),
        category: 'View',
        icon: FolderGit2,
        action: () => { onOpenWorktrees(); onClose(); },
      },
      {
        id: 'open-insights',
        title: localeState.t('insights.commandTitle'),
        category: 'View',
        icon: Activity,
        action: () => {
          onClose();
          onOpenInsights?.();
        },
      },
      {
        id: 'open-git-hooks',
        title: `${localeState.t('gitHooks.title')} ${localeState.t('assistant.commandPalette.items.openGitHooksSuffix')}`,
        category: 'Tools',
        icon: Anchor,
        action: () => {
          onClose();
          onOpenGitHooks?.();
        },
      },
      {
        id: 'open-patch-manager',
        title: localeState.t('patch.commandTitle'),
        category: 'Tools',
        icon: FileDiff,
        action: () => {
          onClose();
          modalState.openPatchModal('apply');
        },
      },



      // Actions
      {
        id: 'smart-sync',
        title: localeState.t('assistant.commandPalette.items.smartSync'),
        category: 'Action',
        icon: CloudDownload,
        action: () => { onSmartSync(); onClose(); },
      },
      {
        id: 'git-push',
        title: localeState.t('assistant.commandPalette.items.gitPush'),
        category: 'Action',
        icon: Upload,
        action: () => { onPush?.(); onClose(); },
      },
      {
        id: 'git-pull',
        title: localeState.t('assistant.commandPalette.items.gitPull'),
        category: 'Action',
        icon: RefreshCw,
        action: () => { onPull?.(); onClose(); },
      },
      {
        id: 'git-fetch',
        title: localeState.t('assistant.commandPalette.items.gitFetch'),
        category: 'Action',
        icon: RefreshCw,
        action: () => { onFetch?.(); onClose(); },
      },
      {
        id: 'stage-all',
        title: localeState.t('assistant.commandPalette.items.stageAll'),
        category: 'Action',
        icon: PlusCircle,
        action: () => { onStageAll(); onClose(); },
      },
      {
        id: 'unstage-all',
        title: localeState.t('assistant.commandPalette.items.unstageAll'),
        category: 'Action',
        icon: Layers,
        action: () => { onUnstageAll(); onClose(); },
      },
      {
        id: 'undo-action',
        title: localeState.t('assistant.commandPalette.items.undoAction'),
        category: 'Action',
        icon: Undo2,
        shortcut: 'Ctrl + Z',
        action: () => { onUndo(); onClose(); },
      },
      {
        id: 'redo-action',
        title: localeState.t('assistant.commandPalette.items.redoAction'),
        category: 'Action',
        icon: Redo2,
        shortcut: 'Ctrl + Shift + Z',
        action: () => { onRedo(); onClose(); },
      },
      {
        id: 'discard-all',
        title: localeState.t('assistant.commandPalette.items.discardAll'),
        category: 'Action',
        icon: ShieldCheck,
        action: () => { onDiscardAll(); onClose(); },
      },
    ];

    if (onOpenStashShelf) {
      list.push({
        id: 'action-stash-shelf',
        title: localeState.t('assistant.commandPalette.items.stashShelf'),
        category: 'Action',
        icon: Archive,
        action: () => { onClose(); onOpenStashShelf(); },
      });
    }

    // Dynamic Branches
    for (const b of branches) {
      list.push({
        id: `branch-${b.name}`,
        title: localeState.t('assistant.commandPalette.items.checkoutBranch', { name: b.shorthand }),
        category: 'Branch',
        icon: GitBranch,
        action: () => { onSelectBranch(b); onClose(); },
      });
    }

    // Dynamic Tags
    for (const t of tags) {
      list.push({
        id: `tag-${t.name}`,
        title: localeState.t('assistant.commandPalette.items.jumpToTag', { name: t.name }),
        category: 'Tag',
        icon: Tag,
        action: () => { onSelectTag?.(t); onClose(); },
      });
    }

    return list;
  });

  let filteredItems = $derived.by(() => {
    if (!query.trim()) return allItems;
    const q = query.toLowerCase();
    return allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  });

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIndex = (selectedIndex + 1) % Math.max(1, filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIndex = (selectedIndex - 1 + filteredItems.length) % Math.max(1, filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        filteredItems[selectedIndex].action();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  }
</script>

{#if isOpen}
  <div
    class="fixed inset-0 z-50 bg-black/40 dark:bg-black/70 backdrop-blur-xs flex items-start justify-center pt-24 p-4 select-none"
    role="dialog"
    tabindex="-1"
    onkeydown={handleKeydown}
  >
    <div class="w-full max-w-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[70vh] text-zinc-900 dark:text-zinc-100">
      <!-- Search Box -->
      <div class="p-3.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 flex items-center gap-3">
        <Search class="w-4 h-4 text-zinc-400 dark:text-zinc-500 shrink-0 ml-1" />
        <input
          type="text"
          bind:value={query}
          placeholder={localeState.t('assistant.commandPalette.placeholder')}
          class="w-full bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none"
        />

        <span class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">
          ESC
        </span>
      </div>

      <!-- Results List -->
      <div class="flex-1 overflow-y-auto p-2 space-y-1">
        {#if filteredItems.length === 0}
          <div class="p-8 text-center text-xs text-zinc-400 dark:text-zinc-500">
            {localeState.t('assistant.commandPalette.noResults')} "{query}"
          </div>
        {:else}
          {#each filteredItems as item, idx}
            {const IconComponent = $derived(item.icon)}
            <button
              onclick={item.action}
              class="w-full text-left px-3 py-2.5 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer {idx === selectedIndex ? 'bg-cyan-50 dark:bg-cyan-600/20 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/30' : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 border border-transparent'}"
            >
              <div class="flex items-center gap-3 min-w-0">
                <div class="p-1 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 shrink-0">
                  <IconComponent class="w-3.5 h-3.5" />
                </div>
                <span class="truncate font-medium">{item.title}</span>
              </div>

              <div class="flex items-center gap-2 shrink-0 ml-2">
                <span class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700/50">
                  {localeState.t(`assistant.commandPalette.category${item.category}`)}
                </span>
                {#if item.shortcut}
                  <span class="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                    {item.shortcut}
                  </span>
                {/if}
              </div>
            </button>
          {/each}
        {/if}
      </div>
    </div>
  </div>
{/if}
