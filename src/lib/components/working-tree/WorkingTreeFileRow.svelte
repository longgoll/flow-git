<script lang="ts">
  import { Plus, Minus, Trash2, Folder } from '@lucide/svelte';
  import type { FileStatusItem } from '../../types';
  import { localeState } from '../../state/localeState.svelte';

  interface Props {
    item: FileStatusItem;
    isSelected: boolean;
    mode: 'staged' | 'unstaged' | 'untracked';
    badge: { label: string; class: string };
    onSelect: () => void;
    onContextMenu: (e: MouseEvent) => void;
    onPrimaryAction: () => void;
    onDiscard?: () => void;
  }

  let {
    item,
    isSelected,
    mode,
    badge,
    onSelect,
    onContextMenu,
    onPrimaryAction,
    onDiscard,
  }: Props = $props();
</script>

<div
  class="group w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs transition-colors cursor-pointer {isSelected
    ? 'bg-cyan-100/80 dark:bg-cyan-950/40 border border-cyan-300 dark:border-cyan-800/50 text-cyan-900 dark:text-cyan-200 shadow-xs font-medium'
    : 'hover:bg-zinc-200/60 dark:hover:bg-zinc-900/80 text-zinc-700 dark:text-zinc-300'}"
  onclick={onSelect}
  oncontextmenu={onContextMenu}
  role="button"
  tabindex="0"
  onkeydown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') onSelect();
  }}
>
  <div class="flex items-center gap-2 truncate pr-1 min-w-0">
    {#if mode === 'untracked' && item.is_dir}
      <Folder class="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0" />
    {:else}
      <span class="w-4 h-4 rounded text-[10px] font-mono font-bold flex items-center justify-center border shrink-0 {badge.class}">
        {badge.label}
      </span>
    {/if}
    <span class="font-mono text-[11px] truncate">{item.path}</span>
  </div>

  <div class="flex items-center gap-1 {isSelected ? 'opacity-90' : 'opacity-0 group-hover:opacity-100'} transition-opacity shrink-0">
    {#if mode === 'staged'}
      <button
        type="button"
        onclick={(e) => {
          e.stopPropagation();
          onPrimaryAction();
        }}
        class="group/btn p-1 rounded bg-zinc-200 dark:bg-zinc-800 hover:bg-amber-100 dark:hover:bg-amber-950/60 hover:text-amber-800 dark:hover:text-amber-300 text-zinc-600 dark:text-zinc-400 transition-all active:scale-90 cursor-pointer"
        title={localeState.t('workingTree.unstageFile')}
      >
        <Minus class="w-3 h-3 flow-btn-icon group-hover/btn:scale-110" />
      </button>
    {:else}
      <button
        type="button"
        onclick={(e) => {
          e.stopPropagation();
          onPrimaryAction();
        }}
        class="group/btn p-1 rounded bg-emerald-100 dark:bg-emerald-950/60 hover:bg-emerald-200 dark:hover:bg-emerald-900/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/40 transition-all active:scale-90 cursor-pointer"
        title={mode === 'untracked' && item.is_dir ? 'Stage folder' : localeState.t('workingTree.stageFile')}
      >
        <Plus class="w-3 h-3 flow-btn-icon group-hover/btn:rotate-90" />
      </button>
      {#if onDiscard && !(mode === 'untracked' && item.is_dir)}
        <button
          type="button"
          onclick={(e) => {
            e.stopPropagation();
            onDiscard();
          }}
          class="group/btn p-1 rounded bg-zinc-200 dark:bg-zinc-800 hover:bg-rose-100 dark:hover:bg-rose-950/60 hover:text-rose-700 dark:hover:text-rose-400 text-zinc-600 dark:text-zinc-400 transition-all active:scale-90 cursor-pointer"
          title={localeState.t('workingTree.discardFile')}
        >
          <Trash2 class="w-3 h-3 flow-btn-icon group-hover/btn:-rotate-12" />
        </button>
      {/if}
    {/if}
  </div>
</div>
