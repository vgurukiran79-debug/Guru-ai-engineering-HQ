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
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Resource Library</h1>
          <p className="mt-1 text-sm text-slate-400">
            Verified official documentation and free learning paths. Every link opens in a new tab.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add resource
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search official docs, courses, or guides..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#0D1422] border border-slate-800 text-sm text-white"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#0D1422] border border-slate-800 text-xs text-slate-200"
        >
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((res) => {
          const safe = sanitizeUrl(res.url);
          return (
            <article
              key={res.id}
              className="p-5 rounded-xl bg-[#0D1422] border border-slate-800/80 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">
                      <span className="text-cyan-400 font-medium">{res.category}</span>
                      {' · '}
                      <span>{res.resourceType || 'Docs'}</span>
                      {' · '}
                      <span>{res.isFree ? 'Free' : 'Paid'}</span>
                    </div>
                    <h2 className="text-base font-semibold text-white mt-0.5">{res.title}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => saveResource({ ...res, completed: !res.completed })}
                    className="text-slate-400 hover:text-emerald-400 cursor-pointer shrink-0"
                    title={res.completed ? 'Completed' : 'Mark completed'}
                  >
                    {res.completed ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{res.description}</p>
                {res.relatedTopic && (
                  <p className="text-[11px] text-slate-500">Related: {res.relatedTopic}</p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800/70 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>Rating:</span>
                  <select
                    value={res.rating || 0}
                    onChange={(e) => saveResource({ ...res, rating: Number(e.target.value) })}
                    className="px-2 py-1 rounded bg-[#070B14] border border-slate-700 text-xs text-white tabular-nums"
                  >
                    <option value={0}>—</option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n}/5
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-3">
                  {res.isCustom && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(res)}
                      className="p-1 text-slate-500 hover:text-red-400 cursor-pointer"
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
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleSubmit} className="w-full max-w-md bg-[#0D1422] border border-slate-700 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Add Resource</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Name</span>
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Official URL (https://...)</span>
              <input type="url" required value={url} onChange={(e) => setUrl(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Category</span>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Cost</span>
                <select value={isFree ? 'free' : 'paid'} onChange={(e) => setIsFree(e.target.value === 'free')} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white">
                  <option value="free">Free (₹0)</option>
                  <option value="paid">Paid</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Description</span>
              <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer">Save</button>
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
