<script lang="ts">
  import { Sparkles, Plus, FileCode } from '@lucide/svelte';
  import { localeState } from '../../state/localeState.svelte';

  interface Props {
    detectedHeavyFolders: string[];
    totalUntracked: number;
    onAddToGitignore?: (pattern: string) => Promise<void>;
    onGenerateGitignore?: () => Promise<void>;
  }

  let {
    detectedHeavyFolders,
    totalUntracked,
    onAddToGitignore,
    onGenerateGitignore,
  }: Props = $props();
</script>

<div class="p-2.5 rounded-xl border border-amber-300 dark:border-amber-500/40 bg-gradient-to-b from-amber-500/10 via-zinc-50 dark:via-zinc-900/60 to-zinc-100 dark:to-zinc-950/80 shadow-xs backdrop-blur-xs space-y-2">
  <div class="flex items-start gap-2">
    <div class="p-1 rounded-md bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
      <Sparkles class="w-3.5 h-3.5" />
    </div>
    <div class="flex-1 min-w-0">
      <div class="text-[11px] font-semibold text-amber-800 dark:text-amber-300 flex items-center justify-between">
        <span>{localeState.t('workingTree.smartGitignoreTitle')}</span>
        <span class="text-[10px] font-mono text-amber-700 dark:text-amber-400/80 font-normal">
          {localeState.t('workingTree.untrackedFilesDetected', { count: totalUntracked.toLocaleString() })}
        </span>
      </div>
      <p class="text-[10px] text-zinc-600 dark:text-zinc-400 mt-0.5 leading-relaxed">
        {#if detectedHeavyFolders.length > 0}
          {localeState.t('workingTree.heavyFoldersDetected')}
          {#each detectedHeavyFolders as folder, idx}
            <code class="text-amber-700 dark:text-amber-300 font-mono font-bold">{folder}/</code>{idx < detectedHeavyFolders.length - 1 ? ', ' : ''}
          {/each}
        {:else}
          {localeState.t('workingTree.heavyFoldersRecommend', { count: totalUntracked.toLocaleString() })}
        {/if}
      </p>
    </div>
  </div>

  <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-amber-500/20">
    {#each detectedHeavyFolders as folder}
      <button
        type="button"
        onclick={() => onAddToGitignore?.(`${folder}/`)}
        class="px-2 py-1 rounded-md bg-amber-100 dark:bg-amber-500/20 hover:bg-amber-200 dark:hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 text-[10px] font-medium transition-colors flex items-center gap-1 cursor-pointer"
        title={localeState.t('workingTree.ignoreFolderTooltip', { folder })}
      >
        <Plus class="w-2.5 h-2.5" />
        <span>{localeState.t('workingTree.ignoreFolder', { folder })}</span>
      </button>
    {/each}

    {#if onGenerateGitignore}
      <button
        type="button"
        onclick={onGenerateGitignore}
        class="px-2.5 py-1 rounded-md bg-cyan-100 dark:bg-cyan-950/60 hover:bg-cyan-200 dark:hover:bg-cyan-900/80 text-cyan-800 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800/50 text-[10px] font-medium transition-colors flex items-center gap-1 cursor-pointer"
        title={localeState.t('workingTree.generateGitignoreTooltip')}
      >
        <FileCode class="w-2.5 h-2.5" />
        <span>{localeState.t('workingTree.generateStandardGitignore')}</span>
      </button>
    {/if}
  </div>
</div>
