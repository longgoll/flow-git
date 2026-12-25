import { describe, it, expect, vi } from 'vitest';
import { handleAppKeydown, type ShortcutHandlers } from './appShortcuts';
import { WorkspaceTabState } from '../state/workspaceTabState.svelte';
import { ModalState } from '../state/modalState.svelte';

function makeEvent(init: KeyboardEventInit & { targetTag?: string }): KeyboardEvent {
  const preventDefault = vi.fn();
  return {
    key: init.key ?? '',
    ctrlKey: !!init.ctrlKey,
    metaKey: !!init.metaKey,
    shiftKey: !!init.shiftKey,
    altKey: !!init.altKey,
    preventDefault,
    target: { tagName: init.targetTag ?? 'DIV' },
  } as unknown as KeyboardEvent;
}

function makeHandlers(): {
  handlers: ShortcutHandlers;
  spies: Record<string, ReturnType<typeof vi.fn>>;
  tabState: WorkspaceTabState;
  modalState: ModalState;
} {
  const tabState = new WorkspaceTabState();
  tabState.initDefaultTab('/repo/1', 'main');
  tabState.openTab({ path: '/repo/2', branch: 'feat' });
  const modalState = new ModalState();
  let mode: 'graph' | 'changes' = 'graph';

  const spies = {
    onChangeViewMode: vi.fn((m) => {
      mode = m;
    }),
    onSelectTab: vi.fn(),
    onCloseTab: vi.fn(),
    onToggleSidebar: vi.fn(),
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    onStageOrUnstageSelected: vi.fn(),
  };

  return {
    tabState,
    modalState,
    spies,
    handlers: {
      tabState,
      modalState,
      viewMode: () => mode,
      ...spies,
    },
  };
}

describe('handleAppKeydown', () => {
  it('toggles command palette on Ctrl+K and switches view modes on Ctrl+1/2', () => {
    const { handlers, modalState, spies } = makeHandlers();

    handleAppKeydown(makeEvent({ key: 'k', ctrlKey: true }), handlers);
    expect(modalState.showCommandPalette).toBe(true);

    handleAppKeydown(makeEvent({ key: '2', ctrlKey: true }), handlers);
    expect(spies.onChangeViewMode).toHaveBeenCalledWith('changes');

    handleAppKeydown(makeEvent({ key: ' ', targetTag: 'DIV' }), handlers);
    expect(spies.onStageOrUnstageSelected).toHaveBeenCalledTimes(1);

    handleAppKeydown(makeEvent({ key: ' ', targetTag: 'BUTTON' }), handlers);
    expect(spies.onStageOrUnstageSelected).toHaveBeenCalledTimes(1);

    handleAppKeydown(makeEvent({ key: '3', ctrlKey: true }), handlers);
    expect(spies.onChangeViewMode).toHaveBeenCalledWith('pr');
  });

  it('respects input focus for Undo/Redo and Space', () => {
    const { handlers, spies } = makeHandlers();

    handleAppKeydown(makeEvent({ key: 'z', ctrlKey: true, targetTag: 'INPUT' }), handlers);
    expect(spies.onUndo).not.toHaveBeenCalled();

    handleAppKeydown(makeEvent({ key: 'z', ctrlKey: true, targetTag: 'DIV' }), handlers);
    expect(spies.onUndo).toHaveBeenCalledTimes(1);

    handleAppKeydown(
      makeEvent({ key: 'z', ctrlKey: true, shiftKey: true, targetTag: 'DIV' }),
      handlers,
    );
    expect(spies.onRedo).toHaveBeenCalledTimes(1);
  });

  it('jumps to tab on Alt+1 and closes tab on Ctrl+W', () => {
    const { handlers, spies, tabState } = makeHandlers();

    handleAppKeydown(makeEvent({ key: '1', altKey: true }), handlers);
    expect(spies.onSelectTab).toHaveBeenCalledWith(tabState.tabs[0]);

    handleAppKeydown(makeEvent({ key: 'w', ctrlKey: true }), handlers);
    expect(spies.onCloseTab).toHaveBeenCalledWith('/repo/2');
  });
});
