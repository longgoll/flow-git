import { describe, it, expect, beforeEach } from 'vitest';
import { repoCache, type RepoSnapshot } from './repoCache';

function makeSnapshot(name: string): RepoSnapshot {
  return {
    repoSummary: {
      name,
      path: `/repos/${name}`,
      current_branch: 'main',
      head_commit_id: 'abc1234',
      is_detached: false,
      is_bare: false,
      dirty_files_count: 0,
      staged_files_count: 0,
    },
    rawCommits: [],
    hasMoreCommits: false,
    branches: [],
    tags: [],
    stashes: [],
    worktrees: [],
    workingTreeStatus: null,
    remotes: [],
    originRemoteUrl: null,
    currentIdentity: null,
    openPRCount: 0,
    cachedAt: Date.now(),
  };
}

describe('repoCache', () => {
  beforeEach(() => {
    repoCache.clear();
  });

  it('normalizes paths case-insensitively', () => {
    repoCache.set('/Users/Dev/FlowGit/', makeSnapshot('flowgit'));
    const hit = repoCache.get('/users/dev/flowgit');
    expect(hit?.repoSummary.name).toBe('flowgit');
  });

  it('evicts least-recently-used entry when exceeding capacity (8)', () => {
    for (let i = 1; i <= 8; i++) {
      repoCache.set(`/repo/${i}`, makeSnapshot(`r${i}`));
    }
    // Touch /repo/1 so /repo/2 becomes the LRU item
    expect(repoCache.get('/repo/1')?.repoSummary.name).toBe('r1');

    repoCache.set('/repo/9', makeSnapshot('r9'));
    expect(repoCache.get('/repo/2')).toBeNull();
    expect(repoCache.get('/repo/1')?.repoSummary.name).toBe('r1');
    expect(repoCache.get('/repo/9')?.repoSummary.name).toBe('r9');
  });

  it('invalidates a single repository snapshot', () => {
    repoCache.set('/repo/a', makeSnapshot('a'));
    repoCache.invalidate('/repo/a');
    expect(repoCache.get('/repo/a')).toBeNull();
  });
});
