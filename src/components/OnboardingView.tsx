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
    <div className="min-h-screen forge-ambient-bg text-[#F4F7FC] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-3xl forge-card-hero rounded-2xl overflow-hidden">
        <div className="px-6 sm:px-8 pt-8 pb-6 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#45D6F5]">GURU AI FORGE</p>
            <h1 className="forge-title">
              Welcome, {name || 'Guru'}.
            </h1>
            <p className="forge-body">
              Learn deeply, build independently, and become an Applied AI Engineer.
            </p>
          </div>
          <div className="text-xs text-[#748198] tabular-nums whitespace-nowrap shrink-0">
            Step {step} of 3
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {step === 1 && (
            <div className="space-y-6">
              <p className="forge-body max-w-2xl">
                Your complete Applied AI Engineering roadmap (Stages 0 through 10), portfolio workspace,
                verified official resources, and AI concept dictionary are preloaded and ready. There are no
                fixed calendar months—you unlock topics as you master prerequisites at your own pace.
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block space-y-2">
                  <span className="forge-label block">Name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="forge-input"
                  />
                </label>
                <label className="block space-y-2">
                  <span className="forge-label block">Primary career goal</span>
                  <input
                    type="text"
                    value={primaryGoal}
                    onChange={(e) => setPrimaryGoal(e.target.value)}
                    className="forge-input"
                  />
                </label>
                <label className="block space-y-2">
                  <span className="forge-label block">College</span>
                  <input
                    type="text"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    className="forge-input"
                  />
                </label>
                <label className="block space-y-2">
                  <span className="forge-label block">Available learning time per day (minutes)</span>
                  <input
                    type="number"
                    min={15}
                    max={720}
                    value={dailyMinutes}
                    onChange={(e) => setDailyMinutes(Number(e.target.value))}
                    className="forge-input tabular-nums"
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-xs text-[#A4B0C2]">
                  {isCloudMode ? (
                    <>
                      <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Signed in with Google — Cloud Firestore sync is active.</span>
                    </>
                  ) : (
                    <>
                      <HardDrive className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>Running in local mode. Sign in anytime to sync across devices.</span>
                    </>
                  )}
                </div>
                {!isCloudMode && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleGoogleSignIn}
                    className="forge-btn-secondary forge-btn-sm"
                  >
                    Sign in with Google
                  </button>
                )}
              </div>
              {authError && <p className="text-xs text-red-400">{authError}</p>}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <h2 className="forge-heading">How this workspace works</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  {
                    title: 'Self-paced stages (0–10)',
                    desc: 'Progress unlocks by completing prerequisites and practical checklists—never by calendar deadlines. Pause anytime during VTU exams without breaking your plan.',
                  },
                  {
                    title: 'Honest mastery criteria',
                    desc: 'All progress numbers come directly from your saved records. A topic only counts as Mastered after you complete its practical exercises and understanding checklist.',
                  },
                  {
                    title: 'Build-first specializations',
                    desc: 'Focused on Python, Math, ML, Generative AI, RAG, AI Agents, Automation, and Production AI—with VTU Study Copilot as your flagship product workspace.',
                  },
                  {
                    title: 'Cloud sync & JSON backup',
                    desc: 'Export or restore your full workspace as JSON anytime. When signed in with Google, your data persists securely in your private Firestore space.',
                  },
                ].map((item) => (
                  <div key={item.title} className="p-4 rounded-xl forge-subsurface space-y-2">
                    <div className="text-sm font-semibold text-[#45D6F5]">{item.title}</div>
                    <p className="text-xs text-[#A4B0C2] leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <h2 className="forge-heading">Where would you like to begin?</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setMode('foundations')}
                  className={`p-4 rounded-xl text-left transition-all cursor-pointer ${
                    mode === 'foundations' ? 'forge-card-active' : 'forge-subsurface hover:border-white/[0.16]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#F4F7FC]">Start at Stage 0 Foundations</span>
                    {mode === 'foundations' && <Check className="w-4 h-4 text-[#45D6F5]" />}
                  </div>
                  <p className="mt-2 text-xs text-[#A4B0C2] leading-relaxed">
                    Verify your Python setup, Git/GitHub habits, virtual environments, and debugging workflow first.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('assessment')}
                  className={`p-4 rounded-xl text-left transition-all cursor-pointer ${
                    mode === 'assessment' ? 'forge-card-active' : 'forge-subsurface hover:border-white/[0.16]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#F4F7FC]">Rate my current skills first</span>
                    {mode === 'assessment' && <Check className="w-4 h-4 text-[#45D6F5]" />}
                  </div>
                  <p className="mt-2 text-xs text-[#A4B0C2] leading-relaxed">
                    Do an honest baseline self-assessment across the 10 engineering categories before jumping in.
                  </p>
                </button>
              </div>

              {mode === 'assessment' && (
                <div className="p-4 rounded-xl forge-subsurface grid sm:grid-cols-2 gap-x-6 gap-y-4">
                  {SKILL_CATEGORIES.map((cat) => (
                    <div key={cat.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#A4B0C2]">{cat.label}</span>
                        <span className="font-mono tabular-nums text-[#45D6F5]">{ratings[cat.key] || 0} / 5</span>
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
                        className="w-full accent-[#45D6F5]"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-4">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((step - 1) as 1 | 2)}
                className="forge-btn-secondary"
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
                className="forge-btn-primary"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={handleFinish}
                className="forge-btn-primary"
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
