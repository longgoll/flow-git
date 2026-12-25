<script lang="ts">
  import { onMount } from 'svelte';
  import { Activity, X } from '@lucide/svelte';
  import type { RepoState } from '../state/repoState.svelte';
  import type { FileChurnInfo } from '../types';
  import { getRepoFileChurn } from '../api/repo';
  import { localeState } from '../state/localeState.svelte';
  import InsightsContributorsTab from './insights/InsightsContributorsTab.svelte';
  import InsightsHotspotsTab from './insights/InsightsHotspotsTab.svelte';
  import InsightsOverviewAndHeatmap from './insights/InsightsOverviewAndHeatmap.svelte';
  import InsightsActivityHabits from './insights/InsightsActivityHabits.svelte';
  import {
    computeContributors,
    computeHeatmapData,
    computeMonthlyTimeline,
    computePunchCard,
    computeTimeOfDayStats,
    computeWeekdayStats,
  } from './insights/insightsAnalytics';

  interface Props {
    repo: RepoState;
    onClose: () => void;
  }

  let { repo, onClose }: Props = $props();

  type TabType = 'overview' | 'activity' | 'contributors' | 'hotspots';
  let activeTab = $state<TabType>('overview');

  let commits = $derived(repo.rawCommits || []);
  let totalCommits = $derived(commits.length);
  let selectedAuthorFilter = $state<string | null>(null);

  let filteredCommits = $derived.by(() => {
    if (!selectedAuthorFilter) return commits;
    return commits.filter((c) => {
      const email = (c.author_email || '').toLowerCase().trim();
      const name = (c.author_name || '').toLowerCase().trim();
      return email === selectedAuthorFilter || name === selectedAuthorFilter;
    });
  });

  let contributors = $derived(computeContributors(commits));
  let heatmapData = $derived(computeHeatmapData(filteredCommits));
  let punchCard = $derived(computePunchCard(filteredCommits));
  let timeOfDayStats = $derived(computeTimeOfDayStats(filteredCommits));
  let weekdayStats = $derived(computeWeekdayStats(filteredCommits));
  let monthlyTimeline = $derived(computeMonthlyTimeline(filteredCommits));

  let repoAgeStr = $derived.by(() => {
    if (commits.length === 0) return '—';
    const timestamps = commits.map((c) => c.timestamp).filter(Boolean) as number[];
    if (timestamps.length === 0) return '—';
    const oldest = Math.min(...timestamps);
    const newest = Math.max(...timestamps);
    const days = Math.floor((newest - oldest) / 86400);
    if (days < 30) return localeState.t('common.modals.insightsDays', { count: days });
    if (days < 365) return localeState.t('common.modals.insightsMonths', { count: Math.floor(days / 30) });
    return localeState.t('common.modals.insightsYears', { count: (days / 365).toFixed(1) });
  });

  let fileHotspots = $state<FileChurnInfo[]>([]);
  let isLoadingHotspots = $state(false);
  let hotspotSearchQuery = $state('');

  async function loadFileHotspots() {
    if (!repo.repoSummary?.path) return;
    isLoadingHotspots = true;
    try {
      fileHotspots = await getRepoFileChurn(repo.repoSummary.path, 500);
    } catch (e) {
      console.error('Failed to load file churn hotspots:', e);
    } finally {
      isLoadingHotspots = false;
    }
  }

  let filteredHotspots = $derived.by(() => {
    if (!hotspotSearchQuery.trim()) return fileHotspots;
    const q = hotspotSearchQuery.toLowerCase().trim();
    return fileHotspots.filter((f) => f.path.toLowerCase().includes(q));
  });

  let maxHotspotChanges = $derived(fileHotspots.reduce((max, f) => Math.max(max, f.changes_count), 1));

  onMount(() => {
    loadFileHotspots();
  });

  function formatDate(ts: number) {
    if (!ts) return '—';
    return new Date(ts * 1000).toLocaleDateString();
  }
</script>

<div
  class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-xs p-4 animate-in fade-in duration-200 select-none font-sans"
  role="dialog"
  aria-modal="true"
>
  <div
    class="w-full max-w-5xl h-[88vh] bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-zinc-900 dark:text-zinc-100"
  >
    <!-- Header with Studio Tab Navigation -->
    <div class="px-6 py-3.5 border-b border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/80 dark:bg-zinc-900/50 flex items-center justify-between shrink-0">
      <div class="flex items-center gap-3">
        <div class="p-2.5 rounded-xl bg-gradient-to-br from-cyan-500/20 to-teal-500/20 border border-cyan-300 dark:border-cyan-700/60 text-cyan-600 dark:text-cyan-400 shadow-xs">
          <Activity class="w-5 h-5" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h2 class="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {localeState.t('insights.title')}
            </h2>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-300 border border-cyan-300/60 dark:border-cyan-700/60">
              {localeState.t('insights.badge')}
            </span>
          </div>
          <p class="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            {localeState.t('insights.subtitle')}
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <div class="flex items-center p-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-800/60 border border-zinc-300/50 dark:border-zinc-700/50 text-xs">
          {#each (['overview', 'activity', 'contributors', 'hotspots'] as const) as tabKey}
            <button
              onclick={() => (activeTab = tabKey)}
              class="px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer {activeTab === tabKey ? 'bg-white dark:bg-zinc-900 text-cyan-600 dark:text-cyan-400 shadow-xs' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'}"
            >
              {localeState.t(`insights.tab${tabKey.charAt(0).toUpperCase() + tabKey.slice(1)}` as any)}
            </button>
          {/each}
        </div>

        <button
          onclick={onClose}
          class="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors cursor-pointer"
          title={localeState.t('insights.close')}
        >
          <X class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Scrollable Body -->
    <div class="flex-1 overflow-y-auto p-6 space-y-6">
      {#if activeTab === 'overview' || activeTab === 'activity'}
        <InsightsOverviewAndHeatmap
          {totalCommits}
          contributorsCount={contributors.length}
          branchesCount={repo.branches.length}
          {repoAgeStr}
          {selectedAuthorFilter}
          {heatmapData}
          {monthlyTimeline}
          showMonthlyTimeline={activeTab === 'overview'}
        />
      {/if}

      {#if activeTab === 'activity'}
        <InsightsActivityHabits
          {punchCard}
          {timeOfDayStats}
          {weekdayStats}
        />
      {/if}

      {#if activeTab === 'contributors'}
        <InsightsContributorsTab
          {contributors}
          {selectedAuthorFilter}
          onSelectAuthor={(key) => (selectedAuthorFilter = key)}
          {formatDate}
        />
      {/if}

      {#if activeTab === 'hotspots'}
        <InsightsHotspotsTab
          hotspots={filteredHotspots}
          isLoading={isLoadingHotspots}
          maxChanges={maxHotspotChanges}
          searchQuery={hotspotSearchQuery}
          onSearchChange={(q) => (hotspotSearchQuery = q)}
          onRefresh={loadFileHotspots}
        />
      {/if}
    </div>

    <!-- Footer -->
    <div class="px-6 py-3 border-t border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/80 dark:bg-zinc-900/50 flex items-center justify-between shrink-0">
      <span class="text-[11px] font-mono text-zinc-500">
        {localeState.t('common.modals.insightsFooterStats', { count: totalCommits.toLocaleString() })}
      </span>

      <button
        onclick={onClose}
        class="px-4 py-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer transition-colors"
      >
        {localeState.t('insights.close')}
      </button>
    </div>
  </div>
</div>
