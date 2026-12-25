import { describe, it, expect } from 'vitest';
import {
  getRowHeightForDensity,
  filterCommitsByDatePreset,
  findAdjacentCommitIndex,
  findNextMilestoneIndex,
  zoomDensity,
} from './graphNavigationUtils';
import type { CommitNode } from '../../types';

function makeCommit(id: string, overrides: Partial<CommitNode> = {}): CommitNode {
  return {
    id,
    short_id: id.slice(0, 7),
    summary: `commit ${id}`,
    author_name: 'Dev',
    author_email: 'dev@example.com',
    timestamp: 1000,
    parents: ['p0'],
    lane: 0,
    refs: [],
    ...overrides,
  };
}

describe('graphNavigationUtils', () => {
  it('maps graph density to expected row height and zooms smoothly', () => {
    expect(getRowHeightForDensity('comfortable')).toBe(36);
    expect(getRowHeightForDensity('compact')).toBe(28);
    expect(getRowHeightForDensity('ultra')).toBe(20);

    expect(zoomDensity('comfortable', 100)).toBe('compact');
    expect(zoomDensity('compact', 100)).toBe('ultra');
    expect(zoomDensity('ultra', -100)).toBe('compact');
    expect(zoomDensity('compact', -100)).toBe('comfortable');
  });

  it('filters commits by date preset relative to now', () => {
    const now = 1_000_000;
    const commits = [
      makeCommit('recent', { timestamp: now - 3600 }),
      makeCommit('lastWeek', { timestamp: now - 3 * 86400 }),
      makeCommit('old', { timestamp: now - 40 * 86400 }),
    ];

    expect(filterCommitsByDatePreset(commits, 'all', now)).toHaveLength(3);
    expect(filterCommitsByDatePreset(commits, 'today', now).map((c) => c.id)).toEqual(['recent']);
    expect(filterCommitsByDatePreset(commits, 'week', now).map((c) => c.id)).toEqual(['recent', 'lastWeek']);
    expect(filterCommitsByDatePreset(commits, 'month', now).map((c) => c.id)).toEqual(['recent', 'lastWeek']);
  });

  it('skips capsule nodes when navigating adjacent commits', () => {
    const commits = [
      makeCommit('c1'),
      makeCommit('cap1', { is_capsule: true }),
      makeCommit('c2'),
    ];
    expect(findAdjacentCommitIndex(commits, 'c1', 1)).toBe(2);
    expect(findAdjacentCommitIndex(commits, 'c2', -1)).toBe(0);
    expect(findAdjacentCommitIndex([], null, 1)).toBe(-1);
  });

  it('jumps to next milestone commit (ref, merge, or root)', () => {
    const commits = [
      makeCommit('c1'),
      makeCommit('c2'),
      makeCommit('merge', { parents: ['a', 'b'] }),
      makeCommit('c4'),
      makeCommit('root', { parents: [] }),
    ];
    expect(findNextMilestoneIndex(commits, 'c1', 1)).toBe(2);
    expect(findNextMilestoneIndex(commits, 'merge', 1)).toBe(4);
    expect(findNextMilestoneIndex(commits, 'root', -1)).toBe(2);
  });
});
