import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Circle, Clock, Plus, Trash2 } from 'lucide-react';
import { useHQ } from '../context/HQContext';
import {
  findRecommendedNextTopic,
  formatHours,
  formatMinutes,
  getStatusColorClass,
  getStatusLabel,
  MOTIVATION_QUOTES,
  todayDateStr,
} from '../lib/hqUtils';
import { TaskCategory } from '../types/hq';

export const DashboardView: React.FC = () => {
  const {
    profile,
    stages,
    allTopics,
    topicsById,
    topicProgress,
    projects,
    tasks,
    studySessions,
    openTopic,
    setActiveNav,
    addTask,
    updateTask,
    deleteTask,
    logStudySession,
    isCloudMode,
  } = useHQ();

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<TaskCategory>('main');
  const [newTaskMinutes, setNewTaskMinutes] = useState(30);
  const [showAddTask, setShowAddTask] = useState(false);

  const [sessionMinutes, setSessionMinutes] = useState(60);
  const [sessionNote, setSessionNote] = useState('');
  const [showLogSession, setShowLogSession] = useState(false);

  const metrics = useMemo(() => {
    const coreTopics = allTopics.filter((t) => {
      const stage = stages.find((s) => s.id === t.stageId);
      return !stage?.isOptional;
    });
    let mastered = 0;
    let learning = 0;
    let revision = 0;
    for (const t of coreTopics) {
      const st = topicProgress[t.id]?.status || 'not_started';
      if (st === 'mastered') mastered++;
      else if (st === 'learning' || st === 'practicing') learning++;
      else if (st === 'needs_revision') revision++;
    }
    const overallPct = coreTopics.length > 0 ? Math.round((mastered / coreTopics.length) * 100) : 0;
    const projectsDone = projects.filter((p) => p.status === 'completed').length;
    const projectsActive = projects.filter((p) => p.status === 'in_progress' || p.status === 'testing').length;
    const totalMinutes = studySessions.reduce((acc, s) => acc + s.minutes, 0);

    // Flexible rolling 7-day summary
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentMinutes = studySessions
      .filter((s) => new Date(s.createdAt || s.sessionDate).getTime() >= sevenDaysAgo)
      .reduce((acc, s) => acc + s.minutes, 0);
    const recentTopics = Object.values(topicProgress).filter(
      (tp) => tp.lastStudiedAt && new Date(tp.lastStudiedAt).getTime() >= sevenDaysAgo
    ).length;
    const exercisesDone = Object.values(topicProgress).reduce(
      (acc, tp) => acc + (tp.completedExerciseIds?.length || 0),
      0
    );
    const tasksCompleted = tasks.filter((t) => t.completed).length;
    const projectsUpdated = projects.filter(
      (p) => p.updatedAt && new Date(p.updatedAt).getTime() >= sevenDaysAgo
    ).length;

    return {
      coreTotal: coreTopics.length,
      mastered,
      learning,
      revision,
      overallPct,
      projectsDone,
      projectsActive,
      totalMinutes,
      recentMinutes,
      recentTopics,
      exercisesDone,
      tasksCompleted,
      projectsUpdated,
    };
  }, [allTopics, stages, topicProgress, projects, studySessions, tasks]);

  const recommended = useMemo(
    () => findRecommendedNextTopic(stages, topicProgress),
    [stages, topicProgress]
  );

  const lastOpenedTopic = profile.lastTopicId ? topicsById[profile.lastTopicId] : null;
  const resumeTopic = lastOpenedTopic || recommended?.topic || stages[0]?.modules[0]?.topics[0];
  const resumeStage = resumeTopic ? stages.find((s) => s.id === resumeTopic.stageId) : null;
  const resumeModule = resumeStage?.modules.find((m) => m.id === resumeTopic?.moduleId);

  const todayTasks = useMemo(() => {
    const main = tasks.find((t) => t.category === 'main' && !t.completed) || tasks.find((t) => t.category === 'main');
    const coding = tasks.find((t) => t.category === 'coding' && !t.completed) || tasks.find((t) => t.category === 'coding');
    const project = tasks.find((t) => t.category === 'project' && !t.completed) || tasks.find((t) => t.category === 'project');
    return { main, coding, project };
  }, [tasks]);

  const quote = MOTIVATION_QUOTES[new Date().getDay() % MOTIVATION_QUOTES.length];

  const handleQuickAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    await addTask({
      title: newTaskTitle.trim(),
      category: newTaskCategory,
      priority: 'high',
      estimatedMinutes: newTaskMinutes,
      actualMinutes: 0,
      completed: false,
      notes: '',
      linkedTopicId: resumeTopic?.id || '',
      scheduledLabel: 'Today',
    });
    setNewTaskTitle('');
    setShowAddTask(false);
  };

  const handleQuickLogSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sessionMinutes <= 0) return;
    await logStudySession({
      topicId: resumeTopic?.id || '',
      topicTitle: resumeTopic?.title || 'General practice',
      minutes: sessionMinutes,
      category: 'Learning',
      note: sessionNote.trim(),
      sessionDate: todayDateStr(),
    });
    setSessionNote('');
    setShowLogSession(false);
  };

  return (
    <div className="space-y-8">
      {/* Welcome & Local-Mode Transparency */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Welcome back, {profile.name}.
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Your journey to becoming an Applied AI Engineer continues.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {!isCloudMode && (
            <button
              type="button"
              onClick={() => setActiveNav('settings')}
              className="text-xs text-amber-400 hover:text-amber-300 cursor-pointer whitespace-nowrap"
            >
              Local mode — enable cloud sync
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowLogSession((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-700/90 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            Log Study Time
          </button>
        </div>
      </section>

      {showLogSession && (
        <form
          onSubmit={handleQuickLogSession}
          className="p-5 rounded-xl bg-[#0D1422] border border-slate-800 flex flex-col sm:flex-row gap-3 items-end"
        >
          <label className="w-full sm:w-32 space-y-1">
            <span className="text-xs text-slate-400">Minutes</span>
            <input
              type="number"
              min={1}
              max={720}
              value={sessionMinutes}
              onChange={(e) => setSessionMinutes(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white tabular-nums"
            />
          </label>
          <label className="w-full flex-1 space-y-1">
            <span className="text-xs text-slate-400">What did you study or build?</span>
            <input
              type="text"
              value={sessionNote}
              onChange={(e) => setSessionNote(e.target.value)}
              placeholder={`e.g. Practiced ${resumeTopic?.title || 'Python functions'}`}
              className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
            />
          </label>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-sm hover:bg-cyan-400 cursor-pointer whitespace-nowrap"
          >
            Save session
          </button>
        </form>
      )}

      {/* Continue Learning Hero Anchor */}
      {resumeTopic && resumeStage && (
        <section className="p-6 sm:p-7 rounded-2xl bg-[#0D1422] border border-slate-800/90 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="text-cyan-400 font-medium">{resumeStage.shortTitle}</span>
              <span aria-hidden="true">·</span>
              <span>{resumeModule?.title || 'Core module'}</span>
              <span aria-hidden="true">·</span>
              <span className={getStatusColorClass(topicProgress[resumeTopic.id]?.status || 'not_started')}>
                {getStatusLabel(topicProgress[resumeTopic.id]?.status || 'not_started')}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              {resumeTopic.title}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">{resumeTopic.explanation}</p>
            {recommended && recommended.topic.id !== resumeTopic.id && (
              <p className="text-xs text-slate-400 pt-1">
                Next recommended:{' '}
                <button
                  type="button"
                  onClick={() => openTopic(recommended.topic.id)}
                  className="text-cyan-400 hover:underline cursor-pointer"
                >
                  {recommended.topic.title}
                </button>{' '}
                ({recommended.reason})
              </p>
            )}
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openTopic(resumeTopic.id)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-sm hover:bg-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              Continue Learning
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveNav('roadmap')}
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg border border-slate-700 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              View Roadmap
            </button>
          </div>
        </section>
      )}

      {/* Honest Progress Metrics Row */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: 'Overall progress', value: `${metrics.overallPct}%`, sub: `${metrics.mastered} / ${metrics.coreTotal} core` },
          { label: 'Skills mastered', value: String(metrics.mastered), sub: `${metrics.revision} need revision` },
          { label: 'Currently learning', value: String(metrics.learning), sub: 'Active topics' },
          { label: 'Projects done', value: String(metrics.projectsDone), sub: `${metrics.projectsActive} in progress` },
          { label: 'Hours recorded', value: `${formatHours(metrics.totalMinutes)}h`, sub: `${studySessions.length} sessions` },
          { label: 'Current stage', value: `Stage ${recommended?.stage.stageNumber ?? 0}`, sub: recommended?.stage.shortTitle || 'Setup' },
        ].map((stat) => (
          <div key={stat.label} className="p-4 rounded-xl bg-[#0D1422] border border-slate-800/80 space-y-1">
            <div className="text-xs text-slate-400">{stat.label}</div>
            <div className="text-xl font-bold text-white font-mono tabular-nums">{stat.value}</div>
            <div className="text-[11px] text-slate-500 tabular-nums">{stat.sub}</div>
          </div>
        ))}
      </section>

      {/* Today's Focus + Weekly Summary Split */}
      <section className="grid lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 p-6 rounded-2xl bg-[#0D1422] border border-slate-800/80 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">Today's Focus</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Target {formatMinutes(profile.dailyMinutes)} daily — {profile.sessionStructure.concept}m concept · {profile.sessionStructure.coding}m coding · {profile.sessionStructure.debugging}m debug · {profile.sessionStructure.notes}m notes
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddTask((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add task
            </button>
          </div>

          {showAddTask && (
            <form onSubmit={handleQuickAddTask} className="p-4 rounded-xl bg-[#070B14] border border-slate-800 space-y-3">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Write one focused task..."
                className="w-full px-3 py-2 rounded-lg bg-[#0D1422] border border-slate-700 text-sm text-white"
              />
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={newTaskCategory}
                  onChange={(e) => setNewTaskCategory(e.target.value as TaskCategory)}
                  className="px-3 py-2 rounded-lg bg-[#0D1422] border border-slate-700 text-xs text-white"
                >
                  <option value="main">Main learning task</option>
                  <option value="coding">Coding task</option>
                  <option value="project">Project task</option>
                  <option value="exercise">Exercise</option>
                </select>
                <input
                  type="number"
                  min={5}
                  max={360}
                  value={newTaskMinutes}
                  onChange={(e) => setNewTaskMinutes(Number(e.target.value))}
                  className="w-24 px-3 py-2 rounded-lg bg-[#0D1422] border border-slate-700 text-xs text-white tabular-nums"
                />
                <span className="text-xs text-slate-400">min</span>
                <button
                  type="submit"
                  className="ml-auto px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer"
                >
                  Save task
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-800/80">
            {[
              { label: 'Main learning task', task: todayTasks.main, cat: 'main' as TaskCategory },
              { label: 'Coding task', task: todayTasks.coding, cat: 'coding' as TaskCategory },
              { label: 'Project task', task: todayTasks.project, cat: 'project' as TaskCategory },
            ].map(({ label, task, cat }) => (
              <div key={cat} className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  {task ? (
                    <button
                      type="button"
                      onClick={() => updateTask(task.id, { completed: !task.completed })}
                      className="mt-0.5 text-slate-400 hover:text-cyan-400 cursor-pointer shrink-0"
                      aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                    >
                      {task.completed ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>
                  ) : (
                    <Circle className="w-4 h-4 mt-0.5 text-slate-700 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500">{label}</div>
                    {task ? (
                      <div className={`text-sm mt-0.5 ${task.completed ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                        {task.title}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setNewTaskCategory(cat);
                          setShowAddTask(true);
                        }}
                        className="text-sm text-cyan-400/90 hover:text-cyan-300 mt-0.5 cursor-pointer"
                      >
                        Add a {label.toLowerCase()}
                      </button>
                    )}
                  </div>
                </div>
                {task && (
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono tabular-nums text-slate-400">
                      {task.estimatedMinutes}m
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteTask(task.id)}
                      className="p-1 text-slate-500 hover:text-red-400 cursor-pointer"
                      aria-label="Delete task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => setActiveNav('tasks')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              Manage all tasks ({tasks.length}) →
            </button>
          </div>
        </div>

        {/* Weekly Summary & Reminder */}
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-[#0D1422] border border-slate-800/80 space-y-4">
            <h2 className="text-base font-semibold text-white">Recent 7-Day Summary</h2>
            <div className="divide-y divide-slate-800/70 text-sm">
              {[
                { label: 'Time spent learning', val: formatMinutes(metrics.recentMinutes) },
                { label: 'Topics studied', val: String(metrics.recentTopics) },
                { label: 'Exercises completed', val: String(metrics.exercisesDone) },
                { label: 'Projects updated', val: String(metrics.projectsUpdated) },
                { label: 'Tasks completed', val: String(metrics.tasksCompleted) },
              ].map((row) => (
                <div key={row.label} className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-400 text-xs">{row.label}</span>
                  <span className="font-mono tabular-nums text-white text-sm">{row.val}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#0D1422] border border-slate-800/80 space-y-2">
            <div className="text-xs font-medium text-cyan-400">Engineering reminder</div>
            <p className="text-sm text-slate-200 leading-relaxed">“{quote}”</p>
          </div>
        </div>
      </section>
    </div>
  );
};
