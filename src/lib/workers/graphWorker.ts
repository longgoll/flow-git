import type { CommitNode, ConflictSimulationResult, GraphEdge } from '../types';
import { renderCommitGraph } from '../utils/graphRenderer';

let canvas: OffscreenCanvas | null = null;
let ctx: OffscreenCanvasRenderingContext2D | null = null;

let commits: CommitNode[] = [];
let edges: GraphEdge[] = [];
let commitIndexMap = new Map<string, number>();

export type GraphWorkerMessage =
  | {
      type: 'INIT';
      canvas: OffscreenCanvas;
      width: number;
      height: number;
      dpr: number;
    }
  | {
      type: 'SET_DATA';
      commits: CommitNode[];
      edges: GraphEdge[];
    }
  | {
      type: 'RENDER';
      scrollTop: number;
      containerWidth: number;
      containerHeight: number;
      dpr: number;
      activeSelectedIds: string[];
      hoveredCommitId: string | null;
      isDraggingNode: boolean;
      draggedCommit: CommitNode | null;
      hoveredTargetCommit: CommitNode | null;
      simulationResult: ConflictSimulationResult | null;
      isDark: boolean;
      lockedLane: number | null;
      viewMode: 'micro' | 'macro';
      rowHeight: number;
      authorFilter: string | null;
      ancestorPathIds: string[] | null;
      showMinimap: boolean;
    };

function rebuildCommitIndexMap(list: CommitNode[]) {
  const nextMap = new Map<string, number>();
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (c && c.id) {
      nextMap.set(c.id, i);
    }
  }
  commitIndexMap = nextMap;
}

self.onmessage = (e: MessageEvent<GraphWorkerMessage>) => {
  const data = e.data;
  if (!data) return;

  switch (data.type) {
    case 'INIT': {
      canvas = data.canvas;
      ctx = canvas.getContext('2d', { alpha: true });
      const dpr = data.dpr || 1;
      canvas.width = Math.round((data.width || 800) * dpr);
      canvas.height = Math.round((data.height || 600) * dpr);
      break;
    }
    case 'SET_DATA': {
      commits = data.commits || [];
      edges = data.edges || [];
      rebuildCommitIndexMap(commits);
      break;
    }
    case 'RENDER': {
      if (!canvas || !ctx) return;
      const dpr = data.dpr || 1;
      const targetW = Math.round((data.containerWidth || 800) * dpr);
      const targetH = Math.round((data.containerHeight || 600) * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      renderCommitGraph(ctx, {
        commits,
        commitIndexMap,
        activeSelectedIds: data.activeSelectedIds,
        hoveredCommitId: data.hoveredCommitId,
        scrollTop: data.scrollTop,
        containerWidth: data.containerWidth,
        containerHeight: data.containerHeight,
        isDraggingNode: data.isDraggingNode,
        draggedCommit: data.draggedCommit,
        hoveredTargetCommit: data.hoveredTargetCommit,
        simulationResult: data.simulationResult,
        isDark: data.isDark,
        lockedLane: data.lockedLane,
        viewMode: data.viewMode,
        edges,
        rowHeight: data.rowHeight,
        authorFilter: data.authorFilter,
        ancestorPathIds: data.ancestorPathIds ? new Set(data.ancestorPathIds) : null,
        showMinimap: data.showMinimap,
        dpr,
      });
      break;
    }
  }
};
