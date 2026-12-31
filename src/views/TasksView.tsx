import React, { useMemo, useState } from 'react';
import { Check, Circle, Edit3, PauseCircle, PlayCircle, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { useHQ } from '../context/HQContext';
import { findRecommendedNextTopic, formatMinutes } from '../lib/hqUtils';
import { DailyTask, TaskCategory, TaskPriority } from '../types/hq';
import { ConfirmDialog } from '../components/ConfirmDialog';

const CATEGORY_LABELS: Record<TaskCategory, string> = {
  main: 'Main learning',
  coding: 'Coding',
  project: 'Project',
  exercise: 'Exercise',
};

export const TasksView: React.FC = () => {
  const { profile, updateProfile, tasks, addTask, updateTask, deleteTask, stages, topicProgress, openTopic } = useHQ();
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('pending');
  const [catFilter, setCatFilter] = useState<'all' | TaskCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DailyTask | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DailyTask | null>(null);
  const [editingStructure, setEditingStructure] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('main');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [actualMinutes, setActualMinutes] = useState(0);
  const [notes, setNotes] = useState('');
  const [scheduledLabel, setScheduledLabel] = useState('Today');

  const [structDraft, setStructDraft] = useState(profile.sessionStructure);

  const recommended = useMemo(() => findRecommendedNextTopic(stages, topicProgress), [stages, topicProgress]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (filter === 'pending' && t.completed) return false;
      if (filter === 'completed' && !t.completed) return false;
      if (catFilter !== 'all' && t.category !== catFilter) return false;
      return true;
    });
  }, [tasks, filter, catFilter]);

  const pendingCount = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.filter((t) => t.completed).length;
  const totalBlockMins =
    profile.sessionStructure.concept +
    profile.sessionStructure.coding +
    profile.sessionStructure.debugging +
    profile.sessionStructure.notes;

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setCategory('main');
    setPriority('medium');
    setEstimatedMinutes(30);
    setActualMinutes(0);
    setNotes('');
    setScheduledLabel('Today');
    setModalOpen(true);
  };

  const openEdit = (t: DailyTask) => {
    setEditing(t);
    setTitle(t.title);
    setCategory(t.category);
    setPriority(t.priority);
    setEstimatedMinutes(t.estimatedMinutes);
    setActualMinutes(t.actualMinutes);
    setNotes(t.notes || '');
    setScheduledLabel(t.scheduledLabel || 'Today');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editing) {
      await updateTask(editing.id, {
        title: title.trim(),
        category,
        priority,
        estimatedMinutes,
        actualMinutes,
        notes,
        scheduledLabel,
      });
    } else {
      await addTask({
        title: title.trim(),
        category,
        priority,
        estimatedMinutes,
        actualMinutes,
        completed: false,
        notes,
        scheduledLabel,
        linkedTopicId: recommended?.topic.id || '',
      });
    }
    setModalOpen(false);
  };

  const handleAddRecommended = async () => {
    if (!recommended) return;
    await addTask({
      title: `Study & implement: ${recommended.topic.title}`,
      category: 'main',
      priority: 'high',
      estimatedMinutes: profile.sessionStructure.concept + profile.sessionStructure.coding,
      actualMinutes: 0,
      completed: false,
      notes: recommended.topic.miniProject,
      linkedTopicId: recommended.topic.id,
      scheduledLabel: 'Next session',
    });
  };

  const handleSaveStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    const total =
      Number(structDraft.concept) +
      Number(structDraft.coding) +
      Number(structDraft.debugging) +
      Number(structDraft.notes);
    await updateProfile({
      sessionStructure: {
        concept: Math.max(5, Number(structDraft.concept) || 20),
        coding: Math.max(5, Number(structDraft.coding) || 70),
        debugging: Math.max(5, Number(structDraft.debugging) || 20),
        notes: Math.max(5, Number(structDraft.notes) || 10),
      },
      dailyMinutes: Math.min(720, Math.max(15, total)),
    });
    setEditingStructure(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Daily Tasks</h1>
          <p className="mt-1 text-sm text-slate-400">
            Flexible learning queue designed for {formatMinutes(profile.dailyMinutes)} daily sessions. No forced calendar deadlines.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => updateProfile({ examModePaused: !profile.examModePaused })}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              profile.examModePaused
                ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                : 'border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {profile.examModePaused ? (
              <>
                <PlayCircle className="w-3.5 h-3.5" />
                Resume learning
              </>
            ) : (
              <>
                <PauseCircle className="w-3.5 h-3.5" />
                Pause for exams
              </>
            )}
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add task
          </button>
        </div>
      </div>

      {profile.examModePaused && (
        <div className="p-4 rounded-xl bg-amber-500/8 border border-amber-500/30 text-sm text-amber-200">
          Learning is paused for VTU examinations. Your roadmap, progress, and pending tasks are safely preserved until you resume.
        </div>
      )}

      {/* Session Structure Card */}
      <section className="p-5 rounded-xl bg-[#0D1422] border border-slate-800/80 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Suggested Session Structure ({formatMinutes(totalBlockMins)})</h2>
            <p className="text-xs text-slate-400 mt-0.5">Adjust the split anytime to fit your day.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setStructDraft(profile.sessionStructure);
              setEditingStructure((v) => !v);
            }}
            className="text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
          >
            {editingStructure ? 'Cancel' : 'Edit structure'}
          </button>
        </div>

        {!editingStructure ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Understand concept', mins: profile.sessionStructure.concept },
              { label: 'Coding & implementation', mins: profile.sessionStructure.coding },
              { label: 'Testing & debugging', mins: profile.sessionStructure.debugging },
              { label: 'Notes & progress update', mins: profile.sessionStructure.notes },
            ].map((block) => (
              <div key={block.label} className="p-3 rounded-lg bg-[#070B14] border border-slate-800/80">
                <div className="text-lg font-bold font-mono tabular-nums text-cyan-400">{block.mins}m</div>
                <div className="text-xs text-slate-400 mt-0.5">{block.label}</div>
              </div>
            ))}
          </div>
        ) : (
          <form onSubmit={handleSaveStructure} className="grid sm:grid-cols-5 gap-3 items-end">
            {(
              [
                ['concept', 'Concept (m)'],
                ['coding', 'Coding (m)'],
                ['debugging', 'Debug (m)'],
                ['notes', 'Notes (m)'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="space-y-1">
                <span className="text-xs text-slate-400">{label}</span>
                <input
                  type="number"
                  min={5}
                  max={360}
                  value={structDraft[key]}
                  onChange={(e) =>
                    setStructDraft((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white tabular-nums"
                />
              </label>
            ))}
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer"
            >
              Save split
            </button>
          </form>
        )}
      </section>

      {/* Single Primary Recommendation */}
      {recommended && !profile.examModePaused && (
        <section className="p-5 rounded-xl bg-[#0D1422] border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-cyan-400 font-medium">Recommended single next task</div>
            <div className="text-base font-semibold text-white">{recommended.topic.title}</div>
            <div className="text-xs text-slate-400">
              {recommended.stage.shortTitle} · {recommended.reason}
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openTopic(recommended.topic.id)}
              className="px-3.5 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Open topic
            </button>
            <button
              type="button"
              onClick={handleAddRecommended}
              className="px-3.5 py-2 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 text-xs font-medium hover:bg-cyan-500/25 cursor-pointer"
            >
              Add to queue
            </button>
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#0D1422] border border-slate-800 rounded-lg">
          {(
            [
              ['pending', `Pending (${pendingCount})`],
              ['completed', `Completed (${completedCount})`],
              ['all', `All (${tasks.length})`],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilter(val)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filter === val ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as 'all' | TaskCategory)}
          className="px-3 py-2 rounded-lg bg-[#0D1422] border border-slate-800 text-xs text-slate-200"
        >
          <option value="all">All categories</option>
          {(Object.keys(CATEGORY_LABELS) as TaskCategory[]).map((k) => (
            <option key={k} value={k}>
              {CATEGORY_LABELS[k]}
            </option>
          ))}
        </select>
      </div>

      {/* Tasks List */}
      <div className="rounded-xl bg-[#0D1422] border border-slate-800/80 divide-y divide-slate-800/70">
        {filteredTasks.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm text-slate-300">No tasks in this view yet.</p>
            <p className="text-xs text-slate-500">
              Keep your queue focused: add one main learning task, one coding task, or one project task.
            </p>
          </div>
        ) : (
          filteredTasks.map((t) => (
            <div key={t.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => updateTask(t.id, { completed: !t.completed })}
                  className="mt-0.5 text-slate-400 hover:text-cyan-400 cursor-pointer shrink-0"
                  aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}
                >
                  {t.completed ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Circle className="w-4 h-4" />
                  )}
                </button>
                <div className="min-w-0">
                  <div className={`text-sm font-medium ${t.completed ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                    {t.title}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{CATEGORY_LABELS[t.category]}</span>
                    <span>·</span>
                    <span
                      className={
                        t.priority === 'high'
                          ? 'text-amber-400'
                          : t.priority === 'low'
                          ? 'text-slate-400'
                          : 'text-cyan-400'
                      }
                    >
                      {t.priority} priority
                    </span>
                    <span>·</span>
                    <span>{t.scheduledLabel || 'Flexible'}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">
                      est {t.estimatedMinutes}m{t.actualMinutes > 0 ? ` / actual ${t.actualMinutes}m` : ''}
                    </span>
                  </div>
                  {t.notes && <p className="mt-1.5 text-xs text-slate-400">{t.notes}</p>}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                {!t.completed && (
                  <button
                    type="button"
                    onClick={() =>
                      updateTask(t.id, {
                        scheduledLabel: t.scheduledLabel === 'Next session' ? 'Later' : 'Next session',
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-700/80 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
                    title="Reschedule task"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reschedule
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEdit(t)}
                  className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                  aria-label="Edit task"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(t)}
                  className="p-1.5 text-slate-500 hover:text-red-400 cursor-pointer"
                  aria-label="Delete task"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Task Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg bg-[#0D1422] border border-slate-700 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">{editing ? 'Edit Task' : 'New Task'}</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Task title</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
              />
            </label>
            <div className="grid sm:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TaskCategory)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                >
                  {(Object.keys(CATEGORY_LABELS) as TaskCategory[]).map((k) => (
                    <option key={k} value={k}>
                      {CATEGORY_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Priority</span>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs text-slate-400">When</span>
                <select
                  value={scheduledLabel}
                  onChange={(e) => setScheduledLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                >
                  <option value="Today">Today</option>
                  <option value="Next session">Next session</option>
                  <option value="This week">This week</option>
                  <option value="Later">Later</option>
                </select>
              </label>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Estimated minutes</span>
                <input
                  type="number"
                  min={1}
                  max={720}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Actual minutes spent</span>
                <input
                  type="number"
                  min={0}
                  max={1440}
                  value={actualMinutes}
                  onChange={(e) => setActualMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white tabular-nums"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Notes</span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
              />
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer"
              >
                Save task
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete task?"
        description={`Remove "${deleteTarget?.title || ''}" from your task queue?`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleteTarget) await deleteTask(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
