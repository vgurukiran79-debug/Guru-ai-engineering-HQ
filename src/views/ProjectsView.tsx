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
          className="forge-input flex-1"
        />
        <input
          type="text"
          value={newItemDetail}
          onChange={(e) => setNewItemDetail(e.target.value)}
          placeholder="Detail / notes (optional)"
          className="forge-input sm:w-64"
        />
        <button type="submit" className="forge-btn-primary">
          Add
        </button>
      </form>

      <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
        {items.length === 0 ? (
          <div className="py-8 text-center forge-meta">No items recorded yet.</div>
        ) : (
          items.map((item) => {
            const done = item.status === 'done' || item.status === 'passed';
            return (
              <div key={item.id} className="py-4 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      saveProjectItem({
                        ...item,
                        status: done ? 'open' : type === 'test' ? 'passed' : 'done',
                      })
                    }
                    className="mt-0.5 text-[#748198] hover:text-[#45D6F5] cursor-pointer shrink-0 transition-colors"
                  >
                    {done ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                  </button>
                  <div className="min-w-0 space-y-0.5">
                    <div className={`text-sm ${done ? 'line-through text-[#748198]' : 'text-[#F4F7FC]'}`}>
                      {item.title}
                    </div>
                    {item.detail && <div className="forge-meta">{item.detail}</div>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteProjectItem(item.id)}
                  className="p-1.5 rounded-lg text-[#748198] hover:text-red-400 hover:bg-white/[0.04] cursor-pointer shrink-0 transition-colors"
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
        <div className="space-y-1">
          <h1 className="forge-title">Projects Portfolio</h1>
          <p className="forge-body">
            Track real engineering builds, tests, and honest RAG evaluation metrics.
          </p>
        </div>
        <button type="button" onClick={() => setNewProjModal(true)} className="forge-btn-primary">
          <Plus className="w-4 h-4" />
          New project
        </button>
      </div>

      {/* Project Selector Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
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
              className={`p-4 rounded-2xl text-left transition-all cursor-pointer space-y-1 ${
                active ? 'forge-card-active' : 'forge-card forge-card-interactive'
              }`}
            >
              <div className="text-xs text-[#45D6F5] font-medium truncate">
                {p.isFlagship ? 'Flagship Product' : p.category}
              </div>
              <div className="text-sm font-semibold text-[#F4F7FC] truncate">{p.title}</div>
              <div className="forge-meta">{STATUS_LABELS[p.status]}</div>
            </button>
          );
        })}
      </div>

      {/* Active Project Workspace */}
      {activeProject && (
        <section className="forge-card-hero rounded-2xl overflow-hidden">
          <div className="px-6 py-6 border-b border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-[#A4B0C2]">
                <span className="text-[#45D6F5] font-medium">{activeProject.category}</span>
                {activeProject.isFlagship && ' · Flagship AI Product'}
              </div>
              <h2 className="forge-title">{activeProject.title}</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <select
                value={activeProject.status}
                onChange={(e) =>
                  saveProject({ ...activeProject, status: e.target.value as ProjectStatus })
                }
                className="forge-input w-auto text-xs"
              >
                {(Object.keys(STATUS_LABELS) as ProjectStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
              <button type="button" onClick={openMetaEdit} className="forge-btn-secondary forge-btn-sm">
                Edit details
              </button>
              {!activeProject.isFlagship && (
                <button
                  type="button"
                  onClick={() => setDeleteProjTarget(activeProject)}
                  className="p-2 rounded-lg text-[#748198] hover:text-red-400 hover:bg-white/[0.05] cursor-pointer"
                  aria-label="Delete project"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Internal Workspace Tabs */}
          <div className="px-6 pt-4 border-b border-white/[0.08] flex gap-6 overflow-x-auto text-xs font-medium">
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
                className={`pb-3 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  tab === id
                    ? 'border-[#45D6F5] text-[#F4F7FC]'
                    : 'border-transparent text-[#748198] hover:text-[#F4F7FC]'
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
                    <div className="space-y-1">
                      <h3 className="forge-label">Summary</h3>
                      <p className="text-sm text-[#F4F7FC]/95 leading-relaxed">{activeProject.summary || 'Not added yet.'}</p>
                    </div>
                    <div className="space-y-1">
                      <h3 className="forge-label">Problem statement</h3>
                      <p className="forge-body">{activeProject.problemStatement || 'Not added yet.'}</p>
                    </div>
                    <div className="space-y-1">
                      <h3 className="forge-label">Target users</h3>
                      <p className="forge-body">{activeProject.targetUsers || 'Not specified.'}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-1">
                      <h3 className="forge-label">Technical architecture</h3>
                      <p className="text-xs font-mono text-[#F4F7FC]/90 leading-relaxed forge-subsurface rounded-xl p-4">
                        {activeProject.architecture || 'Define your architecture pipeline here.'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <h3 className="forge-label">Tech stack</h3>
                      <p className="forge-body">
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
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#45D6F5] hover:underline"
                          >
                            {lnk.label}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span key={lnk.label} className="forge-meta">
                            {lnk.label}: not linked
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {activeProject.features.length > 0 && (
                  <div className="pt-6 border-t border-white/[0.08] space-y-2">
                    <h3 className="forge-label">Planned / recorded features</h3>
                    <ul className="grid sm:grid-cols-2 gap-2 text-sm text-[#A4B0C2] list-disc pl-5">
                      {activeProject.features.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeProject.learningNotes && (
                  <div className="p-4 rounded-xl forge-subsurface space-y-1">
                    <h3 className="text-xs font-semibold text-[#45D6F5]">Engineering & completion notes</h3>
                    <p className="text-sm text-[#A4B0C2] leading-relaxed">{activeProject.learningNotes}</p>
                  </div>
                )}
              </div>
            )}

            {tab === 'overview' && editingMeta && (
              <form onSubmit={handleSaveMeta} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="space-y-1">
                    <span className="forge-label block">Project title</span>
                    <input
                      type="text"
                      value={metaDraft.title || ''}
                      onChange={(e) => setMetaDraft((d) => ({ ...d, title: e.target.value }))}
                      className="forge-input"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="forge-label block">Category</span>
                    <input
                      type="text"
                      value={metaDraft.category || ''}
                      onChange={(e) => setMetaDraft((d) => ({ ...d, category: e.target.value }))}
                      className="forge-input"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="forge-label block">Summary</span>
                  <textarea
                    rows={2}
                    value={metaDraft.summary || ''}
                    onChange={(e) => setMetaDraft((d) => ({ ...d, summary: e.target.value }))}
                    className="forge-input"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="forge-label block">Problem statement</span>
                  <textarea
                    rows={2}
                    value={metaDraft.problemStatement || ''}
                    onChange={(e) => setMetaDraft((d) => ({ ...d, problemStatement: e.target.value }))}
                    className="forge-input"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="forge-label block">Technical architecture</span>
                  <textarea
                    rows={2}
                    value={metaDraft.architecture || ''}
                    onChange={(e) => setMetaDraft((d) => ({ ...d, architecture: e.target.value }))}
                    className="forge-input"
                  />
                </label>
                <div className="grid sm:grid-cols-3 gap-4">
                  <label className="space-y-1">
                    <span className="forge-label block">GitHub URL</span>
                    <input
                      type="url"
                      value={metaDraft.githubUrl || ''}
                      onChange={(e) => setMetaDraft((d) => ({ ...d, githubUrl: e.target.value }))}
                      placeholder="https://github.com/..."
                      className="forge-input"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="forge-label block">Demo URL</span>
                    <input
                      type="url"
                      value={metaDraft.demoUrl || ''}
                      onChange={(e) => setMetaDraft((d) => ({ ...d, demoUrl: e.target.value }))}
                      className="forge-input"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="forge-label block">Docs URL</span>
                    <input
                      type="url"
                      value={metaDraft.docsUrl || ''}
                      onChange={(e) => setMetaDraft((d) => ({ ...d, docsUrl: e.target.value }))}
                      className="forge-input"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="forge-label block">Learning notes</span>
                  <textarea
                    rows={3}
                    value={metaDraft.learningNotes || ''}
                    onChange={(e) => setMetaDraft((d) => ({ ...d, learningNotes: e.target.value }))}
                    className="forge-input"
                  />
                </label>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setEditingMeta(false)} className="forge-btn-secondary forge-btn-sm">
                    Cancel
                  </button>
                  <button type="submit" className="forge-btn-primary forge-btn-sm">
                    Save changes
                  </button>
                </div>
              </form>
            )}

            {tab === 'tasks' && renderItemList(tasks, 'task', 'Add development task...')}
            {tab === 'bugs' && renderItemList(bugs, 'bug', 'Log bug or issue to fix...')}
            {tab === 'tests' && renderItemList(tests, 'test', 'Add technical verification test case...')}

            {tab === 'eval' && (
              <div className="space-y-6">
                {activeProject.isFlagship && (
                  <p className="forge-body">
                    Maintain at least <strong className="text-[#F4F7FC]">50 manually reviewed test questions</strong> before marking VTU Study Copilot complete.
                  </p>
                )}

                {evalSummary && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-4">
                    {[
                      { label: 'Questions', val: `${evalSummary.count}` },
                      { label: 'Avg Retrieval', val: `${evalSummary.avgRetrieval}/5` },
                      { label: 'Avg Correct', val: `${evalSummary.avgCorrect}/5` },
                      { label: 'Citations OK', val: `${evalSummary.citationPct}%` },
                      { label: 'Grounded', val: `${evalSummary.groundedPct}%` },
                      { label: 'Hallucinations', val: `${evalSummary.hallucinationCount}` },
                      { label: 'Avg Latency', val: `${evalSummary.avgLatency}ms` },
                    ].map((m) => (
                      <div key={m.label} className="p-4 rounded-xl forge-subsurface">
                        <div className="forge-meta">{m.label}</div>
                        <div className="text-base font-semibold font-mono tabular-nums text-[#F4F7FC] mt-1">{m.val}</div>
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
                    className="forge-input sm:col-span-1"
                  />
                  <input
                    type="text"
                    value={newEvalExpected}
                    onChange={(e) => setNewEvalExpected(e.target.value)}
                    placeholder="Expected source / key answer points"
                    className="forge-input sm:col-span-1"
                  />
                  <button type="submit" className="forge-btn-primary">
                    Add test question
                  </button>
                </form>

                <div className="rounded-xl border border-white/[0.08] overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[760px] text-xs">
                    <thead className="bg-[#080D18]/70 text-[#748198] border-b border-white/[0.08]">
                      <tr>
                        <th className="py-3 px-4 font-medium">Question</th>
                        <th className="py-3 px-2 font-medium">Retrieval</th>
                        <th className="py-3 px-2 font-medium">Correct</th>
                        <th className="py-3 px-2 font-medium">Citation</th>
                        <th className="py-3 px-2 font-medium">Grounded</th>
                        <th className="py-3 px-2 font-medium">Halluc.?</th>
                        <th className="py-3 px-2 font-medium">ms</th>
                        <th className="py-3 px-2 font-medium"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {evals.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-8 px-4 text-center forge-meta">
                            No evaluation questions added yet. Add your first real VTU test question above.
                          </td>
                        </tr>
                      ) : (
                        evals.map((ev) => (
                          <tr key={ev.id} className="hover:bg-white/[0.03] transition-colors">
                            <td className="py-3 px-4 max-w-xs">
                              <div className="text-[#F4F7FC]">{ev.title}</div>
                              {ev.expectedAnswer && (
                                <div className="forge-meta truncate">{ev.expectedAnswer}</div>
                              )}
                            </td>
                            <td className="py-3 px-2">
                              <input
                                type="number"
                                min={0}
                                max={5}
                                value={ev.retrievalScore || 0}
                                onChange={(e) => saveProjectItem({ ...ev, retrievalScore: Number(e.target.value) })}
                                className="forge-input w-14 py-1 px-2 text-xs tabular-nums"
                              />
                            </td>
                            <td className="py-3 px-2">
                              <input
                                type="number"
                                min={0}
                                max={5}
                                value={ev.correctnessScore || 0}
                                onChange={(e) => saveProjectItem({ ...ev, correctnessScore: Number(e.target.value) })}
                                className="forge-input w-14 py-1 px-2 text-xs tabular-nums"
                              />
                            </td>
                            <td className="py-3 px-2">
                              <input
                                type="checkbox"
                                checked={Boolean(ev.citationAccurate)}
                                onChange={(e) => saveProjectItem({ ...ev, citationAccurate: e.target.checked })}
                                className="accent-[#45D6F5]"
                              />
                            </td>
                            <td className="py-3 px-2">
                              <input
                                type="checkbox"
                                checked={Boolean(ev.grounded)}
                                onChange={(e) => saveProjectItem({ ...ev, grounded: e.target.checked })}
                                className="accent-emerald-400"
                              />
                            </td>
                            <td className="py-3 px-2">
                              <input
                                type="checkbox"
                                checked={Boolean(ev.hallucination)}
                                onChange={(e) => saveProjectItem({ ...ev, hallucination: e.target.checked })}
                                className="accent-red-400"
                              />
                            </td>
                            <td className="py-3 px-2">
                              <input
                                type="number"
                                min={0}
                                value={ev.latencyMs || 0}
                                onChange={(e) => saveProjectItem({ ...ev, latencyMs: Number(e.target.value) })}
                                className="forge-input w-20 py-1 px-2 text-xs tabular-nums"
                              />
                            </td>
                            <td className="py-3 px-2 text-right">
                              <button
                                type="button"
                                onClick={() => deleteProjectItem(ev.id)}
                                className="p-1.5 rounded-lg text-[#748198] hover:text-red-400 hover:bg-white/[0.04] cursor-pointer"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center forge-backdrop p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleCreateProject} className="w-full max-w-md forge-modal rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="forge-heading">Create Project</h2>
              <button type="button" onClick={() => setNewProjModal(false)} className="p-1.5 rounded-lg text-[#748198] hover:text-[#F4F7FC] hover:bg-white/[0.05] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="forge-label block">Title</span>
              <input
                type="text"
                required
                value={newProjTitle}
                onChange={(e) => setNewProjTitle(e.target.value)}
                className="forge-input"
              />
            </label>
            <label className="block space-y-1">
              <span className="forge-label block">Category</span>
              <input
                type="text"
                value={newProjCat}
                onChange={(e) => setNewProjCat(e.target.value)}
                className="forge-input"
              />
            </label>
            <label className="block space-y-1">
              <span className="forge-label block">Summary</span>
              <textarea
                rows={3}
                value={newProjSummary}
                onChange={(e) => setNewProjSummary(e.target.value)}
                className="forge-input"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setNewProjModal(false)} className="forge-btn-secondary forge-btn-sm">
                Cancel
              </button>
              <button type="submit" className="forge-btn-primary forge-btn-sm">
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
