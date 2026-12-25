<script lang="ts">
  import type { BranchInfo } from '../../types';
  import {
    MoreHorizontal,
    Sun,
    Moon,
    Monitor,
    BookOpen,
    LifeBuoy,
    Upload,
    Command,
    History,
    Bug,
    FolderGit2,
    Box,
    Database,
    ShieldCheck,
    Globe,
    Sparkles,
    RefreshCw,
    Compass,
    Archive,
    Activity,
    Anchor,
    FileDiff,
    FolderTree,
    Flame,
  } from '@lucide/svelte';
  import { themeState } from '../../state/themeState.svelte';
  import { localeState } from '../../state/localeState.svelte';
  import { updateState } from '../../state/updateState.svelte';
  import { modalState } from '../../state/modalState.svelte';
  import { onboardingState } from '../../state/onboardingState.svelte';
  import { toast } from '../../state/toastState.svelte';

  interface Props {
    currentBranch?: BranchInfo;
    commitLimit: number;
    showToolsMenu: boolean;
    onToggleToolsMenu: () => void;
    onCloseToolsMenu: () => void;
    onOpenGuide?: () => void;
    onOpenPlaybook?: () => void;
    onPush?: () => void;
    onOpenPalette?: () => void;
    onOpenQuickHotfix?: () => void;
    onOpenTimeMachine?: () => void;
    onOpenLostAndFound?: () => void;
    onOpenStashShelf?: () => void;
    onOpenBisect?: () => void;
    onOpenWorktrees?: () => void;
    onOpenSubmodules?: () => void;
    onOpenLfs?: () => void;
    onOpenTrash: () => void;
    onOpenInsights?: () => void;
    onOpenGitHooks?: () => void;
    onLimitChange: (limit: number) => void;
  }

  let {
    currentBranch,
    commitLimit = 2000,
    showToolsMenu = $bindable(false),
    onToggleToolsMenu,
    onCloseToolsMenu,
    onOpenGuide,
    onOpenPlaybook,
    onPush,
    onOpenPalette,
    onOpenQuickHotfix,
    onOpenTimeMachine,
    onOpenLostAndFound,
    onOpenStashShelf,
    onOpenBisect,
    onOpenWorktrees,
    onOpenSubmodules,
    onOpenLfs,
    onOpenTrash,
    onOpenInsights,
    onOpenGitHooks,
    onLimitChange,
  }: Props = $props();
</script>

<div class="relative tools-menu-container">
  <button
    onclick={onToggleToolsMenu}
    class="group p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-transparent hover:border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-all active:scale-95 cursor-pointer {showToolsMenu ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white border-zinc-300 dark:border-zinc-700' : ''}"
    title="More Git Tools, Guides & Settings"
  >
    <MoreHorizontal class="w-4 h-4 flow-btn-icon group-hover:scale-110" />
  </button>

  {#if showToolsMenu}
    <div class="absolute right-0 top-full mt-1.5 w-68 sm:w-72 max-h-[calc(100vh-4rem)] overflow-y-auto overscroll-contain rounded-xl bg-white/95 dark:bg-zinc-900/95 border border-zinc-200 dark:border-zinc-800 shadow-2xl backdrop-blur-xl p-1.5 z-50 text-xs font-sans animate-in fade-in slide-in-from-top-1 duration-150">
      <!-- Language Switcher in Dropdown -->
      <div class="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center justify-between">
        <span>{localeState.t('language.title')}</span>
        <Globe class="w-3 h-3 text-zinc-400" />
      </div>
      <div class="grid grid-cols-2 gap-1 px-1 py-1 mb-1.5 bg-zinc-100 dark:bg-zinc-950 rounded-lg border border-zinc-200 dark:border-zinc-800">
        <button
          onclick={() => localeState.setLocale('vi')}
          class="flex items-center justify-center gap-1.5 py-1 rounded text-xs transition-colors cursor-pointer {localeState.locale === 'vi' ? 'bg-white dark:bg-zinc-800 text-rose-600 dark:text-rose-400 font-semibold shadow-xs border border-zinc-200 dark:border-zinc-700' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
        >
          <span>🇻🇳</span>
          <span>Tiếng Việt</span>
        </button>
        <button
          onclick={() => localeState.setLocale('en')}
          class="flex items-center justify-center gap-1.5 py-1 rounded text-xs transition-colors cursor-pointer {localeState.locale === 'en' ? 'bg-white dark:bg-zinc-800 text-blue-600 dark:text-blue-400 font-semibold shadow-xs border border-zinc-200 dark:border-zinc-700' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
        >
          <span>🇬🇧</span>
          <span>English</span>
        </button>
      </div>

      <!-- Theme Switcher in Dropdown -->
      <div class="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
        {localeState.t('theme.title')}
      </div>
      <div class="grid grid-cols-3 gap-1 px-1 py-1 mb-1 bg-zinc-100 dark:bg-zinc-950 rounded-lg border border-zinc-200 dark:border-zinc-800">
        <button
          onclick={() => themeState.setTheme('light')}
          class="flex items-center justify-center gap-1 py-1 rounded text-xs transition-colors cursor-pointer {themeState.theme === 'light' ? 'bg-white dark:bg-zinc-800 text-amber-600 dark:text-amber-400 font-semibold shadow-xs border border-zinc-200 dark:border-zinc-700' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
        >
          <Sun class="w-3 h-3 text-amber-500" />
          <span>{localeState.t('theme.light')}</span>
        </button>
        <button
          onclick={() => themeState.setTheme('dark')}
          class="flex items-center justify-center gap-1 py-1 rounded text-xs transition-colors cursor-pointer {themeState.theme === 'dark' ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 font-semibold shadow-xs border border-zinc-200 dark:border-zinc-700' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
        >
          <Moon class="w-3 h-3 text-indigo-400" />
          <span>{localeState.t('theme.dark')}</span>
        </button>
        <button
          onclick={() => themeState.setTheme('system')}
          class="flex items-center justify-center gap-1 py-1 rounded text-xs transition-colors cursor-pointer {themeState.theme === 'system' ? 'bg-white dark:bg-zinc-800 text-cyan-600 dark:text-cyan-400 font-semibold shadow-xs border border-zinc-200 dark:border-zinc-700' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
        >
          <Monitor class="w-3 h-3 text-cyan-500" />
          <span>{localeState.t('theme.system')}</span>
        </button>
      </div>

      <div class="my-1 border-t border-zinc-200 dark:border-zinc-800"></div>

      <!-- Experience Mode Switcher (Essential vs Pro) -->
      <div class="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center justify-between">
        <span>{localeState.t('toolbar.experienceMode.title')}</span>
      </div>
      <div class="grid grid-cols-2 gap-1 px-1 py-1 mb-1 bg-zinc-100 dark:bg-zinc-950 rounded-lg border border-zinc-200 dark:border-zinc-800">
        <button
          onclick={() => {
            onboardingState.setExperienceMode('essential');
            toast.info(localeState.t('toolbar.experienceMode.switchToEssentialToast'));
          }}
          title={localeState.t('toolbar.experienceMode.essentialHint')}
          class="flex items-center justify-center gap-1 py-1 rounded text-xs transition-colors cursor-pointer {!onboardingState.isPro ? 'bg-white dark:bg-zinc-800 text-cyan-600 dark:text-cyan-400 font-semibold shadow-xs border border-zinc-200 dark:border-zinc-700' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
        >
          <span>{localeState.t('toolbar.experienceMode.essential')}</span>
        </button>
        <button
          onclick={() => {
            onboardingState.setExperienceMode('pro');
            toast.info(localeState.t('toolbar.experienceMode.switchToProToast'));
          }}
          title={localeState.t('toolbar.experienceMode.proHint')}
          class="flex items-center justify-center gap-1 py-1 rounded text-xs transition-colors cursor-pointer {onboardingState.isPro ? 'bg-white dark:bg-zinc-800 text-violet-600 dark:text-violet-400 font-semibold shadow-xs border border-zinc-200 dark:border-zinc-700' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
        >
          <span>{localeState.t('toolbar.experienceMode.pro')}</span>
        </button>
      </div>

      <div class="my-1 border-t border-zinc-200 dark:border-zinc-800"></div>

      <!-- Guides & Help in Dropdown -->
      <div class="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
        {localeState.t('toolbar.guidesTitle')}
      </div>
      {#if onboardingState.dismissed}
        <button
          onclick={() => { onCloseToolsMenu(); onboardingState.reopenOnboarding(); }}
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-zinc-700 dark:text-zinc-300 hover:text-emerald-900 dark:hover:text-emerald-200 transition-colors cursor-pointer"
        >
          <div class="flex items-center gap-2">
            <Sparkles class="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
            <span>{localeState.t('toolbar.onboarding.reopenBtn')}</span>
          </div>
        </button>
      {/if}
      {#if onOpenGuide}
        <button
          onclick={() => { onCloseToolsMenu(); onOpenGuide(); }}
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-cyan-50 dark:hover:bg-cyan-950/40 text-zinc-700 dark:text-zinc-300 hover:text-cyan-900 dark:hover:text-cyan-200 transition-colors cursor-pointer"
        >
          <div class="flex items-center gap-2">
            <BookOpen class="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
            <span>{localeState.t('toolbar.playbook')}</span>
          </div>
          <span class="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">F1</span>
        </button>
      {/if}
      {#if onOpenPlaybook}
        <button
          onclick={() => { onCloseToolsMenu(); onOpenPlaybook(); }}
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-amber-50 dark:hover:bg-amber-950/40 text-zinc-700 dark:text-zinc-300 hover:text-amber-900 dark:hover:text-amber-200 transition-colors cursor-pointer"
        >
          <div class="flex items-center gap-2">
            <LifeBuoy class="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
            <span>{localeState.t('toolbar.rescueKit')}</span>
          </div>
        </button>
      {/if}

      <!-- Auto-Updater Section (Chỉ hiển thị trên macOS & Linux, ẩn hoàn toàn trên Windows theo chuẩn Microsoft Store) -->
      {#if updateState.isSupportedPlatform}
        <button
          onclick={async () => {
            onCloseToolsMenu();
            await updateState.checkForUpdates(true);
          }}
          disabled={updateState.isChecking}
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-zinc-700 dark:text-zinc-300 hover:text-emerald-900 dark:hover:text-emerald-200 transition-colors cursor-pointer disabled:opacity-50"
        >
          <div class="flex items-center gap-2">
            {#if updateState.isChecking}
              <RefreshCw class="w-3.5 h-3.5 text-emerald-500 animate-spin" />
            {:else if updateState.updateAvailable}
              <Sparkles class="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
            {:else}
              <Sparkles class="w-3.5 h-3.5 text-emerald-500" />
            {/if}
            <span>{updateState.isChecking ? localeState.t('updater.checking') : localeState.t('updater.checkForUpdates')}</span>
          </div>
          {#if updateState.updateAvailable}
            <!-- Hiển thị version cũ → mới -->
            <div class="flex items-center gap-1">
              <span class="font-mono text-[10px] text-zinc-400 dark:text-zinc-500">v{APP_VERSION}</span>
              <span class="text-zinc-400">→</span>
              <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-mono">
                v{updateState.updateInfo?.version}
              </span>
            </div>
          {:else}
            <span class="font-mono text-[10px] text-zinc-400 dark:text-zinc-500">v{APP_VERSION}</span>
          {/if}
        </button>
        {#if updateState.updateAvailable}
          <button
            onclick={() => { onCloseToolsMenu(); updateState.openModal(); }}
            class="w-full flex items-center justify-center gap-1.5 mx-0 px-2.5 py-1.5 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-semibold text-[11px] transition-all cursor-pointer"
          >
            <Sparkles class="w-3 h-3" />
            <span>{localeState.t('updater.viewDetails')}</span>
          </button>
        {/if}

        <div class="my-1 border-t border-zinc-200 dark:border-zinc-800"></div>
      {/if}

      <div class="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
        {localeState.t('toolbar.gitWorkflows')}
      </div>

      {#if onPush}
        <button
          onclick={() => { onCloseToolsMenu(); onPush(); }}
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer text-left"
        >
          <div class="flex items-start gap-2 min-w-0">
            <Upload class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div class="min-w-0">
              <div class="truncate">{currentBranch && !currentBranch.upstream_name ? localeState.t('common.ui.publishBranch', { branch: currentBranch.shorthand }) : localeState.t('common.ui.pushToRemote')}</div>
              <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.push')}</div>
            </div>
          </div>
          {#if currentBranch && currentBranch.ahead_count > 0}
            <span class="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold shrink-0">+{currentBranch.ahead_count}</span>
          {/if}
        </button>
      {/if}

      {#if onOpenPalette}
        <button
          onclick={() => { onCloseToolsMenu(); onOpenPalette(); }}
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer text-left"
        >
          <div class="flex items-start gap-2 min-w-0">
            <Command class="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0 mt-0.5" />
            <div class="min-w-0">
              <div class="truncate">{localeState.t('toolbar.commandPalette')}</div>
              <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.commandPalette')}</div>
            </div>
          </div>
          <span class="text-[10px] font-mono text-zinc-400 dark:text-zinc-500 shrink-0">Ctrl+K</span>
        </button>
      {/if}

      {#if onOpenQuickHotfix}
        <button
          onclick={() => { onCloseToolsMenu(); onOpenQuickHotfix(); }}
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer text-left"
        >
          <div class="flex items-start gap-2 min-w-0">
            <Flame class="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
            <div class="min-w-0">
              <div class="truncate">{localeState.t('toolbar.quickHotfixBtn')}</div>
              <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.quickHotfix')}</div>
            </div>
          </div>
          <span class="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">Hotfix</span>
        </button>
      {/if}

      {#if onOpenTimeMachine}
        <button
          onclick={() => { onCloseToolsMenu(); onOpenTimeMachine(); }}
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer text-left"
        >
          <div class="flex items-start gap-2 min-w-0">
            <History class="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
            <div class="min-w-0">
              <div class="truncate">{localeState.t('toolbar.reflogTimeMachine')}</div>
              <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.timeMachine')}</div>
            </div>
          </div>
          <span class="text-[10px] font-mono text-zinc-400 dark:text-zinc-500 shrink-0">Ctrl+Z</span>
        </button>
      {/if}

      {#if onOpenStashShelf}
        <button
          onclick={() => { onCloseToolsMenu(); onOpenStashShelf(); }}
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer text-left"
        >
          <div class="flex items-start gap-2 min-w-0">
            <Archive class="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0 mt-0.5" />
            <div class="min-w-0">
              <div class="truncate">{localeState.t('stash.shelf.title')}</div>
              <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.stashShelf')}</div>
            </div>
          </div>
          <span class="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">Diff</span>
        </button>
      {/if}

      <button
        onclick={() => { onCloseToolsMenu(); onOpenTrash(); }}
        class="w-full flex items-start gap-2 px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer text-left"
      >
        <ShieldCheck class="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div class="min-w-0">
          <div class="truncate">{localeState.t('toolbar.safeTrash')}</div>
          <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.safeTrash')}</div>
        </div>
      </button>

      {#if onboardingState.isPro}
        {#if onOpenLostAndFound}
          <button
            onclick={() => { onCloseToolsMenu(); onOpenLostAndFound(); }}
            class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors cursor-pointer text-left"
          >
            <div class="flex items-start gap-2 min-w-0">
              <Compass class="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
              <div class="min-w-0">
                <div class="truncate">{localeState.t('safety.lostAndFound.menuItem')}</div>
                <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.lostAndFound')}</div>
              </div>
            </div>
            <span class="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">Reflog</span>
          </button>
        {/if}

        {#if onOpenBisect}
          <button
            onclick={() => { onCloseToolsMenu(); onOpenBisect(); }}
            class="w-full flex items-start gap-2 px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer text-left"
          >
            <Bug class="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
            <div class="min-w-0">
              <div class="truncate">{localeState.t('toolbar.gitBisect')}</div>
              <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.bisect')}</div>
            </div>
          </button>
        {/if}

        {#if onOpenWorktrees}
          <button
            onclick={() => { onCloseToolsMenu(); onOpenWorktrees(); }}
            class="w-full flex items-start gap-2 px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer text-left"
          >
            <FolderGit2 class="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
            <div class="min-w-0">
              <div class="truncate">{localeState.t('toolbar.worktrees')}</div>
              <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.worktrees')}</div>
            </div>
          </button>
        {/if}

        {#if onOpenSubmodules}
          <button
            onclick={() => { onCloseToolsMenu(); onOpenSubmodules(); }}
            class="w-full flex items-start gap-2 px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer text-left"
          >
            <Box class="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div class="min-w-0">
              <div class="truncate">{localeState.t('toolbar.submodules')}</div>
              <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.submodules')}</div>
            </div>
          </button>
        {/if}

        {#if onOpenLfs}
          <button
            onclick={() => { onCloseToolsMenu(); onOpenLfs(); }}
            class="w-full flex items-start gap-2 px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer text-left"
          >
            <Database class="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <div class="min-w-0">
              <div class="truncate">{localeState.t('toolbar.gitLfs')}</div>
              <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.gitLfs')}</div>
            </div>
          </button>
        {/if}

        <button
          onclick={() => { onCloseToolsMenu(); modalState.showSparseModal = true; }}
          class="w-full flex items-start gap-2 px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer text-left"
        >
          <FolderTree class="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
          <div class="min-w-0">
            <div class="truncate">{localeState.t('toolbar.sparseCheckout')}</div>
            <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.sparseCheckout')}</div>
          </div>
        </button>

        {#if onOpenInsights}
          <button
            onclick={() => { onCloseToolsMenu(); onOpenInsights(); }}
            class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors cursor-pointer text-left"
          >
            <div class="flex items-start gap-2 min-w-0">
              <Activity class="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
              <div class="min-w-0">
                <div class="truncate">{localeState.t('insights.title')}</div>
                <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.insights')}</div>
              </div>
            </div>
            <span class="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20 shrink-0">Pulse</span>
          </button>
        {/if}

        {#if onOpenGitHooks}
          <button
            onclick={() => { onCloseToolsMenu(); onOpenGitHooks(); }}
            class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer text-left"
          >
            <div class="flex items-start gap-2 min-w-0">
              <Anchor class="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0 mt-0.5" />
              <div class="min-w-0">
                <div class="truncate">{localeState.t('gitHooks.title')}</div>
                <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.gitHooks')}</div>
              </div>
            </div>
            <span class="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">Hooks</span>
          </button>
        {/if}

        <button
          onclick={() => { onCloseToolsMenu(); modalState.openPatchModal('apply'); }}
          class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer text-left"
        >
          <div class="flex items-start gap-2 min-w-0">
            <FileDiff class="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
            <div class="min-w-0">
              <div class="truncate">{localeState.t('patch.title')}</div>
              <div class="text-[10px] text-zinc-400 dark:text-zinc-500 truncate">{localeState.t('toolbar.toolDesc.patch')}</div>
            </div>
          </div>
          <span class="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0">Patch</span>
        </button>
      {:else}
        <button
          onclick={() => {
            onboardingState.setExperienceMode('pro');
            toast.info(localeState.t('toolbar.experienceMode.switchToProToast'));
          }}
          class="w-full flex items-center justify-center gap-1.5 mt-1 px-2.5 py-1.5 rounded-md bg-violet-50 dark:bg-violet-950/30 hover:bg-violet-100 dark:hover:bg-violet-900/40 border border-violet-200 dark:border-violet-800/50 text-violet-700 dark:text-violet-300 font-medium text-[11px] transition-colors cursor-pointer"
        >
          <Sparkles class="w-3 h-3" />
          <span>{localeState.t('toolbar.experienceMode.showProTools')}</span>
        </button>
      {/if}

      <div class="my-1 border-t border-zinc-200 dark:border-zinc-800"></div>

      <!-- Commit History Limit -->
      <div class="px-2.5 py-1.5">
        <div class="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5 flex items-center justify-between">
          <span>{localeState.t('toolbar.commitLimit')}</span>
          <span class="font-mono text-zinc-600 dark:text-zinc-400">{commitLimit === 0 ? localeState.t('common.all') : commitLimit}</span>
        </div>
        <div class="grid grid-cols-4 gap-1 bg-zinc-100 dark:bg-zinc-950 p-1 rounded-md border border-zinc-200 dark:border-zinc-800">
          {#each [500, 2000, 5000, 0] as lim}
            <button
              onclick={() => onLimitChange(lim)}
              class="py-0.5 rounded text-[10px] font-mono transition-colors text-center cursor-pointer {commitLimit === lim ? 'bg-cyan-600 text-white font-semibold' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'}"
            >
              {lim === 0 ? localeState.t('common.all') : lim}
            </button>
          {/each}
        </div>
      </div>

      <!-- Footer: version hiện tại -->
      <div class="px-2.5 pt-1.5 pb-0.5 flex items-center justify-between">
        <span class="text-[10px] text-zinc-400 dark:text-zinc-600">FlowGit</span>
        <span class="font-mono text-[10px] text-zinc-400 dark:text-zinc-600">v{APP_VERSION}</span>
      </div>
    </div>
  {/if}
</div>
