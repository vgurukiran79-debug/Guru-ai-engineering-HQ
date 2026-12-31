import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { useHQ } from '../context/HQContext';
import { getStatusColorClass, getStatusLabel } from '../lib/hqUtils';
import { SKILL_CATEGORIES, SkillCategoryKey } from '../types/hq';

export const SkillLibraryView: React.FC = () => {
  const { allTopics, stages, topicProgress, openTopic } = useHQ();
  const [selectedSkill, setSelectedSkill] = useState<'all' | SkillCategoryKey>('all');
  const [search, setSearch] = useState('');

  const skillStats = useMemo(() => {
    return SKILL_CATEGORIES.map((cat) => {
      const topics = allTopics.filter((t) => t.skillCategory === cat.key);
      const mastered = topics.filter((t) => topicProgress[t.id]?.status === 'mastered').length;
      const inProgress = topics.filter((t) => {
        const st = topicProgress[t.id]?.status;
        return st === 'learning' || st === 'practicing';
      }).length;
      return { ...cat, total: topics.length, mastered, inProgress };
    });
  }, [allTopics, topicProgress]);

  const filteredTopics = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTopics.filter((t) => {
      if (selectedSkill !== 'all' && t.skillCategory !== selectedSkill) return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.explanation.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allTopics, selectedSkill, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Skill Library</h1>
        <p className="mt-1 text-sm text-slate-400">
          Browse every core engineering skill grouped by capability instead of stage order.
        </p>
      </div>

      {/* Interactive Skill Filter Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {skillStats.map((cat) => {
          const active = selectedSkill === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setSelectedSkill(active ? 'all' : cat.key)}
              className={`p-4 rounded-xl text-left border transition-colors cursor-pointer ${
                active
                  ? 'bg-cyan-500/10 border-cyan-500/60'
                  : 'bg-[#0D1422] border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div className="text-sm font-medium text-white truncate">{cat.label}</div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2 text-xs">
                <span className="font-mono tabular-nums text-cyan-400">
                  {cat.mastered}/{cat.total}
                </span>
                <span className="text-slate-500 tabular-nums">{cat.inProgress} active</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search skills and topics..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#0D1422] border border-slate-800 text-sm text-white placeholder:text-slate-500"
          />
        </div>
        {selectedSkill !== 'all' && (
          <button
            type="button"
            onClick={() => setSelectedSkill('all')}
            className="text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
          >
            Show all skills ({allTopics.length})
          </button>
        )}
      </div>

      {/* Compact Skill Table */}
      <div className="rounded-xl bg-[#0D1422] border border-slate-800/80 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr className="border-b border-slate-800 text-xs text-slate-400">
              <th className="py-3 px-4 font-medium">Topic</th>
              <th className="py-3 px-4 font-medium">Stage</th>
              <th className="py-3 px-4 font-medium">Difficulty</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium text-right">Confidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-sm">
            {filteredTopics.slice(0, 80).map((t) => {
              const prog = topicProgress[t.id];
              const st = prog?.status || 'not_started';
              const stage = stages.find((s) => s.id === t.stageId);
              return (
                <tr key={t.id} className="hover:bg-slate-800/35 transition-colors">
                  <td className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => openTopic(t.id)}
                      className="inline-flex items-center gap-1.5 text-slate-100 hover:text-cyan-300 text-left cursor-pointer"
                    >
                      <span>{t.title}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    </button>
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-400 whitespace-nowrap">
                    {stage?.shortTitle || t.stageId}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-400 whitespace-nowrap">
                    {t.difficulty}
                  </td>
                  <td className={`py-2.5 px-4 text-xs font-medium whitespace-nowrap ${getStatusColorClass(st)}`}>
                    {getStatusLabel(st)}
                  </td>
                  <td className="py-2.5 px-4 text-xs font-mono tabular-nums text-slate-300 text-right">
                    {prog?.confidence ?? 0}/5
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredTopics.length > 80 && (
          <div className="px-4 py-3 border-t border-slate-800 text-xs text-slate-500">
            Showing first 80 of {filteredTopics.length} matching topics. Narrow your search or skill filter to view more.
          </div>
        )}
      </div>
    </div>
  );
};
