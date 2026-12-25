import type { RebaseTodoItem } from '../types';

export interface DryRunCommit {
  id: string;
  short_id: string;
  summary: string;
  author: string;
  action: string;
  squashedMessages: string[];
  squashCount: number;
  isBase?: boolean;
  isNewHead?: boolean;
}

export interface DryRunSimulationResult {
  commits: DryRunCommit[];
  squashedCount: number;
  droppedCount: number;
  resultingCount: number;
}

/**
 * Simulates the resulting commit list for an interactive rebase todo plan.
 */
export function simulateRebaseDryRun(
  todos: RebaseTodoItem[],
  hasOntoCommit: boolean,
): DryRunSimulationResult {
  if (!hasOntoCommit) {
    return { commits: [], squashedCount: 0, droppedCount: 0, resultingCount: 0 };
  }

  let totalSquashed = 0;
  const resultList: DryRunCommit[] = [];

  for (let i = 0; i < todos.length; i++) {
    const item = todos[i];
    if (item.action === 'drop') continue;

    if (item.action === 'squash' || item.action === 'fixup') {
      if (resultList.length > 0) {
        const prev = resultList[resultList.length - 1];
        prev.squashCount += 1;
        totalSquashed += 1;
        if (item.action === 'squash') {
          prev.squashedMessages.push(item.summary);
        }
      } else {
        resultList.push({
          id: item.commit_id,
          short_id: item.short_id,
          summary: item.summary,
          author: item.author,
          action: 'pick',
          squashedMessages: [],
          squashCount: 0,
        });
      }
    } else {
      resultList.push({
        id: item.commit_id,
        short_id: item.short_id,
        summary: item.summary,
        author: item.author,
        action: item.action,
        squashedMessages: [],
        squashCount: 0,
      });
    }
  }

  if (resultList.length > 0) {
    resultList[resultList.length - 1].isNewHead = true;
  }

  return {
    commits: resultList,
    squashedCount: totalSquashed,
    droppedCount: todos.filter((t) => t.action === 'drop').length,
    resultingCount: resultList.length,
  };
}
