import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Trash2 } from 'lucide-react';
import { useHQ } from '../context/HQContext';
import {
  findRecommendedNextTopic,
  formatDateShort,
  formatHours,
  getMissingPrerequisites,
} from '../lib/hqUtils';
import { SKILL_CATEGORIES, SkillCategoryKey } from '../types/hq';

export const AnalyticsView: React.FC = () => {
  const {
    profile,
    updateProfile,
    stages,
    allTopics,
    topicsById,
    topicProgress,
    projects,
    tasks,
    studySessions,
    weeklyReviews,
    saveWeeklyReview,
    deleteWeeklyReview,
  } = useHQ();

  // Weekly Review Draft
  const [label, setLabel] = useState(`Review — ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`);
  const [learned, setLearned] = useState('');
  const [built, setBuilt] = useState('');
  const [problemsSolved, setProblemsSolved] = useState('');
  const [unclearConcepts, setUnclearConcepts] = useState('');
  const [mistakes, setMistakes] = useState('');
  const [toRevise, setToRevise] = useState('');
  const [nextTask, setNextTask] = useState('');
  const [generatedPlan, setGeneratedPlan] = useState('');

  const stageChartData = useMemo(() => {
    return stages.map((s) => {
      const topics = s.modules.flatMap((m) => m.topics);
      const mastered = topics.filter((t) => topicProgress[t.id]?.status === 'mastered').length;
      const pct = topics.length > 0 ? Math.round((mastered / topics.length) * 100) : 0;
      return {
        name: `S${s.stageNumber}`,
        fullTitle: s.shortTitle,
        pct,
        mastered,
        total: topics.length,
      };
    });
  }, [stages, topicProgress]);

  const radarData = useMemo(
    () =>
      SKILL_CATEGORIES.map((c) => ({
        subject: c.short,
        score: profile.skillRatings[c.key] || 0,
        fullMark: 5,
      })),
    [profile.skillRatings]
  );

  const summary = useMemo(() => {
    const coreTopics = allTopics.filter((t) => !stages.find((s) => s.id === t.stageId)?.isOptional);
    const mastered = coreTopics.filter((t) => topicProgress[t.id]?.status === 'mastered').length;
    const revisionBacklog = allTopics.filter((t) => topicProgress[t.id]?.status === 'needs_revision').length;
    const totalMinutes = studySessions.reduce((acc, s) => acc + s.minutes, 0);
    const completedTasks = tasks.filter((t) => t.completed).length;
    const completedProjects = projects.filter((p) => p.status === 'completed').length;
    const avgConfidence =
      Object.values(topicProgress).length > 0
        ? (
            Object.values(topicProgress).reduce((acc, p) => acc + (p.confidence || 0), 0) /
            Object.values(topicProgress).length
          ).toFixed(1)
        : '0.0';

    return {
      overallPct: coreTopics.length > 0 ? Math.round((mastered / coreTopics.length) * 100) : 0,
      mastered,
      coreTotal: coreTopics.length,
      revisionBacklog,
      totalMinutes,
      completedTasks,
      completedProjects,
      avgConfidence,
    };
  }, [allTopics, stages, topicProgress, studySessions, tasks, projects]);

  const handleRatingChange = (key: SkillCategoryKey, value: number) => {
    updateProfile({
      skillRatings: {
        ...profile.skillRatings,
        [key]: value,
      },
    });
  };

  const handleGeneratePlan = () => {
    const rec = findRecommendedNextTopic(stages, topicProgress);
    const needsRevision = allTopics.filter((t) => topicProgress[t.id]?.status === 'needs_revision').slice(0, 2);
    const activeProjects = projects.filter((p) => p.status === 'in_progress' || p.status === 'planning');
    const dailyHrs = (profile.dailyMinutes / 60).toFixed(1);

    const lines: string[] = [
      `Flexible Next Learning Plan (based on ${dailyHrs}h/day — no calendar deadlines):`,
      '',
    ];

    if (needsRevision.length > 0) {
      lines.push(`1. Clear revision backlog: ${needsRevision.map((t) => t.title).join(', ')}`);
    } else if (rec) {
      const missing = getMissingPrerequisites(rec.topic, topicProgress, topicsById);
      lines.push(
        `1. Focus topic: ${rec.topic.title} (${rec.stage.shortTitle})` +
          (missing.length > 0 ? ` — check prereqs: ${missing.map((m) => m.title).join(', ')}` : '')
      );
      lines.push(`   Exercise: ${rec.topic.exercises[0] || rec.topic.miniProject}`);
    }

    lines.push(
      `2. Daily block split: ${profile.sessionStructure.concept}m concept, ${profile.sessionStructure.coding}m coding, ${profile.sessionStructure.debugging}m debugging, ${profile.sessionStructure.notes}m notes.`
    );

    if (activeProjects.length > 0) {
      lines.push(`3. Active build push: spend 1 focused block advancing "${activeProjects[0].title}".`);
    }

    if (unclearConcepts.trim()) {
      lines.push(`4. Clarify unclear area: ${unclearConcepts.trim()}`);
    }

    const planText = lines.join('\n');
    setGeneratedPlan(planText);
    if (rec && !nextTask.trim()) {
      setNextTask(rec.topic.title);
    }
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!learned.trim()) return;
    await saveWeeklyReview({
      label: label.trim() || 'Learning Review',
      learned: learned.trim(),
      built: built.trim(),
      problemsSolved: problemsSolved.trim(),
      unclearConcepts: unclearConcepts.trim(),
      mistakes: mistakes.trim(),
      toRevise: toRevise.trim(),
      nextTask: nextTask.trim(),
      generatedPlan: generatedPlan.trim(),
      hoursStudied: Number(formatHours(summary.totalMinutes)),
      topicsStudied: Object.keys(topicProgress).length,
    });
    setLearned('');
    setBuilt('');
    setProblemsSolved('');
    setUnclearConcepts('');
    setMistakes('');
    setToRevise('');
    setNextTask('');
    setGeneratedPlan('');
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Progress & Analytics</h1>
        <p className="mt-1 text-sm text-slate-400">
          All percentages are calculated strictly from your completed topics, checklists, logged sessions, and honest self-ratings.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Core completion', val: `${summary.overallPct}%` },
          { label: 'Skills mastered', val: `${summary.mastered}/${summary.coreTotal}` },
          { label: 'Projects done', val: String(summary.completedProjects) },
          { label: 'Hours recorded', val: `${formatHours(summary.totalMinutes)}h` },
          { label: 'Revision backlog', val: String(summary.revisionBacklog) },
          { label: 'Avg confidence', val: `${summary.avgConfidence}/5` },
        ].map((k) => (
          <div key={k.label} className="p-4 rounded-xl bg-[#0D1422] border border-slate-800/80">
            <div className="text-xs text-slate-400">{k.label}</div>
            <div className="text-xl font-bold font-mono tabular-nums text-white mt-0.5">{k.val}</div>
          </div>
        ))}
      </div>

      {/* Charts Split */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-[#0D1422] border border-slate-800/80 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-white">Stage-wise Mastery (%)</h2>
            <p className="text-xs text-slate-400">Calculated from topics explicitly marked Mastered after checklists.</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageChartData}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1422',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Bar dataKey="pct" fill="#06B6D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#0D1422] border border-slate-800/80 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-white">Self-Assessed Skill Radar</h2>
            <p className="text-xs text-slate-400">Honest self-ratings (0–5), not automated test scores.</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 5]} tick={{ fill: '#475569', fontSize: 10 }} />
                <Radar dataKey="score" stroke="#06B6D4" fill="#06B6D4" fillOpacity={0.28} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Honest Self-Rating Sliders */}
      <section className="p-6 rounded-2xl bg-[#0D1422] border border-slate-800/80 space-y-4">
        <h2 className="text-base font-semibold text-white">Update Honest Skill Self-Ratings</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-4">
          {SKILL_CATEGORIES.map((cat) => (
            <div key={cat.key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">{cat.label}</span>
                <span className="font-mono tabular-nums text-cyan-400">
                  {profile.skillRatings[cat.key] || 0}/5
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={5}
                step={1}
                value={profile.skillRatings[cat.key] || 0}
                onChange={(e) => handleRatingChange(cat.key, Number(e.target.value))}
                className="w-full accent-cyan-500"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Weekly Review & Reflection */}
      <section className="p-6 rounded-2xl bg-[#0D1422] border border-slate-800/80 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">Weekly Review & Reflection</h2>
            <p className="text-xs text-slate-400">Record honest progress and generate your next manageable learning plan.</p>
          </div>
          <button
            type="button"
            onClick={handleGeneratePlan}
            className="px-4 py-2 rounded-lg border border-cyan-500/50 bg-cyan-500/10 text-cyan-300 text-xs font-medium hover:bg-cyan-500/20 cursor-pointer whitespace-nowrap"
          >
            Generate My Next Learning Plan
          </button>
        </div>

        <form onSubmit={handleSaveReview} className="space-y-4">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Review title"
            className="w-full max-w-sm px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
          />
          <div className="grid md:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-xs text-slate-400">1. What did I learn?</span>
              <textarea rows={2} required value={learned} onChange={(e) => setLearned(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-slate-400">2. What did I build?</span>
              <textarea rows={2} value={built} onChange={(e) => setBuilt(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-slate-400">3. What problems did I solve?</span>
              <textarea rows={2} value={problemsSolved} onChange={(e) => setProblemsSolved(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-slate-400">4. What concepts are still unclear?</span>
              <textarea rows={2} value={unclearConcepts} onChange={(e) => setUnclearConcepts(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-slate-400">5. What mistakes did I make?</span>
              <textarea rows={2} value={mistakes} onChange={(e) => setMistakes(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-slate-400">6. What should I revise?</span>
              <textarea rows={2} value={toRevise} onChange={(e) => setToRevise(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs text-slate-400">7. What is my next most important task?</span>
            <input type="text" value={nextTask} onChange={(e) => setNextTask(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
          </label>

          {generatedPlan && (
            <div className="p-4 rounded-xl bg-[#070B14] border border-cyan-500/30 space-y-1">
              <div className="text-xs font-medium text-cyan-400">Recommended next learning plan</div>
              <pre className="text-xs text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">{generatedPlan}</pre>
            </div>
          )}

          <div className="flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer">
              Save review
            </button>
          </div>
        </form>

        {weeklyReviews.length > 0 && (
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Saved reflection history</h3>
            {weeklyReviews.map((r) => (
              <div key={r.id} className="p-4 rounded-xl bg-[#070B14] border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-medium text-white">{r.label}</div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-500">{formatDateShort(r.createdAt)}</span>
                    <button
                      type="button"
                      onClick={() => deleteWeeklyReview(r.id)}
                      className="text-slate-500 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-300">Learned: {r.learned}</p>
                {r.built && <p className="text-xs text-slate-400">Built: {r.built}</p>}
                {r.nextTask && <p className="text-xs text-cyan-400">Next: {r.nextTask}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
