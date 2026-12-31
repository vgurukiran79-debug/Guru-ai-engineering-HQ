import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { useHQ } from '../context/HQContext';
import { DictionaryTerm } from '../types/hq';
import { ConfirmDialog } from '../components/ConfirmDialog';

export const DictionaryView: React.FC = () => {
  const { dictionary, saveDictionaryTerm, deleteDictionaryTerm, stages } = useHQ();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(dictionary[0]?.id || null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DictionaryTerm | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DictionaryTerm | null>(null);

  const [term, setTerm] = useState('');
  const [simpleDef, setSimpleDef] = useState('');
  const [technicalDef, setTechnicalDef] = useState('');
  const [example, setExample] = useState('');
  const [whyItMatters, setWhyItMatters] = useState('');
  const [relatedStr, setRelatedStr] = useState('');
  const [stageId, setStageId] = useState('stage-5');
  const [personalNotes, setPersonalNotes] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dictionary
      .filter(
        (d) =>
          !q ||
          d.term.toLowerCase().includes(q) ||
          d.simpleDef.toLowerCase().includes(q) ||
          d.technicalDef.toLowerCase().includes(q)
      )
      .sort((a, b) => a.term.localeCompare(b.term));
  }, [dictionary, search]);

  const active = filtered.find((d) => d.id === selectedId) || filtered[0] || null;

  const openAdd = () => {
    setEditing(null);
    setTerm('');
    setSimpleDef('');
    setTechnicalDef('');
    setExample('');
    setWhyItMatters('');
    setRelatedStr('');
    setStageId('stage-5');
    setPersonalNotes('');
    setModalOpen(true);
  };

  const openEdit = (d: DictionaryTerm) => {
    setEditing(d);
    setTerm(d.term);
    setSimpleDef(d.simpleDef);
    setTechnicalDef(d.technicalDef);
    setExample(d.example || '');
    setWhyItMatters(d.whyItMatters || '');
    setRelatedStr(d.relatedConcepts.join(', '));
    setStageId(d.stageId || 'stage-5');
    setPersonalNotes(d.personalNotes || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim()) return;
    const saved = await saveDictionaryTerm({
      id: editing?.id,
      term: term.trim(),
      simpleDef: simpleDef.trim(),
      technicalDef: technicalDef.trim(),
      example: example.trim(),
      whyItMatters: whyItMatters.trim(),
      relatedConcepts: relatedStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 15),
      stageId,
      personalNotes: personalNotes.trim(),
    });
    setSelectedId(saved.id);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">AI Concepts Dictionary</h1>
          <p className="mt-1 text-sm text-slate-400">
            Plain-English and technical definitions for core AI engineering terms. Fully editable.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add concept
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search AI concepts..."
          className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#0D1422] border border-slate-800 text-sm text-white"
        />
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 rounded-xl bg-[#0D1422] border border-slate-800/80 divide-y divide-slate-800/60 max-h-[68vh] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">No concepts match your search.</div>
          ) : (
            filtered.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedId(d.id)}
                className={`w-full px-4 py-3 text-left transition-colors cursor-pointer ${
                  active?.id === d.id ? 'bg-cyan-500/10' : 'hover:bg-slate-800/40'
                }`}
              >
                <div className={`text-sm font-medium ${active?.id === d.id ? 'text-cyan-300' : 'text-slate-100'}`}>
                  {d.term}
                </div>
                <div className="text-xs text-slate-500 line-clamp-1 mt-0.5">{d.simpleDef}</div>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-8">
          {active ? (
            <div className="p-6 rounded-2xl bg-[#0D1422] border border-slate-800/90 space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
                <div>
                  <div className="text-xs text-cyan-400 font-medium">
                    {stages.find((s) => s.id === active.stageId)?.shortTitle || 'Core Concept'}
                  </div>
                  <h2 className="text-2xl font-bold text-white mt-0.5">{active.term}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(active)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(active)}
                    className="p-1.5 text-slate-500 hover:text-red-400 cursor-pointer"
                    aria-label="Delete concept"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-4 text-sm">
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Simple definition</h3>
                  <p className="text-slate-100 leading-relaxed">{active.simpleDef}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Technical definition</h3>
                  <p className="text-slate-300 leading-relaxed">{active.technicalDef}</p>
                </div>
                {active.example && (
                  <div>
                    <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Real-world example</h3>
                    <p className="text-slate-300 leading-relaxed">{active.example}</p>
                  </div>
                )}
                {active.whyItMatters && (
                  <div>
                    <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Why it matters</h3>
                    <p className="text-slate-300 leading-relaxed">{active.whyItMatters}</p>
                  </div>
                )}
                {active.relatedConcepts.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Related concepts</h3>
                    <div className="flex flex-wrap gap-3">
                      {active.relatedConcepts.map((rc) => {
                        const match = dictionary.find((d) => d.term.toLowerCase() === rc.toLowerCase());
                        return match ? (
                          <button
                            key={rc}
                            type="button"
                            onClick={() => setSelectedId(match.id)}
                            className="text-xs text-cyan-400 hover:underline cursor-pointer"
                          >
                            {rc}
                          </button>
                        ) : (
                          <span key={rc} className="text-xs text-slate-400">
                            {rc}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
                {active.personalNotes && (
                  <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800">
                    <h3 className="text-xs font-semibold text-cyan-400 mb-1">Your personal notes</h3>
                    <p className="text-xs text-slate-300 whitespace-pre-wrap">{active.personalNotes}</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-10 rounded-xl bg-[#0D1422] border border-slate-800 text-center text-sm text-slate-400">
              Select a concept to view its definition.
            </div>
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleSave} className="w-full max-w-xl bg-[#0D1422] border border-slate-700 rounded-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">{editing ? 'Edit Concept' : 'New AI Concept'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Term</span>
                <input type="text" required value={term} onChange={(e) => setTerm(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Related stage</span>
                <select value={stageId} onChange={(e) => setStageId(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-xs text-white">
                  {stages.map((s) => <option key={s.id} value={s.id}>{s.shortTitle}</option>)}
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Simple definition</span>
              <textarea rows={2} required value={simpleDef} onChange={(e) => setSimpleDef(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Technical definition</span>
              <textarea rows={2} required value={technicalDef} onChange={(e) => setTechnicalDef(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Real-world example</span>
              <input type="text" value={example} onChange={(e) => setExample(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Why it matters</span>
              <input type="text" value={whyItMatters} onChange={(e) => setWhyItMatters(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Related concepts (comma separated)</span>
              <input type="text" value={relatedStr} onChange={(e) => setRelatedStr(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-400">Personal notes</span>
              <textarea rows={2} value={personalNotes} onChange={(e) => setPersonalNotes(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white" />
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
        title="Delete concept?"
        description={`Remove "${deleteTarget?.term || ''}" from the dictionary?`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleteTarget) await deleteDictionaryTerm(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
