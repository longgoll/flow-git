import type { ComponentType } from 'svelte';
import {
  GitFork,
  GitMerge,
  Flame,
  FileEdit,
  AlertTriangle,
  CloudDownload,
  ShieldAlert,
  RotateCcw,
  Trash2,
  Briefcase,
  Layers,
  Bug,
  Split,
  CheckCircle2,
  ShieldCheck,
  Rewind,
} from 'lucide-svelte';
import { viGuideContent, viShortcuts } from '../i18n/locales/vi/guideData';
import { enGuideContent, enShortcuts } from '../i18n/locales/en/guideData';
import type { Locale } from '../i18n';

export interface GuideStep {
  title: string;
  desc: string;
  tip?: string;
}

export interface GuideItem {
  id: string;
  category: 'recipes' | 'features';
  title: string;
  subtitle: string;
  badge?: string;
  icon: ComponentType;
  problem: string;
  solution: string;
  steps: GuideStep[];
  proTips?: string[];
}

export interface ShortcutItem {
  key: string;
  desc: string;
}

interface GuideMeta {
  id: string;
  category: 'recipes' | 'features';
  icon: ComponentType;
}

const GUIDE_META: GuideMeta[] = [
  { id: 'rebase-behind-main', category: 'recipes', icon: GitFork },
  { id: 'undo-merge-rebase-force', category: 'recipes', icon: GitMerge },
  { id: 'wrong-branch-main-commit', category: 'recipes', icon: Flame },
  { id: 'cherry-pick-drag-drop', category: 'recipes', icon: GitFork },
  { id: 'amend-forgotten-files', category: 'recipes', icon: FileEdit },
  { id: 'abort-conflict-safely', category: 'recipes', icon: AlertTriangle },
  { id: 'diverged-smart-sync', category: 'recipes', icon: CloudDownload },
  { id: 'purge-heavy-files-nuke', category: 'recipes', icon: ShieldAlert },
  { id: 'undo-time-machine', category: 'recipes', icon: RotateCcw },
  { id: 'safe-discard-trash', category: 'recipes', icon: Trash2 },
  { id: 'worktrees-parallel', category: 'recipes', icon: Briefcase },
  { id: 'stacked-commits', category: 'recipes', icon: Layers },
  { id: 'visual-bisect', category: 'recipes', icon: Bug },
  { id: 'living-graph', category: 'features', icon: Layers },
  { id: 'revert-pushed-commit', category: 'recipes', icon: RotateCcw },
  { id: 'squash-multiple-commits', category: 'recipes', icon: Layers },
  { id: 'reset-head-modes', category: 'recipes', icon: Rewind },
  { id: 'clean-merged-branches', category: 'recipes', icon: Trash2 },
  { id: 'diff-staging', category: 'features', icon: Split },
  { id: 'pr-reviewer', category: 'features', icon: CheckCircle2 },
  { id: 'safety-engine', category: 'features', icon: ShieldCheck },
];

export function getGuideItems(locale: Locale): GuideItem[] {
  const dict = locale === 'vi' ? viGuideContent : enGuideContent;
  return GUIDE_META.map((meta) => ({
    id: meta.id,
    category: meta.category,
    icon: meta.icon,
    ...dict[meta.id],
  }));
}

export function getShortcuts(locale: Locale): ShortcutItem[] {
  return locale === 'vi' ? viShortcuts : enShortcuts;
}
