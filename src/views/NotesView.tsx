import React, { useMemo, useState } from 'react';
import { Edit3, ExternalLink, Plus, Search, Trash2, X } from 'lucide-react';
import { useHQ } from '../context/HQContext';
import { formatDateShort, sanitizeUrl } from '../lib/hqUtils';
import { LearningNote } from '../types/hq';
import { ConfirmDialog } from '../components/ConfirmDialog';

const NOTE_CATEGORIES = [
  'Technical Notes',
  'Python Snippets',
  'AI Concepts',
  'Architecture Diagrams',
  'Commands',
  'Errors & Fixes',
  'Project Ideas',
  'Research Papers',
  'Interview Q&A',
  'Learning Reflections',
];

export const NotesView: React.FC = () => {
  const { notes, saveNote, deleteNote, allTopics, projects, openTopic } = useHQ();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LearningNote | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LearningNote | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(NOTE_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [linkedTopicId, setLinkedTopicId] = useState('');
  const [linkedProjectId, setLinkedProjectId] = useState('');
  const [codeBlock, setCodeBlock] = useState('');
  const [codeLanguage, setCodeLanguage] = useState('python');
  const [referenceUrl, setReferenceUrl] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (catFilter !== 'all' && n.category !== catFilter) return false;
      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !(n.description || '').toLowerCase().includes(q) &&
        !(n.codeBlock || '').toLowerCase().includes(q) &&
        !n.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [notes, search, catFilter]);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setCategory(NOTE_CATEGORIES[0]);
    setDescription('');
    setTagsInput('');
    setLinkedTopicId('');
    setLinkedProjectId('');
    setCodeBlock('');
    setCodeLanguage('python');
    setReferenceUrl('');
    setModalOpen(true);
  };

  const openEdit = (n: LearningNote) => {
    setEditing(n);
    setTitle(n.title);
    setCategory(n.category);
    setDescription(n.description || '');
    setTagsInput(n.tags.join(', '));
    setLinkedTopicId(n.linkedTopicId || '');
    setLinkedProjectId(n.linkedProjectId || '');
    setCodeBlock(n.codeBlock || '');
    setCodeLanguage(n.codeLanguage || 'python');
    setReferenceUrl(n.referenceUrl || '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const tags = tagsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    await saveNote({
      id: editing?.id,
      title: title.trim(),
      category,
      description,
      tags,
      linkedTopicId,
      linkedProjectId,
      codeBlock,
      codeLanguage,
      referenceUrl,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Learning Notes</h1>
          <p className="mt-1 text-sm text-slate-400">
            Save explanations, Python snippets, solved bugs, commands, and reflections linked to your roadmap.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New note
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, code snippets, or tags..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#0D1422] border border-slate-800 text-sm text-white"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#0D1422] border border-slate-800 text-xs text-slate-200"
        >
          <option value="all">All categories</option>
          {NOTE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-xl bg-[#0D1422] border border-slate-800 text-center space-y-2">
          <p className="text-sm text-slate-300">No notes saved yet.</p>
          <p className="text-xs text-slate-500">
            Write down concepts in your own words, tricky error fixes, and reusable Python snippets as you learn.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((n) => {
            const linkedTopic = n.linkedTopicId ? allTopics.find((t) => t.id === n.linkedTopicId) : null;
            const linkedProject = n.linkedProjectId ? projects.find((p) => p.id === n.linkedProjectId) : null;
            const safeRef = sanitizeUrl(n.referenceUrl);

            return (
              <article
                key={n.id}
                className="p-5 rounded-xl bg-[#0D1422] border border-slate-800/80 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-cyan-400 font-medium">{n.category}</div>
                      <h2 className="text-base font-semibold text-white mt-0.5">{n.title}</h2>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(n)}
                        className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                        aria-label="Edit note"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(n)}
                        className="p-1.5 text-slate-500 hover:text-red-400 cursor-pointer"
                        aria-label="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {n.description && (
                    <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {n.description}
                    </p>
                  )}

                  {n.codeBlock && (
                    <pre className="p-3 rounded-lg bg-[#070B14] border border-slate-800 text-xs font-mono text-cyan-200 overflow-x-auto">
                      <code>{n.codeBlock}</code>
                    </pre>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{formatDateShort(n.updatedAt || n.createdAt)}</span>
                    {n.tags.length > 0 && <span>· {n.tags.join(', ')}</span>}
                    {linkedTopic && (
                      <button
                        type="button"
                        onClick={() => openTopic(linkedTopic.id)}
                        className="text-cyan-400 hover:underline cursor-pointer"
                      >
                        · {linkedTopic.title}
                      </button>
                    )}
                    {linkedProject && <span>· {linkedProject.title}</span>}
                  </div>
                  {safeRef && (
                    <a
                      href={safeRef}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-cyan-400 hover:underline"
                    >
                      Ref
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-2xl bg-[#0D1422] border border-slate-700 rounded-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">{editing ? 'Edit Note' : 'New Learning Note'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Title</span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                >
                  {NOTE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Notes / Explanation</span>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Code snippet / Command (optional)</span>
              <textarea
                rows={4}
                value={codeBlock}
                onChange={(e) => setCodeBlock(e.target.value)}
                placeholder="Paste Python snippet, SQL query, or CLI command..."
                className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs font-mono text-cyan-200"
              />
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Tags (comma separated)</span>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="rag, python, error-fix"
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Reference link (optional)</span>
                <input
                  type="url"
                  value={referenceUrl}
                  onChange={(e) => setReferenceUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white"
                />
              </label>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Link to roadmap topic</span>
                <select
                  value={linkedTopicId}
                  onChange={(e) => setLinkedTopicId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                >
                  <option value="">None</option>
                  {allTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Link to project</span>
                <select
                  value={linkedProjectId}
                  onChange={(e) => setLinkedProjectId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white"
                >
                  <option value="">None</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer">
                Save note
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete note?"
        description={`Permanently delete "${deleteTarget?.title || ''}"?`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleteTarget) await deleteNote(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
