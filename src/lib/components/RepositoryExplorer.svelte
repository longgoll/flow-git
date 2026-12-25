<script lang="ts">
  import { onMount, tick } from 'svelte';
  import type {
    BlameHunkItem,
    BranchInfo,
    CommitNode,
    FileDeltaStatus,
    FileGrepMatch,
    TagInfo,
    TreeEntryItem,
    WorkingTreeStatus,
  } from '../types';
  import {
    getFileContent,
    getTreeEntries,
    saveFileContent,
    grepRepositoryContent,
    openInExternalEditor,
    revealInFileManager,
  } from '../api';
  import { getFileBlame } from '../api/diff';
  import MonacoEditor from './MonacoEditor.svelte';
  import MonacoDiffEditor from './MonacoDiffEditor.svelte';
  import MarkdownViewer from './MarkdownViewer.svelte';
  import FileHistoryModal from './FileHistoryModal.svelte';
  import RefPickerModal from './explorer/RefPickerModal.svelte';
  import ExplorerSidebar from './explorer/ExplorerSidebar.svelte';
  import ExplorerBlamePanel from './explorer/ExplorerBlamePanel.svelte';
  import ExplorerFileHeader from './explorer/ExplorerFileHeader.svelte';
  import {
    File,
    FileCode,
    FileText,
    FileJson,
    FolderGit2,
    Binary,
    Code,
    ExternalLink,
    Sparkles,
  } from '@lucide/svelte';
  import { toast } from '../state/toastState.svelte';
  import { localeState } from '../state/localeState.svelte';
  import ExplorerContextMenu from './explorer/ExplorerContextMenu.svelte';

  interface Props {
    repoPath: string;
    commits?: CommitNode[];
    branches?: BranchInfo[];
    tags?: TagInfo[];
    workingTreeStatus?: WorkingTreeStatus | null;
    initialFilePath?: string | null;
    initialCommitOid?: string | null;
    onNukeFile?: (filePath: string) => void;
    onSelectCommit?: (commitId: string) => void;
    onStageFile?: (filePath: string) => Promise<void>;
    onUnstageFile?: (filePath: string) => Promise<void>;
    onDiscardFile?: (filePath: string) => Promise<void>;
  }

  let {
    repoPath,
    commits = [],
    branches = [],
    tags = [],
    workingTreeStatus = null,
    initialFilePath = null,
    initialCommitOid = null,
    onNukeFile,
    onSelectCommit,
    onStageFile,
    onUnstageFile,
    onDiscardFile,
  }: Props = $props();

  // Splitter & Layout state
  let treeWidth = $state<number>(300);
  let isTreeCollapsed = $state<boolean>(false);
  let isDraggingSplitter = $state<boolean>(false);

  // Explorer Tab: 'tree' (Files) vs 'search' (Find in files)
  let explorerTab = $state<'tree' | 'search'>('tree');

  // Ref Picker
  let isRefPickerOpen = $state<boolean>(false);
  let selectedCommitOid = $state<string | null>(null);
  let selectedRefLabel = $state<string>('Working Tree (Live Files)');

  // Context Menu
  let contextMenu = $state<{ x: number; y: number; path: string } | null>(null);
  let showMoreDropdown = $state<boolean>(false);
  let showEditorDropdown = $state<boolean>(false);

  // Blame & File History state
  let showBlame = $state<boolean>(false);
  let blameHunks = $state<BlameHunkItem[]>([]);
  let isBlameLoading = $state<boolean>(false);
  let showFileHistory = $state<boolean>(false);

  // Tree state: Map of directory path -> array of TreeEntryItem
  let directoryEntries = $state<Record<string, TreeEntryItem[]>>({});
  let expandedDirs = $state<Set<string>>(new Set([''])); // '' is root
  let isTreeLoading = $state<boolean>(false);
  let treeSearchQuery = $state<string>('');

  // Selected file and content
  let selectedFilePath = $state<string | null>(null);
  let fileContent = $state<string>('');
  let initialLoadedContent = $state<string>('');
  let isBinary = $state<boolean>(false);
  let fileSize = $state<number>(0);
  let isContentLoading = $state<boolean>(false);

  // View Mode: 'preview' (readOnly), 'edit' (editable + save), 'diff' (MonacoDiff vs HEAD)
  let editorMode = $state<'preview' | 'edit' | 'diff'>('preview');
  let headContentForDiff = $state<string>('');
  let isDiffLoading = $state<boolean>(false);
  let isSaving = $state<boolean>(false);
  let targetLine = $state<number | null>(null);

  // Grep (Find in Files) state
  let grepQuery = $state<string>('');
  let grepCaseSensitive = $state<boolean>(false);
  let grepResults = $state<FileGrepMatch[]>([]);
  let isGrepSearching = $state<boolean>(false);

  // Editor settings
  let wordWrap = $state<'on' | 'off'>('on');
  let minimap = $state<boolean>(true);

  // Markdown View state
  let isMarkdownFile = $derived(
    !!selectedFilePath && (selectedFilePath.endsWith('.md') || selectedFilePath.endsWith('.markdown'))
  );
  let markdownViewMode = $state<'rich' | 'raw'>('rich');

  // Inline Blame state (GitLens ghost text)
  let showInlineBlame = $state<boolean>(true);

  // Preferred external editor
  let preferredEditor = $state<'cursor' | 'antigravity' | 'code' | 'zed' | 'default'>('code');
  let currentEditorMeta = $derived(getEditorMeta(preferredEditor));

  onMount(() => {
    try {
      const saved = localStorage.getItem('flowgit_preferred_editor');
      if (saved && ['cursor', 'antigravity', 'code', 'zed', 'default'].includes(saved)) {
        preferredEditor = saved as any;
      }
    } catch {}
  });

  // Path segments for breadcrumbs
  let pathSegments = $derived(selectedFilePath ? selectedFilePath.split('/') : []);

  // Track unsaved modifications
  let hasUnsavedChanges = $derived(
    editorMode === 'edit' && fileContent !== initialLoadedContent
  );

  // Build Git Status map for quick lookup
  let gitStatusMap = $derived.by(() => {
    const map = new Map<string, { status: FileDeltaStatus; isStaged: boolean }>();
    if (!workingTreeStatus) return map;

    for (const item of workingTreeStatus.staged) {
      map.set(item.path, { status: item.status, isStaged: true });
    }
    for (const item of workingTreeStatus.unstaged) {
      map.set(item.path, { status: item.status, isStaged: false });
    }
    for (const item of workingTreeStatus.untracked) {
      map.set(item.path, { status: 'untracked', isStaged: false });
    }
    for (const item of workingTreeStatus.conflicted) {
      map.set(item.path, { status: 'conflicted', isStaged: false });
    }
    return map;
  });

  // Folders with dirty changes
  let dirtyFolders = $derived.by(() => {
    const folders = new Set<string>();
    for (const [filePath] of gitStatusMap) {
      const parts = filePath.split('/');
      let cur = '';
      for (let i = 0; i < parts.length - 1; i++) {
        cur = cur ? `${cur}/${parts[i]}` : parts[i];
        folders.add(cur);
      }
    }
    return folders;
  });

  // Selected file's git status
  let selectedFileGitStatus = $derived(
    selectedFilePath ? gitStatusMap.get(selectedFilePath) : null
  );

  async function loadDirectory(dirPath: string = '') {
    if (!repoPath) return [];
    try {
      const items = await getTreeEntries(repoPath, dirPath, selectedCommitOid || undefined);
      directoryEntries = {
        ...directoryEntries,
        [dirPath]: items,
      };
      return items;
    } catch (err) {
      console.error('Failed to load directory tree:', err);
      return [];
    }
  }

  async function toggleDirectory(dirPath: string) {
    const next = new Set(expandedDirs);
    if (next.has(dirPath)) {
      next.delete(dirPath);
    } else {
      next.add(dirPath);
      if (!directoryEntries[dirPath]) {
        await loadDirectory(dirPath);
      }
    }
    expandedDirs = next;
  }

  async function revealFileInTree(filePath: string, smoothScroll: boolean = true) {
    if (!filePath || !repoPath) return;
    explorerTab = 'tree';
    isTreeCollapsed = false;
    if (treeSearchQuery) treeSearchQuery = '';

    const cleanPath = filePath.replace(/\\/g, '/').replace(/^\/+/, '');
    const parts = cleanPath.split('/');
    if (parts.length === 0) return;

    // 1. Đảm bảo thư mục gốc đã được nạp
    if (!directoryEntries['']) {
      await loadDirectory('');
    }

    // 2. Thu thập và mở tuần tự tất cả các thư mục cha từ gốc xuống
    const next = new Set(expandedDirs);
    next.add('');

    let current = '';
    for (let i = 0; i < parts.length - 1; i++) {
      current = current ? `${current}/${parts[i]}` : parts[i];
      next.add(current);
      if (!directoryEntries[current]) {
        await loadDirectory(current);
      }
    }

    expandedDirs = next;
    await tick();

    // 3. Cuộn mượt tới phần tử file và kích hoạt hiệu ứng ring highlight kiểu VS Code
    setTimeout(() => {
      const selector = `[data-tree-path="${CSS.escape(cleanPath)}"]`;
      const el = document.querySelector(selector) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ block: 'nearest', behavior: smoothScroll ? 'smooth' : 'auto' });
        el.classList.add('ring-2', 'ring-cyan-500/80', 'ring-offset-1', 'dark:ring-cyan-400');
        setTimeout(() => {
          el.classList.remove('ring-2', 'ring-cyan-500/80', 'ring-offset-1', 'dark:ring-cyan-400');
        }, 1200);
      }
    }, 80);
  }

  async function selectFile(filePath: string, jumpToLine?: number, autoReveal: boolean = true) {
    if (
      hasUnsavedChanges &&
      selectedFilePath &&
      selectedFilePath !== filePath &&
      !window.confirm(localeState.t('explorer.repository.unsavedConfirm', { path: selectedFilePath }))
    ) {
      return;
    }

    selectedFilePath = filePath;
    targetLine = jumpToLine ?? null;
    isContentLoading = true;

    if (autoReveal) {
      void revealFileInTree(filePath);
    }

    try {
      const res = await getFileContent(repoPath, filePath, selectedCommitOid || undefined);
      fileContent = res.content;
      initialLoadedContent = res.content;
      isBinary = res.is_binary;
      fileSize = res.size_bytes;

      if (editorMode === 'diff') {
        await loadHeadDiffContent(filePath);
      }

      if (!res.is_binary) {
        await loadBlame(filePath);
      }
    } catch (err) {
      console.error('Failed to load file content:', err);
      toast.error(localeState.t('explorer.repository.readFileError'), localeState.t('explorer.repository.cannotReadFileMsg', { path: filePath }));
    } finally {
      isContentLoading = false;
    }
  }

  async function loadHeadDiffContent(filePath: string) {
    isDiffLoading = true;
    try {
      const res = await getFileContent(repoPath, filePath, 'HEAD');
      headContentForDiff = res.content;
    } catch {
      headContentForDiff = '';
    } finally {
      isDiffLoading = false;
    }
  }

  async function handleToggleDiffMode() {
    if (editorMode === 'diff') {
      editorMode = 'preview';
    } else {
      editorMode = 'diff';
      if (selectedFilePath) {
        await loadHeadDiffContent(selectedFilePath);
      }
    }
  }

  async function handleSave() {
    if (!selectedFilePath || !repoPath || isBinary) return;
    isSaving = true;
    try {
      await saveFileContent(repoPath, selectedFilePath, fileContent);
      initialLoadedContent = fileContent;
      toast.success(localeState.t('explorer.repository.savedToast'), selectedFilePath);
      // Auto refresh tree to update dirty status
      await refreshTree();
    } catch (err: any) {
      console.error('Save failed:', err);
      toast.error(localeState.t('explorer.repository.saveFileError'), err?.message || err);
    } finally {
      isSaving = false;
    }
  }

  async function loadBlame(filePath: string) {
    if (!repoPath || !filePath) return;
    isBlameLoading = true;
    try {
      blameHunks = await getFileBlame(repoPath, filePath);
    } catch (err: any) {
      blameHunks = [];
      if (showBlame) {
        console.warn('Failed to load blame:', err);
        toast.warning(localeState.t('explorer.repository.blameError'), err?.message || err);
      }
    } finally {
      isBlameLoading = false;
    }
  }

  function toggleBlame() {
    showBlame = !showBlame;
    if (showBlame && selectedFilePath && !isBinary) {
      loadBlame(selectedFilePath);
    }
  }

  async function runGrepSearch() {
    if (!repoPath || !grepQuery.trim()) {
      grepResults = [];
      return;
    }
    isGrepSearching = true;
    try {
      grepResults = await grepRepositoryContent(
        repoPath,
        grepQuery.trim(),
        grepCaseSensitive,
        300
      );
    } catch (err: any) {
      console.error('Grep search failed:', err);
      toast.error(localeState.t('explorer.repository.searchError'), err?.message || err);
    } finally {
      isGrepSearching = false;
    }
  }

  function formatRelativeDate(timestamp: number): string {
    if (!timestamp) return '';
    const now = Math.floor(Date.now() / 1000);
    const diff = now - timestamp;
    if (diff < 60) return localeState.t('common.time.justNow');
    if (diff < 3600) return localeState.t('common.time.shortMinutesAgo', { count: Math.floor(diff / 60) });
    if (diff < 86400) return localeState.t('common.time.shortHoursAgo', { count: Math.floor(diff / 3600) });
    if (diff < 2592000) return localeState.t('common.time.shortDaysAgo', { count: Math.floor(diff / 86400) });
    if (diff < 31536000) return localeState.t('common.time.shortMonthsAgo', { count: Math.floor(diff / 2592000) });
    return localeState.t('common.time.shortYearsAgo', { count: Math.floor(diff / 31536000) });
  }

  async function refreshTree(preserveExpanded: boolean = true) {
    isTreeLoading = true;
    if (!preserveExpanded) {
      expandedDirs = new Set(['']);
      directoryEntries = {};
    }
    await loadDirectory('');
    if (preserveExpanded && expandedDirs.size > 0) {
      const dirsToReload = Array.from(expandedDirs).filter((d) => d !== '');
      for (const d of dirsToReload) {
        await loadDirectory(d);
      }
    }
    if (selectedFilePath) {
      await revealFileInTree(selectedFilePath, false);
    }
    isTreeLoading = false;
  }

  function formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  function copyPath(isAbsolute: boolean = false) {
    if (!selectedFilePath) return;
    const target = isAbsolute ? `${repoPath}/${selectedFilePath}` : selectedFilePath;
    navigator.clipboard.writeText(target);
    toast.info(localeState.t('explorer.repository.copiedPathToast'), target);
  }

  function copyContent() {
    if (!fileContent) return;
    navigator.clipboard.writeText(fileContent);
    toast.info(localeState.t('explorer.repository.copiedContentToast'), localeState.t('explorer.repository.copiedContentMsg'));
  }

  async function handleBreadcrumbClick(index: number) {
    if (!selectedFilePath) return;
    explorerTab = 'tree';
    const subSegments = pathSegments.slice(0, index + 1);
    let current = '';
    const next = new Set(expandedDirs);
    for (const seg of subSegments) {
      current = current ? `${current}/${seg}` : seg;
      next.add(current);
      if (!directoryEntries[current]) {
        await loadDirectory(current);
      }
    }
    expandedDirs = next;
  }

  function getEditorMeta(editor: string) {
    switch (editor) {
      case 'cursor':
        return { name: 'Cursor', icon: Sparkles, color: 'text-indigo-500' };
      case 'antigravity':
        return { name: 'Antigravity', icon: Code, color: 'text-cyan-500' };
      case 'zed':
        return { name: 'Zed', icon: ExternalLink, color: 'text-emerald-500' };
      case 'default':
        return { name: 'App', icon: FileText, color: 'text-zinc-500' };
      case 'code':
      default:
        return { name: 'VS Code', icon: Code, color: 'text-blue-500' };
    }
  }

  async function handleOpenInEditor(editor: 'cursor' | 'antigravity' | 'code' | 'zed' | 'default') {
    if (!selectedFilePath || !repoPath) return;
    showEditorDropdown = false;
    preferredEditor = editor;
    try {
      localStorage.setItem('flowgit_preferred_editor', editor);
    } catch {}
    const fullPath = `${repoPath}/${selectedFilePath}`.replace(/\\/g, '/');
    try {
      await openInExternalEditor(fullPath, editor);
      toast.success(
        localeState.t('explorer.repository.launchEditorSuccess'),
        localeState.t('explorer.repository.launchEditorSuccessMsg', { editor: getEditorMeta(editor).name })
      );
    } catch (err: any) {
      console.error(`Failed to open in ${editor}:`, err);
      toast.error(localeState.t('explorer.repository.launchEditorError'), err?.message || err);
    }
  }

  async function handleRevealInExplorer() {
    if (!selectedFilePath || !repoPath) return;
    const fullPath = `${repoPath}/${selectedFilePath}`.replace(/\\/g, '/');
    try {
      await revealInFileManager(fullPath);
    } catch (err: any) {
      console.error('Failed to reveal file:', err);
      toast.error(localeState.t('explorer.repository.openFolderError'), err?.message || err);
    }
  }

  function getFileIcon(fileName: string) {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (['ts', 'js', 'rs', 'py', 'go', 'c', 'cpp', 'java', 'svelte', 'html', 'css'].includes(ext || '')) {
      return FileCode;
    }
    if (['json', 'yaml', 'yml', 'toml'].includes(ext || '')) {
      return FileJson;
    }
    if (['md', 'txt', 'log'].includes(ext || '')) {
      return FileText;
    }
    return File;
  }

  // Splitter drag logic
  function startDraggingSplitter(e: MouseEvent) {
    e.preventDefault();
    isDraggingSplitter = true;

    function onMouseMove(moveEvent: MouseEvent) {
      const newWidth = Math.max(180, Math.min(650, moveEvent.clientX - 60));
      treeWidth = newWidth;
    }

    function onMouseUp() {
      isDraggingSplitter = false;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    }

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }

  let hasMounted = false;
  let previousCommitOid: string | null = null;

  onMount(() => {
    hasMounted = true;
    if (initialCommitOid) {
      selectedCommitOid = initialCommitOid;
      selectedRefLabel = `Commit: ${initialCommitOid.slice(0, 7)}`;
      previousCommitOid = initialCommitOid;
    }
    void refreshTree(false);
    if (initialFilePath) {
      void selectFile(initialFilePath);
    }

    function handleGlobalKeyDown(e: KeyboardEvent) {
      // Ctrl+B: Toggle file tree
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        isTreeCollapsed = !isTreeCollapsed;
      }
      // Ctrl+E: Toggle edit mode
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        editorMode = editorMode === 'edit' ? 'preview' : 'edit';
      }
    }

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  });

  $effect(() => {
    if (hasMounted && initialFilePath && initialFilePath !== selectedFilePath) {
      void selectFile(initialFilePath);
    }
  });

  $effect(() => {
    if (hasMounted && initialCommitOid !== undefined && initialCommitOid !== selectedCommitOid) {
      selectedCommitOid = initialCommitOid ?? null;
      selectedRefLabel = initialCommitOid
        ? `Commit: ${initialCommitOid.slice(0, 7)}`
        : 'Working Tree (Live Files)';
      previousCommitOid = selectedCommitOid;
      void refreshTree(false);
    }
  });

  $effect(() => {
    if (hasMounted && selectedCommitOid !== previousCommitOid) {
      previousCommitOid = selectedCommitOid;
      void refreshTree(false);
    }
  });
</script>

<div class="h-full w-full flex bg-zinc-50 dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 overflow-hidden select-none font-sans relative">
  <!-- Left Panel: Resizable File Tree Explorer / Grep -->
  <ExplorerSidebar
    {treeWidth}
    bind:isTreeCollapsed
    {isDraggingSplitter}
    bind:explorerTab
    bind:selectedCommitOid
    bind:selectedRefLabel
    {isTreeLoading}
    {directoryEntries}
    {expandedDirs}
    {dirtyFolders}
    bind:treeSearchQuery
    bind:grepQuery
    bind:grepCaseSensitive
    {grepResults}
    {isGrepSearching}
    {selectedFilePath}
    {gitStatusMap}
    onOpenRefPicker={() => (isRefPickerOpen = true)}
    {onSelectCommit}
    onRevealFile={(p) => revealFileInTree(p)}
    onRefreshTree={() => refreshTree(true)}
    onToggleDirectory={(d) => toggleDirectory(d)}
    onSelectFile={(p, line, autoReveal) => selectFile(p, line, autoReveal)}
    onContextMenu={(e, p) => (contextMenu = { x: e.clientX, y: e.clientY, path: p })}
    onRunGrepSearch={runGrepSearch}
    onStartDraggingSplitter={startDraggingSplitter}
    {getFileIcon}
    {formatBytes}
  />

  <!-- Right Panel: Monaco Code Viewer / Editor (Full Screen) -->
  <div class="@container flex-1 h-full flex flex-col overflow-hidden bg-white dark:bg-zinc-950 min-w-0">
    {#if selectedFilePath}
      <!-- File Code Header -->
      <ExplorerFileHeader
        {selectedFilePath}
        {pathSegments}
        {fileSize}
        {selectedFileGitStatus}
        {hasUnsavedChanges}
        {isMarkdownFile}
        {isBinary}
        bind:editorMode
        bind:markdownViewMode
        {isSaving}
        bind:wordWrap
        bind:minimap
        {showBlame}
        {preferredEditor}
        {currentEditorMeta}
        bind:showEditorDropdown
        bind:showMoreDropdown
        onCopyPath={(isAbs) => copyPath(isAbs)}
        onCopyContent={copyContent}
        onBreadcrumbClick={(idx) => handleBreadcrumbClick(idx)}
        onToggleDiffMode={handleToggleDiffMode}
        onSave={handleSave}
        onToggleBlame={toggleBlame}
        onOpenFileHistory={() => (showFileHistory = true)}
        onOpenInEditor={(ed) => handleOpenInEditor(ed)}
        onRevealInExplorer={handleRevealInExplorer}
        {onStageFile}
        {onUnstageFile}
        {onDiscardFile}
        {onNukeFile}
        {formatBytes}
      />

      <!-- Editor Content Area -->
      <div class="flex-1 relative overflow-hidden">
        {#if isContentLoading}
          <div class="h-full flex flex-col items-center justify-center text-zinc-500 gap-2">
            <div class="w-6 h-6 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin"></div>
            <span class="text-xs">{localeState.t('explorer.repository.loadingEditor')}</span>
          </div>
        {:else if isBinary}
          <div class="h-full flex flex-col items-center justify-center text-zinc-500 gap-3 select-none">
            <Binary class="w-12 h-12 text-cyan-600 dark:text-cyan-400 opacity-60" />
            <div class="text-center">
              <p class="text-sm font-semibold text-zinc-800 dark:text-zinc-300">{localeState.t('explorer.repository.binaryTitle')}</p>
              <p class="text-xs text-zinc-500 dark:text-zinc-600 mt-1">{localeState.t('explorer.repository.binaryDesc')}</p>
              <button
                onclick={handleRevealInExplorer}
                class="mt-4 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-semibold cursor-pointer transition-colors"
              >
                {localeState.t('explorer.repository.revealFileExplorer')}
              </button>
            </div>
          </div>
        {:else if editorMode === 'diff'}
          <!-- Monaco Diff Editor vs HEAD -->
          {#if isDiffLoading}
            <div class="h-full flex flex-col items-center justify-center text-zinc-500 gap-2">
              <div class="w-6 h-6 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin"></div>
              <span class="text-xs">{localeState.t('explorer.repository.calculatingDiffHead')}</span>
            </div>
          {:else}
            <div class="w-full h-full">
              <MonacoDiffEditor
                originalContent={headContentForDiff}
                modifiedContent={fileContent}
                filePath={selectedFilePath}
                viewMode="split"
                {minimap}
              />
            </div>
          {/if}
        {:else if isMarkdownFile && editorMode === 'preview' && markdownViewMode === 'rich'}
          <!-- Rich Markdown Viewer Mode -->
          <div class="w-full h-full overflow-y-auto px-6 py-8 md:px-12 md:py-10 bg-white dark:bg-zinc-950">
            <div class="max-w-4xl mx-auto">
              <MarkdownViewer content={fileContent} />
            </div>
          </div>
        {:else}
          <!-- Standard Monaco Editor (Preview or Quick Edit) -->
          <div class="w-full h-full flex overflow-hidden">
            {#if showBlame}
              <ExplorerBlamePanel
                {blameHunks}
                {isBlameLoading}
                {onSelectCommit}
                {formatRelativeDate}
              />
            {/if}

            <div class="flex-1 min-w-0 h-full">
              <MonacoEditor
                content={fileContent}
                filePath={selectedFilePath}
                readOnly={editorMode !== 'edit'}
                {wordWrap}
                {minimap}
                {targetLine}
                {blameHunks}
                showInlineBlame={showInlineBlame || showBlame}
                onChange={(val) => (fileContent = val)}
                onSave={handleSave}
              />
            </div>
          </div>
        {/if}
      </div>
    {:else}
      <!-- Empty state when no file is selected -->
      <div class="h-full flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-500 gap-3 select-none">
        <FolderGit2 class="w-10 h-10 text-zinc-300 dark:text-zinc-700" />
        <div class="text-center space-y-1">
          <p class="text-xs text-zinc-600 dark:text-zinc-400 font-medium">{localeState.t('explorer.repository.emptyPrompt')}</p>
          <p class="text-[11px] text-zinc-400 dark:text-zinc-600">{localeState.t('explorer.repository.emptyEngine')}</p>
        </div>
      </div>
    {/if}
  </div>
</div>

<!-- Ref Picker Modal -->
<RefPickerModal
  isOpen={isRefPickerOpen}
  {selectedCommitOid}
  currentBranchName={branches.find((b) => b.is_head)?.shorthand || 'HEAD'}
  {branches}
  {tags}
  {commits}
  onSelect={(target) => {
    selectedCommitOid = target.commitOid;
    selectedRefLabel = target.label;
  }}
  onClose={() => (isRefPickerOpen = false)}
/>

<!-- File Context Menu -->
{#if contextMenu}
  <ExplorerContextMenu
    {contextMenu}
    gitStatus={gitStatusMap.get(contextMenu.path)}
    {showBlame}
    onClose={() => (contextMenu = null)}
    onSelectFile={(p) => selectFile(p)}
    onOpenInEditor={(ed) => handleOpenInEditor(ed)}
    onRevealInExplorer={() => handleRevealInExplorer()}
    onViewHistory={(p) => {
      selectFile(p);
      showFileHistory = true;
    }}
    onToggleBlame={() => toggleBlame()}
    {onStageFile}
    {onUnstageFile}
    {onDiscardFile}
    {onNukeFile}
  />
{/if}

<!-- File History Modal -->
<FileHistoryModal
  isOpen={showFileHistory}
  {repoPath}
  filePath={selectedFilePath}
  onClose={() => (showFileHistory = false)}
  {onSelectCommit}
/>
