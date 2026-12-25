<script lang="ts">
  import AuthCredentialModal from '../AuthCredentialModal.svelte';
  import AIAssistantModal from '../AIAssistantModal.svelte';
  import CommandPalette from '../CommandPalette.svelte';
  import GitHubReleasesModal from '../GitHubReleasesModal.svelte';
  import LfsManager from '../LfsManager.svelte';
  import SubmoduleManager from '../SubmoduleManager.svelte';
  import UserGuideModal from '../UserGuideModal.svelte';
  import WelcomeScreen from '../WelcomeScreen.svelte';
  import WorktreeManager from '../WorktreeManager.svelte';
  import IdentitySwitcherModal from '../IdentitySwitcherModal.svelte';
  import CreatePullRequestModal from '../CreatePullRequestModal.svelte';
  import UpdateModal from '../UpdateModal.svelte';
  import RepoInsightsModal from '../RepoInsightsModal.svelte';
  import GitHooksModal from '../GitHooksModal.svelte';
  import PatchManagerModal from '../PatchManagerModal.svelte';
  import SparseCheckoutModal from '../SparseCheckoutModal.svelte';
  import { toast } from '../../state/toastState.svelte';
  import { localeState } from '../../state/localeState.svelte';
  import type { ModalState } from '../../state/modalState.svelte';
  import type { RepoState } from '../../state/repoState.svelte';
  import type { WorkingTreeState } from '../../state/workingTreeState.svelte';
  import type { GitSafetyState } from '../../state/gitSafetyState.svelte';
  import type { RemoteState } from '../../state/remoteState.svelte';
  import type { WorkspaceTabState } from '../../state/workspaceTabState.svelte';
  import type { BranchInfo, TagInfo, ViewMode, WorktreeInfo } from '../../types';

  interface Props {
    modalState: ModalState;
    repo: RepoState;
    wt: WorkingTreeState;
    safety: GitSafetyState;
    remote: RemoteState;
    tabState: WorkspaceTabState;
    originRemoteUrl: string | null;
    loadRepository: (path: string) => Promise<void>;
    refreshWorkingTreeAndDiff: () => Promise<void>;
    onChangeViewMode: (mode: ViewMode) => void;
    handleUndo: () => Promise<void>;
    handleRedo: () => Promise<void>;
    handlePushCurrentBranch: () => Promise<void>;
    handleSelectBranch?: (branch: BranchInfo) => Promise<void>;
    handleSelectTag?: (tag: TagInfo) => Promise<void>;
    handleSmartSync?: () => Promise<void>;
    handleCreateWorktree: (name: string, targetPath: string, branchName?: string) => Promise<void>;
    handleDeleteWorktree: (name: string) => Promise<void>;
    handleSelectWorktree: (wtItem: WorktreeInfo) => Promise<void>;
    loadIdentity: (path: string) => Promise<void>;
    handleOpenWorktreesModal: () => void;
  }

  let {
    modalState,
    repo,
    wt,
    safety,
    remote,
    tabState,
    originRemoteUrl,
    loadRepository,
    refreshWorkingTreeAndDiff,
    onChangeViewMode,
    handleUndo,
    handleRedo,
    handlePushCurrentBranch,
    handleSelectBranch,
    handleSelectTag,
    handleSmartSync,
    handleCreateWorktree,
    handleDeleteWorktree,
    handleSelectWorktree,
    loadIdentity,
    handleOpenWorktreesModal,
  }: Props = $props();
</script>

<!-- Git Worktree Manager Modal -->
<WorktreeManager
  isOpen={modalState.showWorktreeModal}
  worktrees={repo.worktrees}
  branches={repo.branches}
  isLoading={modalState.isWorktreeLoading}
  onClose={() => (modalState.showWorktreeModal = false)}
  onCreateWorktree={handleCreateWorktree}
  onDeleteWorktree={handleDeleteWorktree}
  onOpenWorktree={(p) => {
    modalState.showWorktreeModal = false;
    const wtItem = repo.worktrees.find((w) => w.path === p);
    if (wtItem) {
      handleSelectWorktree(wtItem);
    } else {
      const tab = tabState.openTab({ path: p, isWorktree: true });
      loadRepository(tab.path);
    }
  }}
/>

<!-- Command Palette (Ctrl + K) -->
<CommandPalette
  isOpen={modalState.showCommandPalette}
  branches={repo.branches}
  tags={repo.tags}
  onSelectBranch={(b) => (handleSelectBranch ? handleSelectBranch(b) : repo.handleSelectBranch(b))}
  onSelectTag={(t) => (handleSelectTag ? handleSelectTag(t) : repo.handleSelectTag(t))}
  onChangeViewMode={(mode: ViewMode) => onChangeViewMode(mode)}
  onOpenTrash={() => safety.openTrash(repo.currentRepoPath)}
  onOpenWorktrees={handleOpenWorktreesModal}
  onOpenBisect={() => safety.openBisect(repo.currentRepoPath)}
  onOpenTimeMachine={() => safety.openTimeMachine(repo.currentRepoPath)}
  onOpenLostAndFound={() => safety.openLostAndFound(repo.currentRepoPath)}
  onOpenStashShelf={() => modalState.openStashShelf(0)}
  onSmartSync={async () => {
    if (handleSmartSync) {
      await handleSmartSync();
      return;
    }
    const res = await remote.runSmartSync(
      repo.currentRepoPath,
      undefined,
      () => loadRepository(repo.currentRepoPath)
    );
    repo.statusMessage = res.message;
  }}
  onStageAll={() => wt.stageAll(repo.currentRepoPath, refreshWorkingTreeAndDiff)}
  onUnstageAll={() => wt.unstageAll(repo.currentRepoPath, refreshWorkingTreeAndDiff)}
  onDiscardAll={async () => {
    const ids = await wt.discardAll(repo.currentRepoPath, refreshWorkingTreeAndDiff);
    await safety.refreshTrashSnapshots(repo.currentRepoPath);
    toast.warning(
      localeState.t('actions.switcher.discardedAllTitle'),
      localeState.t('actions.switcher.discardedAllMsg', { count: ids.length }),
      {
        label: localeState.t('actions.switcher.undoAllBtn'),
        onClick: async () => {
          await safety.restoreAllTrash(repo.currentRepoPath, refreshWorkingTreeAndDiff);
          toast.success(
            localeState.t('actions.switcher.restoredAllTitle'),
            localeState.t('actions.switcher.restoredAllMsg')
          );
        },
      }
    );
  }}
  onUndo={handleUndo}
  onRedo={handleRedo}
  onPush={handlePushCurrentBranch}
  onPull={() =>
    remote.executeRemote(
      repo.currentRepoPath,
      'pull',
      'origin',
      undefined,
      false,
      () => loadRepository(repo.currentRepoPath)
    )
  }
  onFetch={() =>
    remote.executeRemote(
      repo.currentRepoPath,
      'fetch',
      'origin',
      undefined,
      false,
      () => loadRepository(repo.currentRepoPath)
    )
  }
  onOpenGuide={() => { modalState.showGuideModal = true; }}
  onOpenInsights={() => modalState.openInsights()}
  onOpenGitHooks={() => modalState.openGitHooks()}
  onClose={() => (modalState.showCommandPalette = false)}
/>

<!-- Git Submodules Explorer Modal -->
<SubmoduleManager
  repoPath={repo.currentRepoPath}
  isOpen={modalState.showSubmoduleModal}
  onClose={() => (modalState.showSubmoduleModal = false)}
  onOpenSubmoduleRepo={(subPath) => {
    loadRepository(subPath);
    modalState.showSubmoduleModal = false;
  }}
/>

<!-- Git LFS Asset Manager Modal -->
<LfsManager
  repoPath={repo.currentRepoPath}
  isOpen={modalState.showLfsModal}
  onClose={() => (modalState.showLfsModal = false)}
/>

<!-- Git Sparse Checkout (Monorepo) Modal -->
<SparseCheckoutModal
  repoPath={repo.currentRepoPath}
  isOpen={modalState.showSparseModal}
  onClose={() => (modalState.showSparseModal = false)}
/>

<!-- Interactive SSH Passphrase & HTTPS Auth Modal -->
<AuthCredentialModal
  isOpen={remote.showAuthModal}
  authType={remote.authModalType}
  remoteUrl={remote.authModalRemoteUrl}
  onConfirm={(creds, profile) =>
    remote.confirmAuth(creds, profile, repo.currentRepoPath, () =>
      loadRepository(repo.currentRepoPath)
    )
  }
  onCancel={() => remote.cancelAuth()}
/>

<!-- Welcome / Onboarding Screen -->
<WelcomeScreen
  isOpen={repo.showWelcomeScreen}
  hasActiveRepo={Boolean(repo.currentRepoPath)}
  activeAccount={remote.activeAccount}
  recentRepos={repo.recentRepos}
  onSelectRepo={async (path) => {
    try {
      const tab = tabState.openTab({ path });
      await loadRepository(tab.path);
      repo.showWelcomeScreen = false;
    } catch (err: any) {
      toast.error(localeState.t('actions.switcher.openRepoError'), err?.message || String(err));
    }
  }}
  onRemoveRecentRepo={(path) => repo.removeRecentRepo(path)}
  onOpenAuth={() => (remote.showAuthModal = true)}
  onClose={() => (repo.showWelcomeScreen = false)}
/>

<!-- FlowGit Playbook & Real-World User Guide Modal -->
<UserGuideModal
  isOpen={modalState.showGuideModal}
  onClose={() => (modalState.showGuideModal = false)}
/>

<!-- GitHub Releases & Changelog Modal Dialog -->
<GitHubReleasesModal
  isOpen={modalState.showGitHubReleasesModal}
  remoteUrl={originRemoteUrl}
  initialTag={modalState.gitHubReleaseTag}
  onClose={() => modalState.closeGitHubReleases()}
  onSelectCommit={(commitId) => repo.selectCommitById(commitId)}
/>

<!-- Git Identity Profile Switcher Modal -->
<IdentitySwitcherModal
  isOpen={modalState.showIdentityModal}
  repoPath={repo.currentRepoPath}
  onClose={() => (modalState.showIdentityModal = false)}
  onIdentityChanged={async () => {
    if (repo.currentRepoPath) {
      await loadIdentity(repo.currentRepoPath);
    }
  }}
/>

<!-- Create Pull Request Modal -->
<CreatePullRequestModal
  isOpen={modalState.showCreatePRModal}
  remoteOriginUrl={originRemoteUrl}
  branches={repo.branches}
  activeAccount={remote.activeAccount}
  onOpenAuth={() => (remote.showAuthModal = true)}
  initialSourceBranch={modalState.createPRSourceBranch || ''}
  onClose={() => modalState.closeCreatePR()}
  onSuccess={async (newPR) => {
    modalState.closeCreatePR();
    onChangeViewMode('pr');
    remote.triggerPRRefresh(newPR);
    if (repo.currentRepoPath) {
      await loadRepository(repo.currentRepoPath);
    }
  }}
/>

<!-- FlowGit Auto-Updater Modal -->
<UpdateModal />

<!-- Local AI Assistant Modal -->
<AIAssistantModal
  isOpen={modalState.showAIModal}
  diffContext={modalState.aiDiffContext}
  conflictDetail={safety.conflictFileDetail}
  onApplyCommitMessage={(msg) => {
    modalState.aiAppliedCommitMessage = msg;
    modalState.showAIModal = false;
  }}
  onClose={() => (modalState.showAIModal = false)}
/>

<!-- Repository Pulse & Insights Modal -->
{#if modalState.showInsightsModal}
  <RepoInsightsModal
    {repo}
    onClose={() => modalState.closeInsights()}
  />
{/if}

<!-- Git Hooks Manager Modal -->
{#if modalState.showGitHooksModal && repo.currentRepoPath}
  <GitHooksModal
    repoPath={repo.currentRepoPath}
    onClose={() => modalState.closeGitHooks()}
  />
{/if}

<!-- Patch File Manager Modal (Export / Apply) -->
{#if modalState.showPatchModal}
  <PatchManagerModal
    {repo}
    initialMode={modalState.patchModalMode}
    initialCommitId={modalState.patchModalCommitId}
    onApplySuccess={refreshWorkingTreeAndDiff}
    onClose={() => modalState.closePatchModal()}
  />
{/if}
