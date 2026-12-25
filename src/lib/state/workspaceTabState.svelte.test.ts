import { describe, it, expect } from 'vitest';
import { WorkspaceTabState, normalizePath, pathsEqual } from './workspaceTabState.svelte';

describe('WorkspaceTabState & path utils', () => {
  it('normalizes Windows/Unix paths and compares case-insensitively', () => {
    expect(normalizePath('C:\\Users\\Dev\\repo\\')).toBe('C:/Users/Dev/repo');
    expect(normalizePath('/Users/dev/repo///')).toBe('/Users/dev/repo');
    expect(pathsEqual('C:\\Repo\\App', 'c:/repo/app/')).toBe(true);
    expect(pathsEqual('/a/b', '/a/c')).toBe(false);
  });

  it('manages opening, cycling, and closing tabs', () => {
    const state = new WorkspaceTabState();
    const t1 = state.initDefaultTab('/repos/one', 'main');
    expect(state.tabs).toHaveLength(1);
    expect(state.activeTab?.id).toBe('/repos/one');

    const t2 = state.openTab({ path: '/repos/two', branch: 'dev' });
    expect(state.tabs).toHaveLength(2);
    expect(state.activeTab?.id).toBe(t2.id);

    // Cycle next & prev
    expect(state.nextTab()?.id).toBe(t1.id);
    expect(state.prevTab()?.id).toBe(t2.id);

    // Close active tab falls back to remaining tab
    state.closeTab(t2.id);
    expect(state.tabs).toHaveLength(1);
    expect(state.activeTab?.id).toBe(t1.id);
  });
});
