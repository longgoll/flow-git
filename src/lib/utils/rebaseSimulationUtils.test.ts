import { describe, it, expect } from 'vitest';
import { simulateRebaseDryRun } from './rebaseSimulationUtils';
import type { RebaseTodoItem } from '../types';

const makeTodo = (id: string, action: RebaseTodoItem['action'], summary: string): RebaseTodoItem => ({
  commit_id: id,
  short_id: id.slice(0, 7),
  action,
  summary,
  author: 'Tester',
});

describe('simulateRebaseDryRun', () => {
  it('returns empty result when hasOntoCommit is false', () => {
    const res = simulateRebaseDryRun([makeTodo('1111111', 'pick', 'c1')], false);
    expect(res.commits).toHaveLength(0);
    expect(res.resultingCount).toBe(0);
  });

  it('handles pick, squash, fixup, and drop accurately', () => {
    const todos = [
      makeTodo('aaaaaaa', 'pick', 'base feature'),
      makeTodo('bbbbbbb', 'squash', 'wip 1'),
      makeTodo('ccccccc', 'fixup', 'typo fix'),
      makeTodo('ddddddd', 'drop', 'dead code'),
      makeTodo('eeeeeee', 'reword', 'final polish'),
    ];

    const res = simulateRebaseDryRun(todos, true);
    expect(res.resultingCount).toBe(2);
    expect(res.squashedCount).toBe(2);
    expect(res.droppedCount).toBe(1);

    expect(res.commits[0].id).toBe('aaaaaaa');
    expect(res.commits[0].squashCount).toBe(2);
    expect(res.commits[0].squashedMessages).toEqual(['wip 1']); // fixup doesn't append message
    expect(res.commits[1].isNewHead).toBe(true);
    expect(res.commits[1].action).toBe('reword');
  });

  it('treats leading squash/fixup as pick when no previous commit exists', () => {
    const todos = [makeTodo('aaaaaaa', 'squash', 'first')];
    const res = simulateRebaseDryRun(todos, true);
    expect(res.resultingCount).toBe(1);
    expect(res.commits[0].action).toBe('pick');
    expect(res.squashedCount).toBe(0);
  });
});
