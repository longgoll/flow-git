import type {
  BranchInfo,
  CommitNode,
  CurrentRepoIdentity,
  RemoteInfo,
  RepoSummary,
  StashInfo,
  TagInfo,
  WorkingTreeStatus,
  WorktreeInfo,
} from '../types';
import { normalizePath } from './workspaceTabState.svelte';

export interface RepoSnapshot {
  repoSummary: RepoSummary;
  rawCommits: CommitNode[];
  hasMoreCommits: boolean;
  branches: BranchInfo[];
  tags: TagInfo[];
  stashes: StashInfo[];
  worktrees: WorktreeInfo[];
  workingTreeStatus: WorkingTreeStatus | null;
  remotes: RemoteInfo[];
  originRemoteUrl: string | null;
  currentIdentity: CurrentRepoIdentity | null;
  openPRCount: number;
  cachedAt: number;
}

const MAX_CACHED_REPOS = 8;

/**
 * In-memory LRU cache of recently visited repository snapshots.
 * Enables instant 0ms tab switching without re-fetching from Rust on every click.
 */
class RepoSnapshotCache {
  private cache = new Map<string, RepoSnapshot>();

  private key(path: string): string {
    return normalizePath(path).toLowerCase();
  }

  get(path: string): RepoSnapshot | null {
    if (!path) return null;
    const k = this.key(path);
    const hit = this.cache.get(k);
    if (!hit) return null;
    // Refresh LRU order
    this.cache.delete(k);
    this.cache.set(k, hit);
    return hit;
  }

  set(path: string, snapshot: RepoSnapshot): void {
    if (!path) return;
    const k = this.key(path);
    if (this.cache.has(k)) {
      this.cache.delete(k);
    } else if (this.cache.size >= MAX_CACHED_REPOS) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }
    this.cache.set(k, snapshot);
  }

  invalidate(path: string): void {
    if (!path) return;
    this.cache.delete(this.key(path));
  }

  clear(): void {
    this.cache.clear();
  }
}

export const repoCache = new RepoSnapshotCache();
