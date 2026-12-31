import React, { useState } from 'react';
import { ArrowRight, Check, Cloud, HardDrive } from 'lucide-react';
import { useHQ } from '../context/HQContext';
import { SKILL_CATEGORIES, SkillCategoryKey } from '../types/hq';

export const OnboardingView: React.FC = () => {
  const { profile, updateProfile, signInWithGoogle, isCloudMode, setActiveNav, openTopic } = useHQ();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState(profile.name);
  const [college, setCollege] = useState(profile.college);
  const [primaryGoal, setPrimaryGoal] = useState(profile.primaryGoal);
  const [dailyMinutes, setDailyMinutes] = useState(profile.dailyMinutes);
  const [mode, setMode] = useState<'foundations' | 'assessment'>('foundations');
  const [ratings, setRatings] = useState<Record<SkillCategoryKey, number>>(profile.skillRatings);
  const [authError, setAuthError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleFinish = async () => {
    setBusy(true);
    try {
      await updateProfile({
        name: name.trim() || 'Guru',
        college: college.trim() || profile.college,
        primaryGoal: primaryGoal.trim() || 'Applied AI Engineer',
        dailyMinutes: Number(dailyMinutes) || 120,
        preferredMode: mode,
        skillRatings: mode === 'assessment' ? ratings : profile.skillRatings,
        onboardingCompleted: true,
        lastTopicId: mode === 'foundations' ? 's0-01' : profile.lastTopicId,
      });
      if (mode === 'assessment') {
        setActiveNav('analytics');
      } else {
        openTopic('s0-01');
        setActiveNav('dashboard');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-3xl bg-[#0D1422] border border-slate-800/90 rounded-2xl overflow-hidden">
        <div className="px-6 sm:px-8 pt-8 pb-6 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-wider text-cyan-400">GURU AI ENGINEERING HQ</p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Welcome, {name || 'Guru'}.
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Learn Deeply. Build Independently. Become an AI Engineer.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            <span>Step {step} of 3</span>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {step === 1 && (
            <div className="space-y-6">
              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                Your complete Applied AI Engineering roadmap (Stages 0 through 10), portfolio workspace,
                verified official resources, and AI concept dictionary are preloaded and ready. There are no
                fixed calendar months—you unlock topics as you master prerequisites at your own pace.
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 text-sm text-white focus:border-cyan-500"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Primary career goal</span>
                  <input
                    type="text"
                    value={primaryGoal}
                    onChange={(e) => setPrimaryGoal(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 text-sm text-white focus:border-cyan-500"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">College</span>
                  <input
                    type="text"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 text-sm text-white focus:border-cyan-500"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Available learning time per day (minutes)</span>
                  <input
                    type="number"
                    min={15}
                    max={720}
                    value={dailyMinutes}
                    onChange={(e) => setDailyMinutes(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700/80 text-sm text-white tabular-nums focus:border-cyan-500"
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-xs text-slate-300">
                  {isCloudMode ? (
                    <>
                      <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Signed in with Google — Cloud Firestore sync is active.</span>
                    </>
                  ) : (
                    <>
                      <HardDrive className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Currently in local mode. Sign in to back up across devices.</span>
                    </>
                  )}
                </div>
                {!isCloudMode && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleGoogleSignIn}
                    className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Sign in with Google
                  </button>
                )}
              </div>
              {authError && <p className="text-xs text-red-400">{authError}</p>}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-white">How this workspace works</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800 space-y-1.5">
                  <div className="text-sm font-medium text-cyan-400">Self-paced stages (0–10)</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Progress unlocks by completing prerequisites and practical checklists—never by calendar deadlines.
                    Pause anytime during VTU exams without breaking your plan.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800 space-y-1.5">
                  <div className="text-sm font-medium text-cyan-400">Honest mastery criteria</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    All progress numbers come directly from your saved records. A topic only counts as Mastered
                    after you complete its practical exercises and understanding checklist.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800 space-y-1.5">
                  <div className="text-sm font-medium text-cyan-400">Build-first specializations</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Focused on Python, Math, ML, Generative AI, RAG, AI Agents, Automation, and Production AI—with
                    VTU Study Copilot as your flagship product workspace.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800 space-y-1.5">
                  <div className="text-sm font-medium text-cyan-400">Cloud sync & JSON backup</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Export or restore your full workspace as JSON anytime. When signed in with Google, your data
                    persists securely in your private Firestore space.
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-white">Where would you like to begin?</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setMode('foundations')}
                  className={`p-4 rounded-xl text-left border transition-colors cursor-pointer ${
                    mode === 'foundations'
                      ? 'bg-cyan-500/10 border-cyan-500/60'
                      : 'bg-[#070B14] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">Start at Stage 0 Foundations</span>
                    {mode === 'foundations' && <Check className="w-4 h-4 text-cyan-400" />}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    Verify your Python setup, Git/GitHub habits, virtual environments, and debugging workflow first.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('assessment')}
                  className={`p-4 rounded-xl text-left border transition-colors cursor-pointer ${
                    mode === 'assessment'
                      ? 'bg-cyan-500/10 border-cyan-500/60'
                      : 'bg-[#070B14] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">Rate my current skills first</span>
                    {mode === 'assessment' && <Check className="w-4 h-4 text-cyan-400" />}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    Do an honest baseline self-assessment across the 10 engineering categories before jumping in.
                  </p>
                </button>
              </div>

              {mode === 'assessment' && (
                <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800 grid sm:grid-cols-2 gap-x-6 gap-y-3">
                  {SKILL_CATEGORIES.map((cat) => (
                    <div key={cat.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300">{cat.label}</span>
                        <span className="font-mono tabular-nums text-cyan-400">{ratings[cat.key] || 0} / 5</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={5}
                        step={1}
                        value={ratings[cat.key] || 0}
                        onChange={(e) =>
                          setRatings((prev) => ({ ...prev, [cat.key]: Number(e.target.value) }))
                        }
                        className="w-full accent-cyan-500"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between gap-4">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((step - 1) as 1 | 2)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Back
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((step + 1) as 2 | 3)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-sm hover:bg-cyan-400 transition-colors cursor-pointer"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={handleFinish}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-sm hover:bg-cyan-400 transition-colors cursor-pointer"
              >
                Enter Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
