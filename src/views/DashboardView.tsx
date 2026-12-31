import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Circle, Clock, Plus, Trash2 } from 'lucide-react';
import { useHQ } from '../context/HQContext';
import {
  findRecommendedNextTopic,
  formatDateShort,
  formatHours,
  formatMinutes,
  getStatusColorClass,
  getStatusLabel,
  MOTIVATION_QUOTES,
  todayDateStr,
} from '../lib/hqUtils';
import { ProjectStatus, TaskCategory } from '../types/hq';

const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: 'Planning',
  in_progress: 'In Progress',
  testing: 'Testing',
  completed: 'Completed',
  paused: 'Paused',
};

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
    setSelectedProjectId,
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

  const currentProject = useMemo(() => {
    return (
      projects.find((p) => p.status === 'in_progress' || p.status === 'testing') ||
      projects.find((p) => p.isFlagship) ||
      projects[0] ||
      null
    );
  }, [projects]);

  const recentActivity = useMemo(() => {
    return [...studySessions]
      .sort((a, b) => new Date(b.createdAt || b.sessionDate).getTime() - new Date(a.createdAt || a.sessionDate).getTime())
      .slice(0, 4);
  }, [studySessions]);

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
      {/* Top Section: Greeting, current stage, primary action */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="forge-title">
            Welcome back, {profile.name}.
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-[#A4B0C2]">
            <span>
              Stage {recommended?.stage.stageNumber ?? 0}
              {recommended?.stage.shortTitle ? ` · ${recommended.stage.shortTitle}` : ''}
            </span>
            <span aria-hidden="true" className="text-[#748198]">·</span>
            <span className="tabular-nums">{formatMinutes(profile.dailyMinutes)} daily focus</span>
            {!isCloudMode && (
              <>
                <span aria-hidden="true" className="text-[#748198]">·</span>
                <button
                  type="button"
                  onClick={() => setActiveNav('settings')}
                  className="text-amber-300 hover:underline cursor-pointer"
                >
                  Local mode
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowLogSession((v) => !v)}
            className="forge-btn-secondary"
          >
            <Clock className="w-4 h-4 text-[#45D6F5]" />
            Log Time
          </button>
          {resumeTopic && (
            <button
              type="button"
              onClick={() => openTopic(resumeTopic.id)}
              className="forge-btn-primary"
            >
              Continue Learning
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {showLogSession && (
        <form
          onSubmit={handleQuickLogSession}
          className="forge-card rounded-2xl p-6 flex flex-col sm:flex-row gap-4 items-end"
        >
          <label className="w-full sm:w-32 space-y-2">
            <span className="forge-label block">Minutes</span>
            <input
              type="number"
              min={1}
              max={720}
              value={sessionMinutes}
              onChange={(e) => setSessionMinutes(Number(e.target.value))}
              className="forge-input tabular-nums"
            />
          </label>
          <label className="w-full flex-1 space-y-2">
            <span className="forge-label block">What did you study or build?</span>
            <input
              type="text"
              value={sessionNote}
              onChange={(e) => setSessionNote(e.target.value)}
              placeholder={`e.g. Practiced ${resumeTopic?.title || 'Python functions'}`}
              className="forge-input"
            />
          </label>
          <button type="submit" className="forge-btn-primary w-full sm:w-auto">
            Save session
          </button>
        </form>
      )}

      {/* Progress Section: 4 balanced command-center metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="forge-card rounded-2xl p-6 space-y-4">
          <div className="space-y-1">
            <div className="forge-label">Overall learning progress</div>
            <div className="font-display text-2xl font-semibold text-[#F4F7FC] tabular-nums">
              {metrics.overallPct}%
            </div>
          </div>
          <div className="space-y-2">
            <div className="forge-progress-track">
              <div className="forge-progress-fill" style={{ width: `${metrics.overallPct}%` }} />
            </div>
            <div className="forge-meta tabular-nums">
              {metrics.mastered} of {metrics.coreTotal} core topics
            </div>
          </div>
        </div>

        <div className="forge-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <div className="forge-label">Skills mastered</div>
            <div className="font-display text-2xl font-semibold text-[#F4F7FC] tabular-nums">
              {metrics.mastered}
            </div>
          </div>
          <div className="forge-meta tabular-nums">
            {metrics.learning} active · {metrics.revision} to revise
          </div>
        </div>

        <div className="forge-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <div className="forge-label">Active projects</div>
            <div className="font-display text-2xl font-semibold text-[#F4F7FC] tabular-nums">
              {metrics.projectsActive}
            </div>
          </div>
          <div className="forge-meta tabular-nums">
            {metrics.projectsDone} completed · {projects.length} total
          </div>
        </div>

        <div className="forge-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <div className="forge-label">Total learning hours</div>
            <div className="font-display text-2xl font-semibold text-[#F4F7FC] tabular-nums">
              {formatHours(metrics.totalMinutes)}h
            </div>
          </div>
          <div className="forge-meta tabular-nums">
            {studySessions.length} sessions recorded
          </div>
        </div>
      </section>

      {/* Main Workspace Grid */}
      <section className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Continue Learning + Today's Focus */}
        <div className="lg:col-span-7 space-y-6">
          {resumeTopic && resumeStage && (
            <div className="forge-card-hero rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#45D6F5]">Continue learning</span>
                <span className={`text-xs font-medium ${getStatusColorClass(topicProgress[resumeTopic.id]?.status || 'not_started')}`}>
                  {getStatusLabel(topicProgress[resumeTopic.id]?.status || 'not_started')}
                </span>
              </div>

              <div className="space-y-2">
                <h2 className="forge-heading">{resumeTopic.title}</h2>
                <p className="forge-body">{resumeTopic.explanation}</p>
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="forge-meta">
                  {resumeStage.shortTitle} · {resumeModule?.title || 'Core module'}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveNav('roadmap')}
                    className="forge-btn-secondary forge-btn-sm"
                  >
                    Roadmap
                  </button>
                  <button
                    type="button"
                    onClick={() => openTopic(resumeTopic.id)}
                    className="forge-btn-primary forge-btn-sm"
                  >
                    Open topic
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Today's Main Tasks */}
          <div className="forge-card rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h2 className="forge-heading">Today’s Focus</h2>
                <p className="forge-meta tabular-nums">
                  {profile.sessionStructure.concept}m concept · {profile.sessionStructure.coding}m coding · {profile.sessionStructure.debugging}m debug · {profile.sessionStructure.notes}m notes
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddTask((v) => !v)}
                className="forge-btn-secondary forge-btn-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                Add task
              </button>
            </div>

            {showAddTask && (
              <form onSubmit={handleQuickAddTask} className="p-4 rounded-xl forge-subsurface space-y-4">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Write one focused task..."
                  className="forge-input"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value as TaskCategory)}
                    className="forge-input w-auto text-xs"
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
                    className="forge-input w-20 text-xs tabular-nums"
                  />
                  <span className="forge-meta">min</span>
                  <button type="submit" className="forge-btn-primary forge-btn-sm ml-auto">
                    Save task
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-white/[0.06]">
              {[
                { label: 'Main learning task', task: todayTasks.main, cat: 'main' as TaskCategory },
                { label: 'Coding task', task: todayTasks.coding, cat: 'coding' as TaskCategory },
                { label: 'Project task', task: todayTasks.project, cat: 'project' as TaskCategory },
              ].map(({ label, task, cat }) => (
                <div key={cat} className="py-4 first:pt-2 last:pb-0 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    {task ? (
                      <button
                        type="button"
                        onClick={() => updateTask(task.id, { completed: !task.completed })}
                        className="mt-0.5 text-[#748198] hover:text-[#45D6F5] transition-colors cursor-pointer shrink-0"
                        aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                      >
                        {task.completed ? (
                          <Check className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Circle className="w-4 h-4" />
                        )}
                      </button>
                    ) : (
                      <Circle className="w-4 h-4 mt-0.5 text-[#748198]/40 shrink-0" />
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <div className="forge-meta">{label}</div>
                      {task ? (
                        <div className={`text-sm ${task.completed ? 'line-through text-[#748198]' : 'text-[#F4F7FC]'}`}>
                          {task.title}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setNewTaskCategory(cat);
                            setShowAddTask(true);
                          }}
                          className="text-sm text-[#45D6F5] hover:underline cursor-pointer"
                        >
                          Add a {label.toLowerCase()}
                        </button>
                      )}
                    </div>
                  </div>
                  {task && (
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs tabular-nums text-[#748198]">
                        {task.estimatedMinutes}m
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        className="p-1.5 rounded-lg text-[#748198] hover:text-red-400 hover:bg-white/[0.04] transition-colors cursor-pointer"
                        aria-label="Delete task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-white/[0.06] flex justify-end">
              <button
                type="button"
                onClick={() => setActiveNav('tasks')}
                className="text-xs font-medium text-[#45D6F5] hover:underline cursor-pointer tabular-nums"
              >
                Manage all tasks ({tasks.length}) →
              </button>
            </div>
          </div>
        </div>

        {/* Right: Current Project + Recommended Next Topic */}
        <div className="lg:col-span-5 space-y-6">
          {currentProject && (
            <div className="forge-card forge-card-interactive rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#5687FF]">Current project</span>
                <span className="forge-meta">{PROJECT_STATUS_LABELS[currentProject.status]}</span>
              </div>
              <div className="space-y-2">
                <h2 className="forge-heading">{currentProject.title}</h2>
                <p className="forge-body line-clamp-3">
                  {currentProject.summary || 'Open this project to document architecture, tasks, and evaluation tests.'}
                </p>
              </div>
              {currentProject.techStack.length > 0 && (
                <div className="forge-meta truncate">
                  {currentProject.techStack.slice(0, 4).join(' · ')}
                </div>
              )}
              <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-2">
                <span className="forge-meta">
                  {currentProject.isFlagship ? 'Flagship build' : currentProject.category}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProjectId(currentProject.id);
                    setActiveNav('projects');
                  }}
                  className="text-xs font-medium text-[#45D6F5] hover:underline cursor-pointer"
                >
                  Open project →
                </button>
              </div>
            </div>
          )}

          {recommended && (
            <div className="forge-card forge-card-interactive rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#45D6F5]">Recommended next topic</span>
                <span className="forge-meta">{recommended.stage.shortTitle}</span>
              </div>
              <div className="space-y-2">
                <h2 className="forge-heading">{recommended.topic.title}</h2>
                <p className="forge-body line-clamp-2">{recommended.topic.explanation}</p>
              </div>
              <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-2">
                <span className="forge-meta">{recommended.reason}</span>
                <button
                  type="button"
                  onClick={() => openTopic(recommended.topic.id)}
                  className="text-xs font-medium text-[#45D6F5] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Start topic →
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Lower Section: Recent Activity, Weekly Summary, Personal Goals */}
      <section className="grid md:grid-cols-3 gap-6 items-stretch">
        {/* Recent Learning Activity */}
        <div className="forge-card rounded-2xl p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="forge-heading">Recent Activity</h2>
            <button
              type="button"
              onClick={() => setShowLogSession(true)}
              className="text-xs text-[#45D6F5] hover:underline cursor-pointer"
            >
              Log session
            </button>
          </div>
          {recentActivity.length === 0 ? (
            <p className="forge-body my-auto">
              No study sessions logged yet. Record your first focused block to build real history here.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {recentActivity.map((s) => (
                <div key={s.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm text-[#F4F7FC] truncate">{s.topicTitle || s.category}</div>
                    <div className="forge-meta truncate">
                      {formatDateShort(s.createdAt || s.sessionDate)}
                      {s.note ? ` · ${s.note}` : ''}
                    </div>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#45D6F5] shrink-0">
                    {s.minutes}m
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Weekly Summary */}
        <div className="forge-card rounded-2xl p-6 flex flex-col gap-4">
          <h2 className="forge-heading">Weekly Summary</h2>
          <div className="divide-y divide-white/[0.06]">
            {[
              { label: 'Time spent learning', val: formatMinutes(metrics.recentMinutes) },
              { label: 'Topics studied', val: String(metrics.recentTopics) },
              { label: 'Exercises completed', val: String(metrics.exercisesDone) },
              { label: 'Projects updated', val: String(metrics.projectsUpdated) },
              { label: 'Tasks completed', val: String(metrics.tasksCompleted) },
            ].map((row) => (
              <div key={row.label} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                <span className="text-xs text-[#A4B0C2]">{row.label}</span>
                <span className="font-mono tabular-nums text-sm font-medium text-[#F4F7FC]">{row.val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Personal Goals & Engineering Reminder */}
        <div className="forge-card rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <h2 className="forge-heading">Personal Goals</h2>
            <div className="space-y-3">
              <div>
                <div className="forge-meta">Primary goal</div>
                <div className="text-sm font-medium text-[#F4F7FC] mt-0.5">{profile.primaryGoal}</div>
              </div>
              <div>
                <div className="forge-meta">Institution</div>
                <div className="text-sm text-[#A4B0C2] mt-0.5">
                  {profile.college} · {profile.university}
                </div>
              </div>
              <div>
                <div className="forge-meta">Pace</div>
                <div className="text-sm text-[#A4B0C2] mt-0.5 tabular-nums">
                  {formatMinutes(profile.dailyMinutes)} daily · {profile.examModePaused ? 'Paused for exams' : 'Active'}
                </div>
              </div>
            </div>
          </div>
          <p className="pt-4 border-t border-white/[0.08] text-xs text-[#A4B0C2] leading-relaxed">
            “{quote}”
          </p>
        </div>
      </section>
    </div>
  );
};
