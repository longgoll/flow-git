import type { CommitNode, ConflictSimulationResult, GraphEdge, GraphViewMode } from '../../types';
import { renderCommitGraph } from '../../utils/graphRenderer';

export interface GraphRenderPayload {
  commits: CommitNode[];
  edges: GraphEdge[];
  commitIndexMap: Map<string, number>;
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
  viewMode: GraphViewMode;
  rowHeight: number;
  authorFilter: string | null;
  ancestorPathIds: Set<string> | null;
  showMinimap: boolean;
}

export class GraphRenderBridge {
  private worker: Worker | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private useWorker = false;
  private lastCommits: CommitNode[] | null = null;
  private lastEdges: GraphEdge[] | null = null;
  private canvasEl: HTMLCanvasElement;

  constructor(canvasEl: HTMLCanvasElement, width: number, height: number, dpr: number) {
    this.canvasEl = canvasEl;
    if (typeof canvasEl.transferControlToOffscreen === 'function' && typeof Worker !== 'undefined') {
      try {
        const offscreen = canvasEl.transferControlToOffscreen();
        const worker = new Worker(new URL('../../workers/graphWorker.ts', import.meta.url), {
          type: 'module',
        });
        worker.onerror = (err) => {
          console.error('[FlowGit] graphWorker runtime error:', err);
        };
        worker.postMessage(
          { type: 'INIT', canvas: offscreen, width, height, dpr },
          [offscreen]
        );
        this.worker = worker;
        this.useWorker = true;
        return;
      } catch (e) {
        console.warn('[FlowGit] OffscreenCanvas worker unavailable, falling back to main thread:', e);
      }
    }
    this.ctx = canvasEl.getContext('2d', { alpha: true });
  }

  render(payload: GraphRenderPayload) {
    if (this.useWorker && this.worker) {
      try {
        if (this.lastCommits !== payload.commits || this.lastEdges !== payload.edges) {
          this.lastCommits = payload.commits;
          this.lastEdges = payload.edges;
          this.worker.postMessage({
            type: 'SET_DATA',
            commits: $state.snapshot(payload.commits),
            edges: $state.snapshot(payload.edges),
          });
        }

        this.worker.postMessage({
          type: 'RENDER',
          scrollTop: payload.scrollTop,
          containerWidth: payload.containerWidth,
          containerHeight: payload.containerHeight,
          dpr: payload.dpr,
          activeSelectedIds: $state.snapshot(payload.activeSelectedIds),
          hoveredCommitId: payload.hoveredCommitId,
          isDraggingNode: payload.isDraggingNode,
          draggedCommit: payload.draggedCommit ? $state.snapshot(payload.draggedCommit) : null,
          hoveredTargetCommit: payload.hoveredTargetCommit
            ? $state.snapshot(payload.hoveredTargetCommit)
            : null,
          simulationResult: payload.simulationResult
            ? $state.snapshot(payload.simulationResult)
            : null,
          isDark: payload.isDark,
          lockedLane: payload.lockedLane,
          viewMode: payload.viewMode,
          rowHeight: payload.rowHeight,
          authorFilter: payload.authorFilter,
          ancestorPathIds: payload.ancestorPathIds ? Array.from(payload.ancestorPathIds) : null,
          showMinimap: payload.showMinimap,
        });
      } catch (err) {
        console.error('[FlowGit] Failed to postMessage to graphWorker:', err);
      }
      return;
    }

    if (!this.ctx) return;
    const targetW = Math.round(payload.containerWidth * payload.dpr);
    const targetH = Math.round(payload.containerHeight * payload.dpr);
    if (this.canvasEl.width !== targetW || this.canvasEl.height !== targetH) {
      this.canvasEl.width = targetW;
      this.canvasEl.height = targetH;
    }

    renderCommitGraph(this.ctx, {
      commits: payload.commits,
      commitIndexMap: payload.commitIndexMap,
      activeSelectedIds: payload.activeSelectedIds,
      hoveredCommitId: payload.hoveredCommitId,
      scrollTop: payload.scrollTop,
      containerWidth: payload.containerWidth,
      containerHeight: payload.containerHeight,
      isDraggingNode: payload.isDraggingNode,
      draggedCommit: payload.draggedCommit,
      hoveredTargetCommit: payload.hoveredTargetCommit,
      simulationResult: payload.simulationResult,
      isDark: payload.isDark,
      lockedLane: payload.lockedLane,
      viewMode: payload.viewMode,
      edges: payload.edges,
      rowHeight: payload.rowHeight,
      authorFilter: payload.authorFilter,
      ancestorPathIds: payload.ancestorPathIds,
      showMinimap: payload.showMinimap,
      dpr: payload.dpr,
    });
  }

  destroy() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }
}
