import React, { useMemo, useState } from 'react';
import { Check, Circle, ExternalLink, Plus, Trash2, X } from 'lucide-react';
import { useHQ } from '../context/HQContext';
import { sanitizeUrl } from '../lib/hqUtils';
import { CareerChecklist, CareerOpportunity, InterviewQuestion, OpportunityStatus } from '../types/hq';
import { ConfirmDialog } from '../components/ConfirmDialog';

const OPP_STATUSES: OpportunityStatus[] = [
  'saved',
  'preparing',
  'applied',
  'interviewing',
  'accepted',
  'rejected',
  'closed',
];

const CHECKLIST_ITEMS: { key: keyof CareerChecklist; label: string }[] = [
  { key: 'resume', label: 'Resume updated with real projects and skills' },
  { key: 'github', label: 'GitHub profile organized with clean READMEs' },
  { key: 'linkedin', label: 'LinkedIn profile accurate and updated' },
  { key: 'portfolio', label: 'Technical portfolio documenting architecture & evals' },
  { key: 'interviews', label: 'Core Python, SQL, ML, RAG & Agent interview practice' },
  { key: 'communication', label: 'Clear technical explanation practice' },
  { key: 'presentation', label: 'Ready to walk through VTU Study Copilot live' },
];

export const CareerView: React.FC = () => {
  const {
    profile,
    updateProfile,
    opportunities,
    saveOpportunity,
    deleteOpportunity,
    interviewQuestions,
    saveInterviewQuestion,
    deleteInterviewQuestion,
    projects,
  } = useHQ();

  const [tab, setTab] = useState<'interviews' | 'opportunities' | 'portfolio' | 'profile'>('interviews');
  const [iqCategory, setIqCategory] = useState('all');
  const [oppModal, setOppModal] = useState(false);
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [oppType, setOppType] = useState('AI Internship');
  const [oppLink, setOppLink] = useState('');
  const [oppReq, setOppReq] = useState('');
  const [deleteOpp, setDeleteOpp] = useState<CareerOpportunity | null>(null);

  const [iqModal, setIqModal] = useState(false);
  const [newIqCat, setNewIqCat] = useState('RAG');
  const [newIqQ, setNewIqQ] = useState('');
  const [newIqPts, setNewIqPts] = useState('');
  const [deleteIq, setDeleteIq] = useState<InterviewQuestion | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(interviewQuestions.map((q) => q.category))),
    [interviewQuestions]
  );

  const filteredQuestions = useMemo(
    () => interviewQuestions.filter((q) => iqCategory === 'all' || q.category === iqCategory),
    [interviewQuestions, iqCategory]
  );

  const handleAddOpp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    await saveOpportunity({
      company: company.trim(),
      role: role.trim(),
      oppType,
      link: oppLink.trim(),
      requirements: oppReq.trim(),
      status: 'saved',
    });
    setCompany('');
    setRole('');
    setOppLink('');
    setOppReq('');
    setOppModal(false);
  };

  const handleAddIq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIqQ.trim()) return;
    await saveInterviewQuestion({
      category: newIqCat,
      question: newIqQ.trim(),
      keyPoints: newIqPts.trim(),
      practiced: false,
      confidence: 0,
    });
    setNewIqQ('');
    setNewIqPts('');
    setIqModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="forge-title">Career Preparation</h1>
        <p className="forge-body">
          Prepare honestly for Applied AI Engineering internships, research roles, hackathons, and open source.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-6 border-b border-white/[0.08] overflow-x-auto text-sm font-medium">
        {(
          [
            ['interviews', `Interview Prep (${interviewQuestions.filter((q) => q.practiced).length}/${interviewQuestions.length})`],
            ['opportunities', `Opportunities (${opportunities.length})`],
            ['portfolio', `Portfolio (${projects.length})`],
            ['profile', 'Professional Checklist'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`pb-3 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              tab === id ? 'border-[#45D6F5] text-[#F4F7FC]' : 'border-transparent text-[#748198] hover:text-[#F4F7FC]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'interviews' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <select
              value={iqCategory}
              onChange={(e) => setIqCategory(e.target.value)}
              className="forge-input w-auto text-xs"
            >
              <option value="all">All categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <button type="button" onClick={() => setIqModal(true)} className="forge-btn-primary forge-btn-sm">
              <Plus className="w-3.5 h-3.5" />
              Add question
            </button>
          </div>

          <div className="space-y-4">
            {filteredQuestions.map((q) => (
              <div key={q.id} className="forge-card rounded-2xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => saveInterviewQuestion({ ...q, practiced: !q.practiced })}
                      className="mt-0.5 text-[#748198] hover:text-emerald-400 cursor-pointer shrink-0 transition-colors"
                    >
                      {q.practiced ? <Check className="w-4 h-4 text-emerald-400" /> : <Circle className="w-4 h-4" />}
                    </button>
                    <div className="space-y-1">
                      <div className="text-xs text-[#45D6F5] font-medium">{q.category}</div>
                      <h3 className="text-sm font-semibold text-[#F4F7FC]">{q.question}</h3>
                      {q.keyPoints && <p className="forge-meta">Key points: {q.keyPoints}</p>}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteIq(q)}
                    className="p-1.5 rounded-lg text-[#748198] hover:text-red-400 hover:bg-white/[0.04] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  defaultValue={q.myAnswer || ''}
                  key={`ans-${q.id}`}
                  onBlur={(e) => saveInterviewQuestion({ ...q, myAnswer: e.target.value })}
                  placeholder="Draft your explanation in your own words (saves on blur)..."
                  className="forge-input text-xs"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'opportunities' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button type="button" onClick={() => setOppModal(true)} className="forge-btn-primary">
              <Plus className="w-4 h-4" />
              Add opportunity
            </button>
          </div>
          {opportunities.length === 0 ? (
            <div className="forge-card rounded-2xl p-10 text-center forge-body">
              No internships, hackathons, or research roles tracked yet.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {opportunities.map((opp) => (
                <div key={opp.id} className="forge-card forge-card-interactive rounded-2xl p-6 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs text-[#45D6F5] font-medium">{opp.oppType}</div>
                      <h3 className="forge-heading">{opp.role}</h3>
                      <p className="forge-meta">{opp.company}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteOpp(opp)}
                      className="p-1.5 rounded-lg text-[#748198] hover:text-red-400 hover:bg-white/[0.04] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {opp.requirements && <p className="forge-body">{opp.requirements}</p>}
                  <div className="flex items-center justify-between gap-4 pt-4 border-t border-white/[0.08]">
                    <select
                      value={opp.status}
                      onChange={(e) => saveOpportunity({ ...opp, status: e.target.value as OpportunityStatus })}
                      className="forge-input w-auto py-1.5 px-2.5 text-xs capitalize"
                    >
                      {OPP_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                    {sanitizeUrl(opp.link) && (
                      <a href={sanitizeUrl(opp.link)!} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[#45D6F5] hover:underline">
                        Open link <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'portfolio' && (
        <div className="forge-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px] text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs text-[#748198]">
                <th className="py-3 px-6 font-medium">Project</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">GitHub</th>
                <th className="py-3 px-4 font-medium">Demo</th>
                <th className="py-3 px-6 font-medium">Skills demonstrated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {projects.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="py-3 px-6 text-[#F4F7FC] font-medium">{p.title}</td>
                  <td className="py-3 px-4 text-[#A4B0C2] capitalize">{p.status.replace('_', ' ')}</td>
                  <td className="py-3 px-4">
                    {sanitizeUrl(p.githubUrl) ? (
                      <a href={sanitizeUrl(p.githubUrl)!} target="_blank" rel="noopener noreferrer" className="text-[#45D6F5] hover:underline">Linked</a>
                    ) : <span className="text-[#748198]">Missing</span>}
                  </td>
                  <td className="py-3 px-4">
                    {sanitizeUrl(p.demoUrl) ? (
                      <a href={sanitizeUrl(p.demoUrl)!} target="_blank" rel="noopener noreferrer" className="text-[#45D6F5] hover:underline">Linked</a>
                    ) : <span className="text-[#748198]">Missing</span>}
                  </td>
                  <td className="py-3 px-6 text-[#A4B0C2]">{p.techStack.slice(0, 4).join(' · ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'profile' && (
        <div className="forge-card rounded-2xl divide-y divide-white/[0.06]">
          {CHECKLIST_ITEMS.map((item) => {
            const done = profile.careerChecklist[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  updateProfile({
                    careerChecklist: {
                      ...profile.careerChecklist,
                      [item.key]: !done,
                    },
                  })
                }
                className="w-full flex items-center gap-3 px-6 py-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
              >
                <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${done ? 'bg-emerald-400 border-emerald-400 text-[#080D18]' : 'border-white/25'}`}>
                  {done && <Check className="w-3 h-3" />}
                </span>
                <span className={`text-sm ${done ? 'line-through text-[#748198]' : 'text-[#F4F7FC]'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {oppModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center forge-backdrop p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleAddOpp} className="w-full max-w-md forge-modal rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="forge-heading">Add Opportunity</h2>
              <button type="button" onClick={() => setOppModal(false)} className="p-1.5 rounded-lg text-[#748198] hover:text-[#F4F7FC] hover:bg-white/[0.05] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input type="text" required placeholder="Company or Organization" value={company} onChange={(e) => setCompany(e.target.value)} className="forge-input" />
            <input type="text" required placeholder="Role / Hackathon / Program" value={role} onChange={(e) => setRole(e.target.value)} className="forge-input" />
            <select value={oppType} onChange={(e) => setOppType(e.target.value)} className="forge-input">
              <option>AI Internship</option>
              <option>ML Internship</option>
              <option>GenAI Opportunity</option>
              <option>Research Opportunity</option>
              <option>Hackathon</option>
              <option>Open Source</option>
            </select>
            <input type="url" placeholder="Link (optional)" value={oppLink} onChange={(e) => setOppLink(e.target.value)} className="forge-input" />
            <textarea rows={2} placeholder="Requirements / notes" value={oppReq} onChange={(e) => setOppReq(e.target.value)} className="forge-input" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOppModal(false)} className="forge-btn-secondary forge-btn-sm">Cancel</button>
              <button type="submit" className="forge-btn-primary forge-btn-sm">Save</button>
            </div>
          </form>
        </div>
      )}

      {iqModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center forge-backdrop p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleAddIq} className="w-full max-w-md forge-modal rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="forge-heading">Add Interview Question</h2>
              <button type="button" onClick={() => setIqModal(false)} className="p-1.5 rounded-lg text-[#748198] hover:text-[#F4F7FC] hover:bg-white/[0.05] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input type="text" required value={newIqCat} onChange={(e) => setNewIqCat(e.target.value)} placeholder="Category (e.g. RAG, Python, SQL)" className="forge-input" />
            <textarea rows={2} required value={newIqQ} onChange={(e) => setNewIqQ(e.target.value)} placeholder="Question" className="forge-input" />
            <textarea rows={2} value={newIqPts} onChange={(e) => setNewIqPts(e.target.value)} placeholder="Key points to cover" className="forge-input" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setIqModal(false)} className="forge-btn-secondary forge-btn-sm">Cancel</button>
              <button type="submit" className="forge-btn-primary forge-btn-sm">Save</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteOpp)}
        title="Delete opportunity?"
        description={`Remove "${deleteOpp?.role || ''} at ${deleteOpp?.company || ''}"?`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleteOpp) await deleteOpportunity(deleteOpp.id);
          setDeleteOpp(null);
        }}
        onCancel={() => setDeleteOpp(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteIq)}
        title="Delete interview question?"
        description="Remove this question from your preparation list?"
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleteIq) await deleteInterviewQuestion(deleteIq.id);
          setDeleteIq(null);
        }}
        onCancel={() => setDeleteIq(null)}
      />
    </div>
  );
};
