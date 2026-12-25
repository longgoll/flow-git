import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  abortBisect: vi.fn(async () => {}),
  abortMergeOrRebase: vi.fn(async () => {}),
  bisectStep: vi.fn(async () => ({ is_active: false, good_commit_ids: [], estimated_steps_remaining: 0, tested_commits_count: 1, total_commits_count: 4 })),
  checkIsRebasing: vi.fn(async () => false),
  deleteTrashSnapshot: vi.fn(async () => {}),
  getBisectStatus: vi.fn(async () => ({ is_active: false, good_commit_ids: [], estimated_steps_remaining: 0, tested_commits_count: 0, total_commits_count: 0 })),
  getConflictDetails: vi.fn(async () => ({ path: 'a.ts', base_content: '', our_content: 'a', their_content: 'b', chunks: [], is_resolved: false })),
  getConflictedFiles: vi.fn(async () => ['a.ts']),
  getReflogEntries: vi.fn(async () => [{ index: 0, commit_id: 'abc1234', short_id: 'abc1234', old_id: '0000000', action: 'commit', message: 'init', committer: 'Dev', timestamp: 1700000000, is_orphaned: false }]),
  listActions: vi.fn(async () => [{ id: 1, repo_path: '/repo', action_type: 'commit', description: 'Commit', previous_head: 'a', new_head: 'b', severity: 'safe', timestamp: 1700000000, is_undone: false }]),
  listTrashSnapshots: vi.fn(async () => [{ id: 10, repo_path: '/repo', file_path: 'foo.ts', diff_preview: '-a\n+b', created_at: 1700000000, file_size: 128 }]),
  redoAction: vi.fn(async () => ({ id: 1, repo_path: '/repo', action_type: 'commit', description: 'Commit', previous_head: 'a', new_head: 'b', severity: 'safe', timestamp: 1700000000, is_undone: false })),
  resolveConflictFile: vi.fn(async () => {}),
  restoreLostCommit: vi.fn(async () => 'rescued'),
  restoreTrashSnapshot: vi.fn(async () => 'foo.ts'),
  runAutoBisect: vi.fn(async () => ({ status: { is_active: false, good_commit_ids: [], estimated_steps_remaining: 0, tested_commits_count: 0, total_commits_count: 0 }, logs: [], completed: true, message: 'done' })),
  scanStagedSecrets: vi.fn(async () => [{ file_path: '.env', rule_id: 'aws', rule_name: 'AWS Key', description: 'Exposed key', severity: 'critical' }]),
  startBisect: vi.fn(async () => ({ is_active: true, good_commit_ids: ['g1'], estimated_steps_remaining: 2, tested_commits_count: 0, total_commits_count: 4 })),
  timeTravelTo: vi.fn(async () => 'ok'),
  undoAction: vi.fn(async () => ({ id: 1, repo_path: '/repo', action_type: 'commit', description: 'Commit', previous_head: 'a', new_head: 'b', severity: 'safe', timestamp: 1700000000, is_undone: true })),
}));

import { GitSafetyState } from './gitSafetyState.svelte';

describe('GitSafetyState', () => {
  let safety: GitSafetyState;

  beforeEach(() => {
    safety = new GitSafetyState();
  });

  it('opens trash, loads snapshots, and resets cleanly', async () => {
    await safety.openTrash('/repo');
    expect(safety.showTrashModal).toBe(true);
    expect(safety.trashSnapshots).toHaveLength(1);
    expect(safety.trashSnapshots[0].file_path).toBe('foo.ts');
    expect(safety.isTrashLoading).toBe(false);

    safety.reset();
    expect(safety.trashSnapshots).toHaveLength(0);
    expect(safety.showTrashModal).toBe(false);
  });

  it('scans staged secrets and populates detectedSecrets', async () => {
    const findings = await safety.scanSecrets('/repo');
    expect(findings).toHaveLength(1);
    expect(safety.detectedSecrets).toHaveLength(1);
    expect(safety.detectedSecrets[0].rule_id).toBe('aws');
    expect(safety.isScanningSecrets).toBe(false);
  });

  it('opens Lost & Found reflog and Time Machine action history', async () => {
    await safety.openLostAndFound('/repo');
    expect(safety.showLostAndFoundModal).toBe(true);
    expect(safety.reflogEntries).toHaveLength(1);
    expect(safety.isReflogLoading).toBe(false);

    await safety.openTimeMachine('/repo');
    expect(safety.showTimeMachineDrawer).toBe(true);
    expect(safety.actionRecords).toHaveLength(1);
    expect(safety.isActionLoading).toBe(false);
  });
});
