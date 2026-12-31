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
      <div className="space-y-1">
        <h1 className="forge-title">Skill Library</h1>
        <p className="forge-body">
          Browse every core engineering skill grouped by capability instead of stage order.
        </p>
      </div>

      {/* Interactive Skill Filter Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {skillStats.map((cat) => {
          const active = selectedSkill === cat.key;
          const pct = cat.total > 0 ? Math.round((cat.mastered / cat.total) * 100) : 0;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setSelectedSkill(active ? 'all' : cat.key)}
              className={`p-4 rounded-2xl text-left transition-all cursor-pointer space-y-2 ${
                active ? 'forge-card-active' : 'forge-card forge-card-interactive'
              }`}
            >
              <div className="text-sm font-medium text-[#F4F7FC] truncate">{cat.label}</div>
              <div className="forge-progress-track">
                <div className="forge-progress-fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-mono tabular-nums text-[#45D6F5]">
                  {cat.mastered}/{cat.total}
                </span>
                <span className="forge-meta tabular-nums">{cat.inProgress} active</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#748198] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search skills and topics..."
            className="forge-input pl-10"
          />
        </div>
        {selectedSkill !== 'all' && (
          <button
            type="button"
            onClick={() => setSelectedSkill('all')}
            className="text-xs font-medium text-[#45D6F5] hover:underline cursor-pointer"
          >
            Show all skills ({allTopics.length})
          </button>
        )}
      </div>

      {/* Clean Glass Skill Table */}
      <div className="forge-card rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr className="border-b border-white/[0.08] text-xs text-[#748198]">
              <th className="py-3 px-6 font-medium">Topic</th>
              <th className="py-3 px-4 font-medium">Stage</th>
              <th className="py-3 px-4 font-medium">Difficulty</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-6 font-medium text-right">Confidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06] text-sm">
            {filteredTopics.slice(0, 80).map((t) => {
              const prog = topicProgress[t.id];
              const st = prog?.status || 'not_started';
              const stage = stages.find((s) => s.id === t.stageId);
              return (
                <tr key={t.id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="py-3 px-6">
                    <button
                      type="button"
                      onClick={() => openTopic(t.id)}
                      className="inline-flex items-center gap-1.5 text-[#F4F7FC] hover:text-[#45D6F5] transition-colors text-left cursor-pointer"
                    >
                      <span>{t.title}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#748198] shrink-0" />
                    </button>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#A4B0C2] whitespace-nowrap">
                    {stage?.shortTitle || t.stageId}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#A4B0C2] whitespace-nowrap">
                    {t.difficulty}
                  </td>
                  <td className={`py-3 px-4 text-xs font-medium whitespace-nowrap ${getStatusColorClass(st)}`}>
                    {getStatusLabel(st)}
                  </td>
                  <td className="py-3 px-6 text-xs font-mono tabular-nums text-[#F4F7FC] text-right">
                    {prog?.confidence ?? 0}/5
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredTopics.length > 80 && (
          <div className="px-6 py-3 border-t border-white/[0.08] forge-meta">
            Showing first 80 of {filteredTopics.length} matching topics. Narrow your search or skill filter to view more.
          </div>
        )}
      </div>
    </div>
  );
};
