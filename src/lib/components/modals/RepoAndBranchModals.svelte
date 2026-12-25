<script lang="ts">
  import { GitFork } from '@lucide/svelte';
  import DropActionModal from '../DropActionModal.svelte';
  import DeleteBranchModal from '../DeleteBranchModal.svelte';
  import CreateTagModal from '../CreateTagModal.svelte';
  import DeleteTagModal from '../DeleteTagModal.svelte';
  import SquashModal from '../SquashModal.svelte';
  import CleanMergedBranchesModal from '../CleanMergedBranchesModal.svelte';
  import InitRepoDialog from '../InitRepoDialog.svelte';
  import MultiRepoPickerModal from '../MultiRepoPickerModal.svelte';
  import PublishRepoModal from '../PublishRepoModal.svelte';
  import CreateBranchModal from '../CreateBranchModal.svelte';
  import QuickHotfixModal from '../QuickHotfixModal.svelte';
  import NukeHistoryModal from '../NukeHistoryModal.svelte';
  import RemoteManagerModal from '../RemoteManagerModal.svelte';
  import InteractiveRebaseModal from '../InteractiveRebaseModal.svelte';
  import { toast } from '../../state/toastState.svelte';
  import { localeState } from '../../state/localeState.svelte';
  import type { ModalState } from '../../state/modalState.svelte';
  import type { RepoState } from '../../state/repoState.svelte';
  import type { WorkingTreeState } from '../../state/workingTreeState.svelte';
  import type { GitSafetyState } from '../../state/gitSafetyState.svelte';
  import type { RemoteState } from '../../state/remoteState.svelte';
  import type { WorkspaceTabState } from '../../state/workspaceTabState.svelte';
  import { normalizePath } from '../../state/workspaceTabState.svelte';
  import type { BranchInfo, CommitNode, TagInfo, ViewMode } from '../../types';

  interface Props {
    modalState: ModalState;
    repo: RepoState;
    wt: WorkingTreeState;
    safety: GitSafetyState;
    remote: RemoteState;
    tabState: WorkspaceTabState;
    loadRepository: (path: string) => Promise<void>;
    onChangeViewMode: (mode: ViewMode) => void;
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
    handleConfirmInitRepo: (defaultBranch: string) => Promise<void>;
    loadRemotesList: (path: string) => Promise<void>;
  }

  let {
    modalState,
    repo,
    wt,
    safety,
    remote,
    tabState,
    loadRepository,
    onChangeViewMode,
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
    handleConfirmInitRepo,
    loadRemotesList,
  }: Props = $props();
</script>

<!-- Open Repo Modal Dialog -->
{#if modalState.showOpenDialog}
  <div class="fixed inset-0 z-50 bg-black/50 dark:bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
    <div class="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-2xl space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <GitFork class="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          {localeState.t('modals.openRepo.title')}
        </h3>
        <button
          onclick={() => (modalState.showOpenDialog = false)}
          class="text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-300 text-sm cursor-pointer"
        >
          ✕
        </button>
      </div>

      <p class="text-xs text-zinc-600 dark:text-zinc-400">
        {localeState.t('modals.openRepo.inputPrompt')}
      </p>

      <input
        type="text"
        bind:value={modalState.inputRepoPath}
        placeholder={localeState.t('modals.openRepo.placeholder')}
        class="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-200 focus:outline-none focus:border-cyan-500"
      />

      <div class="flex items-center justify-end gap-2 pt-2">
        <button
          onclick={() => (modalState.showOpenDialog = false)}
          class="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-transparent text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer transition-colors"
        >
          {localeState.t('common.cancel')}
        </button>
        <button
          onclick={async () => {
            if (modalState.inputRepoPath.trim()) {
              modalState.showOpenDialog = false;
              const tab = tabState.openTab({ path: modalState.inputRepoPath.trim() });
              await loadRepository(tab.path);
            }
          }}
          class="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-xs cursor-pointer shadow-lg shadow-cyan-600/30 transition-all"
        >
          {localeState.t('modals.openRepo.openBtn')}
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- Drop Action Modal for Drag & Drop Execution -->
<DropActionModal
  isOpen={modalState.showDropActionModal}
  sourceCommit={modalState.dropSourceCommit}
  targetCommit={modalState.dropTargetCommit}
  simulation={modalState.dropSimulation}
  position={modalState.dropModalPosition}
  onCherryPick={handleCherryPickDrop}
  onMerge={handleMergeDrop}
  onRebase={handleRebaseDrop}
  onCancel={() => modalState.closeDropAction()}
/>

<!-- Safe Delete Branch Modal Dialog -->
<DeleteBranchModal
  show={modalState.showDeleteBranchModal}
  branch={modalState.deletingBranch}
  isLoading={modalState.isDeleteBranchLoading}
  onClose={() => modalState.closeDeleteBranch()}
  onConfirmDelete={handleConfirmDeleteBranch}
/>

<!-- Create Tag Modal -->
<CreateTagModal
  isOpen={modalState.showCreateTagModal}
  commit={modalState.tagTargetCommit}
  isLoading={modalState.isCreateTagLoading}
  onClose={() => modalState.closeCreateTag()}
  onConfirm={async (name, msg) => {
    await handleConfirmCreateTag(name, msg);
  }}
/>

<!-- Safe Delete Tag Modal Dialog -->
<DeleteTagModal
  show={modalState.showDeleteTagModal}
  tag={modalState.deletingTag}
  isLoading={modalState.isDeleteTagLoading}
  onClose={() => modalState.closeDeleteTag()}
  onConfirmDelete={async (tag) => {
    await handleConfirmDeleteTag(tag);
  }}
/>

<!-- Squash Commits Modal -->
<SquashModal
  isOpen={modalState.showSquashModal}
  commits={modalState.squashTargetCommits}
  isLoading={modalState.isSquashLoading}
  onClose={() => modalState.closeSquash()}
  onConfirmSquash={async (ids, msg) => {
    await handleConfirmSquash(ids, msg);
  }}
/>

<!-- Clean Merged Branches Modal -->
<CleanMergedBranchesModal
  isOpen={modalState.showCleanMergedModal}
  mergedBranches={modalState.mergedBranches}
  isLoading={modalState.isCleanMergedLoading}
  onClose={() => (modalState.showCleanMergedModal = false)}
  onConfirmDelete={async (branches) => {
    await handleConfirmCleanMerged(branches);
  }}
/>

<!-- Init Repository Dialog (when directory is not a Git repo) -->
<InitRepoDialog
  isOpen={modalState.showInitRepoModal}
  folderPath={modalState.initRepoPath}
  onInit={async (branch) => {
    await handleConfirmInitRepo(branch);
  }}
  onCancel={() => {
    modalState.showInitRepoModal = false;
    modalState.initRepoPath = '';
  }}
/>

<!-- Multi-Repo Picker Modal (when opening a parent folder containing multiple Git repos) -->
<MultiRepoPickerModal
  isOpen={modalState.showMultiRepoModal}
  parentPath={modalState.multiRepoParentPath}
  repos={modalState.discoveredRepos}
  onConfirm={async (selected) => {
    const parent = modalState.multiRepoParentPath;
    modalState.closeMultiRepoPicker();
    if (selected.length === 0) return;

    if (parent) {
      const normParent = normalizePath(parent);
      if (tabState.tabs.some((t) => t.id === normParent)) {
        tabState.closeTab(normParent);
      }
    }

    for (let i = 1; i < selected.length; i++) {
      const item = selected[i];
      tabState.openTab(
        {
          path: item.path,
          name: item.name,
          branch: item.current_branch || undefined,
          dirtyFilesCount: item.is_dirty ? 1 : 0,
        },
        false
      );
    }

    await loadRepository(selected[0].path);
    if (selected.length > 1) {
      toast.success(
        localeState.t('modals.multiRepo.openedToast', { count: selected.length })
      );
    }
  }}
  onInitParent={() => {
    const parent = modalState.multiRepoParentPath;
    modalState.closeMultiRepoPicker();
    modalState.initRepoPath = parent;
    modalState.showInitRepoModal = true;
  }}
  onCancel={() => {
    modalState.closeMultiRepoPicker();
  }}
/>

<!-- Publish to GitHub Modal -->
<PublishRepoModal
  isOpen={modalState.showPublishModal}
  repoPath={modalState.publishRepoPath || repo.currentRepoPath}
  repoName={modalState.publishRepoName || repo.repoSummary?.name || ''}
  currentBranch={modalState.publishCurrentBranch || repo.repoSummary?.current_branch || 'main'}
  activeAccount={remote.activeAccount}
  onSuccess={async () => {
    if (repo.currentRepoPath) await loadRemotesList(repo.currentRepoPath);
  }}
  onClose={() => (modalState.showPublishModal = false)}
/>

<!-- Create Branch Modal -->
{#if modalState.showCreateBranchModal}
  <CreateBranchModal
    open={modalState.showCreateBranchModal}
    branches={repo.branches}
    currentBranch={modalState.createBranchBaseRef || repo.repoSummary?.current_branch || 'main'}
    onConfirm={async (name, targetRef, checkout) => {
      await handleConfirmCreateBranch(name, targetRef, checkout);
    }}
    onClose={() => modalState.closeCreateBranch()}
  />
{/if}

<!-- Quick Hotfix Modal -->
<QuickHotfixModal
  isOpen={modalState.showHotfixModal}
  currentBranch={repo.repoSummary?.current_branch || ''}
  dirtyFilesCount={wt.workingTreeStatus?.total_dirty_count || 0}
  branches={repo.branches}
  onStartHotfix={async (name, base) => {
    await handleStartQuickHotfix(name, base);
  }}
  onClose={() => (modalState.showHotfixModal = false)}
/>

<!-- Nuke File from History Modal -->
<NukeHistoryModal
  isOpen={modalState.showNukeModal}
  filePath={modalState.nukeTargetFilePath}
  onConfirm={async (path) => {
    await handleConfirmNukeFile(path);
  }}
  onClose={() => modalState.closeNukeFile()}
/>

<!-- Multi-Remote Management Modal -->
<RemoteManagerModal
  isOpen={modalState.showRemoteManagerModal}
  repoPath={repo.currentRepoPath}
  onClose={() => (modalState.showRemoteManagerModal = false)}
  onRemotesChanged={async () => {
    if (repo.currentRepoPath) {
      await loadRepository(repo.currentRepoPath);
      await loadRemotesList(repo.currentRepoPath);
    }
  }}
/>

<!-- Interactive Rebase Modal -->
{#if modalState.showInteractiveRebaseModal}
  <InteractiveRebaseModal
    isOpen={modalState.showInteractiveRebaseModal}
    repoPath={repo.currentRepoPath}
    ontoCommit={modalState.interactiveRebaseOntoCommit}
    onClose={() => modalState.closeInteractiveRebase()}
    onSuccess={async (res) => {
      if (res.status === 'completed') {
        await loadRepository(repo.currentRepoPath);
      } else if (res.status === 'conflict') {
        safety.isRebasing = true;
        await safety.loadConflictFiles(repo.currentRepoPath);
        onChangeViewMode('conflict');
      }
    }}
  />
{/if}
