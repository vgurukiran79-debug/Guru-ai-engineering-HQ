import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useHQ } from '../context/HQContext';
import {
  findRecommendedNextTopic,
  formatDateShort,
  formatMinutes,
  getMissingPrerequisites,
  getStatusColorClass,
  getStatusLabel,
  isTopicChecklistComplete,
  sanitizeUrl,
  todayDateStr,
} from '../lib/hqUtils';
import { Difficulty, PriorityLabel, RoadmapTopic, TopicStatus } from '../types/hq';
import { ConfirmDialog } from '../components/ConfirmDialog';

const STATUS_OPTIONS: { value: TopicStatus; label: string }[] = [
  { value: 'not_started', label: 'Not Started' },
  { value: 'learning', label: 'Learning' },
  { value: 'practicing', label: 'Practicing' },
  { value: 'needs_revision', label: 'Needs Revision' },
  { value: 'mastered', label: 'Mastered' },
];

export const RoadmapView: React.FC = () => {
  const {
    profile,
    stages,
    allTopics,
    topicsById,
    topicProgress,
    selectedTopicId,
    setSelectedTopicId,
    saveTopicProgress,
    saveCustomTopic,
    deleteCustomTopic,
    updateProfile,
    logStudySession,
  } = useHQ();

  const [expandedStages, setExpandedStages] = useState<Set<string>>(() => new Set(['stage-0']));
  const [expandedModules, setExpandedModules] = useState<Set<string>>(() => new Set(['s0-m1']));
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TopicStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | PriorityLabel>('all');

  // Active topic editing states
  const activeTopic = selectedTopicId ? topicsById[selectedTopicId] : null;
  const activeProgress = activeTopic ? topicProgress[activeTopic.id] : undefined;
  const [notesDraft, setNotesDraft] = useState('');
  const [logMins, setLogMins] = useState(30);
  const [masteryWarning, setMasteryWarning] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RoadmapTopic | null>(null);
  const [skipPrereqConfirmed, setSkipPrereqConfirmed] = useState<Record<string, boolean>>({});
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  // Add/Edit custom topic modal
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<RoadmapTopic | null>(null);
  const [formStageId, setFormStageId] = useState('stage-0');
  const [formModuleId, setFormModuleId] = useState('s0-m1');
  const [formTitle, setFormTitle] = useState('');
  const [formExplanation, setFormExplanation] = useState('');
  const [formWhy, setFormWhy] = useState('');
  const [formDiff, setFormDiff] = useState<Difficulty>('Intermediate');
  const [formPriority, setFormPriority] = useState<PriorityLabel>('Important');
  const [formMiniProject, setFormMiniProject] = useState('');

  const recommended = useMemo(() => findRecommendedNextTopic(stages, topicProgress), [stages, topicProgress]);

  useEffect(() => {
    if (activeTopic) {
      setNotesDraft(topicProgress[activeTopic.id]?.notes || '');
      setSavedFeedback(null);
      // Expand parent stage and module
      setExpandedStages((prev) => new Set([...prev, activeTopic.stageId]));
      setExpandedModules((prev) => new Set([...prev, activeTopic.moduleId]));
      // Only persist lastTopicId when it actually changes to conserve Firestore writes
      if (profile.lastTopicId !== activeTopic.id) {
        updateProfile({ lastTopicId: activeTopic.id }).catch(() => {});
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTopic?.id]);

  const toggleStage = (id: string) => {
    setExpandedStages((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleModule = (id: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredStages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stages
      .map((stage) => {
        const modules = stage.modules
          .map((mod) => {
            const topics = mod.topics.filter((t) => {
              const st = topicProgress[t.id]?.status || 'not_started';
              if (statusFilter !== 'all' && st !== statusFilter) return false;
              if (priorityFilter !== 'all' && t.priorityLabel !== priorityFilter) return false;
              if (
                q &&
                !t.title.toLowerCase().includes(q) &&
                !t.explanation.toLowerCase().includes(q) &&
                !stage.title.toLowerCase().includes(q)
              ) {
                return false;
              }
              return true;
            });
            return { ...mod, topics };
          })
          .filter((m) => m.topics.length > 0);
        return { ...stage, modules };
      })
      .filter((s) => s.modules.length > 0);
  }, [stages, topicProgress, search, statusFilter, priorityFilter]);

  const handleStatusChange = async (newStatus: TopicStatus) => {
    if (!activeTopic) return;
    if (newStatus === 'mastered' && !isTopicChecklistComplete(activeTopic, activeProgress)) {
      setMasteryWarning(true);
      return;
    }
    await saveTopicProgress(activeTopic.id, {
      status: newStatus,
      lastStudiedAt: new Date().toISOString(),
    });
    setSavedFeedback(`Status updated to ${getStatusLabel(newStatus)}`);
  };

  const toggleChecklistItem = async (itemId: string) => {
    if (!activeTopic) return;
    const current = activeProgress?.completedChecklistIds || [];
    const next = current.includes(itemId) ? current.filter((x) => x !== itemId) : [...current, itemId];
    await saveTopicProgress(activeTopic.id, {
      completedChecklistIds: next,
      status:
        activeProgress?.status === 'not_started' && next.length > 0
          ? 'learning'
          : activeProgress?.status || 'learning',
      lastStudiedAt: new Date().toISOString(),
    });
  };

  const toggleExerciseItem = async (itemId: string) => {
    if (!activeTopic) return;
    const current = activeProgress?.completedExerciseIds || [];
    const next = current.includes(itemId) ? current.filter((x) => x !== itemId) : [...current, itemId];
    await saveTopicProgress(activeTopic.id, {
      completedExerciseIds: next,
      status:
        activeProgress?.status === 'not_started' && next.length > 0
          ? 'practicing'
          : activeProgress?.status || 'practicing',
      lastStudiedAt: new Date().toISOString(),
    });
  };

  const handleSaveNotes = async () => {
    if (!activeTopic) return;
    await saveTopicProgress(activeTopic.id, {
      notes: notesDraft,
      lastStudiedAt: new Date().toISOString(),
    });
    setSavedFeedback('Notes saved');
  };

  const handleLogTopicTime = async () => {
    if (!activeTopic || logMins <= 0) return;
    await logStudySession({
      topicId: activeTopic.id,
      topicTitle: activeTopic.title,
      minutes: logMins,
      category: 'Learning',
      note: `Studied ${activeTopic.title}`,
      sessionDate: todayDateStr(),
    });
    setSavedFeedback(`Logged ${logMins}m`);
  };

  const openAddTopicModal = (stageId = 'stage-0', moduleId = 's0-m1') => {
    setEditingTopic(null);
    setFormStageId(stageId);
    setFormModuleId(moduleId);
    setFormTitle('');
    setFormExplanation('');
    setFormWhy('');
    setFormDiff('Intermediate');
    setFormPriority('Important');
    setFormMiniProject('');
    setTopicModalOpen(true);
  };

  const openEditTopicModal = (topic: RoadmapTopic) => {
    setEditingTopic(topic);
    setFormStageId(topic.stageId);
    setFormModuleId(topic.moduleId);
    setFormTitle(topic.title);
    setFormExplanation(topic.explanation);
    setFormWhy(topic.whyItMatters);
    setFormDiff(topic.difficulty);
    setFormPriority(topic.priorityLabel);
    setFormMiniProject(topic.miniProject);
    setTopicModalOpen(true);
  };

  const handleSubmitTopicModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    await saveCustomTopic({
      id: editingTopic?.id || '',
      stageId: formStageId,
      moduleId: formModuleId,
      title: formTitle.trim(),
      explanation: formExplanation.trim() || `Study and practice ${formTitle.trim()} hands-on.`,
      whyItMatters: formWhy.trim() || 'Supports your Applied AI Engineering path.',
      difficulty: formDiff,
      priorityLabel: formPriority,
      miniProject: formMiniProject.trim(),
      subtopics: editingTopic?.subtopics || ['Core concepts', 'Practical application'],
      exercises: editingTopic?.exercises || ['Build a minimal working example independently.'],
      checklist: editingTopic?.checklist || ['Explain concept clearly', 'Complete hands-on exercise'],
      prerequisites: editingTopic?.prerequisites || [],
    });
    setTopicModalOpen(false);
  };

  const missingPrereqs = activeTopic
    ? getMissingPrerequisites(activeTopic, topicProgress, topicsById)
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">My Learning Roadmap</h1>
          <p className="mt-1 text-sm text-slate-400">
            Self-paced stages from setup to production AI. {allTopics.length} total topics · no calendar deadlines.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openAddTopicModal()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add custom topic
        </button>
      </div>

      {/* Recommended Next Callout */}
      {recommended && (
        <div className="p-4 rounded-xl bg-[#0D1422] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-slate-300">
            <span className="text-cyan-400 font-medium">Recommended next:</span>{' '}
            <span className="text-white font-medium">{recommended.topic.title}</span>{' '}
            <span className="text-xs text-slate-500">· {recommended.stage.shortTitle} · {recommended.reason}</span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedTopicId(recommended.topic.id)}
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap cursor-pointer"
          >
            Open topic →
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter stages, modules, or topics..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#0D1422] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | TopicStatus)}
          className="px-3 py-2 rounded-lg bg-[#0D1422] border border-slate-800 text-xs text-slate-200"
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as 'all' | PriorityLabel)}
          className="px-3 py-2 rounded-lg bg-[#0D1422] border border-slate-800 text-xs text-slate-200"
        >
          <option value="all">All priorities</option>
          {(['Essential', 'Important', 'Advanced', 'Optional', 'Project-based'] as PriorityLabel[]).map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {/* Main Split: Expandable Tree + Topic Inspector */}
      <div className="grid xl:grid-cols-12 gap-6 items-start">
        {/* Stage Accordion List */}
        <div className={`${activeTopic ? 'xl:col-span-6' : 'xl:col-span-12'} space-y-3`}>
          {filteredStages.length === 0 && (
            <div className="p-8 rounded-xl bg-[#0D1422] border border-slate-800 text-center text-sm text-slate-400">
              No topics match your current filter. Clear the search or switch filters.
            </div>
          )}

          {filteredStages.map((stage) => {
            const stageTopics = stage.modules.flatMap((m) => m.topics);
            const masteredCount = stageTopics.filter(
              (t) => topicProgress[t.id]?.status === 'mastered'
            ).length;
            const stagePct = stageTopics.length > 0 ? Math.round((masteredCount / stageTopics.length) * 100) : 0;
            const isExpanded = expandedStages.has(stage.id) || Boolean(search.trim());

            return (
              <div key={stage.id} className="rounded-xl bg-[#0D1422] border border-slate-800/80 overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleStage(stage.id)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-800/30 transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 mt-1 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 mt-1 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm sm:text-base font-semibold text-white">{stage.title}</h2>
                        {stage.isOptional && (
                          <span className="text-[11px] text-slate-400">· Optional</span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-400 line-clamp-2">{stage.summary}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums text-xs font-medium text-cyan-400">
                      {masteredCount}/{stageTopics.length}
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">{stagePct}%</div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-800/80 px-5 pb-4 pt-2 space-y-3">
                    <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-cyan-500 transition-all" style={{ width: `${stagePct}%` }} />
                    </div>
                    <p className="text-xs text-slate-400">
                      <span className="text-slate-300 font-medium">Completion goal:</span> {stage.completionGoal}
                    </p>

                    {stage.modules.map((mod) => {
                      const modExpanded = expandedModules.has(mod.id) || Boolean(search.trim());
                      const modMastered = mod.topics.filter(
                        (t) => topicProgress[t.id]?.status === 'mastered'
                      ).length;

                      return (
                        <div key={mod.id} className="border border-slate-800/70 rounded-lg bg-[#090F1B] overflow-hidden">
                          <button
                            type="button"
                            onClick={() => toggleModule(mod.id)}
                            className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-800/30 cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {modExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              )}
                              <span className="text-sm font-medium text-slate-200 truncate">{mod.title}</span>
                            </div>
                            <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                              {modMastered}/{mod.topics.length}
                            </span>
                          </button>

                          {modExpanded && (
                            <div className="border-t border-slate-800/60 divide-y divide-slate-800/50">
                              {mod.topics.map((topic) => {
                                const st = topicProgress[topic.id]?.status || 'not_started';
                                const isSelected = selectedTopicId === topic.id;
                                return (
                                  <button
                                    key={topic.id}
                                    type="button"
                                    onClick={() => setSelectedTopicId(topic.id)}
                                    className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                                      isSelected ? 'bg-cyan-500/10' : 'hover:bg-slate-800/40'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span
                                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                          st === 'mastered'
                                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                                            : st === 'learning' || st === 'practicing'
                                            ? 'border-cyan-500 text-cyan-400'
                                            : st === 'needs_revision'
                                            ? 'border-amber-500 text-amber-400'
                                            : 'border-slate-700'
                                        }`}
                                      >
                                        {st === 'mastered' && <Check className="w-2.5 h-2.5" />}
                                      </span>
                                      <div className="min-w-0">
                                        <div className="text-xs sm:text-sm text-slate-100 truncate">
                                          {topic.title}
                                        </div>
                                        <div className="text-[11px] text-slate-500">
                                          {topic.difficulty} · {topic.priorityLabel}
                                          {topic.isCustom ? ' · Edited/Custom' : ''}
                                        </div>
                                      </div>
                                    </div>
                                    <span className={`text-[11px] font-medium whitespace-nowrap shrink-0 ${getStatusColorClass(st)}`}>
                                      {getStatusLabel(st)}
                                    </span>
                                  </button>
                                );
                              })}
                              <div className="px-4 py-2 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => openAddTopicModal(stage.id, mod.id)}
                                  className="text-xs text-slate-400 hover:text-cyan-400 cursor-pointer"
                                >
                                  + Add topic to {mod.title}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Selected Topic Inspector */}
        {activeTopic && (
          <aside className="xl:col-span-6 xl:sticky xl:top-20 rounded-2xl bg-[#0D1422] border border-slate-800/90 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-800/80 flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="text-cyan-400">{stages.find((s) => s.id === activeTopic.stageId)?.shortTitle}</span>
                  <span>·</span>
                  <span>{activeTopic.difficulty}</span>
                  <span>·</span>
                  <span>{activeTopic.priorityLabel}</span>
                </div>
                <h2 className="text-xl font-bold text-white leading-snug">{activeTopic.title}</h2>
                <div className="text-xs text-slate-500">
                  Last studied: {formatDateShort(activeProgress?.lastStudiedAt)} · Time logged: {formatMinutes(activeProgress?.timeSpentMinutes || 0)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTopicId(null)}
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer shrink-0"
                aria-label="Close topic details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[calc(100vh-140px)] overflow-y-auto">
              {/* Prerequisite warning */}
              {missingPrereqs.length > 0 && !skipPrereqConfirmed[activeTopic.id] && (
                <div className="p-4 rounded-xl bg-amber-500/8 border border-amber-500/30 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Unfinished prerequisites
                  </div>
                  <p className="text-xs text-slate-300">
                    Recommended before diving deep:{' '}
                    {missingPrereqs.map((mp, idx) => (
                      <React.Fragment key={mp.id}>
                        {idx > 0 && ', '}
                        <button
                          type="button"
                          onClick={() => setSelectedTopicId(mp.id)}
                          className="text-cyan-400 hover:underline cursor-pointer"
                        >
                          {mp.title}
                        </button>
                      </React.Fragment>
                    ))}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSkipPrereqConfirmed((p) => ({ ...p, [activeTopic.id]: true }))}
                    className="text-xs text-amber-300 hover:text-amber-200 underline cursor-pointer"
                  >
                    Skip prerequisite warning for now
                  </button>
                </div>
              )}

              {/* Status & Confidence */}
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Learning status</span>
                  <select
                    value={activeProgress?.status || 'not_started'}
                    onChange={(e) => handleStatusChange(e.target.value as TopicStatus)}
                    className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                  >
                    {STATUS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-300">Self-assessed confidence</span>
                    <span className="font-mono tabular-nums text-cyan-400">
                      {activeProgress?.confidence || 0} / 5
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    step={1}
                    value={activeProgress?.confidence || 0}
                    onChange={(e) =>
                      saveTopicProgress(activeTopic.id, { confidence: Number(e.target.value) })
                    }
                    className="w-full accent-cyan-500 mt-2"
                  />
                </label>
              </div>

              {savedFeedback && (
                <div className="text-xs text-emerald-400 font-medium">{savedFeedback}</div>
              )}

              {/* Simple Explanation & Why */}
              <div className="space-y-3 text-sm">
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Simple explanation</h3>
                  <p className="text-slate-200 leading-relaxed">{activeTopic.explanation}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Why this topic matters</h3>
                  <p className="text-slate-300 leading-relaxed">{activeTopic.whyItMatters}</p>
                </div>
              </div>

              {/* Subtopics */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Subtopics</h3>
                <ul className="space-y-1.5 text-sm text-slate-300 list-disc pl-5">
                  {activeTopic.subtopics.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>

              {/* Practical Exercises */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Practical coding exercises</h3>
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    {activeProgress?.completedExerciseIds.length || 0}/{activeTopic.exercises.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {activeTopic.exercises.map((ex, i) => {
                    const id = `ex-${i}`;
                    const done = activeProgress?.completedExerciseIds.includes(id) || false;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleExerciseItem(id)}
                        className="w-full flex items-start gap-3 p-3 rounded-lg bg-[#070B14] border border-slate-800/80 text-left hover:border-slate-700 cursor-pointer"
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            done ? 'bg-cyan-500 border-cyan-500 text-slate-950' : 'border-slate-600'
                          }`}
                        >
                          {done && <Check className="w-3 h-3" />}
                        </span>
                        <span className={`text-xs leading-relaxed ${done ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                          {ex}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mini Project */}
              <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800 space-y-1">
                <h3 className="text-xs font-semibold text-cyan-400">Mini-project</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{activeTopic.miniProject}</p>
              </div>

              {/* Mastery Checklist */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Completion checklist</h3>
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    {activeProgress?.completedChecklistIds.length || 0}/{activeTopic.checklist.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {activeTopic.checklist.map((item, i) => {
                    const id = `chk-${i}`;
                    const done = activeProgress?.completedChecklistIds.includes(id) || false;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleChecklistItem(id)}
                        className="w-full flex items-start gap-3 p-3 rounded-lg bg-[#070B14] border border-slate-800/80 text-left hover:border-slate-700 cursor-pointer"
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            done ? 'bg-emerald-500 border-emerald-500 text-slate-950' : 'border-slate-600'
                          }`}
                        >
                          {done && <Check className="w-3 h-3" />}
                        </span>
                        <span className={`text-xs leading-relaxed ${done ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                          {item}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recommended Resources */}
              {activeTopic.resources.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Official resources</h3>
                  <div className="flex flex-wrap gap-3">
                    {activeTopic.resources.map((res) => {
                      const safe = sanitizeUrl(res.url);
                      if (!safe) return null;
                      return (
                        <a
                          key={res.url}
                          href={safe}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300"
                        >
                          {res.label}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Log Study Time */}
              <div className="flex items-center gap-3 pt-2 border-t border-slate-800/80">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="number"
                  min={5}
                  max={360}
                  value={logMins}
                  onChange={(e) => setLogMins(Number(e.target.value))}
                  className="w-20 px-2.5 py-1.5 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white tabular-nums"
                />
                <span className="text-xs text-slate-400">min</span>
                <button
                  type="button"
                  onClick={handleLogTopicTime}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  Log session
                </button>
              </div>

              {/* Personal Notes */}
              <div className="space-y-2 pt-2 border-t border-slate-800/80">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Personal notes & code takeaways
                </label>
                <textarea
                  rows={5}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Write your mental model, key error fixes, or commands you want to remember..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white placeholder:text-slate-600 focus:border-cyan-500 resize-y"
                />
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openEditTopicModal(activeTopic)}
                      className="text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Edit topic
                    </button>
                    {activeTopic.isCustom && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(activeTopic)}
                        className="inline-flex items-center gap-1 text-xs text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove override
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer"
                  >
                    Save notes
                  </button>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Mastery Requirement Guard */}
      <ConfirmDialog
        open={masteryWarning}
        title="Checklist not finished yet"
        description="To count this topic as genuinely Mastered, finish all practical exercises and understanding checklist items first. You can keep it as Practicing in the meantime."
        confirmLabel="Mark as Practicing"
        cancelLabel="Keep editing"
        onConfirm={async () => {
          if (activeTopic) {
            await saveTopicProgress(activeTopic.id, { status: 'practicing' });
          }
          setMasteryWarning(false);
        }}
        onCancel={() => setMasteryWarning(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove custom topic / override?"
        description="This removes your custom topic or restores the default syllabus wording for this topic."
        confirmLabel="Remove"
        destructive
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteCustomTopic(deleteTarget.id);
            setSelectedTopicId(null);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Add / Edit Topic Modal */}
      {topicModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmitTopicModal}
            className="w-full max-w-lg bg-[#0D1422] border border-slate-700 rounded-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                {editingTopic ? 'Edit Topic' : 'Add Custom Roadmap Topic'}
              </h2>
              <button
                type="button"
                onClick={() => setTopicModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Stage</span>
                <select
                  value={formStageId}
                  onChange={(e) => {
                    const nextStage = stages.find((s) => s.id === e.target.value);
                    setFormStageId(e.target.value);
                    if (nextStage?.modules[0]) setFormModuleId(nextStage.modules[0].id);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                >
                  {stages.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shortTitle}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Module</span>
                <select
                  value={formModuleId}
                  onChange={(e) => setFormModuleId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                >
                  {(stages.find((s) => s.id === formStageId)?.modules || []).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Topic title</span>
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Simple explanation</span>
              <textarea
                rows={3}
                value={formExplanation}
                onChange={(e) => setFormExplanation(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
              />
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Difficulty</span>
                <select
                  value={formDiff}
                  onChange={(e) => setFormDiff(e.target.value as Difficulty)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Priority label</span>
                <select
                  value={formPriority}
                  onChange={(e) => setFormPriority(e.target.value as PriorityLabel)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                >
                  {(['Essential', 'Important', 'Advanced', 'Optional', 'Project-based'] as PriorityLabel[]).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Mini-project idea</span>
              <input
                type="text"
                value={formMiniProject}
                onChange={(e) => setFormMiniProject(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
              />
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setTopicModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer"
              >
                Save topic
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
