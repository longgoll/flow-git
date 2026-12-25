<script lang="ts">
  import type { BranchInfo } from '../../types';
  import { GitBranch, Globe, ChevronDown, Check, Search, X } from '@lucide/svelte';
  import { localeState } from '../../state/localeState.svelte';

  interface Props {
    branches: BranchInfo[];
    value?: string;
    onSelect?: (branchName: string, branch?: BranchInfo) => void;
    includeRemote?: boolean;
    extraOption?: { value: string; label: string } | null;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    disabled?: boolean;
    id?: string;
    triggerClass?: string;
    dropdownAlign?: 'left' | 'right';
    dropdownWidthClass?: string;
  }

  let {
    branches = [],
    value = $bindable(''),
    onSelect,
    includeRemote = false,
    extraOption = null,
    placeholder = localeState.t('common.ui.selectBranchPlaceholder'),
    searchPlaceholder = localeState.t('common.ui.searchBranchPlaceholder'),
    emptyText = localeState.t('common.ui.noMatchingBranches'),
    disabled = false,
    id,
    triggerClass = '',
    dropdownAlign = 'left',
    dropdownWidthClass = 'w-full min-w-[240px]',
  }: Props = $props();

  let isOpen = $state(false);
  let searchQuery = $state('');
  let highlightedIndex = $state(0);
  let containerEl = $state<HTMLDivElement | null>(null);
  let searchInputEl = $state<HTMLInputElement | null>(null);

  let availableBranches = $derived(
    includeRemote ? branches : branches.filter((b) => !b.is_remote)
  );

  let filteredBranches = $derived.by(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return availableBranches;
    return availableBranches.filter((b) => b.shorthand.toLowerCase().includes(q));
  });

  let localList = $derived(filteredBranches.filter((b) => !b.is_remote));
  let remoteList = $derived(filteredBranches.filter((b) => b.is_remote));

  let flatOptions = $derived.by(() => {
    const items: Array<{ value: string; label: string; branch?: BranchInfo }> = [];
    if (extraOption && (!searchQuery.trim() || extraOption.label.toLowerCase().includes(searchQuery.trim().toLowerCase()))) {
      items.push({ value: extraOption.value, label: extraOption.label });
    }
    for (const b of localList) items.push({ value: b.shorthand, label: b.shorthand, branch: b });
    for (const b of remoteList) items.push({ value: b.shorthand, label: b.shorthand, branch: b });
    return items;
  });

  let selectedBranch = $derived(branches.find((b) => b.shorthand === value));
  let displayLabel = $derived.by(() => {
    if (extraOption && value === extraOption.value) return extraOption.label;
    return value || placeholder;
  });

  function toggleDropdown(e: MouseEvent) {
    e.stopPropagation();
    if (disabled) return;
    isOpen = !isOpen;
    if (isOpen) {
      searchQuery = '';
      highlightedIndex = 0;
      setTimeout(() => searchInputEl?.focus(), 20);
    }
  }

  function chooseOption(optionValue: string, branch?: BranchInfo) {
    value = optionValue;
    isOpen = false;
    onSelect?.(optionValue, branch);
  }

  function handleWindowClick(e: MouseEvent) {
    if (isOpen && containerEl && !containerEl.contains(e.target as Node)) {
      isOpen = false;
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      isOpen = false;
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatOptions.length > 0) {
        highlightedIndex = (highlightedIndex + 1) % flatOptions.length;
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatOptions.length > 0) {
        highlightedIndex = (highlightedIndex - 1 + flatOptions.length) % flatOptions.length;
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatOptions[highlightedIndex];
      if (target) {
        chooseOption(target.value, target.branch);
      }
    }
  }
</script>

<svelte:window onclick={handleWindowClick} />

<div bind:this={containerEl} class="relative w-full">
  <button
    {id}
    type="button"
    {disabled}
    onclick={toggleDropdown}
    class="w-full flex items-center justify-between gap-2 px-3 py-2 bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700/70 rounded-xl text-xs font-mono text-zinc-900 dark:text-zinc-100 hover:border-cyan-500/60 focus:outline-hidden focus:ring-2 focus:ring-cyan-500/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed {triggerClass}"
  >
    <span class="flex items-center gap-2 min-w-0 truncate">
      {#if selectedBranch?.is_remote}
        <Globe class="w-3.5 h-3.5 text-purple-500 shrink-0" />
      {:else}
        <GitBranch class="w-3.5 h-3.5 {selectedBranch?.is_head ? 'text-emerald-500' : 'text-cyan-600 dark:text-cyan-400'} shrink-0" />
      {/if}
      <span class="truncate {!value && !extraOption ? 'text-zinc-400' : 'font-semibold'}">
        {displayLabel}
      </span>
      {#if selectedBranch?.is_head}
        <span class="text-[9px] px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700/60 font-bold shrink-0">
          HEAD
        </span>
      {/if}
    </span>
    <ChevronDown class="w-3.5 h-3.5 text-zinc-400 shrink-0 transition-transform {isOpen ? 'rotate-180' : ''}" />
  </button>

  {#if isOpen}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      onkeydown={handleKeydown}
      class="absolute {dropdownAlign === 'right' ? 'right-0' : 'left-0'} top-full mt-1.5 z-[120] {dropdownWidthClass} bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700/80 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
    >
      <!-- Search box -->
      <div class="p-2 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50">
        <div class="relative">
          <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            bind:this={searchInputEl}
            type="text"
            bind:value={searchQuery}
            oninput={() => (highlightedIndex = 0)}
            placeholder={searchPlaceholder}
            class="w-full pl-8 pr-7 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700/80 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-hidden focus:border-cyan-500 font-sans"
          />
          {#if searchQuery}
            <button
              type="button"
              onclick={() => {
                searchQuery = '';
                highlightedIndex = 0;
                searchInputEl?.focus();
              }}
              class="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
            >
              <X class="w-3 h-3" />
            </button>
          {/if}
        </div>
      </div>

      <!-- Options List -->
      <div class="max-h-64 overflow-y-auto p-1.5 space-y-0.5">
        {#if flatOptions.length === 0}
          <div class="py-5 text-center text-xs text-zinc-400 dark:text-zinc-500 font-sans">
            {emptyText}
          </div>
        {:else}
          {#if extraOption && (!searchQuery.trim() || extraOption.label.toLowerCase().includes(searchQuery.trim().toLowerCase()))}
            {const isSelected = $derived(value === extraOption.value)}
            <button
              type="button"
              onclick={() => chooseOption(extraOption.value)}
              class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-left cursor-pointer transition-colors {isSelected ? 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-800 dark:text-cyan-200 font-semibold' : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'}"
            >
              <span class="truncate">{extraOption.label}</span>
              {#if isSelected}
                <Check class="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
              {/if}
            </button>
          {/if}

          {#if localList.length > 0}
            {#if includeRemote && remoteList.length > 0}
              <div class="px-2 pt-1.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 font-sans">
                {localeState.t('sidebar.localBranches')}
              </div>
            {/if}
            {#each localList as branch (branch.name)}
              {const isSelected = $derived(value === branch.shorthand)}
              {const optionIdx = $derived(flatOptions.findIndex((o) => o.value === branch.shorthand && o.branch?.name === branch.name))}
              <button
                type="button"
                onclick={() => chooseOption(branch.shorthand, branch)}
                class="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-mono text-left cursor-pointer transition-colors {isSelected ? 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-900 dark:text-cyan-200 font-semibold' : optionIdx === highlightedIndex ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100' : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'}"
              >
                <span class="flex items-center gap-2 min-w-0 truncate">
                  <GitBranch class="w-3.5 h-3.5 {branch.is_head ? 'text-emerald-500' : 'text-zinc-400'} shrink-0" />
                  <span class="truncate">{branch.shorthand}</span>
                  {#if branch.is_head}
                    <span class="text-[9px] px-1 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700/60 font-bold shrink-0">
                      HEAD
                    </span>
                  {/if}
                </span>
                <span class="flex items-center gap-1.5 shrink-0">
                  {#if branch.ahead_count > 0}
                    <span class="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">↑{branch.ahead_count}</span>
                  {/if}
                  {#if branch.behind_count > 0}
                    <span class="text-[10px] text-amber-600 dark:text-amber-400 font-bold">↓{branch.behind_count}</span>
                  {/if}
                  {#if isSelected}
                    <Check class="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                  {/if}
                </span>
              </button>
            {/each}
          {/if}

          {#if includeRemote && remoteList.length > 0}
            <div class="px-2 pt-2 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 font-sans">
              {localeState.t('sidebar.remoteBranches')}
            </div>
            {#each remoteList as branch (branch.name)}
              {const isSelected = $derived(value === branch.shorthand)}
              {const optionIdx = $derived(flatOptions.findIndex((o) => o.value === branch.shorthand && o.branch?.name === branch.name))}
              <button
                type="button"
                onclick={() => chooseOption(branch.shorthand, branch)}
                class="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-mono text-left cursor-pointer transition-colors {isSelected ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200 font-semibold' : optionIdx === highlightedIndex ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100' : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'}"
              >
                <span class="flex items-center gap-2 min-w-0 truncate">
                  <Globe class="w-3.5 h-3.5 text-purple-500 shrink-0" />
                  <span class="truncate">{branch.shorthand}</span>
                </span>
                {#if isSelected}
                  <Check class="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                {/if}
              </button>
            {/each}
          {/if}
        {/if}
      </div>
    </div>
  {/if}
</div>
