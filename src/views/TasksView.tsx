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
        <div className="space-y-1">
          <h1 className="forge-title">Daily Tasks</h1>
          <p className="forge-body">
            Flexible learning queue for {formatMinutes(profile.dailyMinutes)} daily sessions · no forced calendar deadlines.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => updateProfile({ examModePaused: !profile.examModePaused })}
            className={
              profile.examModePaused
                ? 'forge-btn-secondary border-amber-300/40 text-amber-300'
                : 'forge-btn-secondary'
            }
          >
            {profile.examModePaused ? (
              <>
                <PlayCircle className="w-4 h-4" />
                Resume learning
              </>
            ) : (
              <>
                <PauseCircle className="w-4 h-4" />
                Pause for exams
              </>
            )}
          </button>
          <button type="button" onClick={openAdd} className="forge-btn-primary">
            <Plus className="w-4 h-4" />
            Add task
          </button>
        </div>
      </div>

      {profile.examModePaused && (
        <div className="p-4 rounded-xl bg-amber-400/10 border border-amber-300/30 text-sm text-amber-200">
          Learning is paused for VTU examinations. Your roadmap, progress, and pending tasks are safely preserved until you resume.
        </div>
      )}

      {/* Session Structure */}
      <section className="forge-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="forge-heading">Session Structure ({formatMinutes(totalBlockMins)})</h2>
            <p className="forge-meta">Adjust the split anytime to fit your day.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setStructDraft(profile.sessionStructure);
              setEditingStructure((v) => !v);
            }}
            className="text-xs font-medium text-[#45D6F5] hover:underline cursor-pointer"
          >
            {editingStructure ? 'Cancel' : 'Edit structure'}
          </button>
        </div>

        {!editingStructure ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Understand concept', mins: profile.sessionStructure.concept },
              { label: 'Coding & implementation', mins: profile.sessionStructure.coding },
              { label: 'Testing & debugging', mins: profile.sessionStructure.debugging },
              { label: 'Notes & progress update', mins: profile.sessionStructure.notes },
            ].map((block) => (
              <div key={block.label} className="p-4 rounded-xl forge-subsurface space-y-1">
                <div className="font-display text-base font-semibold font-mono tabular-nums text-[#45D6F5]">
                  {block.mins}m
                </div>
                <div className="forge-meta">{block.label}</div>
              </div>
            ))}
          </div>
        ) : (
          <form onSubmit={handleSaveStructure} className="grid sm:grid-cols-5 gap-4 items-end">
            {(
              [
                ['concept', 'Concept (m)'],
                ['coding', 'Coding (m)'],
                ['debugging', 'Debug (m)'],
                ['notes', 'Notes (m)'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="space-y-1">
                <span className="forge-label block">{label}</span>
                <input
                  type="number"
                  min={5}
                  max={360}
                  value={structDraft[key]}
                  onChange={(e) =>
                    setStructDraft((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                  }
                  className="forge-input tabular-nums"
                />
              </label>
            ))}
            <button type="submit" className="forge-btn-primary">
              Save split
            </button>
          </form>
        )}
      </section>

      {/* Recommended Next Task */}
      {recommended && !profile.examModePaused && (
        <section className="forge-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-[#45D6F5] font-medium">Recommended next task</div>
            <div className="forge-heading">{recommended.topic.title}</div>
            <div className="forge-meta">
              {recommended.stage.shortTitle} · {recommended.reason}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openTopic(recommended.topic.id)}
              className="forge-btn-secondary forge-btn-sm"
            >
              Open topic
            </button>
            <button
              type="button"
              onClick={handleAddRecommended}
              className="forge-btn-accent-soft forge-btn-sm"
            >
              Add to queue
            </button>
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 forge-subsurface rounded-xl">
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
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                filter === val
                  ? 'bg-[#121E32] text-[#F4F7FC] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                  : 'text-[#A4B0C2] hover:text-[#F4F7FC]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as 'all' | TaskCategory)}
          className="forge-input w-auto text-xs"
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
      <div className="forge-card rounded-2xl divide-y divide-white/[0.06]">
        {filteredTasks.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm text-[#F4F7FC]">No tasks in this view yet.</p>
            <p className="forge-meta">
              Keep your queue focused: add one main learning task, one coding task, or one project task.
            </p>
          </div>
        ) : (
          filteredTasks.map((t) => (
            <div key={t.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => updateTask(t.id, { completed: !t.completed })}
                  className="mt-0.5 text-[#748198] hover:text-[#45D6F5] cursor-pointer shrink-0 transition-colors"
                  aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}
                >
                  {t.completed ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Circle className="w-4 h-4" />
                  )}
                </button>
                <div className="min-w-0 space-y-1">
                  <div className={`text-sm font-medium ${t.completed ? 'line-through text-[#748198]' : 'text-[#F4F7FC]'}`}>
                    {t.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#748198]">
                    <span>{CATEGORY_LABELS[t.category]}</span>
                    <span>·</span>
                    <span
                      className={
                        t.priority === 'high'
                          ? 'text-amber-300'
                          : t.priority === 'low'
                          ? 'text-[#748198]'
                          : 'text-[#45D6F5]'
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
                  {t.notes && <p className="text-xs text-[#A4B0C2] pt-1">{t.notes}</p>}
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
                    className="forge-btn-secondary forge-btn-sm"
                    title="Reschedule task"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reschedule
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEdit(t)}
                  className="p-2 rounded-lg text-[#748198] hover:text-[#F4F7FC] hover:bg-white/[0.05] cursor-pointer transition-colors"
                  aria-label="Edit task"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(t)}
                  className="p-2 rounded-lg text-[#748198] hover:text-red-400 hover:bg-white/[0.05] cursor-pointer transition-colors"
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
          className="fixed inset-0 z-50 flex items-center justify-center forge-backdrop p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg forge-modal rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="forge-heading">{editing ? 'Edit Task' : 'New Task'}</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#748198] hover:text-[#F4F7FC] hover:bg-white/[0.05] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="forge-label block">Task title</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="forge-input"
              />
            </label>
            <div className="grid sm:grid-cols-3 gap-4">
              <label className="space-y-1">
                <span className="forge-label block">Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TaskCategory)}
                  className="forge-input text-xs"
                >
                  {(Object.keys(CATEGORY_LABELS) as TaskCategory[]).map((k) => (
                    <option key={k} value={k}>
                      {CATEGORY_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="forge-label block">Priority</span>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="forge-input text-xs"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="forge-label block">When</span>
                <select
                  value={scheduledLabel}
                  onChange={(e) => setScheduledLabel(e.target.value)}
                  className="forge-input text-xs"
                >
                  <option value="Today">Today</option>
                  <option value="Next session">Next session</option>
                  <option value="This week">This week</option>
                  <option value="Later">Later</option>
                </select>
              </label>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="forge-label block">Estimated minutes</span>
                <input
                  type="number"
                  min={1}
                  max={720}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                  className="forge-input tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="forge-label block">Actual minutes spent</span>
                <input
                  type="number"
                  min={0}
                  max={1440}
                  value={actualMinutes}
                  onChange={(e) => setActualMinutes(Number(e.target.value))}
                  className="forge-input tabular-nums"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="forge-label block">Notes</span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="forge-input"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="forge-btn-secondary forge-btn-sm">
                Cancel
              </button>
              <button type="submit" className="forge-btn-primary forge-btn-sm">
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
