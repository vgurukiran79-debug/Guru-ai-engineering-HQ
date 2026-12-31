import React, { useState } from 'react';
import { ExternalLink, Plus, Trash2, X } from 'lucide-react';
import { useHQ } from '../context/HQContext';
import { sanitizeUrl } from '../lib/hqUtils';
import { ContentIdea, ProductionStepStatus, PublishingStatus } from '../types/hq';
import { ConfirmDialog } from '../components/ConfirmDialog';

const MASCOT_SRC = '/src/assets/images/stickmaniverse_mascot_1798746639252.jpg';

const STEP_LABELS: Record<ProductionStepStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  done: 'Done',
};

const PUB_LABELS: Record<PublishingStatus, string> = {
  idea: 'Idea',
  scripting: 'Scripting',
  producing: 'Producing',
  scheduled: 'Scheduled',
  published: 'Published',
};

export const StickmaniverseView: React.FC = () => {
  const { contentIdeas, saveContentIdea, deleteContentIdea } = useHQ();
  const [selectedId, setSelectedId] = useState<string | null>(contentIdeas[0]?.id || null);
  const [newModal, setNewModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newFormat, setNewFormat] = useState<'long' | 'short'>('long');
  const [deleteTarget, setDeleteTarget] = useState<ContentIdea | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const active = contentIdeas.find((c) => c.id === selectedId) || contentIdeas[0] || null;
  const totalViews = contentIdeas.reduce((acc, c) => acc + (c.views || 0), 0);
  const totalSubs = contentIdeas.reduce((acc, c) => acc + (c.subscribersGained || 0), 0);
  const publishedCount = contentIdeas.filter((c) => c.publishingStatus === 'published').length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const saved = await saveContentIdea({
      title: newTitle.trim(),
      format: newFormat,
      publishingStatus: 'idea',
    });
    setSelectedId(saved.id);
    setNewTitle('');
    setNewModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Brand Identity */}
      <section className="p-6 rounded-2xl bg-[#0D1422] border border-slate-800/90 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          {!imgFailed ? (
            <img
              src={MASCOT_SRC}
              alt="STICKMANIVERSE minimalist white stickman mascot with cyan scarf"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-20 h-20 rounded-xl object-cover border border-slate-700/80 shrink-0 bg-[#070B14]"
            />
          ) : (
            <div className="w-20 h-20 rounded-xl border border-slate-700 bg-[#070B14] flex items-center justify-center shrink-0">
              <span className="text-xs font-mono text-cyan-400">SMV</span>
            </div>
          )}
          <div className="space-y-1">
            <div className="text-xs text-cyan-400 font-medium">Secondary creative workspace · Optional</div>
            <h1 className="text-2xl font-bold text-white tracking-tight">STICKMANIVERSE</h1>
            <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
              Explaining AI, technology, and engineering in clear English using face-free minimalist 2D stickman
              animation on dark navy canvas with a cyan scarf. Never a compulsory daily task.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setNewModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer whitespace-nowrap shrink-0 self-start md:self-center"
        >
          <Plus className="w-4 h-4" />
          New video idea
        </button>
      </section>

      {/* Metrics */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total ideas', value: String(contentIdeas.length) },
          { label: 'Published videos', value: String(publishedCount) },
          { label: 'Views / Subscribers', value: `${totalViews} / ${totalSubs}` },
        ].map((s) => (
          <div key={s.label} className="p-4 rounded-xl bg-[#0D1422] border border-slate-800/80">
            <div className="text-xs text-slate-400">{s.label}</div>
            <div className="text-xl font-bold font-mono tabular-nums text-white mt-0.5">{s.value}</div>
          </div>
        ))}
      </div>

      {/* Idea List + Production Pipeline Editor */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 rounded-xl bg-[#0D1422] border border-slate-800/80 divide-y divide-slate-800/60">
          {contentIdeas.map((idea) => (
            <button
              key={idea.id}
              type="button"
              onClick={() => setSelectedId(idea.id)}
              className={`w-full px-4 py-3.5 text-left transition-colors cursor-pointer ${
                active?.id === idea.id ? 'bg-cyan-500/10' : 'hover:bg-slate-800/40'
              }`}
            >
              <div className={`text-sm font-medium ${active?.id === idea.id ? 'text-cyan-300' : 'text-slate-100'}`}>
                {idea.title}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {idea.format === 'short' ? 'Short-form' : 'Long-form'} · {PUB_LABELS[idea.publishingStatus]}
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8">
          {active && (
            <div className="p-6 rounded-2xl bg-[#0D1422] border border-slate-800/90 space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
                <div className="space-y-1 flex-1 min-w-0">
                  <input
                    type="text"
                    value={active.title}
                    onChange={(e) => saveContentIdea({ ...active, title: e.target.value })}
                    className="w-full bg-transparent text-xl font-bold text-white focus:outline-none border-b border-transparent focus:border-cyan-500"
                  />
                  <div className="text-xs text-slate-400">
                    {active.format === 'short' ? 'Short-form' : 'Long-form'} · {PUB_LABELS[active.publishingStatus]}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(active)}
                  className="p-1.5 text-slate-500 hover:text-red-400 cursor-pointer shrink-0"
                  aria-label="Delete video idea"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Pipeline Controls */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Voice-over</span>
                  <select
                    value={active.voiceOverStatus}
                    onChange={(e) => saveContentIdea({ ...active, voiceOverStatus: e.target.value as ProductionStepStatus })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                  >
                    {(Object.keys(STEP_LABELS) as ProductionStepStatus[]).map((k) => (
                      <option key={k} value={k}>{STEP_LABELS[k]}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Animation</span>
                  <select
                    value={active.animationStatus}
                    onChange={(e) => saveContentIdea({ ...active, animationStatus: e.target.value as ProductionStepStatus })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                  >
                    {(Object.keys(STEP_LABELS) as ProductionStepStatus[]).map((k) => (
                      <option key={k} value={k}>{STEP_LABELS[k]}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Editing</span>
                  <select
                    value={active.editingStatus}
                    onChange={(e) => saveContentIdea({ ...active, editingStatus: e.target.value as ProductionStepStatus })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                  >
                    {(Object.keys(STEP_LABELS) as ProductionStepStatus[]).map((k) => (
                      <option key={k} value={k}>{STEP_LABELS[k]}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Publishing</span>
                  <select
                    value={active.publishingStatus}
                    onChange={(e) => saveContentIdea({ ...active, publishingStatus: e.target.value as PublishingStatus })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                  >
                    {(Object.keys(PUB_LABELS) as PublishingStatus[]).map((k) => (
                      <option key={k} value={k}>{PUB_LABELS[k]}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs text-slate-400">Research notes</span>
                <textarea
                  rows={3}
                  defaultValue={active.researchNotes || ''}
                  key={`res-${active.id}`}
                  onBlur={(e) => saveContentIdea({ ...active, researchNotes: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs text-slate-400">Video script (saves on blur)</span>
                <textarea
                  rows={6}
                  defaultValue={active.script || ''}
                  key={`scr-${active.id}`}
                  onBlur={(e) => saveContentIdea({ ...active, script: e.target.value })}
                  placeholder="Write your hook, core visual analogy, and closing takeaway..."
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                />
              </label>

              <div className="grid sm:grid-cols-3 gap-3 items-end">
                <label className="space-y-1 sm:col-span-1">
                  <span className="text-xs text-slate-400">Views</span>
                  <input
                    type="number"
                    min={0}
                    value={active.views || 0}
                    onChange={(e) => saveContentIdea({ ...active, views: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white tabular-nums"
                  />
                </label>
                <label className="space-y-1 sm:col-span-1">
                  <span className="text-xs text-slate-400">Subscribers gained</span>
                  <input
                    type="number"
                    min={0}
                    value={active.subscribersGained || 0}
                    onChange={(e) => saveContentIdea({ ...active, subscribersGained: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white tabular-nums"
                  />
                </label>
                <label className="space-y-1 sm:col-span-1">
                  <span className="text-xs text-slate-400">Video link</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      defaultValue={active.videoUrl || ''}
                      key={`url-${active.id}`}
                      onBlur={(e) => saveContentIdea({ ...active, videoUrl: e.target.value })}
                      placeholder="https://youtube.com/..."
                      className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                    />
                    {sanitizeUrl(active.videoUrl) && (
                      <a
                        href={sanitizeUrl(active.videoUrl)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-400 shrink-0"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {newModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleAdd} className="w-full max-w-md bg-[#0D1422] border border-slate-700 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">New Video Idea</h2>
              <button type="button" onClick={() => setNewModal(false)} className="p-1 text-slate-400 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Title</span>
              <input type="text" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Format</span>
              <select value={newFormat} onChange={(e) => setNewFormat(e.target.value as 'long' | 'short')} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white">
                <option value="long">Long-form video</option>
                <option value="short">Short-form video</option>
              </select>
            </label>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setNewModal(false)} className="px-4 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer">Add idea</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete video idea?"
        description={`Remove "${deleteTarget?.title || ''}" from STICKMANIVERSE?`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleteTarget) await deleteContentIdea(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
