<script lang="ts">
  import {
    CheckCircle2,
    Circle,
    ChevronDown,
    ChevronUp,
    X,
    Sparkles,
    GitGraph,
    Layers,
    RefreshCw,
    ShieldCheck,
  } from '@lucide/svelte';
  import { onboardingState, type OnboardingStepId } from '../state/onboardingState.svelte';
  import { localeState } from '../state/localeState.svelte';
  import { toast } from '../state/toastState.svelte';

  interface Props {
    onGoToGraph: () => void;
    onGoToChanges: () => void;
    onTriggerSync: () => void;
    onOpenTrash: () => void;
  }

  let {
    onGoToGraph,
    onGoToChanges,
    onTriggerSync,
    onOpenTrash,
  }: Props = $props();

  const steps = [
    {
      id: 'view_graph' as OnboardingStepId,
      titleKey: 'toolbar.onboarding.step1Title' as const,
      descKey: 'toolbar.onboarding.step1Desc' as const,
      icon: GitGraph,
      colorClass: 'text-cyan-600 dark:text-cyan-400',
      action: () => onGoToGraph(),
    },
    {
      id: 'stage_commit' as OnboardingStepId,
      titleKey: 'toolbar.onboarding.step2Title' as const,
      descKey: 'toolbar.onboarding.step2Desc' as const,
      icon: Layers,
      colorClass: 'text-amber-600 dark:text-amber-400',
      action: () => onGoToChanges(),
    },
    {
      id: 'sync_push' as OnboardingStepId,
      titleKey: 'toolbar.onboarding.step3Title' as const,
      descKey: 'toolbar.onboarding.step3Desc' as const,
      icon: RefreshCw,
      colorClass: 'text-emerald-600 dark:text-emerald-400',
      action: () => onTriggerSync(),
    },
    {
      id: 'safety_net' as OnboardingStepId,
      titleKey: 'toolbar.onboarding.step4Title' as const,
      descKey: 'toolbar.onboarding.step4Desc' as const,
      icon: ShieldCheck,
      colorClass: 'text-violet-600 dark:text-violet-400',
      action: () => onOpenTrash(),
    },
  ];

  function handleStepClick(step: (typeof steps)[number]) {
    onboardingState.markStepComplete(step.id);
    step.action();
  }
</script>

{#if !onboardingState.dismissed}
  <div class="fixed bottom-20 right-4 z-30 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white/95 dark:bg-zinc-900/95 border border-zinc-200 dark:border-zinc-800 shadow-2xl backdrop-blur-xl overflow-hidden font-sans text-xs select-none animate-in fade-in slide-in-from-bottom-2 duration-200">
    <!-- Header -->
    <div class="px-3.5 py-2.5 bg-gradient-to-r from-cyan-50 via-indigo-50/70 to-violet-50/60 dark:from-cyan-950/40 dark:via-indigo-950/30 dark:to-violet-950/20 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-2">
      <div class="flex items-center gap-2 min-w-0">
        <div class="w-6 h-6 rounded-lg bg-cyan-100 dark:bg-cyan-500/20 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400 shrink-0">
          <Sparkles class="w-3.5 h-3.5" />
        </div>
        <div class="min-w-0">
          <div class="font-bold text-zinc-900 dark:text-zinc-100 truncate">
            {localeState.t('toolbar.onboarding.title')}
          </div>
          {#if !onboardingState.minimized}
            <div class="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
              {localeState.t('toolbar.onboarding.subtitle')}
            </div>
          {/if}
        </div>
      </div>

      <div class="flex items-center gap-1 shrink-0">
        <span class="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-100 dark:bg-cyan-950/70 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800/60">
          {localeState.t('toolbar.onboarding.progress', {
            done: onboardingState.completedCount,
            total: onboardingState.totalSteps,
          })}
        </span>
        <button
          type="button"
          onclick={() => onboardingState.toggleMinimized()}
          class="p-1 rounded-md hover:bg-zinc-200/70 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-colors cursor-pointer"
          title={localeState.t('toolbar.onboarding.minimizeTooltip')}
        >
          {#if onboardingState.minimized}
            <ChevronUp class="w-3.5 h-3.5" />
          {:else}
            <ChevronDown class="w-3.5 h-3.5" />
          {/if}
        </button>
        <button
          type="button"
          onclick={() => onboardingState.dismissOnboarding()}
          class="p-1 rounded-md hover:bg-zinc-200/70 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-colors cursor-pointer"
          title={localeState.t('toolbar.onboarding.dismissBtn')}
        >
          <X class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>

    {#if !onboardingState.minimized}
      <!-- Progress Bar -->
      <div class="h-1 w-full bg-zinc-100 dark:bg-zinc-800">
        <div
          class="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 transition-all duration-300"
          style="width: {(onboardingState.completedCount / onboardingState.totalSteps) * 100}%"
        ></div>
      </div>

      <!-- Steps List -->
      <div class="p-2 space-y-1">
        {#each steps as step}
          <button
            type="button"
            onclick={() => handleStepClick(step)}
            class="w-full flex items-start gap-2.5 p-2 rounded-xl text-left transition-all cursor-pointer border {onboardingState.isStepCompleted(step.id) ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200/70 dark:border-emerald-900/40' : 'bg-zinc-50/70 dark:bg-zinc-950/50 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 border-transparent hover:border-zinc-200 dark:hover:border-zinc-700'}"
          >
            <div class="mt-0.5 shrink-0">
              {#if onboardingState.isStepCompleted(step.id)}
                <CheckCircle2 class="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              {:else}
                <Circle class="w-4 h-4 text-zinc-300 dark:text-zinc-600" />
              {/if}
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-1.5 font-semibold {onboardingState.isStepCompleted(step.id) ? 'text-emerald-800 dark:text-emerald-300 line-through opacity-80' : 'text-zinc-800 dark:text-zinc-200'}">
                <step.icon class="w-3 h-3 shrink-0 {step.colorClass}" />
                <span class="truncate">{localeState.t(step.titleKey)}</span>
              </div>
              <p class="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                {localeState.t(step.descKey)}
              </p>
            </div>
          </button>
        {/each}
      </div>

      <!-- Footer -->
      <div class="px-3 py-2 border-t border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 flex items-center justify-between gap-2">
        {#if !onboardingState.isPro}
          <button
            type="button"
            onclick={() => {
              onboardingState.setExperienceMode('pro');
              toast.info(localeState.t('toolbar.experienceMode.switchToProToast'));
            }}
            class="px-2.5 py-1 rounded-lg bg-violet-100 dark:bg-violet-950/50 hover:bg-violet-200 dark:hover:bg-violet-900/60 border border-violet-200 dark:border-violet-800/60 text-violet-700 dark:text-violet-300 font-semibold text-[11px] transition-colors cursor-pointer"
          >
            {localeState.t('toolbar.onboarding.switchToProBtn')}
          </button>
        {:else}
          <span class="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
            {onboardingState.isAllCompleted ? localeState.t('toolbar.onboarding.allDoneTitle') : ''}
          </span>
        {/if}

        <button
          type="button"
          onclick={() => onboardingState.dismissOnboarding()}
          class="px-2 py-1 rounded-md text-[11px] text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer ml-auto"
        >
          {localeState.t('toolbar.onboarding.dismissBtn')}
        </button>
      </div>
    {/if}
  </div>
{/if}
