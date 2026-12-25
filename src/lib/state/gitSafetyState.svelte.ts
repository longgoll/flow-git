import type {
  ActionRecord,
  BisectStatus,
  ConflictFileDetail,
  ReflogEntry,
  SecretFinding,
  TrashSnapshotItem,
} from '../types';
import {
  abortBisect,
  abortMergeOrRebase,
  bisectStep,
  checkIsRebasing,
  deleteTrashSnapshot,
  getBisectStatus,
  getConflictDetails,
  getConflictedFiles,
  getReflogEntries,
  listActions,
  listTrashSnapshots,
  redoAction,
  resolveConflictFile,
  restoreLostCommit,
  restoreTrashSnapshot,
  runAutoBisect,
  scanStagedSecrets,
  startBisect,
  timeTravelTo,
  undoAction,
} from '../api';

export class GitSafetyState {
  // Safe Discard 48h Trash Inspector state
  showTrashModal = $state<boolean>(false);
  trashSnapshots = $state<TrashSnapshotItem[]>([]);
  isTrashLoading = $state<boolean>(false);

  // Phase 4: Safe-Flight Time Machine state
  showTimeMachineDrawer = $state<boolean>(false);
  actionRecords = $state<ActionRecord[]>([]);
  isActionLoading = $state<boolean>(false);

  // Phase 4: Visual Git Bisect state
  showBisectModal = $state<boolean>(false);
  bisectStatus = $state<BisectStatus | null>(null);
  isBisectLoading = $state<boolean>(false);

  // Phase 4: 3-Way Merge Conflict Resolver state
  conflictedFiles = $state<string[]>([]);
  selectedConflictFile = $state<string | null>(null);
  conflictFileDetail = $state<ConflictFileDetail | null>(null);
  isConflictLoading = $state<boolean>(false);
  isRebasing = $state<boolean>(false);

  // Secret Shield State
  detectedSecrets = $state<SecretFinding[]>([]);
  isScanningSecrets = $state<boolean>(false);
  showSecretShieldModal = $state<boolean>(false);

  // Lost & Found (Visual Reflog) State
  showLostAndFoundModal = $state<boolean>(false);
  reflogEntries = $state<ReflogEntry[]>([]);
  isReflogLoading = $state<boolean>(false);

  reset() {
    this.showTrashModal = false;
    this.trashSnapshots = [];
    this.isTrashLoading = false;
    this.showTimeMachineDrawer = false;
    this.actionRecords = [];
    this.isActionLoading = false;
    this.showBisectModal = false;
    this.bisectStatus = null;
    this.isBisectLoading = false;
    this.conflictedFiles = [];
    this.selectedConflictFile = null;
    this.conflictFileDetail = null;
    this.isConflictLoading = false;
    this.isRebasing = false;
    this.detectedSecrets = [];
    this.isScanningSecrets = false;
    this.showSecretShieldModal = false;
    this.showLostAndFoundModal = false;
    this.reflogEntries = [];
    this.isReflogLoading = false;
  }

  // -------------------------------------------------------------
  // Safe Discard 48h Trash
  // -------------------------------------------------------------
  async openTrash(repoPath: string) {
    if (!repoPath) return;
    this.isTrashLoading = true;
    this.showTrashModal = true;
    try {
      this.trashSnapshots = await listTrashSnapshots(repoPath);
    } catch (e) {
      console.error('Failed to load trash snapshots:', e);
    } finally {
      this.isTrashLoading = false;
    }
  }

  async refreshTrashSnapshots(repoPath: string) {
    if (!repoPath) return;
    try {
      this.trashSnapshots = await listTrashSnapshots(repoPath);
    } catch (e) {
      console.error('Failed to refresh trash snapshots:', e);
    }
  }

  async restoreTrash(repoPath: string, snapshotId: number, onRefresh: () => Promise<void>) {
    if (!repoPath) return;
    await restoreTrashSnapshot(repoPath, snapshotId);
    this.trashSnapshots = await listTrashSnapshots(repoPath);
    await onRefresh();
  }

  async restoreAllTrash(repoPath: string, onRefresh: () => Promise<void>) {
    if (!repoPath || this.trashSnapshots.length === 0) return;
    for (const snap of this.trashSnapshots) {
      await restoreTrashSnapshot(repoPath, snap.id);
    }
    this.trashSnapshots = await listTrashSnapshots(repoPath);
    await onRefresh();
  }

  async deleteTrash(repoPath: string, snapshotId: number) {
    await deleteTrashSnapshot(snapshotId);
    if (repoPath) {
      this.trashSnapshots = await listTrashSnapshots(repoPath);
    }
  }

  // -------------------------------------------------------------
  // Safe-Flight Time Machine
  // -------------------------------------------------------------
  async openTimeMachine(repoPath: string) {
    if (!repoPath) return;
    this.showTimeMachineDrawer = true;
    this.isActionLoading = true;
    try {
      this.actionRecords = await listActions(repoPath);
    } catch (e) {
      console.error('Failed to list actions:', e);
    } finally {
      this.isActionLoading = false;
    }
  }

  async undo(repoPath: string, onRefresh: () => Promise<void>): Promise<ActionRecord | null> {
    if (!repoPath) return null;
    const record = await undoAction(repoPath);
    await onRefresh();
    this.actionRecords = await listActions(repoPath);
    return record;
  }

  async redo(repoPath: string, onRefresh: () => Promise<void>): Promise<ActionRecord | null> {
    if (!repoPath) return null;
    const record = await redoAction(repoPath);
    await onRefresh();
    this.actionRecords = await listActions(repoPath);
    return record;
  }

  async timeTravel(repoPath: string, actionId: number, onRefresh: () => Promise<void>) {
    if (!repoPath) return;
    await timeTravelTo(repoPath, actionId);
    await onRefresh();
    this.actionRecords = await listActions(repoPath);
  }

  // -------------------------------------------------------------
  // Visual Git Bisect
  // -------------------------------------------------------------
  async openBisect(repoPath: string) {
    if (!repoPath) return;
    this.showBisectModal = true;
    this.isBisectLoading = true;
    try {
      this.bisectStatus = await getBisectStatus(repoPath);
    } catch (e) {
      console.error('Failed to get bisect status:', e);
    } finally {
      this.isBisectLoading = false;
    }
  }

  async startBisect(repoPath: string, badSha: string, goodSha: string, onRefresh: () => Promise<void>) {
    if (!repoPath) return;
    this.isBisectLoading = true;
    try {
      this.bisectStatus = await startBisect(repoPath, badSha, goodSha);
      await onRefresh();
      return this.bisectStatus;
    } finally {
      this.isBisectLoading = false;
    }
  }

  async bisectStep(repoPath: string, isGood: boolean, onRefresh: () => Promise<void>) {
    if (!repoPath) return;
    this.isBisectLoading = true;
    try {
      this.bisectStatus = await bisectStep(repoPath, isGood);
      await onRefresh();
      return this.bisectStatus;
    } finally {
      this.isBisectLoading = false;
    }
  }

  async abortBisect(repoPath: string, onRefresh: () => Promise<void>) {
    if (!repoPath) return;
    await abortBisect(repoPath);
    this.bisectStatus = null;
    this.showBisectModal = false;
    await onRefresh();
  }

  async runAutoBisect(repoPath: string, script: string, onRefresh: () => Promise<void>) {
    if (!repoPath) return;
    this.isBisectLoading = true;
    try {
      const res = await runAutoBisect(repoPath, script);
      this.bisectStatus = res.status;
      await onRefresh();
      return res;
    } finally {
      this.isBisectLoading = false;
    }
  }

  // -------------------------------------------------------------
  // 3-Way Merge Conflict Resolver
  // -------------------------------------------------------------
  async loadConflictFiles(repoPath: string) {
    if (!repoPath) return;
    try {
      const files = await getConflictedFiles(repoPath);
      this.conflictedFiles = Array.isArray(files) ? files : [];
      if (this.conflictedFiles.length > 0 && !this.selectedConflictFile) {
        await this.selectConflictFile(repoPath, this.conflictedFiles[0]);
      }
    } catch (e) {
      console.error('Failed to get conflicted files:', e);
    }
  }

  async selectConflictFile(repoPath: string, filePath: string) {
    if (!repoPath) return;
    this.selectedConflictFile = filePath;
    this.isConflictLoading = true;
    try {
      this.conflictFileDetail = await getConflictDetails(repoPath, filePath);
    } catch (e) {
      console.error('Failed to load conflict details:', e);
    } finally {
      this.isConflictLoading = false;
    }
  }

  async resolveConflict(
    repoPath: string,
    resolvedContent: string,
    onRefreshWorkingTree: () => Promise<void>
  ) {
    if (!repoPath || !this.selectedConflictFile) return;
    this.isConflictLoading = true;
    const currentFile = this.selectedConflictFile;
    try {
      await resolveConflictFile(repoPath, currentFile, resolvedContent);
      this.conflictedFiles = await getConflictedFiles(repoPath);
      // Auto-advance to next conflicted file if current is resolved
      if (this.conflictedFiles.includes(currentFile)) {
        await this.selectConflictFile(repoPath, currentFile);
      } else if (this.conflictedFiles.length > 0) {
        await this.selectConflictFile(repoPath, this.conflictedFiles[0]);
      } else {
        this.selectedConflictFile = null;
        this.conflictFileDetail = null;
      }
      await onRefreshWorkingTree();
    } finally {
      this.isConflictLoading = false;
    }
  }

  async abortMerge(repoPath: string, onRefresh: () => Promise<void>) {
    if (!repoPath) return;
    await abortMergeOrRebase(repoPath);
    this.isRebasing = false;
    await onRefresh();
  }

  async checkRebaseStatus(repoPath: string): Promise<boolean> {
    if (!repoPath) return false;
    try {
      this.isRebasing = await checkIsRebasing(repoPath);
      return this.isRebasing;
    } catch {
      this.isRebasing = false;
      return false;
    }
  }

  // -------------------------------------------------------------
  // Secret Shield
  // -------------------------------------------------------------
  async scanSecrets(repoPath: string): Promise<SecretFinding[]> {
    if (!repoPath) return [];
    this.isScanningSecrets = true;
    try {
      this.detectedSecrets = await scanStagedSecrets(repoPath);
      return this.detectedSecrets;
    } catch (e) {
      console.error('Failed to scan staged secrets:', e);
      return [];
    } finally {
      this.isScanningSecrets = false;
    }
  }

  // -------------------------------------------------------------
  // Lost & Found (Git Reflog Explorer)
  // -------------------------------------------------------------
  async openLostAndFound(repoPath: string) {
    if (!repoPath) return;
    this.showLostAndFoundModal = true;
    this.isReflogLoading = true;
    try {
      this.reflogEntries = await getReflogEntries(repoPath, 150);
    } catch (e) {
      console.error('Failed to load reflog entries:', e);
    } finally {
      this.isReflogLoading = false;
    }
  }

  async refreshReflog(repoPath: string) {
    if (!repoPath) return;
    try {
      this.reflogEntries = await getReflogEntries(repoPath, 150);
    } catch (e) {
      console.error('Failed to refresh reflog entries:', e);
    }
  }

  async rescueCommitToBranch(
    repoPath: string,
    commitId: string,
    branchName: string,
    onRefresh: () => Promise<void>
  ): Promise<string> {
    if (!repoPath || !commitId || !branchName) return '';
    const ref = await restoreLostCommit(repoPath, commitId, branchName);
    await onRefresh();
    await this.refreshReflog(repoPath);
    return ref;
  }
}

