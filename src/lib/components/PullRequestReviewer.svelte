<script lang="ts">
  import { onMount } from 'svelte';
  import type {
    AccountProfile,
    BranchInfo,
    GitHubPRComment,
    GitHubPRFile,
    GitHubPullRequest,
    GitHubPRCommit,
    GitHubCommitChecks,
  } from '../types';
  import {
    fetchGitHubPullRequests,
    fetchGitHubPullRequestFiles,
    fetchGitHubPullRequestComments,
    fetchGitHubPullRequestDetail,
    createGitHubInlineComment,
    createGitHubIssueComment,
    fetchGitHubPullRequestCommits,
    fetchGitHubCommitChecks,
    submitGitHubPullRequestReview,
    mergeGitHubPullRequest,
    updateGitHubPullRequestState,
    deleteGitHubBranch,
    saveGitHubToken,
    getStoredGitHubToken,
  } from '../api/githubApi';
  import {
    getRemoteAdapter,
    parseRemoteProvider,
    getStoredGitLabToken,
    getStoredBitbucketToken,
  } from '../api/remoteProviderApi';
  import { getActiveAccount } from '../api/auth';
  import { toast } from '../state/toastState.svelte';
  import { localeState } from '../state/localeState.svelte';
  import type { RemoteState } from '../state/remoteState.svelte';
  import CreatePullRequestModal from './CreatePullRequestModal.svelte';

  // Subcomponents
  import PRListSidebar from './pr-reviewer/PRListSidebar.svelte';
  import PRTopBar from './pr-reviewer/PRTopBar.svelte';
  import PRDetailPanel from './pr-reviewer/PRDetailPanel.svelte';
  import PRLaunchpadEmpty from './pr-reviewer/PRLaunchpadEmpty.svelte';
  import PRReviewModal from './pr-reviewer/PRReviewModal.svelte';
  import PRMergeModal from './pr-reviewer/PRMergeModal.svelte';
  import PRCloseModal from './pr-reviewer/PRCloseModal.svelte';

  interface Props {
    remote?: RemoteState;
    remoteOriginUrl?: string | null;
    localBranches?: BranchInfo[];
    activeAccount?: AccountProfile | null;
    onOpenAuth?: () => void;
    onCheckoutBranch?: (branchName: string) => Promise<void>;
    onOpenCreatePR?: () => void;
    onClose?: () => void;
    onPRCountChange?: (count: number) => void;
  }

  let {
    remote,
    remoteOriginUrl = '',
    localBranches = [],
    activeAccount = null,
    onOpenAuth,
    onCheckoutBranch,
    onOpenCreatePR,
    onClose,
    onPRCountChange,
  }: Props = $props();

  // Detection & Config
  let adapter = $derived(getRemoteAdapter(remoteOriginUrl));
  let parsedRemote = $derived(parseRemoteProvider(remoteOriginUrl));
  let providerType = $derived(parsedRemote?.type || 'github');
  let providerLabel = $derived(adapter?.getLabel() || 'GitHub');
  let prTerm = $derived(adapter?.getPRTerm() || 'Pull Request');
  let repoOwner = $derived(parsedRemote?.owner || '');
  let repoName = $derived(parsedRemote?.repo || '');
  let patToken = $state('');
  let showLocalCreatePRModal = $state(false);
  let activeAccountUsername = $state('');

  // Merge PR State
  let showMergeModal = $state(false);
  let mergeMethod = $state<'merge' | 'squash' | 'rebase'>('merge');
  let mergeCommitTitle = $state('');
  let mergeCommitMessage = $state('');
  let deleteBranchAfterMerge = $state(false);
  let isMerging = $state(false);

  // Close / Reopen PR State
  let showCloseModal = $state(false);
  let isTogglingPRState = $state(false);

  // Layout & Responsive State
  let loadError = $state<string | null>(null);
  let windowWidth = $state(typeof window !== 'undefined' ? window.innerWidth : 1024);
  let isMobileView = $derived(windowWidth < 860);
  let mobilePane = $state<'list' | 'detail'>('list');
  let isSidebarCollapsed = $state(false);
  let sidebarWidth = $state(320);
  let isDraggingSidebar = $state(false);

  // Data state
  let prList = $state<GitHubPullRequest[]>([]);
  let isLoadingPRs = $state(false);
  let selectedPR = $state<GitHubPullRequest | null>(null);
  let prFilter = $state<'open' | 'closed' | 'all'>('open');
  let searchQuery = $state('');

  // Selected PR Details state
  let activeTab = $state<'conversation' | 'files' | 'commits'>('files');
  let prFiles = $state<GitHubPRFile[]>([]);
  let prComments = $state<GitHubPRComment[]>([]);
  let prCommits = $state<GitHubPRCommit[]>([]);
  let commitChecks = $state<GitHubCommitChecks | null>(null);
  let isLoadingDetails = $state(false);
  let selectedFileIndex = $state(0);

  // Quick Comment state
  let quickCommentText = $state('');
  let isPostingQuickComment = $state(false);

  // Viewed Files & Diff Mode state
  let viewedFiles = $state<Record<string, boolean>>({});
  let diffMode = $state<'unified' | 'split'>('unified');

  // Review & Inline comment state
  let inlineCommentLine = $state<{ file: string; line: number } | null>(null);
  let inlineCommentText = $state('');
  let isPostingComment = $state(false);

  let showReviewModal = $state(false);
  let reviewEvent = $state<'APPROVE' | 'REQUEST_CHANGES' | 'COMMENT'>('COMMENT');
  let reviewBody = $state('');
  let isSubmittingReview = $state(false);

  function startResize(e: MouseEvent) {
    e.preventDefault();
    isDraggingSidebar = true;
    const startX = e.clientX;
    const startW = sidebarWidth;

    function onMouseMove(moveEvent: MouseEvent) {
      const delta = moveEvent.clientX - startX;
      sidebarWidth = Math.max(220, Math.min(540, startW + delta));
    }

    function onMouseUp() {
      isDraggingSidebar = false;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    }

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }

  // Check if current authenticated user is PR author
  let isOwnPR = $derived(
    !!selectedPR &&
    !!activeAccountUsername &&
    selectedPR.user.login.toLowerCase() === activeAccountUsername.toLowerCase()
  );

  // Sync state with detected remote & auto reload on repo switch
  $effect(() => {
    if (parsedRemote) {
      const ownerChanged = repoOwner !== parsedRemote.owner || repoName !== parsedRemote.repo;
      repoOwner = parsedRemote.owner;
      repoName = parsedRemote.repo;
      if (ownerChanged && repoOwner && repoName) {
        loadPullRequests();
      }
    }
  });

  // React to external PR creation trigger (e.g. from modal or command)
  $effect(() => {
    const trigger = remote?.prRefreshTrigger;
    if (trigger && trigger > 0) {
      const created = remote?.lastCreatedPR;
      if (created) {
        remote.lastCreatedPR = null;
        if (!prList.some((p) => p.id === created.id)) {
          prList = [created, ...prList];
        }
        selectPR(created);
      }
      loadPullRequests(true);
    }
  });

  // Sync token & account when activeAccount changes
  $effect(() => {
    if (activeAccount?.token) {
      patToken = activeAccount.token;
      saveGitHubToken(activeAccount.token);
    }
    if (activeAccount?.username) {
      activeAccountUsername = activeAccount.username;
    }
  });

  onMount(() => {
    const onResize = () => {
      windowWidth = window.innerWidth;
    };
    window.addEventListener('resize', onResize);

    (async () => {
      if (!patToken) {
        if (parsedRemote?.type === 'gitlab') {
          patToken = getStoredGitLabToken();
        } else if (parsedRemote?.type === 'bitbucket') {
          patToken = getStoredBitbucketToken();
        } else {
          patToken = getStoredGitHubToken();
          if (!patToken) {
            try {
              const activeAcc = await getActiveAccount('github');
              if (activeAcc?.token) {
                patToken = activeAcc.token;
                saveGitHubToken(activeAcc.token);
              }
              if (activeAcc?.username) {
                activeAccountUsername = activeAcc.username;
              }
            } catch (err) {
              console.warn('Could not load active account token', err);
            }
          }
        }
      }

      if (repoOwner && repoName) {
        loadPullRequests();
      }
    })();

    // Auto-refresh when returning to window (e.g. user created or modified PR in browser)
    const onWindowFocus = () => {
      if (repoOwner && repoName && !isLoadingPRs) {
        loadPullRequests(true);
      }
    };
    window.addEventListener('focus', onWindowFocus);

    // Periodic gentle refresh every 30s while viewing PR page
    const pollInterval = setInterval(() => {
      if (repoOwner && repoName && !isLoadingPRs) {
        loadPullRequests(true);
      }
    }, 30000);

    return () => {
      window.removeEventListener('focus', onWindowFocus);
      window.removeEventListener('resize', onResize);
      clearInterval(pollInterval);
    };
  });

  async function loadPullRequests(isBackground = false) {
    if (!repoOwner || !repoName) return;
    try {
      if (!isBackground) {
        isLoadingPRs = true;
      }
      loadError = null;
      if (!patToken) {
        if (parsedRemote?.type === 'gitlab') {
          patToken = getStoredGitLabToken();
        } else if (parsedRemote?.type === 'bitbucket') {
          patToken = getStoredBitbucketToken();
        } else {
          try {
            const activeAcc = await getActiveAccount('github');
            if (activeAcc?.token) {
              patToken = activeAcc.token;
              saveGitHubToken(activeAcc.token);
            }
          } catch {}
        }
      }
      const list = adapter
        ? await adapter.fetchPullRequests(prFilter, patToken)
        : await fetchGitHubPullRequests(repoOwner, repoName, patToken, prFilter);
      prList = list;
      const openCount = prFilter === 'open' ? list.length : list.filter((p) => p.state === 'open').length;
      onPRCountChange?.(openCount);
      if (remote) {
        remote.openPRCount = openCount;
      }
      if (list.length > 0 && !selectedPR) {
        selectPR(list[0]);
      } else if (selectedPR) {
        const currentInList = list.find((p) => p.id === selectedPR?.id);
        if (currentInList && (currentInList.state !== selectedPR.state || currentInList.title !== selectedPR.title)) {
          selectedPR = { ...selectedPR, ...currentInList };
        }
      }
    } catch (err: any) {
      const errMsg = err?.message || String(err);
      loadError = errMsg;
      if (!isBackground && prList.length > 0) {
        toast.error(localeState.t('pullRequest.reviewer.loadPRError'), errMsg);
      }
    } finally {
      if (!isBackground) {
        isLoadingPRs = false;
      }
    }
  }

  async function selectPR(pr: GitHubPullRequest) {
    selectedPR = pr;
    if (isMobileView) {
      mobilePane = 'detail';
    }
    inlineCommentLine = null;
    inlineCommentText = '';
    quickCommentText = '';
    selectedFileIndex = 0;
    mergeCommitTitle = `Merge pull request #${pr.number} from ${pr.head.ref}`;
    mergeCommitMessage = pr.title;
    if (isOwnPR) {
      reviewEvent = 'COMMENT';
    }
    try {
      isLoadingDetails = true;
      const [files, comments, detail, commits, checks] = await Promise.all([
        adapter ? adapter.fetchPullRequestFiles(pr.number, patToken).catch(() => []) : fetchGitHubPullRequestFiles(repoOwner, repoName, pr.number, patToken).catch(() => []),
        adapter ? adapter.fetchPullRequestComments(pr.number, patToken).catch(() => []) : fetchGitHubPullRequestComments(repoOwner, repoName, pr.number, patToken).catch(() => []),
        providerType === 'github' ? fetchGitHubPullRequestDetail(repoOwner, repoName, pr.number, patToken).catch(() => null) : null,
        providerType === 'github' ? fetchGitHubPullRequestCommits(repoOwner, repoName, pr.number, patToken).catch(() => []) : [],
        providerType === 'github' ? fetchGitHubCommitChecks(repoOwner, repoName, pr.head.sha, patToken).catch(() => null) : null,
      ]);
      prFiles = files;
      prComments = comments;
      prCommits = commits;
      commitChecks = checks;
      if (detail) {
        selectedPR = { ...pr, ...detail };
      }
    } catch (err: any) {
      toast.error(localeState.t('pullRequest.reviewer.loadDetailError'), err.message || String(err));
    } finally {
      isLoadingDetails = false;
    }
  }

  async function handlePostQuickComment() {
    if (!selectedPR || !quickCommentText.trim()) return;
    try {
      isPostingQuickComment = true;
      const newComment = await createGitHubIssueComment(
        repoOwner,
        repoName,
        selectedPR.number,
        quickCommentText.trim(),
        patToken
      );
      prComments = [...prComments, newComment];
      quickCommentText = '';
      toast.success(
        localeState.t('pullRequest.reviewer.commentSuccess'),
        localeState.t('pullRequest.reviewer.commentSuccessDesc')
      );
    } catch (err: any) {
      toast.error(localeState.t('pullRequest.reviewer.commentError'), err.message || String(err));
    } finally {
      isPostingQuickComment = false;
    }
  }



  function toggleFileViewed(filename: string) {
    if (!selectedPR) return;
    const key = `${selectedPR.number}:${filename}`;
    viewedFiles[key] = !viewedFiles[key];
  }

  async function handleConfirmMerge() {
    if (!selectedPR) return;
    try {
      isMerging = true;
      if (adapter?.mergePullRequest) {
        await adapter.mergePullRequest(
          selectedPR.number,
          mergeMethod,
          mergeCommitMessage.trim() || undefined,
          patToken
        );
      } else {
        await mergeGitHubPullRequest(
          repoOwner,
          repoName,
          selectedPR.number,
          mergeMethod,
          mergeCommitTitle.trim() || undefined,
          mergeCommitMessage.trim() || undefined,
          patToken
        );
      }

      toast.success(
        localeState.t('pullRequest.reviewer.mergeSuccess'),
        localeState.t('pullRequest.reviewer.mergeSuccessDesc', {
          number: selectedPR.number,
          branch: selectedPR.base.ref,
        })
      );

      if (deleteBranchAfterMerge && selectedPR.head.ref) {
        try {
          await deleteGitHubBranch(repoOwner, repoName, selectedPR.head.ref, patToken);
          toast.info(
            localeState.t('pullRequest.reviewer.branchDeletedInfo', {
              branch: selectedPR.head.ref,
            })
          );
        } catch (delErr) {
          console.warn('Could not delete remote branch after merge', delErr);
        }
      }

      showMergeModal = false;
      if (selectedPR) {
        const mergedPR: GitHubPullRequest = {
          ...selectedPR,
          state: 'closed',
          merged: true,
          merged_at: new Date().toISOString(),
        };
        selectedPR = mergedPR;
        if (prFilter === 'open') {
          prList = prList.filter((p) => p.id !== mergedPR.id);
        } else {
          prList = prList.map((p) => (p.id === mergedPR.id ? mergedPR : p));
        }
      }
      if (remote) {
        remote.openPRCount = Math.max(0, (remote.openPRCount || 1) - 1);
      }
      onPRCountChange?.(Math.max(0, (remote?.openPRCount ?? prList.filter((p) => p.state === 'open').length)));
      await loadPullRequests(true);
    } catch (err: any) {
      toast.error(localeState.t('pullRequest.reviewer.mergeError'), err.message || String(err));
    } finally {
      isMerging = false;
    }
  }

  async function handleTogglePRState(targetState: 'open' | 'closed', comment?: string) {
    if (!repoOwner || !repoName || !selectedPR) return;
    try {
      isTogglingPRState = true;
      if (comment && comment.trim()) {
        await createGitHubIssueComment(repoOwner, repoName, selectedPR.number, comment.trim(), patToken).catch(() => {});
      }
      let updated: GitHubPullRequest;
      if (adapter?.closePullRequest && targetState === 'closed') {
        await adapter.closePullRequest(selectedPR.number, patToken);
        updated = { ...selectedPR, state: 'closed' };
      } else {
        updated = await updateGitHubPullRequestState(
          repoOwner,
          repoName,
          selectedPR.number,
          targetState,
          patToken
        );
      }
      selectedPR = updated;
      showCloseModal = false;
      if (prFilter === 'open' && targetState === 'closed') {
        prList = prList.filter((p) => p.id !== updated.id);
      } else {
        prList = prList.map((p) => (p.id === updated.id ? updated : p));
      }
      const newOpenCount = prList.filter((p) => p.state === 'open').length;
      if (remote) {
        remote.openPRCount = newOpenCount;
      }
      onPRCountChange?.(newOpenCount);
      toast.success(
        targetState === 'closed'
          ? localeState.t('pullRequest.reviewer.prClosed')
          : localeState.t('pullRequest.reviewer.prReopened'),
        localeState.t('pullRequest.reviewer.prStateUpdated', {
          number: selectedPR.number,
          state: targetState,
        })
      );
      if (comment && comment.trim()) {
        quickCommentText = '';
      }
      await loadPullRequests(true);
      await selectPR(updated);
    } catch (err: any) {
      toast.error(localeState.t('pullRequest.reviewer.opFailed'), err.message || String(err));
    } finally {
      isTogglingPRState = false;
    }
  }

  let filteredPRs = $derived.by(() => {
    if (!searchQuery.trim()) return prList;
    const q = searchQuery.toLowerCase().trim();
    return prList.filter(
      (pr) =>
        pr.title.toLowerCase().includes(q) ||
        pr.number.toString().includes(q) ||
        pr.user.login.toLowerCase().includes(q)
    );
  });

  async function handleCheckoutToLocal() {
    if (!selectedPR || !onCheckoutBranch) return;
    try {
      await onCheckoutBranch(selectedPR.head.ref);
      toast.success(
        localeState.t('pullRequest.reviewer.checkoutSuccess'),
        localeState.t('pullRequest.reviewer.checkoutSuccessDesc', {
          branch: selectedPR.head.ref,
        })
      );
    } catch (err: any) {
      toast.error(localeState.t('pullRequest.reviewer.checkoutError'), err.message || String(err));
    }
  }

  async function handlePostInlineComment() {
    if (!selectedPR || !inlineCommentLine || !inlineCommentText.trim()) return;
    const activeFile = prFiles[selectedFileIndex];
    if (!activeFile) return;

    try {
      isPostingComment = true;
      const newComment = await createGitHubInlineComment(
        repoOwner,
        repoName,
        selectedPR.number,
        selectedPR.head.sha,
        activeFile.filename,
        inlineCommentLine.line,
        'RIGHT',
        inlineCommentText.trim(),
        patToken
      );
      prComments = [...prComments, newComment];
      inlineCommentLine = null;
      inlineCommentText = '';
      toast.success(
        localeState.t('pullRequest.reviewer.inlineCommentSuccess'),
        localeState.t('pullRequest.reviewer.commentSuccessDesc')
      );
    } catch (err: any) {
      toast.error(localeState.t('pullRequest.reviewer.commentError'), err.message || String(err));
    } finally {
      isPostingComment = false;
    }
  }

  async function handleSubmitReview() {
    if (!selectedPR) return;
    try {
      isSubmittingReview = true;
      await submitGitHubPullRequestReview(
        repoOwner,
        repoName,
        selectedPR.number,
        reviewEvent,
        reviewBody.trim(),
        patToken
      );
      showReviewModal = false;
      reviewBody = '';
      toast.success(
        localeState.t('pullRequest.reviewer.reviewSuccess'),
        localeState.t('pullRequest.reviewer.reviewSuccessDesc', {
          event: reviewEvent,
          number: selectedPR.number,
        })
      );
      loadPullRequests();
    } catch (err: any) {
      let errMsg = err.message || String(err);
      if (errMsg.includes('Can not approve your own pull request') || errMsg.includes('cannot approve your own pull request')) {
        errMsg = localeState.t('pullRequest.reviewer.cannotApproveOwnPR');
      }
      toast.error(localeState.t('pullRequest.reviewer.reviewError'), errMsg);
    } finally {
      isSubmittingReview = false;
    }
  }
</script>

<div class="h-full w-full flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans select-none overflow-hidden">
  <PRTopBar
    {isSidebarCollapsed}
    {isMobileView}
    {repoOwner}
    {repoName}
    {providerLabel}
    {prTerm}
    {activeAccount}
    {activeAccountUsername}
    {isLoadingPRs}
    hasOnOpenAuth={!!onOpenAuth}
    hasOnClose={!!onClose}
    onExpandSidebar={() => (isSidebarCollapsed = false)}
    onCreatePR={() => {
      if (onOpenCreatePR) {
        onOpenCreatePR();
      } else {
        showLocalCreatePRModal = true;
      }
    }}
    {onOpenAuth}
    onRefresh={() => loadPullRequests(false)}
    {onClose}
  />

  <!-- Main Content Split -->
  <div class="flex-1 flex overflow-hidden relative">
    {#if isMobileView}
      <!-- Mobile Layout: Switch between List and Detail -->
      {#if mobilePane === 'list'}
        <div class="w-full h-full flex flex-col overflow-hidden">
          <PRListSidebar
            {filteredPRs}
            {selectedPR}
            {isLoadingPRs}
            {loadError}
            bind:searchQuery
            bind:prFilter
            onSelectPR={selectPR}
            onFilterChange={(f) => { prFilter = f; loadPullRequests(); }}
            onSearchChange={(q) => { searchQuery = q; }}
            onOpenCreatePR={() => {
              if (onOpenCreatePR) {
                onOpenCreatePR();
              } else {
                showLocalCreatePRModal = true;
              }
            }}
            onRetry={() => loadPullRequests(false)}
          />
        </div>
      {:else}
        <!-- Mobile Detail View -->
        <div class="w-full h-full flex flex-col overflow-hidden bg-white dark:bg-zinc-950">
          {#if selectedPR}
            <PRDetailPanel
              {selectedPR}
              {commitChecks}
              canCheckout={!!onCheckoutBranch}
              {isTogglingPRState}
              isMobileView={true}
              {isSidebarCollapsed}
              {isLoadingDetails}
              bind:activeTab
              {prFiles}
              {prComments}
              {prCommits}
              bind:selectedFileIndex
              {viewedFiles}
              bind:diffMode
              bind:inlineCommentLine
              bind:inlineCommentText
              {isPostingComment}
              bind:quickCommentText
              {isPostingQuickComment}
              onBackToList={() => { mobilePane = 'list'; }}
              onCheckout={handleCheckoutToLocal}
              onOpenMergeModal={() => (showMergeModal = true)}
              onOpenCloseModal={() => (showCloseModal = true)}
              onCloseWithComment={() => handleTogglePRState('closed', quickCommentText)}
              onReopenPR={() => handleTogglePRState('open', quickCommentText)}
              onOpenReviewModal={() => {
                if (isOwnPR) reviewEvent = 'COMMENT';
                showReviewModal = true;
              }}
              onPostQuickComment={handlePostQuickComment}
              onToggleFileViewed={toggleFileViewed}
              onPostInlineComment={handlePostInlineComment}
            />
          {:else}
            <PRLaunchpadEmpty
              {repoOwner}
              {repoName}
              {prFilter}
              {searchQuery}
              totalPRCount={prList.length}
              {filteredPRs}
              {isLoadingPRs}
              {loadError}
              onRetry={() => loadPullRequests(false)}
              {onOpenAuth}
              onOpenCreatePR={() => {
                if (onOpenCreatePR) {
                  onOpenCreatePR();
                } else {
                  showLocalCreatePRModal = true;
                }
              }}
              onClearSearch={() => (searchQuery = '')}
              onSelectPR={selectPR}
            />
          {/if}
        </div>
      {/if}
    {:else}
      <!-- Desktop Layout: Collapsible & Resizable Sidebar + Detail Studio -->
      {#if !isSidebarCollapsed}
        <div style="width: {sidebarWidth}px;" class="h-full shrink-0 flex flex-col overflow-hidden">
          <PRListSidebar
            {filteredPRs}
            {selectedPR}
            {isLoadingPRs}
            {loadError}
            bind:searchQuery
            bind:prFilter
            onSelectPR={selectPR}
            onFilterChange={(f) => { prFilter = f; loadPullRequests(); }}
            onSearchChange={(q) => { searchQuery = q; }}
            onOpenCreatePR={() => {
              if (onOpenCreatePR) {
                onOpenCreatePR();
              } else {
                showLocalCreatePRModal = true;
              }
            }}
            onRetry={() => loadPullRequests(false)}
          />
        </div>

        <!-- Resize Handle -->
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_no_noninteractive_tabindex -->
        <div
          role="separator"
          aria-orientation="vertical"
          tabindex="-1"
          onmousedown={startResize}
          class="w-1.5 h-full bg-zinc-200/80 dark:bg-zinc-800/80 hover:bg-violet-500 active:bg-violet-600 cursor-col-resize transition-colors flex items-center justify-center shrink-0 group relative z-10 select-none {isDraggingSidebar ? 'bg-violet-500!' : ''}"
          title={localeState.t('common.modals.dragResizePrList')}
        >
          <div class="w-0.5 h-10 rounded-full bg-zinc-400 dark:bg-zinc-600 group-hover:bg-white transition-colors"></div>
        </div>
      {/if}

      <!-- Right Panel: PR Review Studio / Launchpad Empty -->
      {#if selectedPR}
        <div class="flex-1 flex flex-col overflow-hidden bg-white dark:bg-zinc-950 min-w-0">
          <PRDetailPanel
            {selectedPR}
            {commitChecks}
            canCheckout={!!onCheckoutBranch}
            {isTogglingPRState}
            isMobileView={false}
            {isSidebarCollapsed}
            {isLoadingDetails}
            bind:activeTab
            {prFiles}
            {prComments}
            {prCommits}
            bind:selectedFileIndex
            {viewedFiles}
            bind:diffMode
            bind:inlineCommentLine
            bind:inlineCommentText
            {isPostingComment}
            bind:quickCommentText
            {isPostingQuickComment}
            onToggleSidebar={() => { isSidebarCollapsed = !isSidebarCollapsed; }}
            onCheckout={handleCheckoutToLocal}
            onOpenMergeModal={() => (showMergeModal = true)}
            onOpenCloseModal={() => (showCloseModal = true)}
            onCloseWithComment={() => handleTogglePRState('closed', quickCommentText)}
            onReopenPR={() => handleTogglePRState('open', quickCommentText)}
            onOpenReviewModal={() => {
              if (isOwnPR) reviewEvent = 'COMMENT';
              showReviewModal = true;
            }}
            onPostQuickComment={handlePostQuickComment}
            onToggleFileViewed={toggleFileViewed}
            onPostInlineComment={handlePostInlineComment}
          />
        </div>
      {:else}
        <PRLaunchpadEmpty
          {repoOwner}
          {repoName}
          {prFilter}
          {searchQuery}
          totalPRCount={prList.length}
          {filteredPRs}
          {isLoadingPRs}
          {loadError}
          onRetry={() => loadPullRequests(false)}
          {onOpenAuth}
          onOpenCreatePR={() => {
            if (onOpenCreatePR) {
              onOpenCreatePR();
            } else {
              showLocalCreatePRModal = true;
            }
          }}
          onClearSearch={() => (searchQuery = '')}
          onSelectPR={selectPR}
        />
      {/if}
    {/if}
  </div>
</div>

<!-- Submit Review Modal -->
<PRReviewModal
  isOpen={showReviewModal}
  {isOwnPR}
  bind:reviewEvent
  bind:reviewBody
  {isSubmittingReview}
  onClose={() => (showReviewModal = false)}
  onSubmit={handleSubmitReview}
/>

<!-- Create Pull Request Modal -->
<CreatePullRequestModal
  isOpen={showLocalCreatePRModal}
  {remoteOriginUrl}
  branches={localBranches}
  {activeAccount}
  {onOpenAuth}
  onClose={() => (showLocalCreatePRModal = false)}
  onSuccess={async (newPR) => {
    showLocalCreatePRModal = false;
    await loadPullRequests();
    selectPR(newPR);
  }}
/>

<!-- Merge Pull Request Confirmation Modal -->
<PRMergeModal
  isOpen={showMergeModal}
  {selectedPR}
  bind:mergeMethod
  bind:mergeCommitTitle
  bind:mergeCommitMessage
  bind:deleteBranchAfterMerge
  {isMerging}
  onClose={() => (showMergeModal = false)}
  onConfirm={handleConfirmMerge}
/>

<!-- Close Pull Request Confirmation Modal -->
<PRCloseModal
  isOpen={showCloseModal}
  {selectedPR}
  isClosing={isTogglingPRState}
  onClose={() => (showCloseModal = false)}
  onConfirm={(comment) => handleTogglePRState('closed', comment)}
/>
