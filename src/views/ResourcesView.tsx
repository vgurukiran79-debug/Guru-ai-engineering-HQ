import React, { useMemo, useState } from 'react';
import { Check, Circle, ExternalLink, Plus, Search, Trash2, X } from 'lucide-react';
import { useHQ } from '../context/HQContext';
import { sanitizeUrl } from '../lib/hqUtils';
import { ResourceItem } from '../types/hq';
import { ConfirmDialog } from '../components/ConfirmDialog';

const CATEGORIES = [
  'Programming',
  'Data Science & ML',
  'Deep Learning & GenAI',
  'AI Agents & Automation',
  'Production AI',
  'Other',
];

export const ResourcesView: React.FC = () => {
  const { resources, saveResource, deleteResource } = useHQ();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ResourceItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResourceItem | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [relatedTopic, setRelatedTopic] = useState('');
  const [resourceType, setResourceType] = useState('Official Docs');
  const [isFree, setIsFree] = useState(true);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resources.filter((r) => {
      if (catFilter !== 'all' && r.category !== catFilter) return false;
      if (
        q &&
        !r.title.toLowerCase().includes(q) &&
        !(r.description || '').toLowerCase().includes(q) &&
        !r.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [resources, search, catFilter]);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setCategory(CATEGORIES[0]);
    setUrl('');
    setDescription('');
    setRelatedTopic('');
    setResourceType('Official Docs');
    setIsFree(true);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !sanitizeUrl(url)) return;
    await saveResource({
      id: editing?.id,
      title: title.trim(),
      category,
      url: url.trim(),
      description: description.trim(),
      relatedTopic: relatedTopic.trim(),
      resourceType,
      isFree,
      completed: editing?.completed ?? false,
      rating: editing?.rating ?? 0,
      isCustom: true,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="forge-title">Resource Library</h1>
          <p className="forge-body">
            Verified official documentation and free learning paths. Every link opens in a new tab.
          </p>
        </div>
        <button type="button" onClick={openAdd} className="forge-btn-primary">
          <Plus className="w-4 h-4" />
          Add resource
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#748198] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search official docs, courses, or guides..."
            className="forge-input pl-10"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="forge-input md:w-52 text-xs"
        >
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((res) => {
          const safe = sanitizeUrl(res.url);
          return (
            <article
              key={res.id}
              className="forge-card forge-card-interactive rounded-2xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs text-[#748198]">
                      <span className="text-[#45D6F5] font-medium">{res.category}</span>
                      {' · '}
                      <span>{res.resourceType || 'Docs'}</span>
                      {' · '}
                      <span>{res.isFree ? 'Free' : 'Paid'}</span>
                    </div>
                    <h2 className="forge-heading">{res.title}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => saveResource({ ...res, completed: !res.completed })}
                    className="text-[#748198] hover:text-emerald-400 cursor-pointer shrink-0 transition-colors"
                    title={res.completed ? 'Completed' : 'Mark completed'}
                  >
                    {res.completed ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <p className="forge-body">{res.description}</p>
                {res.relatedTopic && (
                  <p className="forge-meta">Related: {res.relatedTopic}</p>
                )}
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-xs text-[#A4B0C2]">
                  <span>Rating</span>
                  <select
                    value={res.rating || 0}
                    onChange={(e) => saveResource({ ...res, rating: Number(e.target.value) })}
                    className="forge-input w-auto py-1 px-2 text-xs tabular-nums"
                  >
                    <option value={0}>—</option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>{n}/5</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-3">
                  {res.isCustom && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(res)}
                      className="p-1.5 rounded-lg text-[#748198] hover:text-red-400 hover:bg-white/[0.04] cursor-pointer transition-colors"
                      aria-label="Remove resource"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {safe && (
                    <a
                      href={safe}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#45D6F5] hover:underline"
                    >
                      Open link
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center forge-backdrop p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleSubmit} className="w-full max-w-md forge-modal rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="forge-heading">Add Resource</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg text-[#748198] hover:text-[#F4F7FC] hover:bg-white/[0.05] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="forge-label block">Name</span>
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="forge-input" />
            </label>
            <label className="block space-y-1">
              <span className="forge-label block">Official URL (https://...)</span>
              <input type="url" required value={url} onChange={(e) => setUrl(e.target.value)} className="forge-input" />
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="forge-label block">Category</span>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="forge-input text-xs">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="forge-label block">Cost</span>
                <select value={isFree ? 'free' : 'paid'} onChange={(e) => setIsFree(e.target.value === 'free')} className="forge-input text-xs">
                  <option value="free">Free (₹0)</option>
                  <option value="paid">Paid</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="forge-label block">Description</span>
              <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="forge-input" />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="forge-btn-secondary forge-btn-sm">Cancel</button>
              <button type="submit" className="forge-btn-primary forge-btn-sm">Save</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove resource?"
        description={`Remove "${deleteTarget?.title || ''}" from your library?`}
        confirmLabel="Remove"
        destructive
        onConfirm={async () => {
          if (deleteTarget) await deleteResource(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
