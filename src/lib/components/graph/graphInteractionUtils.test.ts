import { describe, it, expect } from 'vitest';
import { computeAncestorPath } from './graphInteractionUtils';
import type { CommitNode } from '../../types';

function makeCommit(id: string, parents: string[]): CommitNode {
  return {
    id,
    short_id: id.slice(0, 7),
    summary: `commit ${id}`,
    author_name: 'Tester',
    author_email: 'tester@example.com',
    timestamp: 1700000000,
    parents,
    refs: [],
    lane: 0,
  };
}

describe('computeAncestorPath', () => {
  const commits: CommitNode[] = [
    makeCommit('c4', ['c3', 'c2b']),
    makeCommit('c3', ['c2']),
    makeCommit('c2b', ['c1']),
    makeCommit('c2', ['c1']),
    makeCommit('c1', []),
    makeCommit('orphan', []),
  ];

  it('returns null when ids are empty or equal', () => {
    expect(computeAncestorPath('', 'c1', commits)).toBeNull();
    expect(computeAncestorPath('c1', 'c1', commits)).toBeNull();
  });

  it('finds shortest ancestor path regardless of argument order', () => {
    const forward = computeAncestorPath('c4', 'c1', commits);
    const reverse = computeAncestorPath('c1', 'c4', commits);
    expect(forward).not.toBeNull();
    expect(reverse).not.toBeNull();
    expect(forward?.has('c4')).toBe(true);
    expect(forward?.has('c1')).toBe(true);
    expect(forward?.size).toBe(3); // c4 -> c2b -> c1
    expect(reverse?.size).toBe(3);
  });

  it('returns null for disconnected commits', () => {
    expect(computeAncestorPath('c4', 'orphan', commits)).toBeNull();
  });
});
