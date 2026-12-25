export type ExperienceMode = 'essential' | 'pro';

export type OnboardingStepId =
  | 'view_graph'
  | 'stage_commit'
  | 'sync_push'
  | 'safety_net';

const MODE_STORAGE_KEY = 'flowgit_experience_mode';
const DISMISSED_STORAGE_KEY = 'flowgit_onboarding_dismissed';
const STEPS_STORAGE_KEY = 'flowgit_onboarding_steps';

export const ONBOARDING_STEP_IDS: OnboardingStepId[] = [
  'view_graph',
  'stage_commit',
  'sync_push',
  'safety_net',
];

export class OnboardingState {
  experienceMode = $state<ExperienceMode>('essential');
  dismissed = $state<boolean>(false);
  minimized = $state<boolean>(false);
  completedSteps = $state<OnboardingStepId[]>([]);

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const savedMode = localStorage.getItem(MODE_STORAGE_KEY);
        if (savedMode === 'essential' || savedMode === 'pro') {
          this.experienceMode = savedMode;
        }
        this.dismissed = localStorage.getItem(DISMISSED_STORAGE_KEY) === 'true';
        const rawSteps = localStorage.getItem(STEPS_STORAGE_KEY);
        if (rawSteps) {
          const parsed = JSON.parse(rawSteps);
          if (Array.isArray(parsed)) {
            this.completedSteps = parsed.filter((id): id is OnboardingStepId =>
              ONBOARDING_STEP_IDS.includes(id)
            );
          }
        }
      } catch {
        // Ignore corrupted localStorage values
      }
    }
  }

  get isPro(): boolean {
    return this.experienceMode === 'pro';
  }

  get completedCount(): number {
    return this.completedSteps.length;
  }

  get totalSteps(): number {
    return ONBOARDING_STEP_IDS.length;
  }

  get isAllCompleted(): boolean {
    return this.completedSteps.length >= ONBOARDING_STEP_IDS.length;
  }

  isStepCompleted(stepId: OnboardingStepId): boolean {
    return this.completedSteps.includes(stepId);
  }

  setExperienceMode(mode: ExperienceMode) {
    this.experienceMode = mode;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(MODE_STORAGE_KEY, mode);
      } catch {}
    }
  }

  toggleExperienceMode() {
    this.setExperienceMode(this.experienceMode === 'essential' ? 'pro' : 'essential');
  }

  markStepComplete(stepId: OnboardingStepId) {
    if (this.completedSteps.includes(stepId)) return;
    this.completedSteps = [...this.completedSteps, stepId];
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(STEPS_STORAGE_KEY, JSON.stringify(this.completedSteps));
      } catch {}
    }
  }

  dismissOnboarding() {
    this.dismissed = true;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(DISMISSED_STORAGE_KEY, 'true');
      } catch {}
    }
  }

  reopenOnboarding() {
    this.dismissed = false;
    this.minimized = false;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(DISMISSED_STORAGE_KEY, 'false');
      } catch {}
    }
  }

  toggleMinimized() {
    this.minimized = !this.minimized;
  }
}

export const onboardingState = new OnboardingState();
