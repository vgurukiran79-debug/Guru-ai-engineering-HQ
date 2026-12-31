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
      <div className="space-y-1">
        <h1 className="forge-title">Progress & Analytics</h1>
        <p className="forge-body">
          All percentages are calculated strictly from completed topics, checklists, logged sessions, and self-ratings.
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
          <div key={k.label} className="forge-card rounded-2xl p-4 space-y-1">
            <div className="forge-meta">{k.label}</div>
            <div className="font-display text-xl font-semibold font-mono tabular-nums text-[#F4F7FC]">{k.val}</div>
          </div>
        ))}
      </div>

      {/* Charts Split */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="forge-card rounded-2xl p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="forge-heading">Stage-wise Mastery (%)</h2>
            <p className="forge-meta">Calculated from topics explicitly marked Mastered after checklists.</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageChartData}>
                <XAxis dataKey="name" stroke="#748198" fontSize={12} tickLine={false} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} />
                <YAxis domain={[0, 100]} stroke="#748198" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                  contentStyle={{
                    backgroundColor: '#121E32',
                    borderColor: 'rgba(255,255,255,0.12)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#F4F7FC',
                  }}
                />
                <Bar dataKey="pct" fill="#45D6F5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="forge-card rounded-2xl p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="forge-heading">Self-Assessed Skill Radar</h2>
            <p className="forge-meta">Honest self-ratings (0–5), not automated test scores.</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#A4B0C2', fontSize: 12 }} />
                <PolarRadiusAxis domain={[0, 5]} tick={{ fill: '#748198', fontSize: 10 }} axisLine={false} />
                <Radar dataKey="score" stroke="#45D6F5" fill="#5687FF" fillOpacity={0.28} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Honest Self-Rating Sliders */}
      <section className="forge-card rounded-2xl p-6 space-y-4">
        <h2 className="forge-heading">Update Honest Skill Self-Ratings</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-4">
          {SKILL_CATEGORIES.map((cat) => (
            <div key={cat.key} className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#A4B0C2]">{cat.label}</span>
                <span className="font-mono tabular-nums text-[#45D6F5]">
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
                className="w-full accent-[#45D6F5]"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Weekly Review & Reflection */}
      <section className="forge-card rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="forge-heading">Weekly Review & Reflection</h2>
            <p className="forge-meta">Record honest progress and generate your next manageable learning plan.</p>
          </div>
          <button type="button" onClick={handleGeneratePlan} className="forge-btn-accent-soft forge-btn-sm">
            Generate My Next Learning Plan
          </button>
        </div>

        <form onSubmit={handleSaveReview} className="space-y-4">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Review title"
            className="forge-input max-w-sm"
          />
          <div className="grid md:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="forge-label block">1. What did I learn?</span>
              <textarea rows={2} required value={learned} onChange={(e) => setLearned(e.target.value)} className="forge-input" />
            </label>
            <label className="space-y-1">
              <span className="forge-label block">2. What did I build?</span>
              <textarea rows={2} value={built} onChange={(e) => setBuilt(e.target.value)} className="forge-input" />
            </label>
            <label className="space-y-1">
              <span className="forge-label block">3. What problems did I solve?</span>
              <textarea rows={2} value={problemsSolved} onChange={(e) => setProblemsSolved(e.target.value)} className="forge-input" />
            </label>
            <label className="space-y-1">
              <span className="forge-label block">4. What concepts are still unclear?</span>
              <textarea rows={2} value={unclearConcepts} onChange={(e) => setUnclearConcepts(e.target.value)} className="forge-input" />
            </label>
            <label className="space-y-1">
              <span className="forge-label block">5. What mistakes did I make?</span>
              <textarea rows={2} value={mistakes} onChange={(e) => setMistakes(e.target.value)} className="forge-input" />
            </label>
            <label className="space-y-1">
              <span className="forge-label block">6. What should I revise?</span>
              <textarea rows={2} value={toRevise} onChange={(e) => setToRevise(e.target.value)} className="forge-input" />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="forge-label block">7. What is my next most important task?</span>
            <input type="text" value={nextTask} onChange={(e) => setNextTask(e.target.value)} className="forge-input" />
          </label>

          {generatedPlan && (
            <div className="p-4 rounded-xl forge-card-active space-y-2">
              <div className="text-xs font-medium text-[#45D6F5]">Recommended next learning plan</div>
              <pre className="text-sm text-[#F4F7FC] whitespace-pre-wrap font-sans leading-relaxed">{generatedPlan}</pre>
            </div>
          )}

          <div className="flex justify-end">
            <button type="submit" className="forge-btn-primary">
              Save review
            </button>
          </div>
        </form>

        {weeklyReviews.length > 0 && (
          <div className="pt-6 border-t border-white/[0.08] space-y-4">
            <h3 className="forge-label">Saved reflection history</h3>
            <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
              {weeklyReviews.map((r) => (
                <div key={r.id} className="py-4 space-y-1">
                  <div className="flex items-center justify-between gap-4">
                    <div className="text-sm font-medium text-[#F4F7FC]">{r.label}</div>
                    <div className="flex items-center gap-3">
                      <span className="forge-meta">{formatDateShort(r.createdAt)}</span>
                      <button
                        type="button"
                        onClick={() => deleteWeeklyReview(r.id)}
                        className="p-1.5 rounded-lg text-[#748198] hover:text-red-400 hover:bg-white/[0.04] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#A4B0C2]">Learned: {r.learned}</p>
                  {r.built && <p className="forge-meta">Built: {r.built}</p>}
                  {r.nextTask && <p className="text-xs text-[#45D6F5]">Next: {r.nextTask}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
