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
      <section className="forge-card-hero rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          {!imgFailed ? (
            <img
              src={MASCOT_SRC}
              alt="STICKMANIVERSE minimalist white stickman mascot with cyan scarf"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-20 h-20 rounded-xl object-cover border border-white/[0.12] shrink-0 bg-[#080D18]"
            />
          ) : (
            <div className="w-20 h-20 rounded-xl forge-subsurface flex items-center justify-center shrink-0">
              <span className="text-xs font-mono text-[#45D6F5]">SMV</span>
            </div>
          )}
          <div className="space-y-1">
            <div className="text-xs text-[#45D6F5] font-medium">Secondary creative workspace · Optional</div>
            <h1 className="forge-title">STICKMANIVERSE</h1>
            <p className="forge-body max-w-xl">
              Explaining AI, technology, and engineering in clear English using face-free minimalist 2D stickman
              animation on dark navy canvas with a cyan scarf. Never a compulsory daily task.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setNewModal(true)}
          className="forge-btn-primary self-start md:self-center"
        >
          <Plus className="w-4 h-4" />
          New video idea
        </button>
      </section>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Total ideas', value: String(contentIdeas.length) },
          { label: 'Published videos', value: String(publishedCount) },
          { label: 'Views / Subscribers', value: `${totalViews} / ${totalSubs}` },
        ].map((s) => (
          <div key={s.label} className="forge-card rounded-2xl p-6 space-y-1">
            <div className="forge-label">{s.label}</div>
            <div className="font-display text-2xl font-semibold font-mono tabular-nums text-[#F4F7FC]">{s.value}</div>
          </div>
        ))}
      </div>

      {/* Idea List + Production Pipeline Editor */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 forge-card rounded-2xl divide-y divide-white/[0.06] overflow-hidden">
          {contentIdeas.map((idea) => {
            const isSelected = active?.id === idea.id;
            return (
              <button
                key={idea.id}
                type="button"
                onClick={() => setSelectedId(idea.id)}
                className={`w-full px-4 py-4 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#45D6F5]/[0.12] shadow-[inset_0_0_0_1px_rgba(69,214,245,0.22)]'
                    : 'hover:bg-white/[0.04]'
                }`}
              >
                <div className={`text-sm font-medium ${isSelected ? 'text-[#45D6F5]' : 'text-[#F4F7FC]'}`}>
                  {idea.title}
                </div>
                <div className="mt-1 forge-meta">
                  {idea.format === 'short' ? 'Short-form' : 'Long-form'} · {PUB_LABELS[idea.publishingStatus]}
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8">
          {active && (
            <div className="forge-card rounded-2xl p-6 space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div className="space-y-1 flex-1 min-w-0">
                  <input
                    type="text"
                    value={active.title}
                    onChange={(e) => saveContentIdea({ ...active, title: e.target.value })}
                    className="w-full bg-transparent forge-title focus:outline-none border-b border-transparent focus:border-[#45D6F5]"
                  />
                  <div className="forge-meta">
                    {active.format === 'short' ? 'Short-form' : 'Long-form'} · {PUB_LABELS[active.publishingStatus]}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(active)}
                  className="p-2 rounded-lg text-[#748198] hover:text-red-400 hover:bg-white/[0.05] cursor-pointer shrink-0"
                  aria-label="Delete video idea"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Pipeline Controls */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <label className="space-y-1">
                  <span className="forge-label block">Voice-over</span>
                  <select
                    value={active.voiceOverStatus}
                    onChange={(e) => saveContentIdea({ ...active, voiceOverStatus: e.target.value as ProductionStepStatus })}
                    className="forge-input text-xs"
                  >
                    {(Object.keys(STEP_LABELS) as ProductionStepStatus[]).map((k) => (
                      <option key={k} value={k}>{STEP_LABELS[k]}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="forge-label block">Animation</span>
                  <select
                    value={active.animationStatus}
                    onChange={(e) => saveContentIdea({ ...active, animationStatus: e.target.value as ProductionStepStatus })}
                    className="forge-input text-xs"
                  >
                    {(Object.keys(STEP_LABELS) as ProductionStepStatus[]).map((k) => (
                      <option key={k} value={k}>{STEP_LABELS[k]}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="forge-label block">Editing</span>
                  <select
                    value={active.editingStatus}
                    onChange={(e) => saveContentIdea({ ...active, editingStatus: e.target.value as ProductionStepStatus })}
                    className="forge-input text-xs"
                  >
                    {(Object.keys(STEP_LABELS) as ProductionStepStatus[]).map((k) => (
                      <option key={k} value={k}>{STEP_LABELS[k]}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="forge-label block">Publishing</span>
                  <select
                    value={active.publishingStatus}
                    onChange={(e) => saveContentIdea({ ...active, publishingStatus: e.target.value as PublishingStatus })}
                    className="forge-input text-xs"
                  >
                    {(Object.keys(PUB_LABELS) as PublishingStatus[]).map((k) => (
                      <option key={k} value={k}>{PUB_LABELS[k]}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="forge-label block">Research notes</span>
                <textarea
                  rows={3}
                  defaultValue={active.researchNotes || ''}
                  key={`res-${active.id}`}
                  onBlur={(e) => saveContentIdea({ ...active, researchNotes: e.target.value })}
                  className="forge-input"
                />
              </label>

              <label className="block space-y-1">
                <span className="forge-label block">Video script (saves on blur)</span>
                <textarea
                  rows={6}
                  defaultValue={active.script || ''}
                  key={`scr-${active.id}`}
                  onBlur={(e) => saveContentIdea({ ...active, script: e.target.value })}
                  placeholder="Write your hook, core visual analogy, and closing takeaway..."
                  className="forge-input"
                />
              </label>

              <div className="grid sm:grid-cols-3 gap-4 items-end">
                <label className="space-y-1">
                  <span className="forge-label block">Views</span>
                  <input
                    type="number"
                    min={0}
                    value={active.views || 0}
                    onChange={(e) => saveContentIdea({ ...active, views: Number(e.target.value) })}
                    className="forge-input tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="forge-label block">Subscribers gained</span>
                  <input
                    type="number"
                    min={0}
                    value={active.subscribersGained || 0}
                    onChange={(e) => saveContentIdea({ ...active, subscribersGained: Number(e.target.value) })}
                    className="forge-input tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="forge-label block">Video link</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      defaultValue={active.videoUrl || ''}
                      key={`url-${active.id}`}
                      onBlur={(e) => saveContentIdea({ ...active, videoUrl: e.target.value })}
                      placeholder="https://youtube.com/..."
                      className="forge-input text-xs"
                    />
                    {sanitizeUrl(active.videoUrl) && (
                      <a
                        href={sanitizeUrl(active.videoUrl)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#45D6F5] shrink-0"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center forge-backdrop p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleAdd} className="w-full max-w-md forge-modal rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="forge-heading">New Video Idea</h2>
              <button type="button" onClick={() => setNewModal(false)} className="p-1.5 rounded-lg text-[#748198] hover:text-[#F4F7FC] hover:bg-white/[0.05] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="forge-label block">Title</span>
              <input type="text" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="forge-input" />
            </label>
            <label className="block space-y-1">
              <span className="forge-label block">Format</span>
              <select value={newFormat} onChange={(e) => setNewFormat(e.target.value as 'long' | 'short')} className="forge-input">
                <option value="long">Long-form video</option>
                <option value="short">Short-form video</option>
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setNewModal(false)} className="forge-btn-secondary forge-btn-sm">Cancel</button>
              <button type="submit" className="forge-btn-primary forge-btn-sm">Add idea</button>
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
