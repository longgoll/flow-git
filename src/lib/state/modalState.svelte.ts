import type {
  BranchInfo,
  CommitNode,
  ConflictSimulationResult,
  DiscoveredRepo,
  TagInfo,
} from '../types';

export class ModalState {
  // Manual Open Repo Dialog
  showOpenDialog = $state<boolean>(false);
  inputRepoPath = $state<string>('f:/Dev/product/git-tool');

  // Multi-Repo Picker (when opening a parent folder containing multiple Git repos)
  showMultiRepoModal = $state<boolean>(false);
  multiRepoParentPath = $state<string>('');
  discoveredRepos = $state<DiscoveredRepo[]>([]);

  // Drag & Drop Action Modal
  showDropActionModal = $state<boolean>(false);
  dropSourceCommit = $state<CommitNode | null>(null);
  dropTargetCommit = $state<CommitNode | null>(null);
  dropSimulation = $state<ConflictSimulationResult | null>(null);
  dropModalPosition = $state<{ x: number; y: number }>({ x: 0, y: 0 });

  // Worktree Manager
  showWorktreeModal = $state<boolean>(false);
  isWorktreeLoading = $state<boolean>(false);

  // Safe Delete Branch
  showDeleteBranchModal = $state<boolean>(false);
  deletingBranch = $state<BranchInfo | null>(null);
  isDeleteBranchLoading = $state<boolean>(false);

  // Create Branch
  showCreateBranchModal = $state<boolean>(false);
  createBranchBaseRef = $state<string>('');

  // Command Palette
  showCommandPalette = $state<boolean>(false);

  // AI Assistant Modal
  showAIModal = $state<boolean>(false);
  aiDiffContext = $state<string>('');
  aiAppliedCommitMessage = $state<string | null>(null);

  // Submodules, LFS, Sparse Checkout & Git Hooks
  showSubmoduleModal = $state<boolean>(false);
  showLfsModal = $state<boolean>(false);
  showSparseModal = $state<boolean>(false);
  showGitHooksModal = $state<boolean>(false);

  // User Guide / Playbook
  showGuideModal = $state<boolean>(false);

  // Create Tag Modal
  showCreateTagModal = $state<boolean>(false);
  tagTargetCommit = $state<CommitNode | null>(null);
  isCreateTagLoading = $state<boolean>(false);

  // Safe Delete Tag Modal
  showDeleteTagModal = $state<boolean>(false);
  deletingTag = $state<TagInfo | null>(null);
  isDeleteTagLoading = $state<boolean>(false);

  // GitHub Releases Viewer Modal
  showGitHubReleasesModal = $state<boolean>(false);
  gitHubReleaseTag = $state<string | null>(null);

  // Clean Merged Branches
  showCleanMergedModal = $state<boolean>(false);
  isCleanMergedLoading = $state<boolean>(false);
  mergedBranches = $state<string[]>([]);

  // Squash Modal
  showSquashModal = $state<boolean>(false);
  squashTargetCommits = $state<CommitNode[]>([]);
  isSquashLoading = $state<boolean>(false);

  // Quick Hotfix (Smart Stash & Switch)
  showHotfixModal = $state<boolean>(false);
  activeHotfixBranch = $state<string | null>(null);
  hotfixStashed = $state<boolean>(false);

  // Visual Stash Shelf Drawer
  showStashShelfDrawer = $state<boolean>(false);
  selectedStashIndex = $state<number>(0);

  // Nuke File from History
  showNukeModal = $state<boolean>(false);
  nukeTargetFilePath = $state<string>('');

  // Remote Manager Modal
  showRemoteManagerModal = $state<boolean>(false);

  // Interactive Rebase Modal
  showInteractiveRebaseModal = $state<boolean>(false);
  interactiveRebaseOntoCommit = $state<CommitNode | null>(null);

  // Identity Switcher Modal
  showIdentityModal = $state<boolean>(false);

  // Git Playbook Modal
  showPlaybookModal = $state<boolean>(false);

  // Create Pull Request Modal
  showCreatePRModal = $state<boolean>(false);
  createPRSourceBranch = $state<string>('');

  // Init Repo Dialog
  showInitRepoModal = $state<boolean>(false);
  initRepoPath = $state<string>('');

  // Publish to GitHub Modal
  showPublishModal = $state<boolean>(false);
  publishRepoPath = $state<string>('');
  publishRepoName = $state<string>('');
  publishCurrentBranch = $state<string>('');

  // Repository Pulse & Insights Modal
  showInsightsModal = $state<boolean>(false);

  // Patch Manager Modal (Export / Apply)
  showPatchModal = $state<boolean>(false);
  patchModalMode = $state<'export' | 'apply'>('export');
  patchModalCommitId = $state<string>('');

  // --- HELPER ACTIONS ---
  openInsights() {
    this.showInsightsModal = true;
  }
  closeInsights() {
    this.showInsightsModal = false;
  }

  openPatchModal(mode: 'export' | 'apply' = 'export', commitId: string = '') {
    this.patchModalMode = mode;
    this.patchModalCommitId = commitId;
    this.showPatchModal = true;
  }
  closePatchModal() {
    this.showPatchModal = false;
    this.patchModalCommitId = '';
  }

  openCreateBranch(baseRef = '') {
    this.createBranchBaseRef = baseRef;
    this.showCreateBranchModal = true;
  }
  closeCreateBranch() {
    this.showCreateBranchModal = false;
    this.createBranchBaseRef = '';
  }

  openDeleteBranch(branch: BranchInfo) {
    this.deletingBranch = branch;
    this.showDeleteBranchModal = true;
  }
  closeDeleteBranch() {
    this.showDeleteBranchModal = false;
    this.deletingBranch = null;
  }

  openCreateTag(commit?: CommitNode | null) {
    this.tagTargetCommit = commit || null;
    this.showCreateTagModal = true;
  }
  closeCreateTag() {
    this.showCreateTagModal = false;
    this.tagTargetCommit = null;
  }

  openDeleteTag(tag: TagInfo) {
    this.deletingTag = tag;
    this.showDeleteTagModal = true;
  }
  closeDeleteTag() {
    this.showDeleteTagModal = false;
    this.deletingTag = null;
  }

  openGitHubReleases(tag?: string) {
    this.gitHubReleaseTag = tag || null;
    this.showGitHubReleasesModal = true;
  }
  closeGitHubReleases() {
    this.showGitHubReleasesModal = false;
    this.gitHubReleaseTag = null;
  }

  openSquash(commits: CommitNode[]) {
    this.squashTargetCommits = commits;
    this.showSquashModal = true;
  }
  closeSquash() {
    this.showSquashModal = false;
    this.squashTargetCommits = [];
  }

  openInteractiveRebase(commit: CommitNode) {
    this.interactiveRebaseOntoCommit = commit;
    this.showInteractiveRebaseModal = true;
  }
  closeInteractiveRebase() {
    this.showInteractiveRebaseModal = false;
    this.interactiveRebaseOntoCommit = null;
  }

  openCreatePR(sourceBranch = '') {
    this.createPRSourceBranch = sourceBranch;
    this.showCreatePRModal = true;
  }
  closeCreatePR() {
    this.showCreatePRModal = false;
    this.createPRSourceBranch = '';
  }

  openNukeFile(filePath: string) {
    this.nukeTargetFilePath = filePath;
    this.showNukeModal = true;
  }
  closeNukeFile() {
    this.showNukeModal = false;
    this.nukeTargetFilePath = '';
  }

  openStashShelf(index: number = 0) {
    this.selectedStashIndex = index;
    this.showStashShelfDrawer = true;
  }
  closeStashShelf() {
    this.showStashShelfDrawer = false;
  }

  openDropAction(
    source: CommitNode,
    target: CommitNode,
    simulation: ConflictSimulationResult | null,
    position: { x: number; y: number }
  ) {
    this.dropSourceCommit = source;
    this.dropTargetCommit = target;
    this.dropSimulation = simulation;
    this.dropModalPosition = position;
    this.showDropActionModal = true;
  }
  openGitHooks() {
    this.showGitHooksModal = true;
  }
  closeGitHooks() {
    this.showGitHooksModal = false;
  }

  openMultiRepoPicker(parentPath: string, repos: DiscoveredRepo[]) {
    this.multiRepoParentPath = parentPath;
    this.discoveredRepos = repos;
    this.showMultiRepoModal = true;
  }
  closeMultiRepoPicker() {
    this.showMultiRepoModal = false;
    this.multiRepoParentPath = '';
    this.discoveredRepos = [];
  }

  closeDropAction() {
    this.showDropActionModal = false;
    this.dropSourceCommit = null;
    this.dropTargetCommit = null;
    this.dropSimulation = null;
  }
}

export const modalState = new ModalState();
