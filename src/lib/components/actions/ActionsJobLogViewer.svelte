<script lang="ts">
  import {
    Check,
    CheckCircle2,
    ChevronDown,
    Circle,
    Copy,
    Download,
    ExternalLink,
    FileText,
    RefreshCw,
    Search,
    Terminal,
    X,
    XCircle,
  } from '@lucide/svelte';
  import type { GitHubWorkflowJob } from '../../types';
  import { localeState } from '../../state/localeState.svelte';

  export interface LogLineItem {
    lineNumber: number;
    text: string;
    raw: string;
    isCommand?: boolean;
    isError?: boolean;
    isWarn?: boolean;
  }

  interface Props {
    selectedJob: GitHubWorkflowJob;
    jobLogs: string;
    logError?: string | null;
    isLoadingLogs: boolean;
    expandedStepNumbers: Set<number>;
    searchLogsQuery: string;
    logDisplayMode: 'steps' | 'raw';
    copiedLogs: boolean;
    filteredLogLines: LogLineItem[];
    stepLogsMap: Map<number, LogLineItem[]>;
    formatTimeAgo: (iso: string) => string;
    formatDuration: (start?: string | null, end?: string | null) => string;
    onToggleStep: (stepNum: number) => void;
    onToggleAllSteps: () => void;
    onToggleDisplayMode: () => void;
    onDownloadLog: () => void;
    onCopyJobLogs: () => void;
  }

  let {
    selectedJob,
    jobLogs,
    logError = null,
    isLoadingLogs,
    expandedStepNumbers,
    searchLogsQuery = $bindable(),
    logDisplayMode,
    copiedLogs,
    filteredLogLines,
    stepLogsMap,
    formatTimeAgo,
    formatDuration,
    onToggleStep,
    onToggleAllSteps,
    onToggleDisplayMode,
    onDownloadLog,
    onCopyJobLogs,
  }: Props = $props();
</script>

<div class="flex flex-col h-full overflow-hidden">
  <!-- Job Header Bar -->
  <div class="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#0d1117] flex flex-wrap items-center justify-between gap-4">
    <div>
      <h2 class="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100">
        {selectedJob.name}
      </h2>
      <div class="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 flex items-center gap-2">
        {#if selectedJob.status === 'in_progress'}
          <span class="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-semibold">
            <span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            {localeState.t('githubActions.startedAgo', { time: formatTimeAgo(selectedJob.started_at) })}
          </span>
        {:else}
          <span>
            {localeState.t('githubActions.completedIn', { duration: formatDuration(selectedJob.started_at, selectedJob.completed_at) })}
          </span>
        {/if}
      </div>
    </div>

    <!-- Right Toolset -->
    <div class="flex items-center gap-2 flex-wrap shrink-0">
      <div class="relative w-48 sm:w-60">
        <Search class="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          bind:value={searchLogsQuery}
          placeholder={localeState.t('githubActions.searchLogs')}
          class="w-full pl-8 pr-7 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 rounded-md focus:outline-none focus:border-violet-500 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 shadow-2xs font-mono"
        />
        {#if searchLogsQuery}
          <button
            type="button"
            onclick={() => (searchLogsQuery = '')}
            class="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
            title="Clear search"
          >
            <X class="w-3 h-3" />
          </button>
        {/if}
      </div>

      {#if logDisplayMode === 'steps' && selectedJob.steps && selectedJob.steps.length > 0}
        <button
          type="button"
          onclick={onToggleAllSteps}
          class="h-8 px-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
          title={expandedStepNumbers.size === selectedJob.steps.length ? localeState.t('githubActions.collapseAll') : localeState.t('githubActions.expandAll')}
        >
          <ChevronDown class="w-3.5 h-3.5 text-zinc-400 {expandedStepNumbers.size === selectedJob.steps.length ? 'rotate-180' : ''} transition-transform" />
          <span>{expandedStepNumbers.size === selectedJob.steps.length ? localeState.t('githubActions.collapseAll') : localeState.t('githubActions.expandAll')}</span>
        </button>
      {/if}

      <button
        type="button"
        onclick={onToggleDisplayMode}
        class="h-8 px-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
        title={logDisplayMode === 'steps' ? localeState.t('githubActions.rawLog') : localeState.t('githubActions.stepsView')}
      >
        {#if logDisplayMode === 'steps'}
          <Terminal class="w-3.5 h-3.5 text-violet-500" />
          <span>{localeState.t('githubActions.rawLog')}</span>
        {:else}
          <FileText class="w-3.5 h-3.5 text-violet-500" />
          <span>{localeState.t('githubActions.stepsView')}</span>
        {/if}
      </button>

      <button
        type="button"
        onclick={onDownloadLog}
        disabled={!jobLogs}
        class="h-8 px-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs disabled:opacity-40"
        title={localeState.t('githubActions.downloadLog')}
      >
        <Download class="w-3.5 h-3.5 text-zinc-400" />
      </button>

      <button
        type="button"
        onclick={onCopyJobLogs}
        disabled={!jobLogs}
        class="h-8 px-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs disabled:opacity-40"
        title={localeState.t('githubActions.copyLogs')}
      >
        {#if copiedLogs}
          <Check class="w-3.5 h-3.5 text-emerald-500" />
        {:else}
          <Copy class="w-3.5 h-3.5 text-zinc-400" />
        {/if}
      </button>

      <a
        href={selectedJob.html_url}
        target="_blank"
        rel="noreferrer"
        class="p-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
        title="View Job on GitHub"
      >
        <ExternalLink class="w-3.5 h-3.5" />
      </a>
    </div>
  </div>

  <!-- Main Log Viewer Content Area -->
  <div class="flex-1 overflow-y-auto p-4 sm:p-6 bg-zinc-50 dark:bg-[#0d1117]">
    {#if isLoadingLogs}
      <div class="flex flex-col items-center justify-center p-12 text-zinc-400 gap-2">
        <RefreshCw class="w-6 h-6 animate-spin text-violet-500" />
        <span class="text-xs">{localeState.t('githubActions.loadingLogs')}</span>
      </div>
    {:else if logError}
      <div class="max-w-2xl mx-auto mt-6 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/30 p-5 text-center space-y-2">
        <div class="flex items-center justify-center gap-2 text-rose-600 dark:text-rose-400 font-semibold text-sm">
          <XCircle class="w-4 h-4 shrink-0" />
          <span>{localeState.t('githubActions.logFetchError')}</span>
        </div>
        <p class="text-xs text-rose-700/80 dark:text-rose-300/80 font-mono break-words">
          {logError}
        </p>
      </div>
    {:else if logDisplayMode === 'raw'}
      <div class="rounded-xl overflow-hidden border border-zinc-800 bg-zinc-950 font-mono text-[11px] leading-relaxed p-4 shadow-inner max-h-[calc(100vh-270px)] overflow-y-auto select-text">
        {#if filteredLogLines.length === 0}
          <div class="text-zinc-500 italic py-4 text-center">
            {localeState.t('githubActions.noLogsAvailable')}
          </div>
        {:else}
          {#each filteredLogLines as line (line.lineNumber)}
            <div class="flex items-start hover:bg-zinc-900/60 px-1 rounded transition-colors group">
              <span class="text-zinc-600 w-12 text-right pr-3 select-none shrink-0 group-hover:text-zinc-400">
                {line.lineNumber}
              </span>
              <span class="break-all flex-1 {line.isCommand ? 'text-cyan-400 font-semibold' : line.isError ? 'text-rose-400 font-semibold' : line.isWarn ? 'text-amber-400' : 'text-zinc-300'}">
                {line.text}
              </span>
            </div>
          {/each}
        {/if}
      </div>
    {:else}
      <div class="space-y-2 max-w-5xl mx-auto">
        {#if !selectedJob.steps || selectedJob.steps.length === 0}
          <div class="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 p-8 text-center text-zinc-400 text-xs italic">
            {localeState.t('githubActions.noLogsAvailable')}
          </div>
        {:else}
          {#each selectedJob.steps as step (step.number)}
            {const isExpanded = $derived(expandedStepNumbers.has(step.number))}
            {const stepLines = $derived(stepLogsMap.get(step.number) || [])}
            {const displayLines = $derived(searchLogsQuery.trim() ? stepLines.filter((l) => l.text.toLowerCase().includes(searchLogsQuery.toLowerCase().trim())) : stepLines)}

            <div class="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-[#161b22] transition-colors shadow-2xs">
              <button
                type="button"
                onclick={() => onToggleStep(step.number)}
                class="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer {isExpanded ? 'bg-zinc-50/80 dark:bg-zinc-800/40 border-b border-zinc-200 dark:border-zinc-800' : ''}"
              >
                <div class="flex items-center gap-2.5 min-w-0 flex-1">
                  <div class="shrink-0">
                    {#if step.status === 'in_progress'}
                      <RefreshCw class="w-3.5 h-3.5 text-amber-500 animate-spin" />
                    {:else if step.conclusion === 'success'}
                      <CheckCircle2 class="w-3.5 h-3.5 text-emerald-500" />
                    {:else if step.conclusion === 'failure'}
                      <XCircle class="w-3.5 h-3.5 text-rose-500" />
                    {:else}
                      <Circle class="w-3.5 h-3.5 text-zinc-400" />
                    {/if}
                  </div>
                  <span class="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {step.name}
                  </span>
                </div>

                <div class="flex items-center gap-3 shrink-0">
                  {#if step.started_at && step.completed_at}
                    <span class="text-[11px] font-mono text-zinc-400">
                      {formatDuration(step.started_at, step.completed_at)}
                    </span>
                  {/if}
                  <ChevronDown class="w-3.5 h-3.5 text-zinc-400 transition-transform {isExpanded ? 'rotate-180' : ''}" />
                </div>
              </button>

              {#if isExpanded}
                <div class="bg-zinc-950 font-mono text-[11px] leading-relaxed p-4 select-text overflow-x-auto max-h-96">
                  {#if step.conclusion === 'skipped'}
                    <div class="text-zinc-500 italic py-2">
                      {localeState.t('githubActions.stepSkipped')}
                    </div>
                  {:else if step.status === 'in_progress' && displayLines.length === 0}
                    <div class="text-amber-400/80 italic py-2 flex items-center gap-2">
                      <RefreshCw class="w-3.5 h-3.5 animate-spin" />
                      <span>{localeState.t('githubActions.stepRunningNotice')}</span>
                    </div>
                  {:else if displayLines.length === 0}
                    <div class="text-zinc-600 italic py-2">
                      {localeState.t('githubActions.noStepOutput')}
                    </div>
                  {:else}
                    {#each displayLines as line (line.lineNumber)}
                      <div class="flex items-start hover:bg-zinc-900/60 px-1 rounded transition-colors group">
                        <span class="text-zinc-600 w-10 text-right pr-3 select-none shrink-0 group-hover:text-zinc-400">
                          {line.lineNumber}
                        </span>
                        <span class="break-all flex-1 {line.isCommand ? 'text-cyan-400 font-semibold' : line.isError ? 'text-rose-400 font-semibold' : line.isWarn ? 'text-amber-400' : 'text-zinc-300'}">
                          {line.text}
                        </span>
                      </div>
                    {/each}
                  {/if}
                </div>
              {/if}
            </div>
          {/each}
        {/if}
      </div>
    {/if}
  </div>
</div>
