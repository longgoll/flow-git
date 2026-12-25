import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  createCommit: vi.fn(async () => 'deadbeef1234'),
  discardAllChanges: vi.fn(async () => [1, 2]),
  discardFileChanges: vi.fn(async () => 42),
  getFileDiff: vi.fn(async (_repo: string, path: string, isStaged: boolean) => ({
    path,
    is_staged: isStaged,
    is_binary: false,
    original_content: 'a',
    modified_content: isStaged ? 'b' : 'c',
    hunks: [],
    additions: 1,
    deletions: 1,
  })),
  stageAll: vi.fn(async () => {}),
  stageFile: vi.fn(async () => {}),
  stageHunk: vi.fn(async () => {}),
  unstageAll: vi.fn(async () => {}),
  unstageFile: vi.fn(async () => {}),
  unstageHunk: vi.fn(async () => {}),
}));

import { WorkingTreeState } from './workingTreeState.svelte';
import { ToastState } from './toastState.svelte';

describe('WorkingTreeState', () => {
  let wt: WorkingTreeState;

  beforeEach(() => {
    wt = new WorkingTreeState();
  });

  it('selects a file and loads its diff', async () => {
    await wt.selectFile('/repo', { path: 'src/app.ts', status: 'modified', is_staged: false, is_conflicted: false }, false);
    expect(wt.selectedFilePath).toBe('src/app.ts');
    expect(wt.selectedFileIsStaged).toBe(false);
    expect(wt.fileDiffDetail?.modified_content).toBe('c');
    expect(wt.isDiffLoading).toBe(false);
  });

  it('updates staged state before invoking refresh callback when staging or unstaging selected file', async () => {
    await wt.selectFile('/repo', { path: 'src/app.ts', status: 'modified', is_staged: false, is_conflicted: false }, false);
    let stagedDuringRefresh: boolean | null = null;
    const refreshStage = vi.fn(async () => {
      stagedDuringRefresh = wt.selectedFileIsStaged;
    });
    await wt.stageFile('/repo', 'src/app.ts', refreshStage);
    expect(refreshStage).toHaveBeenCalledOnce();
    expect(stagedDuringRefresh).toBe(true);
    expect(wt.selectedFileIsStaged).toBe(true);

    let unstagedDuringRefresh: boolean | null = null;
    const refreshUnstage = vi.fn(async () => {
      unstagedDuringRefresh = wt.selectedFileIsStaged;
    });
    await wt.unstageFile('/repo', 'src/app.ts', refreshUnstage);
    expect(refreshUnstage).toHaveBeenCalledOnce();
    expect(unstagedDuringRefresh).toBe(false);
    expect(wt.selectedFileIsStaged).toBe(false);
  });

  it('toggles ignoreWhitespace and reloads selected file diff', async () => {
    await wt.selectFile('/repo', { path: 'src/app.ts', status: 'modified', is_staged: true, is_conflicted: false }, true);
    expect(wt.ignoreWhitespace).toBe(false);
    await wt.toggleIgnoreWhitespace('/repo');
    expect(wt.ignoreWhitespace).toBe(true);
    expect(wt.fileDiffDetail?.modified_content).toBe('b');
  });

  it('resets state cleanly', async () => {
    await wt.selectFile('/repo', { path: 'src/app.ts', status: 'modified', is_staged: false, is_conflicted: false }, false);
    wt.reset();
    expect(wt.selectedFilePath).toBeNull();
    expect(wt.fileDiffDetail).toBeNull();
  });
});

describe('ToastState', () => {
  it('caps active toasts at 4 and supports dismiss & action', () => {
    const ts = new ToastState();
    for (let i = 1; i <= 6; i++) {
      ts.success(`Toast ${i}`, undefined, undefined, 0);
    }
    expect(ts.items).toHaveLength(4);
    expect(ts.items[0].title).toBe('Toast 3');
    expect(ts.items[3].title).toBe('Toast 6');

    const firstId = ts.items[0].id;
    ts.dismiss(firstId);
    expect(ts.items).toHaveLength(3);
  });
});
