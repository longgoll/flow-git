<script lang="ts">
  import type { FileDiffDetail, SemanticDiffResult } from "../types";
  import { localeState } from "../state/localeState.svelte";
  import { pullLfsFiles, getSemanticDiff } from "../api";
  import MonacoDiffEditor from "./MonacoDiffEditor.svelte";
  import MonacoEditor from "./MonacoEditor.svelte";
  import DiffToolbar from "./diff/DiffToolbar.svelte";
  import DiffHunkRenderer from "./diff/DiffHunkRenderer.svelte";
  import {
    Trash2,
    FileCode,
    Check,
    Binary,
    Sparkles,
    Database,
    Download,
  } from "@lucide/svelte";
  import { toast } from "../state/toastState.svelte";

  interface Props {
    diffDetail: FileDiffDetail | null;
    isLoading?: boolean;
    ignoreWhitespace?: boolean;
    repoPath?: string;
    isPanelCollapsed?: boolean;
    isMobileView?: boolean;
    onTogglePanel?: () => void;
    onBackToFiles?: () => void;
    onToggleIgnoreWhitespace?: () => void;
    onStageHunk?: (hunkIndex: number) => void;
    onUnstageHunk?: (hunkIndex: number) => void;
    onStageFile?: () => void;
    onUnstageFile?: () => void;
    onDiscardFile?: () => void;
  }

  let {
    diffDetail,
    isLoading = false,
    ignoreWhitespace = $bindable(false),
    repoPath = "",
    isPanelCollapsed = false,
    isMobileView = false,
    onTogglePanel,
    onBackToFiles,
    onToggleIgnoreWhitespace,
    onStageHunk,
    onUnstageHunk,
    onStageFile,
    onUnstageFile,
    onDiscardFile,
  }: Props = $props();

  let isMaximized = $state<boolean>(false);
  let contentMode = $state<"diff" | "full">("diff");
  let viewMode = $state<"unified" | "split">("unified");
  let diffEngine = $state<"monaco" | "hunks">("monaco");
  let isPullingLfs = $state(false);
  let copiedFullContent = $state(false);
  let semanticDiff = $state<SemanticDiffResult | null>(null);

  $effect(() => {
    const p = diffDetail?.path;
    const orig = diffDetail?.original_content;
    const modif = diffDetail?.modified_content;
    const totalLen = (orig?.length ?? 0) + (modif?.length ?? 0);
    if (
      p &&
      repoPath &&
      !diffDetail?.is_binary &&
      totalLen > 0 &&
      totalLen <= 500_000
    ) {
      getSemanticDiff(
        repoPath,
        p,
        diffDetail.is_staged,
        orig ?? undefined,
        modif ?? undefined,
      )
        .then((res) => {
          semanticDiff = res;
        })
        .catch(() => {
          semanticDiff = null;
        });
    } else {
      semanticDiff = null;
    }
  });

  let fullFileContent = $derived(
    diffDetail?.modified_content ?? diffDetail?.original_content ?? "",
  );
  let isDeletedInCommit = $derived(
    diffDetail
      ? !diffDetail.modified_content && !!diffDetail.original_content
      : false,
  );
  let fullFileLineCount = $derived(
    fullFileContent ? fullFileContent.split("\n").length : 0,
  );

  function copyFullFile() {
    if (!fullFileContent) return;
    navigator.clipboard.writeText(fullFileContent);
    copiedFullContent = true;
    toast.info(
      localeState.t("diff.copyFullFileTooltip"),
      localeState.t("diff.copiedFullFileToast"),
    );
    setTimeout(() => (copiedFullContent = false), 2000);
  }

  function formatBytes(bytes: number) {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }

  let lfsPointerInfo = $derived.by(() => {
    if (!diffDetail) return null;
    const content =
      diffDetail.modified_content || diffDetail.original_content || "";
    let text = content;
    if (!text && diffDetail.hunks && diffDetail.hunks.length > 0) {
      text = diffDetail.hunks
        .flatMap((h) => h.lines.map((l) => l.content))
        .join("\n");
    }
    if (text && text.includes("version https://git-lfs.github.com/spec/v1")) {
      const oidMatch = text.match(/oid sha256:([0-9a-fA-F]{64})/);
      const sizeMatch = text.match(/size (\d+)/);
      const sizeBytes = sizeMatch ? parseInt(sizeMatch[1], 10) : 0;
      return {
        oid: oidMatch ? oidMatch[1] : "",
        size: sizeBytes,
        sizeFormatted: formatBytes(sizeBytes),
      };
    }
    return null;
  });

  async function handlePullLfsFile() {
    if (!diffDetail || !repoPath) return;
    isPullingLfs = true;
    try {
      await pullLfsFiles(repoPath, diffDetail.path);
      toast.success(
        localeState.t("diff.lfsPointerDetected"),
        localeState.t("diff.lfsPullSuccess"),
      );
    } catch (e: any) {
      toast.error(localeState.t("diff.lfsPullError"), e?.toString() || "");
    } finally {
      isPullingLfs = false;
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === "Escape" && isMaximized) {
      isMaximized = false;
    }
  }}
/>

<div
  class="h-full flex flex-col bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 select-text overflow-hidden font-mono text-xs transition-all {isMaximized
    ? 'fixed inset-0 z-50 bg-white dark:bg-zinc-950 shadow-2xl'
    : ''}"
>
  <DiffToolbar
    {diffDetail}
    bind:contentMode
    bind:viewMode
    bind:diffEngine
    bind:ignoreWhitespace
    bind:isMaximized
    {isPanelCollapsed}
    {isMobileView}
    {fullFileLineCount}
    {copiedFullContent}
    hasStageHandlers={Boolean(onStageFile || onUnstageFile || onDiscardFile)}
    {onTogglePanel}
    {onBackToFiles}
    {onToggleIgnoreWhitespace}
    {onStageFile}
    {onUnstageFile}
    {onDiscardFile}
    onCopyFullFile={copyFullFile}
  />

  <!-- LFS Pointer Detection Banner -->
  {#if lfsPointerInfo}
    <div class="px-4 py-2.5 bg-sky-50 dark:bg-sky-950/50 border-b border-sky-200 dark:border-sky-800/60 flex items-center justify-between gap-3 text-xs select-none shrink-0">
      <div class="flex items-center gap-2.5 text-sky-900 dark:text-sky-200">
        <div class="p-1.5 rounded-lg bg-sky-100 dark:bg-sky-900/60 text-sky-600 dark:text-sky-400">
          <Database class="w-4 h-4" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <span class="font-bold">{localeState.t("diff.lfsPointerDetected")}</span>
            <span class="px-1.5 py-0.5 rounded text-[10px] bg-sky-200/80 dark:bg-sky-800/60 text-sky-800 dark:text-sky-200 font-mono font-semibold">
              {localeState.t("diff.lfsPointerSize", { size: lfsPointerInfo.sizeFormatted })}
            </span>
          </div>
          <p class="text-[11px] text-sky-700 dark:text-sky-300 mt-0.5">
            {localeState.t("diff.lfsPointerDesc")}
          </p>
        </div>
      </div>

      {#if repoPath}
        <button
          onclick={handlePullLfsFile}
          disabled={isPullingLfs}
          class="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-medium flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50"
        >
          <Download class="w-3.5 h-3.5 {isPullingLfs ? 'animate-bounce' : ''}" />
          <span>{isPullingLfs ? localeState.t("diff.lfsPulling") : localeState.t("diff.lfsPullButton")}</span>
        </button>
      {/if}
    </div>
  {/if}

  <!-- Semantic Diff (AST) Move Detection & Entity Summary Banner -->
  {#if semanticDiff && semanticDiff.has_semantic_data && (semanticDiff.moves.length > 0 || semanticDiff.modified_symbols.length > 0)}
    <div class="px-3.5 py-2 bg-gradient-to-r from-cyan-50 via-indigo-50/80 to-purple-50/70 dark:from-cyan-950/40 dark:via-indigo-950/30 dark:to-purple-950/20 border-b border-cyan-200 dark:border-cyan-800/40 flex items-center justify-between gap-3 text-xs select-none shrink-0">
      <div class="flex items-center gap-2.5 min-w-0">
        <div class="p-1 rounded-md bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-400 border border-cyan-300/80 dark:border-cyan-500/30 shrink-0">
          <Sparkles class="w-3.5 h-3.5" />
        </div>
        <div class="min-w-0 flex items-center gap-2 flex-wrap">
          {#if semanticDiff.moves.length > 0}
            <span class="px-2 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 font-semibold text-[11px] border border-cyan-300 dark:border-cyan-500/40 flex items-center gap-1 shrink-0">
              <span>📦</span>
              {localeState.t("diff.movesDetectedBadge", { count: semanticDiff.moves.length })}
            </span>
          {/if}
          <span class="text-zinc-700 dark:text-zinc-300 text-[11px] truncate">
            {localeState.t("diff.semanticSummary", { summary: semanticDiff.summary })}
          </span>
        </div>
      </div>

      {#if semanticDiff.moves.length > 0}
        <div class="flex items-center gap-1.5 shrink-0 overflow-x-auto max-w-[50%]">
          {#each semanticDiff.moves as move}
            <div class="flex items-center gap-1 px-2 py-0.5 rounded bg-white/80 dark:bg-cyan-950/80 border border-cyan-200 dark:border-cyan-800/60 text-[10px] font-mono text-cyan-900 dark:text-cyan-200 shrink-0">
              <span class="font-bold text-cyan-700 dark:text-cyan-300">{move.symbol_name}</span>
              <span class="text-zinc-500 dark:text-zinc-400">L{move.old_start_line} ➔ L{move.new_start_line}</span>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  {/if}

  <!-- Diff Content Area -->
  <div class="flex-1 overflow-auto relative">
    {#if diffDetail && !diffDetail.is_binary && (diffDetail.original_content != null || diffDetail.modified_content != null)}
      <div
        class={[
          "w-full h-full",
          (isLoading ||
            contentMode !== "diff" ||
            diffDetail.hunks.length === 0 ||
            diffEngine !== "monaco") &&
            "hidden",
        ]}
      >
        <MonacoDiffEditor
          originalContent={diffDetail.original_content ?? ""}
          modifiedContent={diffDetail.modified_content ?? ""}
          filePath={diffDetail.path}
          {viewMode}
          ignoreTrimWhitespace={ignoreWhitespace}
        />
      </div>
    {/if}

    {#if isLoading}
      <div class="h-full flex flex-col items-center justify-center text-zinc-500 gap-2">
        <div class="w-6 h-6 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin"></div>
        <span class="text-xs">{localeState.t("diff.generatingDiff")}</span>
      </div>
    {:else if !diffDetail}
      <div class="h-full flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-600 gap-3 select-none">
        <FileCode class="w-12 h-12 opacity-30 stroke-[1.5]" />
        <div class="text-center">
          <p class="text-xs font-semibold text-zinc-600 dark:text-zinc-400">{localeState.t("diff.selectFilePrompt")}</p>
          <p class="text-[11px] text-zinc-400 dark:text-zinc-600 mt-0.5">{localeState.t("diff.selectFileDesc")}</p>
        </div>
      </div>
    {:else if diffDetail.is_binary}
      <div class="h-full flex flex-col items-center justify-center text-zinc-500 gap-2 select-none">
        <Binary class="w-10 h-10 text-cyan-600 dark:text-cyan-400 opacity-60" />
        <span class="text-xs font-medium text-zinc-700 dark:text-zinc-300">{localeState.t("diff.binaryNotice")}</span>
      </div>
    {:else if contentMode === "full"}
      <div class="w-full h-full flex flex-col min-h-0 overflow-hidden">
        {#if isDeletedInCommit}
          <div class="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-900/50 flex items-center gap-2 text-rose-700 dark:text-rose-300 text-[11px] shrink-0 select-none">
            <Trash2 class="w-3.5 h-3.5 shrink-0" />
            <span>{localeState.t("diff.deletedNotice")}</span>
          </div>
        {/if}
        <div class="flex-1 min-h-0 overflow-hidden">
          <MonacoEditor
            content={fullFileContent}
            filePath={diffDetail.path}
            readOnly={true}
            minimap={true}
            wordWrap="on"
          />
        </div>
      </div>
    {:else if diffDetail.hunks.length === 0}
      <div class="h-full flex flex-col items-center justify-center text-zinc-500 gap-2 select-none">
        <Check class="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
        <span class="text-xs text-zinc-600 dark:text-zinc-400">{localeState.t("diff.noDifferences")}</span>
      </div>
    {:else if diffEngine === "monaco" && ((diffDetail.original_content !== undefined && diffDetail.original_content !== null) || (diffDetail.modified_content !== undefined && diffDetail.modified_content !== null))}
      <!-- Rendered via persistent MonacoDiffEditor above -->
    {:else}
      <DiffHunkRenderer
        {diffDetail}
        {viewMode}
        {onStageHunk}
        {onUnstageHunk}
      />
    {/if}
  </div>
</div>
