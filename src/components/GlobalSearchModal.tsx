import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, FileText, FolderKanban, Library, Search, X } from 'lucide-react';
import { useHQ } from '../context/HQContext';
import { STAGE_MAP } from '../data/roadmapStages';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ open, onClose }) => {
  const { allTopics, notes, projects, resources, dictionary, openTopic, setActiveNav, setSelectedProjectId } = useHQ();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { topics: [], notes: [], projects: [], resources: [], dict: [] };
    return {
      topics: allTopics
        .filter((t) => t.title.toLowerCase().includes(q) || t.explanation.toLowerCase().includes(q))
        .slice(0, 6),
      notes: notes
        .filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            (n.description || '').toLowerCase().includes(q) ||
            n.tags.some((tg) => tg.toLowerCase().includes(q))
        )
        .slice(0, 5),
      projects: projects
        .filter((p) => p.title.toLowerCase().includes(q) || (p.summary || '').toLowerCase().includes(q))
        .slice(0, 4),
      resources: resources
        .filter((r) => r.title.toLowerCase().includes(q) || r.category.toLowerCase().includes(q))
        .slice(0, 4),
      dict: dictionary
        .filter((d) => d.term.toLowerCase().includes(q) || d.simpleDef.toLowerCase().includes(q))
        .slice(0, 4),
    };
  }, [query, allTopics, notes, projects, resources, dictionary]);

  const totalMatches =
    results.topics.length +
    results.notes.length +
    results.projects.length +
    results.resources.length +
    results.dict.length;

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
    >
      <div
        className="w-full max-w-2xl bg-[#0D1422] border border-slate-700/80 rounded-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search roadmap topics, notes, projects, resources, or AI terms..."
            className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-800/80">
          {!query.trim() && (
            <div className="px-5 py-8 text-center text-sm text-slate-400">
              Type to search across {allTopics.length} roadmap topics, {notes.length} notes, {projects.length} projects, {resources.length} resources, and {dictionary.length} glossary terms.
            </div>
          )}

          {query.trim() && totalMatches === 0 && (
            <div className="px-5 py-8 text-center text-sm text-slate-400">
              No matching records found for “{query}”.
            </div>
          )}

          {results.topics.length > 0 && (
            <div className="p-3">
              <div className="px-2 pb-1.5 text-xs font-medium text-slate-400">Roadmap Topics</div>
              {results.topics.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    openTopic(t.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span className="text-sm text-slate-100 truncate">{t.title}</span>
                  </div>
                  <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                    {STAGE_MAP[t.stageId]?.shortTitle || t.stageId}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.notes.length > 0 && (
            <div className="p-3">
              <div className="px-2 pb-1.5 text-xs font-medium text-slate-400">Learning Notes</div>
              {results.notes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setActiveNav('notes');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                    <span className="text-sm text-slate-100 truncate">{n.title}</span>
                  </div>
                  <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">{n.category}</span>
                </button>
              ))}
            </div>
          )}

          {results.projects.length > 0 && (
            <div className="p-3">
              <div className="px-2 pb-1.5 text-xs font-medium text-slate-400">Projects</div>
              {results.projects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedProjectId(p.id);
                    setActiveNav('projects');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FolderKanban className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span className="text-sm text-slate-100 truncate">{p.title}</span>
                  </div>
                  <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">{p.category}</span>
                </button>
              ))}
            </div>
          )}

          {results.resources.length > 0 && (
            <div className="p-3">
              <div className="px-2 pb-1.5 text-xs font-medium text-slate-400">Resources</div>
              {results.resources.map((r) => (
                <a
                  key={r.id}
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left hover:bg-slate-800/70 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Library className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="text-sm text-slate-100 truncate">{r.title}</span>
                  </div>
                  <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">{r.category}</span>
                </a>
              ))}
            </div>
          )}

          {results.dict.length > 0 && (
            <div className="p-3">
              <div className="px-2 pb-1.5 text-xs font-medium text-slate-400">AI Concepts Dictionary</div>
              {results.dict.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setActiveNav('dictionary');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  <span className="text-sm text-slate-100 truncate">{d.term}</span>
                  <span className="text-xs text-slate-400 truncate max-w-[50%]">{d.simpleDef}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
