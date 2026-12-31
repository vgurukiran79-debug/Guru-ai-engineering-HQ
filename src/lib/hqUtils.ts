import { Timestamp } from 'firebase/firestore';
import {
  CustomTopicRecord,
  RoadmapStage,
  RoadmapTopic,
  TopicProgress,
  TopicStatus,
} from '../types/hq';

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  const ts = Date.now().toString(36);
  return `${prefix}-${ts}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

export function clampStr(val: string | undefined, max: number): string {
  if (!val) return '';
  return val.trim().slice(0, max);
}

export function clampList(arr: string[] | undefined, maxLen: number, itemMax = 240): string[] {
  if (!arr || !Array.isArray(arr)) return [];
  return arr
    .map((s) => String(s).trim().slice(0, itemMax))
    .filter(Boolean)
    .slice(0, maxLen);
}

export function clampNum(val: number | undefined, min: number, max: number, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function toIsoString(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'seconds' in val) {
    return new Date((val as { seconds: number }).seconds * 1000).toISOString();
  }
  return new Date().toISOString();
}

export function formatMinutes(mins: number): string {
  if (!mins || mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatHours(mins: number): string {
  return (mins / 60).toFixed(1);
}

export function formatDateShort(iso?: string): string {
  if (!iso) return 'Not yet';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not yet';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function todayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function mergeStagesWithCustomTopics(
  baseStages: RoadmapStage[],
  customTopics: CustomTopicRecord[]
): RoadmapStage[] {
  if (customTopics.length === 0) return baseStages;
  const customMap = new Map(customTopics.map((c) => [c.id, c]));

  return baseStages.map((stage) => {
    const modules = stage.modules.map((mod) => {
      const updatedTopics = mod.topics.map((topic): RoadmapTopic => {
        const override = customMap.get(topic.id);
        if (!override) return topic;
        return {
          ...topic,
          title: override.title || topic.title,
          explanation: override.explanation || topic.explanation,
          whyItMatters: override.whyItMatters ?? topic.whyItMatters,
          difficulty: override.difficulty || topic.difficulty,
          priorityLabel: override.priorityLabel || topic.priorityLabel,
          subtopics: override.subtopics && override.subtopics.length > 0 ? override.subtopics : topic.subtopics,
          exercises: override.exercises && override.exercises.length > 0 ? override.exercises : topic.exercises,
          miniProject: override.miniProject ?? topic.miniProject,
          checklist: override.checklist && override.checklist.length > 0 ? override.checklist : topic.checklist,
          prerequisites: override.prerequisites ?? topic.prerequisites,
          isCustom: true,
        };
      });

      const existingIds = new Set(mod.topics.map((t) => t.id));
      const addedTopics: RoadmapTopic[] = customTopics
        .filter((c) => c.stageId === stage.id && c.moduleId === mod.id && !existingIds.has(c.id))
        .map((c) => ({
          id: c.id,
          stageId: c.stageId,
          moduleId: c.moduleId,
          title: c.title,
          explanation: c.explanation,
          whyItMatters: c.whyItMatters || 'Custom topic added to your personal AI engineering roadmap.',
          subtopics: c.subtopics && c.subtopics.length > 0 ? c.subtopics : ['Core concept', 'Hands-on implementation'],
          resources: [],
          exercises: c.exercises && c.exercises.length > 0 ? c.exercises : ['Implement a minimal practical example independently.'],
          miniProject: c.miniProject || 'Write a short working script or note summarizing what you learned.',
          checklist: c.checklist && c.checklist.length > 0 ? c.checklist : ['Understand the core idea', 'Completed practical exercise'],
          difficulty: c.difficulty,
          priorityLabel: c.priorityLabel,
          prerequisites: c.prerequisites || [],
          isCustom: true,
          orderIndex: c.orderIndex ?? 999,
        }));

      return {
        ...mod,
        topics: [...updatedTopics, ...addedTopics],
      };
    });

    return { ...stage, modules };
  });
}

export function getTopicStatus(
  progressMap: Record<string, TopicProgress>,
  topicId: string
): TopicStatus {
  return progressMap[topicId]?.status || 'not_started';
}

export function isTopicChecklistComplete(
  topic: RoadmapTopic,
  progress?: TopicProgress
): boolean {
  if (!progress) return false;
  const doneChecklist = progress.completedChecklistIds.length >= topic.checklist.length && topic.checklist.length > 0;
  const doneExercises = progress.completedExerciseIds.length >= topic.exercises.length && topic.exercises.length > 0;
  return doneChecklist && doneExercises;
}

export function getMissingPrerequisites(
  topic: RoadmapTopic,
  progressMap: Record<string, TopicProgress>,
  allTopicsById: Record<string, RoadmapTopic>
): RoadmapTopic[] {
  return topic.prerequisites
    .map((id) => allTopicsById[id])
    .filter((t): t is RoadmapTopic => {
      if (!t) return false;
      const status = progressMap[t.id]?.status;
      return status !== 'mastered' && status !== 'practicing';
    });
}

export function findRecommendedNextTopic(
  stages: RoadmapStage[],
  progressMap: Record<string, TopicProgress>
): { topic: RoadmapTopic; stage: RoadmapStage; reason: string } | null {
  const coreStages = stages.filter((s) => !s.isOptional);
  const allTopics = stages.flatMap((s) => s.modules.flatMap((m) => m.topics));
  const byId = Object.fromEntries(allTopics.map((t) => [t.id, t]));

  // Priority 1: Topic currently marked 'needs_revision'
  for (const stage of coreStages) {
    for (const mod of stage.modules) {
      for (const topic of mod.topics) {
        if (progressMap[topic.id]?.status === 'needs_revision') {
          return { topic, stage, reason: 'Marked as needing revision' };
        }
      }
    }
  }

  // Priority 2: Topic currently 'learning' or 'practicing'
  for (const stage of coreStages) {
    for (const mod of stage.modules) {
      for (const topic of mod.topics) {
        const st = progressMap[topic.id]?.status;
        if (st === 'learning' || st === 'practicing') {
          return { topic, stage, reason: 'Currently in progress' };
        }
      }
    }
  }

  // Priority 3: First unstarted topic whose prerequisites are mastered/practicing
  for (const stage of coreStages) {
    for (const mod of stage.modules) {
      for (const topic of mod.topics) {
        const st = progressMap[topic.id]?.status || 'not_started';
        if (st === 'not_started' && getMissingPrerequisites(topic, progressMap, byId).length === 0) {
          return { topic, stage, reason: 'All prerequisites satisfied' };
        }
      }
    }
  }

  // Fallback: first not started topic in core stages
  for (const stage of coreStages) {
    for (const mod of stage.modules) {
      for (const topic of mod.topics) {
        if ((progressMap[topic.id]?.status || 'not_started') === 'not_started') {
          return { topic, stage, reason: 'Next topic in your roadmap' };
        }
      }
    }
  }

  return null;
}

export function getStatusLabel(status: TopicStatus): string {
  switch (status) {
    case 'not_started':
      return 'Not Started';
    case 'learning':
      return 'Learning';
    case 'practicing':
      return 'Practicing';
    case 'needs_revision':
      return 'Needs Revision';
    case 'mastered':
      return 'Mastered';
  }
}

export function getStatusColorClass(status: TopicStatus): string {
  switch (status) {
    case 'mastered':
      return 'text-emerald-400';
    case 'learning':
      return 'text-[#45D6F5]';
    case 'practicing':
      return 'text-[#5687FF]';
    case 'needs_revision':
      return 'text-amber-300';
    default:
      return 'text-[#748198]';
  }
}

export const MOTIVATION_QUOTES = [
  "Don't just learn AI tools. Understand how AI systems work.",
  'Build something before moving to the next topic.',
  'Your goal is engineering ability, not certificate collection.',
  'Measure retrieval and grounding honestly before trusting any demo.',
  'Small consistent coding blocks compound faster than weekend binges.',
];

export function sanitizeUrl(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}
