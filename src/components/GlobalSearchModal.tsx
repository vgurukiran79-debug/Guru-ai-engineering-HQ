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
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] forge-backdrop p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
    >
      <div
        className="w-full max-w-2xl forge-modal rounded-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-6 py-4 border-b border-white/[0.08]">
          <Search className="w-4 h-4 text-[#748198] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search roadmap topics, notes, projects, resources, or AI terms..."
            className="w-full bg-transparent text-sm text-[#F4F7FC] placeholder:text-[#748198] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#748198] hover:text-[#F4F7FC] hover:bg-white/[0.05] cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-white/[0.06]">
          {!query.trim() && (
            <div className="px-6 py-10 text-center text-sm text-[#A4B0C2]">
              Search across <span className="tabular-nums text-[#F4F7FC]">{allTopics.length}</span> roadmap topics,{' '}
              <span className="tabular-nums text-[#F4F7FC]">{notes.length}</span> notes,{' '}
              <span className="tabular-nums text-[#F4F7FC]">{projects.length}</span> projects,{' '}
              <span className="tabular-nums text-[#F4F7FC]">{resources.length}</span> resources, and{' '}
              <span className="tabular-nums text-[#F4F7FC]">{dictionary.length}</span> glossary terms.
            </div>
          )}

          {query.trim() && totalMatches === 0 && (
            <div className="px-6 py-10 text-center text-sm text-[#A4B0C2]">
              No matching records found for “{query}”.
            </div>
          )}

          {results.topics.length > 0 && (
            <div className="p-4 space-y-1">
              <div className="px-2 pb-1 text-xs font-medium text-[#748198]">Roadmap Topics</div>
              {results.topics.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    openTopic(t.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-4 px-3 py-2 rounded-lg text-left hover:bg-white/[0.05] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <BookOpen className="w-4 h-4 text-[#45D6F5] shrink-0" />
                    <span className="text-sm text-[#F4F7FC] truncate">{t.title}</span>
                  </div>
                  <span className="text-xs text-[#748198] whitespace-nowrap shrink-0">
                    {STAGE_MAP[t.stageId]?.shortTitle || t.stageId}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.notes.length > 0 && (
            <div className="p-4 space-y-1">
              <div className="px-2 pb-1 text-xs font-medium text-[#748198]">Learning Notes</div>
              {results.notes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setActiveNav('notes');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-4 px-3 py-2 rounded-lg text-left hover:bg-white/[0.05] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-4 h-4 text-[#5687FF] shrink-0" />
                    <span className="text-sm text-[#F4F7FC] truncate">{n.title}</span>
                  </div>
                  <span className="text-xs text-[#748198] whitespace-nowrap shrink-0">{n.category}</span>
                </button>
              ))}
            </div>
          )}

          {results.projects.length > 0 && (
            <div className="p-4 space-y-1">
              <div className="px-2 pb-1 text-xs font-medium text-[#748198]">Projects</div>
              {results.projects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedProjectId(p.id);
                    setActiveNav('projects');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-4 px-3 py-2 rounded-lg text-left hover:bg-white/[0.05] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FolderKanban className="w-4 h-4 text-[#45D6F5] shrink-0" />
                    <span className="text-sm text-[#F4F7FC] truncate">{p.title}</span>
                  </div>
                  <span className="text-xs text-[#748198] whitespace-nowrap shrink-0">{p.category}</span>
                </button>
              ))}
            </div>
          )}

          {results.resources.length > 0 && (
            <div className="p-4 space-y-1">
              <div className="px-2 pb-1 text-xs font-medium text-[#748198]">Resources</div>
              {results.resources.map((r) => (
                <a
                  key={r.id}
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-between gap-4 px-3 py-2 rounded-lg text-left hover:bg-white/[0.05] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Library className="w-4 h-4 text-[#A4B0C2] shrink-0" />
                    <span className="text-sm text-[#F4F7FC] truncate">{r.title}</span>
                  </div>
                  <span className="text-xs text-[#748198] whitespace-nowrap shrink-0">{r.category}</span>
                </a>
              ))}
            </div>
          )}

          {results.dict.length > 0 && (
            <div className="p-4 space-y-1">
              <div className="px-2 pb-1 text-xs font-medium text-[#748198]">AI Concepts Dictionary</div>
              {results.dict.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setActiveNav('dictionary');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-4 px-3 py-2 rounded-lg text-left hover:bg-white/[0.05] transition-colors cursor-pointer"
                >
                  <span className="text-sm text-[#F4F7FC] truncate">{d.term}</span>
                  <span className="text-xs text-[#748198] truncate max-w-[50%]">{d.simpleDef}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
