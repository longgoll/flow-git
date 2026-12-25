<script lang="ts">
  import SafetyModals from './modals/SafetyModals.svelte';
  import RepoAndBranchModals from './modals/RepoAndBranchModals.svelte';
  import ToolsAndWorkspaceModals from './modals/ToolsAndWorkspaceModals.svelte';
  import type { ModalState } from '../state/modalState.svelte';
  import type { RepoState } from '../state/repoState.svelte';
  import type { WorkingTreeState } from '../state/workingTreeState.svelte';
  import type { GitSafetyState } from '../state/gitSafetyState.svelte';
  import type { RemoteState } from '../state/remoteState.svelte';
  import type { WorkspaceTabState } from '../state/workspaceTabState.svelte';
  import type {
    BranchInfo,
    CommitNode,
    TagInfo,
    ViewMode,
    WorktreeInfo,
  } from '../types';

  interface Props {
    modalState: ModalState;
    repo: RepoState;
    wt: WorkingTreeState;
    safety: GitSafetyState;
    remote: RemoteState;
    tabState: WorkspaceTabState;
    originRemoteUrl: string | null;

    // Operation handlers
    loadRepository: (path: string) => Promise<void>;
    refreshWorkingTreeAndDiff: () => Promise<void>;
    onChangeViewMode: (mode: ViewMode) => void;
    handleUndo: () => Promise<void>;
    handleRedo: () => Promise<void>;
    handlePushCurrentBranch: () => Promise<void>;
    handleSelectBranch?: (branch: BranchInfo) => Promise<void>;
    handleSelectTag?: (tag: TagInfo) => Promise<void>;
    handleSmartSync?: () => Promise<void>;
    handleConfirmDeleteBranch: (branch: BranchInfo, deleteOnRemoteServer?: boolean) => Promise<void>;
    handleConfirmCreateBranch: (name: string, targetRef: string, checkout: boolean) => Promise<void>;
    handleConfirmCreateTag: (tagName: string, message?: string) => Promise<void>;
    handleConfirmDeleteTag: (tag: TagInfo) => Promise<void>;
    handleConfirmSquash: (commitIds: string[], message: string) => Promise<void>;
    handleConfirmCleanMerged: (branchesToDelete: string[]) => Promise<void>;
    handleStartQuickHotfix: (hotfixBranchName: string, baseBranch: string) => Promise<void>;
    handleConfirmNukeFile: (filePath: string) => Promise<void>;
    handleCherryPickDrop: (source: CommitNode, target: CommitNode) => Promise<void>;
    handleMergeDrop: (source: CommitNode, target: CommitNode) => Promise<void>;
    handleRebaseDrop: (source: CommitNode, target: CommitNode) => Promise<void>;
    handleCreateWorktree: (name: string, targetPath: string, branchName?: string) => Promise<void>;
    handleDeleteWorktree: (name: string) => Promise<void>;
    handleSelectWorktree: (wtItem: WorktreeInfo) => Promise<void>;
    handleConfirmInitRepo: (defaultBranch: string) => Promise<void>;
    loadRemotesList: (path: string) => Promise<void>;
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
    handleConfirmDeleteBranch,
    handleConfirmCreateBranch,
    handleConfirmCreateTag,
    handleConfirmDeleteTag,
    handleConfirmSquash,
    handleConfirmCleanMerged,
    handleStartQuickHotfix,
    handleConfirmNukeFile,
    handleCherryPickDrop,
    handleMergeDrop,
    handleRebaseDrop,
    handleCreateWorktree,
    handleDeleteWorktree,
    handleSelectWorktree,
    handleConfirmInitRepo,
    loadRemotesList,
    loadIdentity,
    handleOpenWorktreesModal,
  }: Props = $props();
</script>

<SafetyModals
  {modalState}
  {repo}
  {safety}
  {remote}
  {loadRepository}
  {refreshWorkingTreeAndDiff}
  {onChangeViewMode}
  {handleUndo}
  {handleRedo}
/>

<RepoAndBranchModals
  {modalState}
  {repo}
  {wt}
  {safety}
  {remote}
  {tabState}
  {loadRepository}
  {onChangeViewMode}
  {handleConfirmDeleteBranch}
  {handleConfirmCreateBranch}
  {handleConfirmCreateTag}
  {handleConfirmDeleteTag}
  {handleConfirmSquash}
  {handleConfirmCleanMerged}
  {handleStartQuickHotfix}
  {handleConfirmNukeFile}
  {handleCherryPickDrop}
  {handleMergeDrop}
  {handleRebaseDrop}
  {handleConfirmInitRepo}
  {loadRemotesList}
/>

<ToolsAndWorkspaceModals
  {modalState}
  {repo}
  {wt}
  {safety}
  {remote}
  {tabState}
  {originRemoteUrl}
  {loadRepository}
  {refreshWorkingTreeAndDiff}
  {onChangeViewMode}
  {handleUndo}
  {handleRedo}
  {handlePushCurrentBranch}
  {handleSelectBranch}
  {handleSelectTag}
  {handleSmartSync}
  {handleCreateWorktree}
  {handleDeleteWorktree}
  {handleSelectWorktree}
  {loadIdentity}
  {handleOpenWorktreesModal}
/>
