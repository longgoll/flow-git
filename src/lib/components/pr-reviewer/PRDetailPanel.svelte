<script lang="ts">
  import { RefreshCw, FileText, MessageSquare, GitCommit } from '@lucide/svelte';
  import type {
    GitHubPRComment,
    GitHubPRFile,
    GitHubPullRequest,
    GitHubPRCommit,
    GitHubCommitChecks,
  } from '../../types';
  import { localeState } from '../../state/localeState.svelte';
  import PRHeader from './PRHeader.svelte';
  import PRFilesTab from './PRFilesTab.svelte';
  import PRConversationTab from './PRConversationTab.svelte';
  import PRCommitsTab from './PRCommitsTab.svelte';

  interface Props {
    selectedPR: GitHubPullRequest;
    commitChecks: GitHubCommitChecks | null;
    canCheckout: boolean;
    isTogglingPRState: boolean;
    isMobileView: boolean;
    isSidebarCollapsed: boolean;
    isLoadingDetails: boolean;
    activeTab: 'conversation' | 'files' | 'commits';
    prFiles: GitHubPRFile[];
    prComments: GitHubPRComment[];
    prCommits: GitHubPRCommit[];
    selectedFileIndex: number;
    viewedFiles: Record<string, boolean>;
    diffMode: 'unified' | 'split';
    inlineCommentLine: { file: string; line: number } | null;
    inlineCommentText: string;
    isPostingComment: boolean;
    quickCommentText: string;
    isPostingQuickComment: boolean;
    onBackToList?: () => void;
    onToggleSidebar?: () => void;
    onCheckout: () => void;
    onOpenMergeModal: () => void;
    onOpenCloseModal: () => void;
    onCloseWithComment: () => void;
    onReopenPR: () => void;
    onOpenReviewModal: () => void;
    onPostQuickComment: () => void;
    onToggleFileViewed: (filename: string) => void;
    onPostInlineComment: () => void;
  }

  let {
    selectedPR,
    commitChecks,
    canCheckout,
    isTogglingPRState,
    isMobileView,
    isSidebarCollapsed,
    isLoadingDetails,
    activeTab = $bindable(),
    prFiles,
    prComments,
    prCommits,
    selectedFileIndex = $bindable(),
    viewedFiles,
    diffMode = $bindable(),
    inlineCommentLine = $bindable(),
    inlineCommentText = $bindable(),
    isPostingComment,
    quickCommentText = $bindable(),
    isPostingQuickComment,
    onBackToList,
    onToggleSidebar,
    onCheckout,
    onOpenMergeModal,
    onOpenCloseModal,
    onCloseWithComment,
    onReopenPR,
    onOpenReviewModal,
    onPostQuickComment,
    onToggleFileViewed,
    onPostInlineComment,
  }: Props = $props();
</script>

<PRHeader
  {selectedPR}
  {commitChecks}
  {canCheckout}
  {isTogglingPRState}
  {isMobileView}
  {isSidebarCollapsed}
  {onBackToList}
  {onToggleSidebar}
  {onCheckout}
  {onOpenMergeModal}
  {onOpenCloseModal}
  {onReopenPR}
  {onOpenReviewModal}
/>

<!-- Tab Selector: Files Changed vs Conversation vs Commits -->
<div class="px-4 border-b border-zinc-200 dark:border-zinc-800/80 bg-zinc-100/40 dark:bg-zinc-900/20 flex items-center gap-4 text-xs shrink-0">
  <button
    onclick={() => (activeTab = 'files')}
    class="py-2.5 font-medium flex items-center gap-2 border-b-2 transition-all cursor-pointer {activeTab === 'files' ? 'border-violet-500 text-violet-700 dark:text-violet-300 font-semibold' : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
  >
    <FileText class="w-3.5 h-3.5" />
    <span>{localeState.t('pullRequest.reviewer.tabFiles')}</span>
    <span class="px-1.5 py-0.2 rounded-full text-[10px] font-mono {activeTab === 'files' ? 'bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300 font-bold' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'}">
      {prFiles.length}
    </span>
  </button>
  <button
    onclick={() => (activeTab = 'conversation')}
    class="py-2.5 font-medium flex items-center gap-2 border-b-2 transition-all cursor-pointer {activeTab === 'conversation' ? 'border-violet-500 text-violet-700 dark:text-violet-300 font-semibold' : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
  >
    <MessageSquare class="w-3.5 h-3.5" />
    <span>{localeState.t('pullRequest.reviewer.tabConversation')}</span>
    <span class="px-1.5 py-0.2 rounded-full text-[10px] font-mono {activeTab === 'conversation' ? 'bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300 font-bold' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'}">
      {prComments.length}
    </span>
  </button>
  <button
    onclick={() => (activeTab = 'commits')}
    class="py-2.5 font-medium flex items-center gap-2 border-b-2 transition-all cursor-pointer {activeTab === 'commits' ? 'border-violet-500 text-violet-700 dark:text-violet-300 font-semibold' : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
  >
    <GitCommit class="w-3.5 h-3.5" />
    <span>{localeState.t('pullRequest.reviewer.tabCommits')}</span>
    <span class="px-1.5 py-0.2 rounded-full text-[10px] font-mono {activeTab === 'commits' ? 'bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300 font-bold' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'}">
      {prCommits.length}
    </span>
  </button>
</div>

<!-- Tab Body -->
{#if isLoadingDetails}
  <div class="flex-1 flex flex-col items-center justify-center text-xs text-zinc-500 gap-2">
    <RefreshCw class="w-5 h-5 animate-spin text-violet-600 dark:text-violet-400" />
    <span>{localeState.t('pullRequest.reviewer.loadingDetails')}</span>
  </div>
{:else if activeTab === 'conversation'}
  <PRConversationTab
    {selectedPR}
    {prComments}
    bind:quickCommentText
    {isPostingQuickComment}
    {isTogglingPRState}
    {onOpenMergeModal}
    {onOpenCloseModal}
    {onCloseWithComment}
    {onReopenPR}
    {onPostQuickComment}
  />
{:else if activeTab === 'commits'}
  <PRCommitsTab {prCommits} />
{:else}
  <PRFilesTab
    {selectedPR}
    {prFiles}
    {prComments}
    bind:selectedFileIndex
    {viewedFiles}
    bind:diffMode
    bind:inlineCommentLine
    bind:inlineCommentText
    {isPostingComment}
    onSelectFile={(idx) => (selectedFileIndex = idx)}
    onToggleFileViewed={onToggleFileViewed}
    onDiffModeChange={(mode) => (diffMode = mode)}
    onOpenInlineComment={(file, line) => {
      inlineCommentLine = { file, line };
    }}
    onCloseInlineComment={() => {
      inlineCommentLine = null;
      inlineCommentText = '';
    }}
    {onPostInlineComment}
  />
{/if}
