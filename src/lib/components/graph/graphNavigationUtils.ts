import type { CommitNode, GraphDensity } from '../../types';
import type { DatePreset } from './GraphHeaderControls.svelte';

export function getRowHeightForDensity(density: GraphDensity): number {
  switch (density) {
    case 'ultra':
      return 20;
    case 'compact':
      return 28;
    case 'comfortable':
    default:
      return 36;
  }
}

export function filterCommitsByDatePreset(
  commits: CommitNode[],
  datePreset: DatePreset,
  nowEpochSec: number = Math.floor(Date.now() / 1000)
): CommitNode[] {
  if (datePreset === 'all') return commits;
  let minTimestamp = 0;
  if (datePreset === 'today') minTimestamp = nowEpochSec - 86400;
  else if (datePreset === 'week') minTimestamp = nowEpochSec - 7 * 86400;
  else if (datePreset === 'month') minTimestamp = nowEpochSec - 30 * 86400;
  else if (datePreset === 'quarter') minTimestamp = nowEpochSec - 90 * 86400;

  return commits.filter((c) => (c.timestamp || 0) >= minTimestamp);
}

export function findAdjacentCommitIndex(
  displayCommits: CommitNode[],
  selectedCommitId: string | null,
  offset: number
): number {
  if (displayCommits.length === 0) return -1;
  const currentIndex = displayCommits.findIndex((c) => c.id === selectedCommitId);
  let nextIndex = currentIndex === -1 ? 0 : currentIndex + offset;
  while (
    nextIndex >= 0 &&
    nextIndex < displayCommits.length &&
    displayCommits[nextIndex].is_capsule
  ) {
    nextIndex += offset > 0 ? 1 : -1;
  }
  if (nextIndex >= 0 && nextIndex < displayCommits.length) {
    return nextIndex;
  }
  return -1;
}

export function findNextMilestoneIndex(
  displayCommits: CommitNode[],
  selectedCommitId: string | null,
  offset: number
): number {
  if (displayCommits.length === 0) return -1;
  const currentIndex = displayCommits.findIndex((c) => c.id === selectedCommitId);
  let idx =
    currentIndex === -1
      ? offset > 0
        ? 0
        : displayCommits.length - 1
      : currentIndex + offset;

  while (idx >= 0 && idx < displayCommits.length) {
    const c = displayCommits[idx];
    const isMilestone =
      !c.is_capsule &&
      ((c.refs && c.refs.length > 0) ||
        (c.parents && c.parents.length > 1) ||
        !c.parents ||
        c.parents.length === 0);
    if (isMilestone) {
      return idx;
    }
    idx += offset;
  }
  return -1;
}

export function zoomDensity(
  current: GraphDensity,
  deltaY: number
): GraphDensity {
  if (deltaY < 0) {
    if (current === 'ultra') return 'compact';
    if (current === 'compact') return 'comfortable';
  } else if (deltaY > 0) {
    if (current === 'comfortable') return 'compact';
    if (current === 'compact') return 'ultra';
  }
  return current;
}
