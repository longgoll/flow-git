import type { GuideItemText } from '../vi/guideData';

export const enGuideContent: Record<string, GuideItemText> = {
  'rebase-behind-main': {
    title: 'Teammate merged first, my branch is behind main',
    subtitle: 'Safe branch update workflow with Rebase & 3-Way Resolver',
    badge: 'Most Common in Teams',
    problem:
      'You and a teammate branched off main. They merged first, leaving your branch behind and missing the latest commits. Pushing or merging directly can create messy history or conflicts.',
    solution:
      'Rebase your commits on top of the latest main. FlowGit runs an in-memory Dry-Run simulation to warn about conflicts upfront and provides a visual 3-Way Resolver.',
    steps: [
      {
        title: 'Step 1: Check divergence',
        desc: 'In Focus View or the Sidebar, check the Ahead/Behind counters. For example, "3 Ahead, 5 Behind" means you are missing 5 commits from main.',
      },
      {
        title: 'Step 2: Trigger Rebase (3 ways)',
        desc: '• Option 1: Drag your branch tip onto the latest main commit on the Graph ➔ Click "Rebase onto Target".\n• Option 2: Right-click main in the Sidebar ➔ Choose "Rebase HEAD onto main".\n• Option 3: In Focus View ➔ Click "1-Click Rebase on Base".',
        tip: 'FlowGit simulates in-memory first. If clean, it finishes immediately!',
      },
      {
        title: 'Step 3: Resolve conflicts (if any) with 3-Way Resolver',
        desc: 'If conflicts occur, FlowGit opens the 4-pane view: Base, Ours (your code), Theirs (teammate code), and Result.\nClick "Accept Ours" or "Accept Theirs" ➔ Click "Mark Resolved & Stage".',
      },
      {
        title: 'Step 4: Finish with Continue Rebase',
        desc: 'Once all conflicted files are resolved, click the purple "Continue Rebase" button to move to the next commit or finish.',
        tip: 'If things get messy, click "Abort Merge / Rebase" or press Ctrl + Z to return to your exact starting state 100% safely!',
      },
    ],
    proTips: [
      'Every Rebase is automatically recorded in the SQLite Action Log for Ctrl + Z undo.',
      'Before rebasing, make sure you have committed or stashed any uncommitted changes in your Working Tree.',
    ],
  },
  'undo-merge-rebase-force': {
    title: 'Accidentally merged a messy branch—undo, Rebase linearly & Force Push',
    subtitle: '100% mouse-driven 3-step workflow: Reset Hard, Drag-Drop Rebase, Force Push',
    badge: 'Teamwork Classic',
    problem:
      'You accidentally merged a feature branch into main (in terminal or app), tangling the commit graph. You want to undo the merge, straighten history with Rebase, and sync to remote.',
    solution:
      'Perform 3 visual actions: Right-click the commit before merge and Reset Hard ➔ Drag-drop branch to Rebase onto main ➔ Click the orange Force Push (--force-with-lease) button in Sidebar.',
    steps: [
      {
        title: 'Step 1: Undo the Merge commit (Reset Hard)',
        desc: 'Right-click the main commit right before the merge on the Canvas graph ➔ Select "Reset current branch to here" ➔ Choose "Hard". The merge commit disappears immediately.',
        tip: 'No fear of losing code: FlowGit saves a snapshot to the 48h SQLite Trash.',
      },
      {
        title: 'Step 2: Rebase to linearize history',
        desc: 'Checkout your feature branch ➔ Drag it onto the tip of main on the Canvas ➔ Choose "Rebase onto main". Commits are now neatly stacked in a straight line.',
      },
      {
        title: 'Step 3: Safe Force Push via UI (no terminal)',
        desc: 'In the left Sidebar (Local Branches), hover the rebased branch ➔ Open the 3-dot menu (or right-click) ➔ Click the orange "Force Push (--force-with-lease)" button.',
        tip: '--force-with-lease protects you automatically: if someone pushed new commits to remote, FlowGit blocks the push so no work is overwritten.',
      },
    ],
    proTips: [
      'If your branch has many tiny WIP commits, press S to Squash or use Interactive Rebase before merging into main.',
    ],
  },
  'wrong-branch-main-commit': {
    title: 'Committed to main by mistake instead of a feature branch',
    subtitle: 'Move commits to a new branch and restore main cleanly in 2 clicks',
    badge: 'Most Frequent',
    problem:
      'You started coding a new feature without creating a branch and accidentally made 2–3 local commits directly on main (not pushed yet).',
    solution:
      'Create a new branch at the current tip commit, then Reset Hard main back to the commit before your accidental commits.',
    steps: [
      {
        title: 'Step 1: Save commits on a new branch',
        desc: 'Right-click the current tip commit on the Canvas ➔ Select "Create Branch Here" ➔ Name it feature/my-task. All your feature commits are now safely on the new branch.',
      },
      {
        title: 'Step 2: Reset main back to clean state',
        desc: 'Right-click the older main commit (before your commits) ➔ Select "Reset Current Branch (main) to Here" ➔ Choose Hard mode.',
        tip: 'main is immediately clean again while feature/my-task preserves all your changes.',
      },
    ],
  },
  'cherry-pick-drag-drop': {
    title: 'Grab a single bugfix commit from a teammate’s branch (Cherry-pick)',
    subtitle: 'Drag & drop a commit node directly on the Living Graph in 1 second',
    badge: '1-Second Drag & Drop',
    problem:
      'A teammate has a great bugfix commit on their branch, and you want just that single commit on your branch without merging their entire branch.',
    solution:
      'Living Commit Graph supports Drag & Drop on commit nodes: drag your teammate’s commit onto your current branch and choose Cherry-pick.',
    steps: [
      {
        title: 'Step 1: Locate the commit on Canvas',
        desc: 'Make sure you are checked out on your branch. Find your teammate’s target commit on the Living Commit Graph.',
      },
      {
        title: 'Step 2: Drag and Drop',
        desc: 'Click and hold that commit node, drag it onto the tip commit of your current branch, and release.',
      },
      {
        title: 'Step 3: Choose Cherry-pick commit',
        desc: 'From the action popover, click "Cherry-pick commit". Its changes and metadata are applied to your branch immediately.',
      },
    ],
  },
  'amend-forgotten-files': {
    title: 'Typo in commit message or forgot to stage a file (Amend Commit)',
    subtitle: 'Update the latest commit directly without creating extra noise commits',
    badge: 'Clean History',
    problem:
      'Right after committing, you notice a typo in the commit message or realize you forgot to stage an important modified file.',
    solution:
      'Use Amend Commit mode to fold the forgotten file in or edit the commit message without adding an extra commit to history.',
    steps: [
      {
        title: 'Step 1: Stage the forgotten file',
        desc: 'In Unstaged Changes in the Working Tree, click + next to the forgotten file to stage it.',
      },
      {
        title: 'Step 2: Enable Amend Commit',
        desc: 'In the Commit Box on the right, check "Amend Commit". The previous message loads automatically for editing.',
      },
      {
        title: 'Step 3: Click Commit (Amend)',
        desc: 'Click "Commit (Amend)". The new changes are merged into the latest commit.',
      },
    ],
  },
  'abort-conflict-safely': {
    title: 'Conflict resolution got tangled—abort and start over cleanly',
    subtitle: 'Return to a clean state with a single Abort button',
    badge: 'No-Fear Insurance',
    problem:
      'During a Merge or Rebase, multiple files conflicted. After editing, things got tangled and you want to cancel the operation and start fresh.',
    solution:
      'RepoAlertBanner and ConflictResolver always provide a red Abort button to cleanly cancel any in-progress merge or rebase.',
    steps: [
      {
        title: 'Step 1: Click Abort',
        desc: 'Look at the top RepoAlertBanner or the header of ConflictResolver ➔ Click the red "Abort Merge" or "Abort Rebase" button.',
      },
      {
        title: 'Step 2: Verify clean state',
        desc: 'Your repository immediately returns to its clean pre-operation state with no broken or leftover conflict markers.',
      },
    ],
  },
  'diverged-smart-sync': {
    title: 'Both local and remote have new commits (Diverged Sync)',
    subtitle: 'Sync diverged branches smoothly with 1-Click Smart Sync',
    badge: 'Smart Sync',
    problem:
      'Your branch has diverged (e.g. 1 Ahead, 1 Behind): you made local commits while a teammate also pushed new commits to remote.',
    solution:
      'The 1-Click Smart Sync button on the Toolbar analyzes divergence, runs an in-memory conflict check, and syncs safely.',
    steps: [
      {
        title: 'Step 1: Click Sync on Toolbar',
        desc: 'Click the "Sync" (CloudDownload) button on the main Toolbar.',
      },
      {
        title: 'Step 2: FlowGit handles it automatically',
        desc: 'If there are no conflicts, FlowGit fetches and fast-forwards smoothly. If conflicts exist, it warns you upfront with the exact files to resolve.',
      },
    ],
  },
  'purge-heavy-files-nuke': {
    title: 'Accidentally committed a >100MB file and GitHub rejected Push (Nuke History)',
    subtitle: 'Strip and permanently purge large files from the entire commit history',
    badge: 'GitHub Rescue',
    problem:
      'You committed a >100MB archive or database dump. Even after deleting it in a later commit, GitHub rejects the push because the blob still exists in older commits.',
    solution:
      'Nuke History / Large Files Manager scans your repository and permanently removes oversized files from all commits in history.',
    steps: [
      {
        title: 'Step 1: Open Large Files Manager / Nuke History',
        desc: 'Open the Tools menu on the Toolbar ➔ Select "Nuke History / Large Files". FlowGit scans and lists oversized files.',
      },
      {
        title: 'Step 2: Click Purge File',
        desc: 'Select the heavy file and click "Purge File from History". FlowGit rewrites history without that blob.',
      },
      {
        title: 'Step 3: Force Push to GitHub',
        desc: 'Click Force Push in the Sidebar to update the remote repository cleanly.',
      },
    ],
  },
  'undo-time-machine': {
    title: 'Rescue after a bad Git action (Undo Ctrl + Z)',
    subtitle: 'Instantly undo dangerous operations like Reset Hard, wrong Rebase, or deleted branches',
    badge: 'No-Fear Insurance',
    problem:
      'In the terminal, running git reset --hard on the wrong commit or deleting the wrong branch means digging through git reflog in a panic.',
    solution:
      'Safe-Flight Time Machine logs every action with before/after OID pointers. Press Ctrl + Z to restore the branch pointer immediately.',
    steps: [
      {
        title: 'Option 1: Press Ctrl + Z (or Cmd + Z on macOS)',
        desc: 'Press Ctrl + Z anytime to undo the last Git action (Commit, Reset, Rebase, Cherry-pick, etc.).',
      },
      {
        title: 'Option 2: Open the Time Machine Drawer',
        desc: 'Click the rewind clock icon on the Status Bar or Toolbar to inspect your full action history.\nClick "Time Travel" on any past snapshot to move HEAD back safely.',
      },
    ],
    proTips: [
      'Press Ctrl + Shift + Z to Redo an undone action.',
      'Actions are color-badged: Green (safe), Yellow (history rewrite), Red (destructive).',
    ],
  },
  'safe-discard-trash': {
    title: 'Recover uncommitted files discarded by mistake (Safe Discard 48h)',
    subtitle: 'Smart trash that retains discarded file contents for 48 hours',
    badge: 'Zero Code Loss',
    problem:
      'Standard Git "Discard changes" permanently deletes uncommitted work and cannot be recovered via reflog.',
    solution:
      'Safe Discard Engine: Before discarding any file, FlowGit saves a snapshot of its contents into a local SQLite database for 48 hours.',
    steps: [
      {
        title: 'Step 1: Open Trash Inspector',
        desc: 'Click the "Trash (48h)" badge on the bottom Status Bar (or in the Working Tree toolbar).',
      },
      {
        title: 'Step 2: Find the discarded file',
        desc: 'Browse timestamped snapshots (e.g. "src/App.svelte - 10m ago"). Click a file to preview the discarded diff.',
      },
      {
        title: 'Step 3: Restore',
        desc: 'Click the green "Restore" button to write the file back into your working directory intact.',
      },
    ],
    proTips: [
      'Snapshots older than 48 hours are automatically pruned to save disk space.',
      'You can click "Delete permanently" anytime to immediately purge sensitive data.',
    ],
  },
  'worktrees-parallel': {
    title: 'Work on multiple tasks / hotfixes in parallel without switching branches (Git Worktrees)',
    subtitle: 'Check out branches into separate folders to code side-by-side',
    badge: '2x Productivity',
    problem:
      'You are mid-way through a big feature when an urgent hotfix on main comes in. Switching branches forces stashing and slow rebuilds.',
    solution:
      'Git Worktree lets you check out multiple branches into separate directories sharing the same Git object database without duplicating repository data.',
    steps: [
      {
        title: 'Option 1: Fast "Quick Hotfix" button (Recommended)',
        desc: 'Click the flame "Quick Hotfix" button on the Toolbar ➔ FlowGit creates an isolated worktree pointing to main. Open a second editor window to fix and commit.',
        tip: 'Your main working directory stays 100% untouched—no stashing or file conflicts.',
      },
      {
        title: 'Option 2: Open Worktree Manager',
        desc: 'Click "Worktrees" in the Sidebar or Toolbar to create, inspect, or open worktree folders.',
      },
      {
        title: 'Step 3: Clean up when done',
        desc: 'After merging the hotfix, remove the temporary worktree. All commits remain safely stored in the main repo.',
      },
    ],
    proTips: [
      'FlowGit supports 1-click stash restoration after finishing a quick hotfix.',
    ],
  },
  'stacked-commits': {
    title: 'Reorder, split, and clean up commits before pushing (Stacked Commits)',
    subtitle: 'Drag and drop commits like a Kanban board (Graphite / Sapling style)',
    badge: 'Clean Git Standard',
    problem:
      'You have 4–5 local unpushed commits where a bugfix sits between feature commits, and you want to reorder or combine them before opening a PR.',
    solution:
      'Stacked Commits Flow lets you drag commit cards up and down visually, then click "Apply Reorder" to rewrite the stack cleanly.',
    steps: [
      {
        title: 'Step 1: Switch to Stacked Flow',
        desc: 'Click the "Stacked" view button on the Toolbar.',
      },
      {
        title: 'Step 2: Drag and drop commit cards',
        desc: 'Drag commits up or down to arrange their order.',
      },
      {
        title: 'Step 3: Click Apply Reorder',
        desc: 'FlowGit automatically rebases and applies the commits in your new order.',
      },
    ],
    proTips: [
      'Stacked reordering only operates on LOCAL (unpushed) commits to keep shared history safe.',
    ],
  },
  'visual-bisect': {
    title: 'Track down the first commit that introduced a bug (Visual Bisect Wizard)',
    subtitle: 'Binary search for the culprit commit in just 3–4 clicks',
    badge: 'Rapid Bug Hunt',
    problem:
      'A bug appeared in production, and you do not know which of the last 50 commits broke the feature.',
    solution:
      'Visual Bisect Wizard picks the midpoint commit for you to test. Just click "Pass" or "Fail" to narrow down the exact culprit commit.',
    steps: [
      {
        title: 'Step 1: Open Bisect Wizard',
        desc: 'Click the bug "Bisect" icon on the Toolbar.',
      },
      {
        title: 'Step 2: Mark Good and Bad bounds',
        desc: 'Mark the current commit as "Bad 🐞" and select an older known-working commit as "Good ✅".',
      },
      {
        title: 'Step 3: Test and click Pass / Fail',
        desc: 'FlowGit checks out each candidate commit: test your app and click "Pass" or "Fail".',
      },
      {
        title: 'Step 4: View culprit report',
        desc: 'Within a few steps, FlowGit identifies the exact commit and author that introduced the regression.',
      },
    ],
  },
  'living-graph': {
    title: 'Living Commit Graph & OffscreenCanvas',
    subtitle: 'Butter-smooth 60 FPS Bezier curve graph handling >50,000 commits',
    problem: 'Traditional Electron Git graphs lag and stutter on large repositories.',
    solution: 'FlowGit uses a dedicated Web Worker and HTML5 OffscreenCanvas to render Bezier splines off the main thread.',
    steps: [
      {
        title: 'Interactive Drag & Drop',
        desc: 'Drag any commit node onto another commit to open the action menu (Cherry-pick, Merge, Rebase).',
      },
      {
        title: 'Lane Allocation',
        desc: 'Branches are assigned distinct color lanes with smooth rounded branch/merge curves.',
      },
    ],
  },
  'revert-pushed-commit': {
    title: 'Pushed a broken commit to a shared remote (Revert Commit)',
    subtitle: 'Safely undo pushed commits without rewriting team history',
    badge: 'Teamwork Standard',
    problem:
      'You pushed a commit to main/develop and discovered a critical bug. Using Reset Hard or Rebase would rewrite shared history and break teammates’ repos.',
    solution:
      'Git’s golden rule is Revert: create a new commit that cleanly inverses the broken commit while preserving transparent shared history.',
    steps: [
      {
        title: 'Step 1: Right-click the broken commit on the graph',
        desc: 'Find the commit on the Living Commit Graph ➔ Right-click to open the context menu.',
      },
      {
        title: 'Step 2: Choose "Revert commit (git revert)"',
        desc: 'FlowGit computes the inverse diff and creates a new "Revert: [original message]" commit at the branch tip.',
        tip: 'You can push this revert commit normally without dangerous --force flags!',
      },
    ],
    proTips: [
      'Every Revert can also be undone locally with Ctrl + Z if you change your mind.',
    ],
  },
  'squash-multiple-commits': {
    title: 'Combine multiple small commits into one before opening a PR (Squash Commits)',
    subtitle: 'Clean up commit history with the S shortcut or action button',
    badge: 'Clean History',
    problem:
      'While developing a feature, you made 5–6 WIP commits ("wip", "fix typo", "test") and need a single clean commit before merging.',
    solution:
      'Multi-select commits using Shift+Click or Ctrl+Click ➔ Press S ➔ Edit the combined commit message in one dialog.',
    steps: [
      {
        title: 'Step 1: Select commits to squash',
        desc: 'Hold Shift or Ctrl and click consecutive commits on the graph.',
      },
      {
        title: 'Step 2: Trigger Squash (Press S)',
        desc: 'Click "Squash Commits" on the bottom floating bar or press S on your keyboard.',
      },
      {
        title: 'Step 3: Edit message and confirm',
        desc: 'Refine the final Conventional Commit message ➔ Click "Confirm Squash".',
      },
    ],
    proTips: [
      'Protected by Time Machine: pressing Ctrl + Z restores the original separate commits immediately.',
    ],
  },
  'reset-head-modes': {
    title: 'Safely Reset HEAD to a past commit (Soft / Mixed / Hard Reset)',
    subtitle: 'Choose between keeping staged, keeping unstaged, or discarding—protected by Ctrl+Z',
    badge: 'Power Feature',
    problem:
      'You want to move HEAD back to an earlier commit: sometimes keeping changes staged, sometimes unstaged in the Working Tree, or discarding them.',
    solution:
      'The commit right-click menu offers 3 clear modes:\n• Soft: Move HEAD back, keep all changes Staged.\n• Mixed: Move HEAD back, move changes to Unstaged (Working Tree).\n• Hard: Move HEAD back and discard changes (backed up by Time Machine).',
    steps: [
      {
        title: 'Step 1: Right-click target commit',
        desc: 'Right-click the target commit on the Canvas graph ➔ Hover "Reset current branch to here".',
      },
      {
        title: 'Step 2: Pick reset mode',
        desc: 'Choose "Soft", "Mixed", or "Hard".',
        tip: 'If you pick Hard Reset by mistake, press Ctrl + Z to jump back in 0.1 seconds!',
      },
    ],
  },
  'clean-merged-branches': {
    title: 'Clean up stale branches already merged into main (Branch Hygiene)',
    subtitle: 'Batch-delete merged local branches in 1 click',
    badge: 'Repo Cleanup',
    problem:
      'Over months of development, Local Branches accumulate dozens of old feature branches already merged into main.',
    solution:
      'The "Clean Merged Branches" button in the Local Branches header scans for branches fully merged into main and lets you batch-delete them safely.',
    steps: [
      {
        title: 'Step 1: Click cleanup icon in Local Branches',
        desc: 'Hover over the "Local Branches" header in the Sidebar ➔ Click the broom "Clean Merged Branches" icon.',
      },
      {
        title: 'Step 2: Review and delete',
        desc: 'Review the safe-to-delete list in the modal and click "Delete Selected".',
      },
    ],
  },
  'diff-staging': {
    title: 'Interactive Diff Viewer & Hunk Staging',
    subtitle: 'Stage individual lines or hunks with surgical precision',
    problem: 'You edited multiple unrelated things in one file and only want to commit one logical part.',
    solution: 'Interactive Diff Viewer lets you stage individual hunks or lines while keeping the rest in your Working Tree.',
    steps: [
      {
        title: 'Stage Hunk',
        desc: 'Hover over the top corner of any diff hunk in the Diff Viewer ➔ Click "Stage Hunk".',
      },
      {
        title: 'Safe Discard Hunk',
        desc: 'Click "Discard Hunk" to revert just that hunk (still backed up in 48h Trash).',
      },
    ],
  },
  'pr-reviewer': {
    title: 'Offline Pull Request Reviewer & Diff-First',
    subtitle: 'Review the full diff between two branches before opening a PR',
    problem: 'Usually you have to push to GitHub first to review the full PR diff, making it easy to miss stray files or debug logs.',
    solution: 'PR Reviewer compares any two branches locally: showing contributing commits, changed files with + / - counts, and side-by-side diffs.',
    steps: [
      {
        title: 'Open PR Reviewer',
        desc: 'Switch to the "PRs" / "Compare" view on the navigation bar or via Command Palette.',
      },
      {
        title: 'Select Base and Compare branches',
        desc: 'Pick Base (e.g. main) and Compare (e.g. feature/xxx) to inspect the entire diff offline.',
      },
    ],
  },
  'safety-engine': {
    title: 'No-Fear Safety Engine (SQLite 48h & Time Machine)',
    subtitle: 'Complete source protection: 48h uncommitted Trash and Ctrl+Z Time Machine',
    problem: 'Destructive Git commands like Discard, Reset Hard, and Rebase can permanently destroy code.',
    solution: 'FlowGit snapshots every discarded file to SQLite for 48 hours and logs all HEAD movements in the Action Log for instant Ctrl+Z recovery.',
    steps: [
      {
        title: '48h Trash Inspector',
        desc: 'Click the "Trash (48h)" badge in the Status Bar to preview and restore discarded files.',
      },
      {
        title: 'Time Machine Drawer',
        desc: 'Click the rewind clock icon on the Toolbar to view action history and time-travel safely.',
      },
    ],
  },
};

export const enShortcuts: { key: string; desc: string }[] = [
  { key: 'Ctrl + K', desc: 'Open Command Palette for quick command & branch search' },
  { key: 'Ctrl + Z', desc: 'Undo - Revert the last Git action (Time Machine)' },
  { key: 'Ctrl + Shift + Z / Ctrl + Y', desc: 'Redo - Reapply an undone action' },
  { key: 'F1 / Ctrl + /', desc: 'Open User Guide & Practical Git Playbook' },
  { key: 'Ctrl + B', desc: 'Toggle the left navigation Sidebar' },
  { key: 'Ctrl + 1', desc: 'Switch to Commit Graph view' },
  { key: 'Ctrl + 2', desc: 'Switch to Working Tree & Changes view' },
  { key: 'Ctrl + Enter', desc: 'Commit immediately from the Commit Box' },
  { key: 'Space', desc: 'Quickly Stage / Unstage the selected file in Working Tree' },
  { key: 'S', desc: 'Squash - Combine selected commits into a single commit' },
  { key: 'Right Click', desc: 'Open commit Context Menu (Revert, Reset, Tag, Branch, SHA)' },
  { key: 'Escape', desc: 'Close the current modal / popup' },
];
