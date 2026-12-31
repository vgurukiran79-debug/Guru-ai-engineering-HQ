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
        <div className="space-y-1">
          <h1 className="forge-title">AI Concepts Dictionary</h1>
          <p className="forge-body">
            Plain-English and technical definitions for core AI engineering terms. Fully editable.
          </p>
        </div>
        <button type="button" onClick={openAdd} className="forge-btn-primary">
          <Plus className="w-4 h-4" />
          Add concept
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[#748198] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search AI concepts..."
          className="forge-input pl-10"
        />
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 forge-card rounded-2xl divide-y divide-white/[0.06] max-h-[68vh] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-6 text-center forge-meta">No concepts match your search.</div>
          ) : (
            filtered.map((d) => {
              const isSelected = active?.id === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedId(d.id)}
                  className={`w-full px-4 py-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#45D6F5]/[0.12] shadow-[inset_0_0_0_1px_rgba(69,214,245,0.22)]'
                      : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <div className={`text-sm font-medium ${isSelected ? 'text-[#45D6F5]' : 'text-[#F4F7FC]'}`}>
                    {d.term}
                  </div>
                  <div className="forge-meta line-clamp-1 mt-0.5">{d.simpleDef}</div>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-8">
          {active ? (
            <div className="forge-card-hero rounded-2xl p-6 space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div className="space-y-1">
                  <div className="text-xs text-[#45D6F5] font-medium">
                    {stages.find((s) => s.id === active.stageId)?.shortTitle || 'Core Concept'}
                  </div>
                  <h2 className="forge-title">{active.term}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(active)}
                    className="forge-btn-secondary forge-btn-sm"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(active)}
                    className="p-2 rounded-lg text-[#748198] hover:text-red-400 hover:bg-white/[0.05] cursor-pointer"
                    aria-label="Delete concept"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <h3 className="forge-label">Simple definition</h3>
                  <p className="text-sm text-[#F4F7FC] leading-relaxed">{active.simpleDef}</p>
                </div>
                <div className="space-y-1">
                  <h3 className="forge-label">Technical definition</h3>
                  <p className="forge-body">{active.technicalDef}</p>
                </div>
                {active.example && (
                  <div className="space-y-1">
                    <h3 className="forge-label">Real-world example</h3>
                    <p className="forge-body">{active.example}</p>
                  </div>
                )}
                {active.whyItMatters && (
                  <div className="space-y-1">
                    <h3 className="forge-label">Why it matters</h3>
                    <p className="forge-body">{active.whyItMatters}</p>
                  </div>
                )}
                {active.relatedConcepts.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="forge-label">Related concepts</h3>
                    <div className="flex flex-wrap gap-4">
                      {active.relatedConcepts.map((rc) => {
                        const match = dictionary.find((d) => d.term.toLowerCase() === rc.toLowerCase());
                        return match ? (
                          <button
                            key={rc}
                            type="button"
                            onClick={() => setSelectedId(match.id)}
                            className="text-xs font-medium text-[#45D6F5] hover:underline cursor-pointer"
                          >
                            {rc}
                          </button>
                        ) : (
                          <span key={rc} className="forge-meta">
                            {rc}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
                {active.personalNotes && (
                  <div className="p-4 rounded-xl forge-subsurface space-y-1">
                    <h3 className="text-xs font-semibold text-[#45D6F5]">Your personal notes</h3>
                    <p className="forge-body whitespace-pre-wrap">{active.personalNotes}</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="forge-card rounded-2xl p-10 text-center forge-body">
              Select a concept to view its definition.
            </div>
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center forge-backdrop p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleSave} className="w-full max-w-xl forge-modal rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="forge-heading">{editing ? 'Edit Concept' : 'New AI Concept'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg text-[#748198] hover:text-[#F4F7FC] hover:bg-white/[0.05] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="forge-label block">Term</span>
                <input type="text" required value={term} onChange={(e) => setTerm(e.target.value)} className="forge-input" />
              </label>
              <label className="space-y-1">
                <span className="forge-label block">Related stage</span>
                <select value={stageId} onChange={(e) => setStageId(e.target.value)} className="forge-input text-xs">
                  {stages.map((s) => <option key={s.id} value={s.id}>{s.shortTitle}</option>)}
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="forge-label block">Simple definition</span>
              <textarea rows={2} required value={simpleDef} onChange={(e) => setSimpleDef(e.target.value)} className="forge-input" />
            </label>
            <label className="block space-y-1">
              <span className="forge-label block">Technical definition</span>
              <textarea rows={2} required value={technicalDef} onChange={(e) => setTechnicalDef(e.target.value)} className="forge-input" />
            </label>
            <label className="block space-y-1">
              <span className="forge-label block">Real-world example</span>
              <input type="text" value={example} onChange={(e) => setExample(e.target.value)} className="forge-input" />
            </label>
            <label className="block space-y-1">
              <span className="forge-label block">Why it matters</span>
              <input type="text" value={whyItMatters} onChange={(e) => setWhyItMatters(e.target.value)} className="forge-input" />
            </label>
            <label className="block space-y-1">
              <span className="forge-label block">Related concepts (comma separated)</span>
              <input type="text" value={relatedStr} onChange={(e) => setRelatedStr(e.target.value)} className="forge-input" />
            </label>
            <label className="block space-y-1">
              <span className="forge-label block">Personal notes</span>
              <textarea rows={2} value={personalNotes} onChange={(e) => setPersonalNotes(e.target.value)} className="forge-input" />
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
