<script lang="ts">
  import { GitPullRequest, RefreshCw, Key, Plus, X, PanelLeftOpen } from '@lucide/svelte';
  import type { AccountProfile } from '../../types';
  import { localeState } from '../../state/localeState.svelte';

  interface Props {
    isSidebarCollapsed: boolean;
    isMobileView: boolean;
    repoOwner: string;
    repoName: string;
    providerLabel: string;
    prTerm: string;
    activeAccount: AccountProfile | null;
    activeAccountUsername: string;
    isLoadingPRs: boolean;
    hasOnOpenAuth: boolean;
    hasOnClose: boolean;
    onExpandSidebar: () => void;
    onCreatePR: () => void;
    onOpenAuth?: () => void;
    onRefresh: () => void;
    onClose?: () => void;
  }

  let {
    isSidebarCollapsed,
    isMobileView,
    repoOwner,
    repoName,
    providerLabel,
    prTerm,
    activeAccount,
    activeAccountUsername,
    isLoadingPRs,
    hasOnOpenAuth,
    hasOnClose,
    onExpandSidebar,
    onCreatePR,
    onOpenAuth,
    onRefresh,
    onClose,
  }: Props = $props();
</script>

<div class="h-12 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900/80 px-4 flex items-center justify-between gap-3 shrink-0">
  <div class="flex items-center gap-2.5 min-w-0">
    {#if isSidebarCollapsed && !isMobileView}
      <button
        onclick={onExpandSidebar}
        class="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer shrink-0"
        title={localeState.t('pullRequest.reviewer.expandSidebar')}
      >
        <PanelLeftOpen class="w-4 h-4" />
      </button>
    {/if}
    <div class="p-1.5 rounded-lg bg-violet-100 dark:bg-violet-950/60 border border-violet-300 dark:border-violet-800/40 text-violet-600 dark:text-violet-400 shrink-0">
      <GitPullRequest class="w-4 h-4" />
    </div>
    <div class="flex items-center gap-2 min-w-0 truncate">
      <span class="text-xs font-semibold text-zinc-800 dark:text-zinc-200 shrink-0 hidden md:inline">{localeState.t('pullRequest.reviewer.cloudCodeReview')}</span>
      {#if repoOwner && repoName}
        <span class="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-mono shrink-0">
          {providerLabel}
        </span>
        <span class="text-xs font-mono px-2 py-0.5 rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-cyan-700 dark:text-cyan-300 truncate">
          {repoOwner}/{repoName}
        </span>
      {:else}
        <span class="text-xs text-amber-600 dark:text-amber-400 truncate">{localeState.t('pullRequest.reviewer.unidentifiedRemote')}</span>
      {/if}
    </div>
  </div>

  <!-- Controls: Create PR, Token, Refresh, Close -->
  <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
    <button
      onclick={onCreatePR}
      class="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
      title={localeState.t('pullRequest.reviewer.createPRTitle')}
    >
      <Plus class="w-3.5 h-3.5 shrink-0" />
      <span class="hidden sm:inline">{prTerm === 'Merge Request' ? localeState.t('pullRequest.reviewer.createMR') : localeState.t('pullRequest.reviewer.createPR')}</span>
    </button>

    {#if activeAccount || activeAccountUsername}
      <button
        onclick={() => onOpenAuth?.()}
        class="px-2 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
        title={localeState.t('toolbar.signedInAs', { username: activeAccount?.username || activeAccountUsername, provider: 'GitHub' })}
      >
        {#if activeAccount?.avatar_url}
          <img src={activeAccount.avatar_url} alt="Avatar" class="w-4 h-4 rounded-full border border-zinc-300 dark:border-zinc-600 shrink-0" />
        {:else}
          <span class="w-4 h-4 rounded-full bg-cyan-600/20 text-cyan-700 dark:text-cyan-300 flex items-center justify-center text-[9px] font-bold shrink-0">
            {(activeAccount?.username || activeAccountUsername).slice(0, 2).toUpperCase()}
          </span>
        {/if}
        <span class="font-medium text-xs hidden sm:inline">@{activeAccount?.username || activeAccountUsername}</span>
      </button>
    {:else if hasOnOpenAuth}
      <button
        onclick={() => onOpenAuth?.()}
        class="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900 border border-amber-300 dark:border-amber-800/50 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
        title={localeState.t('toolbar.signInTitle')}
      >
        <Key class="w-3.5 h-3.5 shrink-0" />
        <span class="hidden sm:inline">{localeState.t('toolbar.signIn')} GitHub</span>
      </button>
    {/if}

    <button
      onclick={onRefresh}
      disabled={isLoadingPRs}
      class="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
      title={localeState.t('pullRequest.reviewer.refreshTitle')}
    >
      <RefreshCw class="w-3.5 h-3.5 {isLoadingPRs ? 'animate-spin text-violet-600 dark:text-violet-400' : ''}" />
    </button>

    {#if hasOnClose}
      <button
        onclick={() => onClose?.()}
        class="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer shrink-0"
        title={localeState.t('pullRequest.reviewer.closeReviewTitle')}
      >
        <X class="w-4 h-4" />
      </button>
    {/if}
  </div>
</div>
