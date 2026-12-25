import type { CommitNode } from '../../types';

export const MINIMAP_WIDTH = 46;
export const MINIMAP_RIGHT = 14;
export const MINIMAP_TOP = 10;
export const MINIMAP_BOTTOM = 10;

/**
 * Computes the shortest ancestor path (lineage) between two commits using BFS parent traversal.
 */
export function computeAncestorPath(
  idA: string,
  idB: string,
  allCommits: CommitNode[],
): Set<string> | null {
  if (!idA || !idB || idA === idB) return null;

  const map = new Map<string, CommitNode>();
  for (const c of allCommits) {
    map.set(c.id, c);
  }

  function findPath(startId: string, targetId: string): Set<string> | null {
    const queue: string[] = [startId];
    const visited = new Set<string>([startId]);
    const cameFrom = new Map<string, string>();

    let found = false;
    let head = 0;
    while (head < queue.length) {
      const curr = queue[head++];
      if (curr === targetId) {
        found = true;
        break;
      }
      const node = map.get(curr);
      if (node && Array.isArray(node.parents)) {
        for (const p of node.parents) {
          if (!visited.has(p)) {
            visited.add(p);
            cameFrom.set(p, curr);
            queue.push(p);
          }
        }
      }
    }

    if (!found) return null;

    const path = new Set<string>();
    let curr: string | undefined = targetId;
    while (curr) {
      path.add(curr);
      curr = cameFrom.get(curr);
    }
    return path;
  }

  return findPath(idA, idB) ?? findPath(idB, idA);
}
