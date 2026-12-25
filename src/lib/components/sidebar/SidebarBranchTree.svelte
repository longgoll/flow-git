<script lang="ts">
  import {
    GitBranch,
    Globe,
    ChevronDown,
    ChevronRight,
    Check,
    RefreshCw,
    Lock,
    Plus,
    CloudUpload,
    Upload,
    MoreVertical,
    Star,
    EyeOff,
    X as CloseIcon,
    Search,
  } from '@lucide/svelte';
  import type { BranchInfo } from '../../types';
  import type { RepoState } from '../../state/repoState.svelte';
  import { localeState } from '../../state/localeState.svelte';

  interface Props {
    branches: BranchInfo[];
    repo?: RepoState;
    showLocalBranches: boolean;
    showRemoteBranches: boolean;
    isPushing?: boolean;
    editingBranchName: string | null;
    inlineNewName: string;
    onSelectBranch?: (branch: BranchInfo) => void;
    onRenameConfirm: (branch: BranchInfo) => Promise<void>;
    onRenameCancel: () => void;
    onStartRename: (branch: BranchInfo) => void;
    onPublishBranch?: (branch: BranchInfo) => void;
    onPushBranch?: (branch: BranchInfo, force?: boolean) => void;
    onFetchPrune?: () => void;
    onCreateBranch?: () => void;
    onOpenContextMenu: (branch: BranchInfo, x: number, y: number) => void;
    isProtectedBranch: (branch: BranchInfo) => boolean;
  }

  let {
    branches = [],
    repo,
    showLocalBranches = $bindable(true),
    showRemoteBranches = $bindable(true),
    isPushing = false,
    editingBranchName = $bindable(null),
    inlineNewName = $bindable(''),
    onSelectBranch,
    onRenameConfirm,
    onRenameCancel,
    onStartRename,
    onPublishBranch,
    onPushBranch,
    onFetchPrune,
    onCreateBranch,
    onOpenContextMenu,
    isProtectedBranch,
  }: Props = $props();

  let branchFilter = $state('');

  let filteredBranches = $derived.by(() => {
    const q = branchFilter.trim().toLowerCase();
    if (!q) return branches;
    return branches.filter((b) => b.shorthand.toLowerCase().includes(q));
  });

  let localBranches = $derived(filteredBranches.filter((b) => !b.is_remote));
  let remoteBranches = $derived(filteredBranches.filter((b) => b.is_remote));
</script>

{#if branches.length > 5}
  <div class="px-1 mb-2">
    <div class="relative">
      <Search class="w-3 h-3 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        bind:value={branchFilter}
        placeholder={localeState.t('common.ui.filterBranchesPlaceholder')}
        class="w-full pl-7 pr-6 py-1 text-[11px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-800 dark:text-zinc-200 placeholder-zinc-400 focus:outline-hidden focus:border-cyan-500 transition-colors"
      />
      {#if branchFilter}
        <button
          type="button"
          onclick={() => (branchFilter = '')}
          class="absolute right-1.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-0.5 cursor-pointer"
        >
          <CloseIcon class="w-3 h-3" />
        </button>
      {/if}
    </div>
  </div>
{/if}

<!-- PINNED FAVORITE BRANCHES -->
{#if repo && repo.pinnedBranches.length > 0}
  <div class="mb-2 pb-2 border-b border-zinc-200/80 dark:border-zinc-800/60">
    <div class="w-full flex items-center justify-between px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
      <div class="flex items-center gap-1.5">
        <Star class="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
        <span>{localeState.t('sidebar.pinnedBranches')}</span>
        <span class="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">({repo.pinnedBranches.length})</span>
      </div>
    </div>
    <div class="mt-1 space-y-0.5 pl-1">
      {#each repo.pinnedBranches as shorthand (shorthand)}
        {const branch = $derived(branches.find((b) => b.shorthand === shorthand) || { shorthand, name: shorthand, is_remote: false, is_head: repo.repoSummary?.current_branch === shorthand, target_commit_id: '', ahead_count: 0, behind_count: 0 })}
        {const isHidden = $derived(repo.isBranchHidden(shorthand))}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          oncontextmenu={(e) => {
            e.preventDefault();
            onOpenContextMenu(branch, Math.min(e.clientX, window.innerWidth - 220), Math.min(e.clientY, window.innerHeight - 260));
          }}
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-all group {branch.is_head ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 font-semibold border border-amber-300/80 dark:border-amber-700/60 shadow-2xs' : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900'} {isHidden ? 'opacity-50' : ''}"
        >
          <button
            onclick={() => onSelectBranch?.(branch)}
            class="flex items-center gap-1.5 truncate pr-1 flex-1 min-w-0 text-left cursor-pointer"
            title={branch.shorthand}
          >
            {#if branch.is_head}
              <Check class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            {:else}
              <Star class="w-3 h-3 fill-amber-400 text-amber-500 shrink-0 mx-0.5" />
            {/if}
            <span class="truncate font-mono text-[11px] {isHidden ? 'line-through text-zinc-400 dark:text-zinc-500' : ''}">{branch.shorthand}</span>
          </button>

          <div class="flex items-center gap-1 shrink-0 ml-1">
            <!-- Ahead / Behind Badge -->
            {#if branch.ahead_count > 0}
              <button
                onclick={(e) => {
                  e.stopPropagation();
                  onPushBranch?.(branch);
                }}
                disabled={isPushing}
                class="flex items-center gap-0.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/80 hover:bg-emerald-200 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-400 font-bold border border-emerald-300 dark:border-emerald-700/60 transition-all cursor-pointer shadow-xs shrink-0"
                title={localeState.t('sidebar.pushNewCommitsTooltip', { count: branch.ahead_count, upstream: branch.upstream_name || 'origin' })}
              >
                <Upload class="w-2.5 h-2.5" />
                <span>{branch.ahead_count}</span>
              </button>
            {/if}
            {#if branch.behind_count > 0}
              <div
                class="flex items-center text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400 font-bold border border-amber-300 dark:border-amber-700/60 shrink-0"
                title={`-${branch.behind_count} behind`}
              >
                <span>↓{branch.behind_count}</span>
              </div>
            {/if}

            <!-- Toggle Visibility (if hidden) -->
            {#if isHidden}
              <button
                onclick={(e) => { e.stopPropagation(); repo?.toggleBranchVisibility(shorthand); }}
                class="p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-rose-500 cursor-pointer shrink-0"
                title={localeState.t('sidebar.showBranchTooltip')}
              >
                <EyeOff class="w-3 h-3" />
              </button>
            {/if}

            <!-- Branch Actions Menu Button (3-dots) -->
            <button
              onclick={(e) => {
                e.stopPropagation();
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                onOpenContextMenu(branch, Math.min(rect.right, window.innerWidth - 220), Math.min(rect.bottom + 4, window.innerHeight - 260));
              }}
              class="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-400 dark:text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-all cursor-pointer shrink-0"
              title={localeState.t('sidebar.branchOptions')}
            >
              <MoreVertical class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      {/each}
    </div>
  </div>
{/if}

<!-- LOCAL BRANCHES -->
<div>
  <div class="w-full flex items-center justify-between px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors">
    <button
      onclick={() => (showLocalBranches = !showLocalBranches)}
      class="flex items-center gap-1.5 cursor-pointer flex-1 min-w-0 text-left"
    >
      <GitBranch class="w-3.5 h-3.5 text-zinc-400 shrink-0" />
      <span class="truncate whitespace-nowrap">{localeState.t('sidebar.localBranches')}</span>
      <span class="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono shrink-0">({localBranches.length})</span>
    </button>
    <div class="flex items-center gap-0.5 shrink-0">
      {#if onCreateBranch}
        <button
          onclick={(e) => { e.stopPropagation(); onCreateBranch(); }}
          class="p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors cursor-pointer"
          title={localeState.t('sidebar.createBranch')}
        >
          <Plus class="w-3.5 h-3.5" />
        </button>
      {/if}
      <button
        onclick={() => (showLocalBranches = !showLocalBranches)}
        class="p-0.5 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300 cursor-pointer"
      >
        {#if showLocalBranches}
          <ChevronDown class="w-3.5 h-3.5" />
        {:else}
          <ChevronRight class="w-3.5 h-3.5" />
        {/if}
      </button>
    </div>
  </div>

  {#if showLocalBranches}
    <div class="mt-1 space-y-0.5 pl-1">
      {#each localBranches as branch (branch.name)}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          oncontextmenu={(e) => {
            e.preventDefault();
            onOpenContextMenu(branch, Math.min(e.clientX, window.innerWidth - 220), Math.min(e.clientY, window.innerHeight - 260));
          }}
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-all group {branch.is_head ? 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-950 dark:text-cyan-200 font-semibold border border-cyan-200/90 dark:border-cyan-800/60 shadow-xs' : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-zinc-200'}"
        >
          {#if editingBranchName === branch.shorthand}
            <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
            <div class="flex items-center gap-1.5 flex-1 pr-1" onclick={(e) => e.stopPropagation()}>
              <!-- svelte-ignore a11y_autofocus -->
              <input
                type="text"
                bind:value={inlineNewName}
                autofocus
                onkeydown={(e) => {
                  if (e.key === 'Enter') onRenameConfirm(branch);
                  if (e.key === 'Escape') onRenameCancel();
                }}
                class="w-full px-1.5 py-0.5 text-[11px] font-mono bg-white dark:bg-zinc-900 text-zinc-900 dark:text-cyan-200 border border-cyan-500 rounded outline-hidden focus:ring-1 focus:ring-cyan-400"
                placeholder={localeState.t('sidebar.renameBranchPlaceholder')}
              />
              <button
                onclick={() => onRenameConfirm(branch)}
                class="p-0.5 rounded bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-200 dark:hover:bg-emerald-900 border border-emerald-300 dark:border-emerald-600/50 cursor-pointer"
                title={localeState.t('sidebar.saveNewNameTooltip')}
              >
                <Check class="w-3 h-3" />
              </button>
              <button
                onclick={onRenameCancel}
                class="p-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-300 dark:hover:bg-zinc-700 cursor-pointer"
                title={localeState.t('sidebar.cancelRenameTooltip')}
              >
                <CloseIcon class="w-3 h-3" />
              </button>
            </div>
          {:else}
            <button
              onclick={() => onSelectBranch?.(branch)}
              ondblclick={(e) => {
                e.stopPropagation();
                onStartRename(branch);
              }}
              class="flex items-center gap-1.5 truncate pr-1 flex-1 min-w-0 text-left cursor-pointer"
              title={localeState.t('sidebar.doubleClickToRename')}
            >
              {#if branch.is_head}
                <Check class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              {:else}
                <span class="w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-600 group-hover:bg-zinc-600 dark:group-hover:bg-zinc-400 shrink-0 mx-0.5"></span>
              {/if}
              <span class="truncate font-mono text-[11px] {repo?.isBranchHidden(branch.shorthand) ? 'line-through text-zinc-400 dark:text-zinc-500' : ''}">{branch.shorthand}</span>
            </button>
          {/if}

          <div class="flex items-center gap-1 shrink-0 ml-1">
            <!-- If no upstream configured: show Publish button -->
            {#if !branch.upstream_name}
              <button
                onclick={(e) => { e.stopPropagation(); onPublishBranch?.(branch); }}
                disabled={isPushing}
                class="flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950/80 hover:bg-cyan-200 dark:hover:bg-cyan-900 border border-cyan-300 dark:border-cyan-700/60 text-cyan-800 dark:text-cyan-300 hover:text-cyan-950 dark:hover:text-white text-[10px] font-medium transition-all cursor-pointer shadow-xs disabled:opacity-50"
                title={localeState.t('sidebar.publishBranchTooltip', { branch: branch.shorthand })}
              >
                <CloudUpload class="w-3 h-3 text-cyan-600 dark:text-cyan-400 {isPushing ? 'animate-bounce' : ''}" />
                <span class="text-[9px] font-mono font-semibold">Publish</span>
              </button>
            {:else}
              <!-- Ahead interactive Push button -->
              {#if branch.ahead_count > 0}
                <button
                  onclick={(e) => {
                    e.stopPropagation();
                    onPushBranch?.(branch);
                  }}
                  disabled={isPushing}
                  class="flex items-center gap-0.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/80 hover:bg-emerald-200 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-300 dark:border-emerald-700/60 transition-all cursor-pointer shadow-xs shrink-0"
                  title={localeState.t('sidebar.pushNewCommitsTooltip', { count: branch.ahead_count, upstream: branch.upstream_name || 'origin' })}
                >
                  <Upload class="w-2.5 h-2.5" />
                  <span>{branch.ahead_count}</span>
                </button>
              {/if}
              <!-- Behind indicator -->
              {#if branch.behind_count > 0}
                <div
                  class="flex items-center text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400 font-bold border border-amber-300 dark:border-amber-700/60 shrink-0"
                  title={`-${branch.behind_count} behind (${branch.upstream_name || 'origin'})`}
                >
                  <span>↓{branch.behind_count}</span>
                </div>
              {/if}
            {/if}

            <!-- Pinned & Hidden Indicators (only shown when actually active) -->
            {#if repo}
              {const isPinned = $derived(repo.isBranchPinned(branch.shorthand))}
              {const isHidden = $derived(repo.isBranchHidden(branch.shorthand))}
              {#if isPinned}
                <button
                  onclick={(e) => { e.stopPropagation(); repo?.togglePinBranch(branch.shorthand); }}
                  class="p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-amber-500 cursor-pointer shrink-0"
                  title={localeState.t('sidebar.unpinBranchTooltip')}
                >
                  <Star class="w-3 h-3 fill-amber-400" />
                </button>
              {/if}
              {#if isHidden}
                <button
                  onclick={(e) => { e.stopPropagation(); repo?.toggleBranchVisibility(branch.shorthand); }}
                  class="p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-rose-500 cursor-pointer shrink-0"
                  title={localeState.t('sidebar.showBranchTooltip')}
                >
                  <EyeOff class="w-3 h-3" />
                </button>
              {/if}
            {/if}

            <!-- Branch Actions Menu Button (3-dots) -->
            <button
              onclick={(e) => {
                e.stopPropagation();
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                onOpenContextMenu(branch, Math.min(rect.right, window.innerWidth - 220), Math.min(rect.bottom + 4, window.innerHeight - 260));
              }}
              class="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-400 dark:text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-all cursor-pointer shrink-0"
              title={localeState.t('sidebar.branchOptions')}
            >
              <MoreVertical class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      {/each}
      {#if localBranches.length === 0}
        <div class="px-2 py-1 text-[11px] text-zinc-400 dark:text-zinc-600 italic">{localeState.t('sidebar.noLocalBranches')}</div>
      {/if}
    </div>
  {/if}
</div>

<!-- REMOTE BRANCHES -->
<div>
  <div class="w-full flex items-center justify-between px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors">
    <button
      onclick={() => (showRemoteBranches = !showRemoteBranches)}
      class="flex items-center gap-1.5 cursor-pointer flex-1 min-w-0 text-left"
    >
      <Globe class="w-3.5 h-3.5 text-zinc-400 shrink-0" />
      <span class="truncate whitespace-nowrap">{localeState.t('sidebar.remoteBranches')}</span>
      <span class="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono shrink-0">({remoteBranches.length})</span>
    </button>
    <div class="flex items-center gap-0.5 shrink-0">
      {#if onFetchPrune}
        <button
          onclick={(e) => { e.stopPropagation(); onFetchPrune(); }}
          class="p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 hover:text-purple-600 dark:hover:text-purple-300 transition-colors cursor-pointer"
          title={localeState.t('sidebar.fetchPruneTooltip')}
        >
          <RefreshCw class="w-3 h-3" />
        </button>
      {/if}
      <button
        onclick={() => (showRemoteBranches = !showRemoteBranches)}
        class="p-0.5 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300 cursor-pointer"
      >
        {#if showRemoteBranches}
          <ChevronDown class="w-3.5 h-3.5" />
        {:else}
          <ChevronRight class="w-3.5 h-3.5" />
        {/if}
      </button>
    </div>
  </div>

  {#if showRemoteBranches}
    <div class="mt-1 space-y-0.5 pl-1">
      {#each remoteBranches as branch (branch.name)}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          oncontextmenu={(e) => {
            e.preventDefault();
            onOpenContextMenu(branch, Math.min(e.clientX, window.innerWidth - 220), Math.min(e.clientY, window.innerHeight - 260));
          }}
          class="w-full flex items-center justify-between px-2 py-1.5 rounded-md text-xs text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-900/60 hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors group {repo?.isBranchHidden(branch.shorthand) ? 'opacity-50' : ''}"
        >
          <button
            onclick={() => onSelectBranch?.(branch)}
            class="flex items-center gap-1.5 truncate flex-1 min-w-0 text-left cursor-pointer"
            title={branch.shorthand}
          >
            <span class="w-1.5 h-1.5 rounded-full bg-purple-500/60 shrink-0 mx-0.5"></span>
            <span class="truncate font-mono text-[11px] {repo?.isBranchHidden(branch.shorthand) ? 'line-through text-zinc-400 dark:text-zinc-500' : ''}">{branch.shorthand}</span>
          </button>

          <div class="flex items-center gap-1 shrink-0 ml-1">
            <!-- Pinned & Hidden Indicators (only shown when actually active) -->
            {#if repo}
              {const isPinned = $derived(repo.isBranchPinned(branch.shorthand))}
              {const isHidden = $derived(repo.isBranchHidden(branch.shorthand))}
              {#if isPinned}
                <button
                  onclick={(e) => { e.stopPropagation(); repo?.togglePinBranch(branch.shorthand); }}
                  class="p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-amber-500 cursor-pointer shrink-0"
                  title={localeState.t('sidebar.unpinBranchTooltip')}
                >
                  <Star class="w-3 h-3 fill-amber-400" />
                </button>
              {/if}
              {#if isHidden}
                <button
                  onclick={(e) => { e.stopPropagation(); repo?.toggleBranchVisibility(branch.shorthand); }}
                  class="p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-rose-500 cursor-pointer shrink-0"
                  title={localeState.t('sidebar.showBranchTooltip')}
                >
                  <EyeOff class="w-3 h-3" />
                </button>
              {/if}
            {/if}

            <!-- Protected indicator -->
            {#if isProtectedBranch(branch)}
              <div
                class="p-0.5 text-purple-600/70 dark:text-purple-400/60 shrink-0"
                title={localeState.t('sidebar.protectedUpstreamBranchTitle')}
              >
                <Lock class="w-3 h-3" />
              </div>
            {/if}

            <!-- Branch Actions Menu Button (3-dots) -->
            <button
              onclick={(e) => {
                e.stopPropagation();
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                onOpenContextMenu(branch, Math.min(rect.right, window.innerWidth - 220), Math.min(rect.bottom + 4, window.innerHeight - 260));
              }}
              class="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-400 dark:text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-all cursor-pointer shrink-0"
              title={localeState.t('sidebar.branchOptions')}
            >
              <MoreVertical class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      {/each}
      {#if remoteBranches.length === 0}
        <div class="px-2 py-1 text-[11px] text-zinc-400 dark:text-zinc-600 italic">{localeState.t('sidebar.noRemoteBranches')}</div>
      {/if}
    </div>
  {/if}
</div>
