<script lang="ts">
  import TrashInspector from '../TrashInspector.svelte';
  import BisectWizard from '../BisectWizard.svelte';
  import TimeMachineDrawer from '../TimeMachineDrawer.svelte';
  import StashShelfDrawer from '../StashShelfDrawer.svelte';
  import LostAndFoundModal from '../LostAndFoundModal.svelte';
  import GitPlaybookModal from '../GitPlaybookModal.svelte';
  import DivergedSyncModal from '../DivergedSyncModal.svelte';
  import { resetToCommit } from '../../api';
  import { toast } from '../../state/toastState.svelte';
  import { localeState } from '../../state/localeState.svelte';
  import type { ModalState } from '../../state/modalState.svelte';
  import type { RepoState } from '../../state/repoState.svelte';
  import type { GitSafetyState } from '../../state/gitSafetyState.svelte';
  import type { RemoteState } from '../../state/remoteState.svelte';
  import type { ViewMode } from '../../types';

  interface Props {
    modalState: ModalState;
    repo: RepoState;
    safety: GitSafetyState;
    remote: RemoteState;
    loadRepository: (path: string) => Promise<void>;
    refreshWorkingTreeAndDiff: () => Promise<void>;
    onChangeViewMode: (mode: ViewMode) => void;
    handleUndo: () => Promise<void>;
    handleRedo: () => Promise<void>;
  }

  let {
    modalState,
    repo,
    safety,
    remote,
    loadRepository,
    refreshWorkingTreeAndDiff,
    onChangeViewMode,
    handleUndo,
    handleRedo,
  }: Props = $props();
</script>

<!-- Safe Discard 48h Trash Inspector Modal -->
<TrashInspector
  isOpen={safety.showTrashModal}
  snapshots={safety.trashSnapshots}
  isLoading={safety.isTrashLoading}
  onClose={() => (safety.showTrashModal = false)}
  onRestore={(id) => safety.restoreTrash(repo.currentRepoPath, id, refreshWorkingTreeAndDiff)}
  onRestoreAll={() => safety.restoreAllTrash(repo.currentRepoPath, refreshWorkingTreeAndDiff)}
  onDelete={(id) => safety.deleteTrash(repo.currentRepoPath, id)}
/>

<!-- Visual Git Bisect Bug Hunter Modal -->
<BisectWizard
  isOpen={safety.showBisectModal}
  status={safety.bisectStatus}
  commits={repo.rawCommits}
  isLoading={safety.isBisectLoading}
  onStartBisect={async (bad, good) => {
    await safety.startBisect(repo.currentRepoPath, bad, good, () =>
      loadRepository(repo.currentRepoPath)
    );
  }}
  onBisectStep={async (isGood) => {
    await safety.bisectStep(repo.currentRepoPath, isGood, () =>
      loadRepository(repo.currentRepoPath)
    );
  }}
  onRunAutoBisect={async (script) => {
    await safety.runAutoBisect(repo.currentRepoPath, script, () =>
      loadRepository(repo.currentRepoPath)
    );
  }}
  onAbortBisect={() =>
    safety.abortBisect(repo.currentRepoPath, () =>
      loadRepository(repo.currentRepoPath)
    )
  }
  onClose={() => (safety.showBisectModal = false)}
/>

<!-- Safe-Flight Time Machine Drawer -->
<TimeMachineDrawer
  isOpen={safety.showTimeMachineDrawer}
  actions={safety.actionRecords}
  isLoading={safety.isActionLoading}
  onUndo={handleUndo}
  onRedo={handleRedo}
  onTimeTravel={(id) =>
    safety.timeTravel(repo.currentRepoPath, id, () =>
      loadRepository(repo.currentRepoPath)
    )
  }
  onOpenLostAndFound={() => safety.openLostAndFound(repo.currentRepoPath)}
  onClose={() => (safety.showTimeMachineDrawer = false)}
/>

<!-- Visual Stash Shelf Drawer with Monaco Diff Preview -->
<StashShelfDrawer
  isOpen={modalState.showStashShelfDrawer}
  repoPath={repo.currentRepoPath}
  stashes={repo.stashes}
  initialIndex={modalState.selectedStashIndex}
  onClose={() => (modalState.showStashShelfDrawer = false)}
  onRefresh={async () => {
    await loadRepository(repo.currentRepoPath);
    await refreshWorkingTreeAndDiff();
  }}
/>

<!-- Visual Reflog & Lost and Found Modal -->
<LostAndFoundModal
  isOpen={safety.showLostAndFoundModal}
  repoPath={repo.currentRepoPath}
  reflogEntries={safety.reflogEntries}
  isLoading={safety.isReflogLoading}
  onRescueCommit={async (commitId, branchName) => {
    await safety.rescueCommitToBranch(
      repo.currentRepoPath,
      commitId,
      branchName,
      () => loadRepository(repo.currentRepoPath)
    );
  }}
  onResetToCommit={async (commitId) => {
    try {
      await resetToCommit(repo.currentRepoPath, commitId, 'mixed');
      toast.info(
        localeState.t('safety.lostAndFound.resetSuccess', { sha: commitId.slice(0, 7) })
      );
      await loadRepository(repo.currentRepoPath);
      await refreshWorkingTreeAndDiff();
      await safety.refreshReflog(repo.currentRepoPath);
    } catch (err: any) {
      toast.error('Reset failed', err?.message || String(err));
    }
  }}
  onClose={() => (safety.showLostAndFoundModal = false)}
/>

<!-- Git Emergency Playbook Recipes Modal -->
<GitPlaybookModal
  isOpen={modalState.showPlaybookModal}
  repoPath={repo.currentRepoPath}
  currentBranch={repo.repoSummary?.current_branch || ''}
  onClose={() => (modalState.showPlaybookModal = false)}
  onOpenTrash={() => safety.openTrash(repo.currentRepoPath)}
  onOpenTimeMachine={() => safety.openTimeMachine(repo.currentRepoPath)}
  onOpenLostAndFound={() => safety.openLostAndFound(repo.currentRepoPath)}
  onRepoRefreshed={async () => {
    if (repo.currentRepoPath) {
      await loadRepository(repo.currentRepoPath);
    }
  }}
/>

<!-- Smart Sync Diverged Modal with Dry-Run Preview -->
{#if remote.divergedSyncInfo}
  <DivergedSyncModal
    info={remote.divergedSyncInfo}
    onClose={() => remote.clearDivergedSync()}
    onSuccess={async () => {
      if (repo.currentRepoPath) {
        await loadRepository(repo.currentRepoPath);
        await refreshWorkingTreeAndDiff();
      }
    }}
    onConflict={async () => {
      if (repo.currentRepoPath) {
        await loadRepository(repo.currentRepoPath);
        await safety.loadConflictFiles(repo.currentRepoPath);
        onChangeViewMode('conflict');
      }
    }}
  />
{/if}
