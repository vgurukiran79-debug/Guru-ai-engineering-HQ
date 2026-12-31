import React, { useMemo, useState } from 'react';
import { Check, Circle, ExternalLink, Plus, Trash2, X } from 'lucide-react';
import { useHQ } from '../context/HQContext';
import { sanitizeUrl } from '../lib/hqUtils';
import { PortfolioProject, ProjectItem, ProjectItemType, ProjectStatus } from '../types/hq';
import { ConfirmDialog } from '../components/ConfirmDialog';

const STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: 'Planning',
  in_progress: 'In Progress',
  testing: 'Testing',
  completed: 'Completed',
  paused: 'Paused',
};

export const ProjectsView: React.FC = () => {
  const {
    projects,
    selectedProjectId,
    setSelectedProjectId,
    saveProject,
    deleteProject,
    projectItems,
    saveProjectItem,
    deleteProjectItem,
  } = useHQ();

  const [tab, setTab] = useState<'overview' | 'tasks' | 'bugs' | 'tests' | 'eval'>('overview');
  const [newProjModal, setNewProjModal] = useState(false);
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjCat, setNewProjCat] = useState('Applied AI');
  const [newProjSummary, setNewProjSummary] = useState('');

  // Project inline item add
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemDetail, setNewItemDetail] = useState('');
  const [newEvalExpected, setNewEvalExpected] = useState('');
  const [deleteProjTarget, setDeleteProjTarget] = useState<PortfolioProject | null>(null);
  const [editingMeta, setEditingMeta] = useState(false);

  const activeProject = projects.find((p) => p.id === selectedProjectId) || projects[0];
  const itemsForProject = useMemo(
    () => projectItems.filter((i) => i.projectId === activeProject?.id),
    [projectItems, activeProject?.id]
  );

  const tasks = itemsForProject.filter((i) => i.itemType === 'task');
  const bugs = itemsForProject.filter((i) => i.itemType === 'bug');
  const tests = itemsForProject.filter((i) => i.itemType === 'test');
  const evals = itemsForProject.filter((i) => i.itemType === 'eval_question');

  const evalSummary = useMemo(() => {
    if (evals.length === 0) return null;
    const avgRetrieval = evals.reduce((s, e) => s + (e.retrievalScore || 0), 0) / evals.length;
    const avgCorrect = evals.reduce((s, e) => s + (e.correctnessScore || 0), 0) / evals.length;
    const citationsOk = evals.filter((e) => e.citationAccurate).length;
    const groundedCount = evals.filter((e) => e.grounded).length;
    const hallucinationCount = evals.filter((e) => e.hallucination).length;
    const avgLatency = evals.reduce((s, e) => s + (e.latencyMs || 0), 0) / evals.length;
    const avgCost = evals.reduce((s, e) => s + (e.costUsd || 0), 0) / evals.length;
    return {
      count: evals.length,
      avgRetrieval: avgRetrieval.toFixed(1),
      avgCorrect: avgCorrect.toFixed(1),
      citationPct: Math.round((citationsOk / evals.length) * 100),
      groundedPct: Math.round((groundedCount / evals.length) * 100),
      hallucinationCount,
      avgLatency: Math.round(avgLatency),
      avgCost: avgCost.toFixed(4),
    };
  }, [evals]);

  // Project edit draft
  const [metaDraft, setMetaDraft] = useState<Partial<PortfolioProject>>({});
  const openMetaEdit = () => {
    if (!activeProject) return;
    setMetaDraft({
      title: activeProject.title,
      category: activeProject.category,
      summary: activeProject.summary || '',
      problemStatement: activeProject.problemStatement || '',
      targetUsers: activeProject.targetUsers || '',
      architecture: activeProject.architecture || '',
      githubUrl: activeProject.githubUrl || '',
      demoUrl: activeProject.demoUrl || '',
      docsUrl: activeProject.docsUrl || '',
      learningNotes: activeProject.learningNotes || '',
      evaluationNotes: activeProject.evaluationNotes || '',
    });
    setEditingMeta(true);
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    await saveProject({
      ...activeProject,
      ...metaDraft,
      title: metaDraft.title || activeProject.title,
      category: metaDraft.category || activeProject.category,
    });
    setEditingMeta(false);
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjTitle.trim()) return;
    const created = await saveProject({
      title: newProjTitle.trim(),
      category: newProjCat.trim() || 'Applied AI',
      summary: newProjSummary.trim(),
      status: 'planning',
      isFlagship: false,
      techStack: ['Python'],
      features: [],
      screenshots: [],
    });
    setSelectedProjectId(created.id);
    setNewProjTitle('');
    setNewProjSummary('');
    setNewProjModal(false);
  };

  const handleAddItem = async (type: ProjectItemType, e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newItemTitle.trim()) return;
    await saveProjectItem({
      projectId: activeProject.id,
      itemType: type,
      title: newItemTitle.trim(),
      detail: newItemDetail.trim(),
      expectedAnswer: type === 'eval_question' ? newEvalExpected.trim() : '',
      status: 'open',
      retrievalScore: 0,
      correctnessScore: 0,
      citationAccurate: false,
      grounded: false,
      hallucination: false,
      latencyMs: 0,
      costUsd: 0,
    });
    setNewItemTitle('');
    setNewItemDetail('');
    setNewEvalExpected('');
  };

  const renderItemList = (items: ProjectItem[], type: ProjectItemType, placeholder: string) => (
    <div className="space-y-4">
      <form onSubmit={(e) => handleAddItem(type, e)} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={newItemTitle}
          onChange={(e) => setNewItemTitle(e.target.value)}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
        />
        <input
          type="text"
          value={newItemDetail}
          onChange={(e) => setNewItemDetail(e.target.value)}
          placeholder="Detail / notes (optional)"
          className="sm:w-60 px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer whitespace-nowrap"
        >
          Add
        </button>
      </form>

      <div className="divide-y divide-slate-800/70 rounded-xl border border-slate-800/80 bg-[#090F1B]">
        {items.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">No items recorded yet.</div>
        ) : (
          items.map((item) => {
            const done = item.status === 'done' || item.status === 'passed';
            return (
              <div key={item.id} className="p-3.5 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      saveProjectItem({
                        ...item,
                        status: done ? 'open' : type === 'test' ? 'passed' : 'done',
                      })
                    }
                    className="mt-0.5 text-slate-400 hover:text-cyan-400 cursor-pointer shrink-0"
                  >
                    {done ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <div className={`text-sm ${done ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                      {item.title}
                    </div>
                    {item.detail && <div className="text-xs text-slate-400 mt-0.5">{item.detail}</div>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteProjectItem(item.id)}
                  className="p-1 text-slate-500 hover:text-red-400 cursor-pointer shrink-0"
                  aria-label="Delete item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Projects Portfolio</h1>
          <p className="mt-1 text-sm text-slate-400">
            Track real engineering builds, tests, and honest RAG evaluation metrics.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewProjModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New project
        </button>
      </div>

      {/* Project Selector Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
        {projects.map((p) => {
          const active = p.id === activeProject?.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedProjectId(p.id);
                setTab('overview');
                setEditingMeta(false);
              }}
              className={`p-4 rounded-xl text-left border transition-colors cursor-pointer ${
                active
                  ? 'bg-cyan-500/10 border-cyan-500/60'
                  : 'bg-[#0D1422] border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div className="text-[11px] text-cyan-400 font-medium truncate">
                {p.isFlagship ? 'Flagship Product' : p.category}
              </div>
              <div className="mt-1 text-sm font-semibold text-white truncate">{p.title}</div>
              <div className="mt-1.5 text-xs text-slate-400">{STATUS_LABELS[p.status]}</div>
            </button>
          );
        })}
      </div>

      {/* Active Project Workspace */}
      {activeProject && (
        <section className="rounded-2xl bg-[#0D1422] border border-slate-800/90 overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-slate-400">
                <span className="text-cyan-400 font-medium">{activeProject.category}</span>
                {activeProject.isFlagship && ' · Flagship AI Product'}
              </div>
              <h2 className="text-xl font-bold text-white">{activeProject.title}</h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <select
                value={activeProject.status}
                onChange={(e) =>
                  saveProject({ ...activeProject, status: e.target.value as ProjectStatus })
                }
                className="px-3 py-1.5 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
              >
                {(Object.keys(STATUS_LABELS) as ProjectStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={openMetaEdit}
                className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Edit details
              </button>
              {!activeProject.isFlagship && (
                <button
                  type="button"
                  onClick={() => setDeleteProjTarget(activeProject)}
                  className="p-1.5 text-slate-500 hover:text-red-400 cursor-pointer"
                  aria-label="Delete project"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Internal Workspace Tabs */}
          <div className="px-6 pt-3 border-b border-slate-800/80 flex gap-5 overflow-x-auto text-xs font-medium">
            {(
              [
                ['overview', 'Overview'],
                ['tasks', `Tasks (${tasks.length})`],
                ['bugs', `Bugs (${bugs.length})`],
                ['tests', `Testing Checklist (${tests.length})`],
                ['eval', `Evaluation Dataset (${evals.length}${activeProject.isFlagship ? '/50' : ''})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`pb-3 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === id
                    ? 'border-cyan-500 text-cyan-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {tab === 'overview' && !editingMeta && (
              <div className="space-y-6">
                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Summary</h3>
                      <p className="text-sm text-slate-200 leading-relaxed">{activeProject.summary || 'Not added yet.'}</p>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Problem Statement</h3>
                      <p className="text-sm text-slate-300 leading-relaxed">{activeProject.problemStatement || 'Not added yet.'}</p>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Target Users</h3>
                      <p className="text-sm text-slate-300">{activeProject.targetUsers || 'Not specified.'}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Technical Architecture</h3>
                      <p className="text-sm text-slate-200 leading-relaxed font-mono text-xs bg-[#070B14] border border-slate-800 rounded-lg p-3.5">
                        {activeProject.architecture || 'Define your architecture pipeline here.'}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Tech Stack</h3>
                      <p className="text-sm text-slate-300">
                        {activeProject.techStack.length > 0 ? activeProject.techStack.join(' · ') : 'None listed'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-4 pt-1">
                      {[
                        { label: 'GitHub Repository', url: activeProject.githubUrl },
                        { label: 'Live Demo', url: activeProject.demoUrl },
                        { label: 'Documentation', url: activeProject.docsUrl },
                      ].map((lnk) => {
                        const safe = sanitizeUrl(lnk.url);
                        return safe ? (
                          <a
                            key={lnk.label}
                            href={safe}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:underline"
                          >
                            {lnk.label}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span key={lnk.label} className="text-xs text-slate-600">
                            {lnk.label}: not linked
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {activeProject.features.length > 0 && (
                  <div className="pt-4 border-t border-slate-800/80">
                    <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Planned / Recorded Features</h3>
                    <ul className="grid sm:grid-cols-2 gap-2 text-sm text-slate-300 list-disc pl-5">
                      {activeProject.features.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeProject.learningNotes && (
                  <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800 space-y-1">
                    <h3 className="text-xs font-semibold text-cyan-400">Engineering & Completion Notes</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{activeProject.learningNotes}</p>
                  </div>
                )}
              </div>
            )}

            {tab === 'overview' && editingMeta && (
              <form onSubmit={handleSaveMeta} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="space-y-1">
                    <span className="text-xs text-slate-400">Project title</span>
                    <input
                      type="text"
                      value={metaDraft.title || ''}
                      onChange={(e) => setMetaDraft((d) => ({ ...d, title: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs text-slate-400">Category</span>
                    <input
                      type="text"
                      value={metaDraft.category || ''}
                      onChange={(e) => setMetaDraft((d) => ({ ...d, category: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-400">Summary</span>
                  <textarea
                    rows={2}
                    value={metaDraft.summary || ''}
                    onChange={(e) => setMetaDraft((d) => ({ ...d, summary: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-400">Problem statement</span>
                  <textarea
                    rows={2}
                    value={metaDraft.problemStatement || ''}
                    onChange={(e) => setMetaDraft((d) => ({ ...d, problemStatement: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-400">Technical architecture</span>
                  <textarea
                    rows={2}
                    value={metaDraft.architecture || ''}
                    onChange={(e) => setMetaDraft((d) => ({ ...d, architecture: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                  />
                </label>
                <div className="grid sm:grid-cols-3 gap-4">
                  <label className="space-y-1">
                    <span className="text-xs text-slate-400">GitHub URL</span>
                    <input
                      type="url"
                      value={metaDraft.githubUrl || ''}
                      onChange={(e) => setMetaDraft((d) => ({ ...d, githubUrl: e.target.value }))}
                      placeholder="https://github.com/..."
                      className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs text-slate-400">Demo URL</span>
                    <input
                      type="url"
                      value={metaDraft.demoUrl || ''}
                      onChange={(e) => setMetaDraft((d) => ({ ...d, demoUrl: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs text-slate-400">Docs URL</span>
                    <input
                      type="url"
                      value={metaDraft.docsUrl || ''}
                      onChange={(e) => setMetaDraft((d) => ({ ...d, docsUrl: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-400">Learning notes</span>
                  <textarea
                    rows={3}
                    value={metaDraft.learningNotes || ''}
                    onChange={(e) => setMetaDraft((d) => ({ ...d, learningNotes: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                  />
                </label>
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingMeta(false)}
                    className="px-4 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer"
                  >
                    Save changes
                  </button>
                </div>
              </form>
            )}

            {tab === 'tasks' && renderItemList(tasks, 'task', 'Add development task...')}
            {tab === 'bugs' && renderItemList(bugs, 'bug', 'Log bug or issue to fix...')}
            {tab === 'tests' && renderItemList(tests, 'test', 'Add technical verification test case...')}

            {tab === 'eval' && (
              <div className="space-y-5">
                {activeProject.isFlagship && (
                  <p className="text-xs text-slate-300">
                    Maintain at least <strong className="text-white">50 manually reviewed test questions</strong> before marking VTU Study Copilot complete.
                  </p>
                )}

                {evalSummary && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
                    {[
                      { label: 'Questions', val: `${evalSummary.count}` },
                      { label: 'Avg Retrieval', val: `${evalSummary.avgRetrieval}/5` },
                      { label: 'Avg Correctness', val: `${evalSummary.avgCorrect}/5` },
                      { label: 'Citations OK', val: `${evalSummary.citationPct}%` },
                      { label: 'Grounded', val: `${evalSummary.groundedPct}%` },
                      { label: 'Hallucinations', val: `${evalSummary.hallucinationCount}` },
                      { label: 'Avg Latency', val: `${evalSummary.avgLatency}ms` },
                    ].map((m) => (
                      <div key={m.label} className="p-3 rounded-lg bg-[#070B14] border border-slate-800">
                        <div className="text-[11px] text-slate-500">{m.label}</div>
                        <div className="text-base font-bold font-mono tabular-nums text-white mt-0.5">{m.val}</div>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={(e) => handleAddItem('eval_question', e)} className="grid sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newItemTitle}
                    onChange={(e) => setNewItemTitle(e.target.value)}
                    placeholder="Test question (e.g. Explain deadlock conditions from OS Mod 3)"
                    className="sm:col-span-1 px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                  />
                  <input
                    type="text"
                    value={newEvalExpected}
                    onChange={(e) => setNewEvalExpected(e.target.value)}
                    placeholder="Expected source / key answer points"
                    className="sm:col-span-1 px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer"
                  >
                    Add test question
                  </button>
                </form>

                <div className="rounded-xl border border-slate-800 overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[760px] text-xs">
                    <thead className="bg-[#070B14] text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2.5 px-3 font-medium">Question</th>
                        <th className="py-2.5 px-2 font-medium">Retrieval</th>
                        <th className="py-2.5 px-2 font-medium">Correct</th>
                        <th className="py-2.5 px-2 font-medium">Citation</th>
                        <th className="py-2.5 px-2 font-medium">Grounded</th>
                        <th className="py-2.5 px-2 font-medium">Halluc.?</th>
                        <th className="py-2.5 px-2 font-medium">ms</th>
                        <th className="py-2.5 px-2 font-medium"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {evals.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-6 px-3 text-center text-slate-500">
                            No evaluation questions added yet. Add your first real VTU test question above.
                          </td>
                        </tr>
                      ) : (
                        evals.map((ev) => (
                          <tr key={ev.id} className="hover:bg-slate-800/30">
                            <td className="py-2.5 px-3 max-w-xs">
                              <div className="text-slate-100">{ev.title}</div>
                              {ev.expectedAnswer && (
                                <div className="text-[11px] text-slate-500 truncate">{ev.expectedAnswer}</div>
                              )}
                            </td>
                            <td className="py-2.5 px-2">
                              <input
                                type="number"
                                min={0}
                                max={5}
                                value={ev.retrievalScore || 0}
                                onChange={(e) => saveProjectItem({ ...ev, retrievalScore: Number(e.target.value) })}
                                className="w-12 px-1.5 py-1 rounded bg-[#070B14] border border-slate-700 text-white tabular-nums"
                              />
                            </td>
                            <td className="py-2.5 px-2">
                              <input
                                type="number"
                                min={0}
                                max={5}
                                value={ev.correctnessScore || 0}
                                onChange={(e) => saveProjectItem({ ...ev, correctnessScore: Number(e.target.value) })}
                                className="w-12 px-1.5 py-1 rounded bg-[#070B14] border border-slate-700 text-white tabular-nums"
                              />
                            </td>
                            <td className="py-2.5 px-2">
                              <input
                                type="checkbox"
                                checked={Boolean(ev.citationAccurate)}
                                onChange={(e) => saveProjectItem({ ...ev, citationAccurate: e.target.checked })}
                                className="accent-cyan-500"
                              />
                            </td>
                            <td className="py-2.5 px-2">
                              <input
                                type="checkbox"
                                checked={Boolean(ev.grounded)}
                                onChange={(e) => saveProjectItem({ ...ev, grounded: e.target.checked })}
                                className="accent-emerald-500"
                              />
                            </td>
                            <td className="py-2.5 px-2">
                              <input
                                type="checkbox"
                                checked={Boolean(ev.hallucination)}
                                onChange={(e) => saveProjectItem({ ...ev, hallucination: e.target.checked })}
                                className="accent-red-500"
                              />
                            </td>
                            <td className="py-2.5 px-2">
                              <input
                                type="number"
                                min={0}
                                value={ev.latencyMs || 0}
                                onChange={(e) => saveProjectItem({ ...ev, latencyMs: Number(e.target.value) })}
                                className="w-16 px-1.5 py-1 rounded bg-[#070B14] border border-slate-700 text-white tabular-nums"
                              />
                            </td>
                            <td className="py-2.5 px-2 text-right">
                              <button
                                type="button"
                                onClick={() => deleteProjectItem(ev.id)}
                                className="p-1 text-slate-500 hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* New Project Modal */}
      {newProjModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleCreateProject} className="w-full max-w-md bg-[#0D1422] border border-slate-700 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Create Project</h2>
              <button type="button" onClick={() => setNewProjModal(false)} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Title</span>
              <input
                type="text"
                required
                value={newProjTitle}
                onChange={(e) => setNewProjTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Category</span>
              <input
                type="text"
                value={newProjCat}
                onChange={(e) => setNewProjCat(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Summary</span>
              <textarea
                rows={3}
                value={newProjSummary}
                onChange={(e) => setNewProjSummary(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
              />
            </label>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setNewProjModal(false)} className="px-4 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer">
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteProjTarget)}
        title="Delete project?"
        description={`Remove "${deleteProjTarget?.title || ''}" from your portfolio?`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleteProjTarget) {
            await deleteProject(deleteProjTarget.id);
            setSelectedProjectId('proj-vtu-copilot');
          }
          setDeleteProjTarget(null);
        }}
        onCancel={() => setDeleteProjTarget(null)}
      />
    </div>
  );
};
