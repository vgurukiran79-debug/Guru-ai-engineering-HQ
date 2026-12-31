import React, { useRef, useState } from 'react';
import { Cloud, Download, HardDrive, LogOut, RefreshCw, Trash2, Upload } from 'lucide-react';
import { useHQ } from '../context/HQContext';
import { firebaseMeta } from '../lib/firebase';
import { formatDateShort } from '../lib/hqUtils';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const SettingsView: React.FC = () => {
  const {
    profile,
    updateProfile,
    user,
    isCloudMode,
    syncState,
    lastSyncError,
    lastSavedAt,
    signInWithGoogle,
    signOut,
    syncNow,
    exportBackupJson,
    importBackupJson,
    resetAllProgress,
  } = useHQ();

  const [name, setName] = useState(profile.name);
  const [education, setEducation] = useState(profile.education);
  const [college, setCollege] = useState(profile.college);
  const [university, setUniversity] = useState(profile.university);
  const [academicStatus, setAcademicStatus] = useState(profile.academicStatus);
  const [primaryGoal, setPrimaryGoal] = useState(profile.primaryGoal);
  const [dailyMinutes, setDailyMinutes] = useState(profile.dailyMinutes);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      name: name.trim() || 'Guru',
      education: education.trim(),
      college: college.trim(),
      university: university.trim(),
      academicStatus: academicStatus.trim(),
      primaryGoal: primaryGoal.trim(),
      dailyMinutes: Number(dailyMinutes) || 120,
    });
    setProfileMsg('Profile saved.');
    setTimeout(() => setProfileMsg(null), 2500);
  };

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `guru-ai-hq-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg('JSON backup downloaded.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await importBackupJson(text);
    setBackupMsg(res.message);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSignIn = async () => {
    setAuthMsg(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthMsg(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="space-y-1">
        <h1 className="forge-title">Settings & Persistence</h1>
        <p className="forge-body">
          Manage your profile, cloud synchronization, JSON backups, app installation, and workspace reset.
        </p>
      </div>

      {/* Cloud Sync / Local Mode Card */}
      <section className="forge-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            {isCloudMode ? (
              <Cloud className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
            ) : (
              <HardDrive className="w-5 h-5 text-amber-300 mt-0.5 shrink-0" />
            )}
            <div className="space-y-1">
              <h2 className="forge-heading">
                {isCloudMode ? 'Cloud Firestore Sync Active' : 'Running in Local Mode'}
              </h2>
              <p className="forge-body">
                {isCloudMode
                  ? `Signed in as ${user?.email}. Data saves privately under your user ID in Firestore (${firebaseMeta.projectId}).`
                  : 'Changes are stored only in this browser’s localStorage. Sign in with Google to sync securely across devices and sessions.'}
              </p>
              <p className="forge-meta">
                Status: {syncState} {lastSavedAt ? `· Last updated ${formatDateShort(lastSavedAt)}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isCloudMode ? (
              <>
                <button type="button" onClick={syncNow} className="forge-btn-secondary forge-btn-sm">
                  <RefreshCw className="w-3.5 h-3.5" />
                  Sync now
                </button>
                <button type="button" onClick={signOut} className="forge-btn-secondary forge-btn-sm">
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </>
            ) : (
              <button type="button" onClick={handleSignIn} className="forge-btn-primary">
                Sign in with Google
              </button>
            )}
          </div>
        </div>
        {lastSyncError && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-400/30 text-xs text-red-300">
            {lastSyncError}
          </div>
        )}
        {authMsg && <p className="text-xs text-red-400">{authMsg}</p>}
      </section>

      {/* Install App & Vercel Deployment */}
      <section className="forge-card rounded-2xl p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="forge-heading">Install App & Vercel Deployment</h2>
          <p className="forge-body">
            Install GURU AI FORGE as a standalone app on desktop or mobile for quick launch and offline access.
          </p>
        </div>
        <PWAInstallButton variant="settings" />
        <p className="forge-meta border-t border-white/[0.08] pt-4">
          Vercel SPA routing and PWA cache headers are preconfigured. After deploying to Vercel, add your deployed domain under Firebase Authentication → Settings → Authorized domains so Google Sign-In works on the live URL.
        </p>
      </section>

      {/* Profile Editor */}
      <form onSubmit={handleSaveProfile} className="forge-card rounded-2xl p-6 space-y-4">
        <h2 className="forge-heading">Personal Profile</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="forge-label block">Name</span>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="forge-input" />
          </label>
          <label className="space-y-1">
            <span className="forge-label block">Primary career goal</span>
            <input type="text" value={primaryGoal} onChange={(e) => setPrimaryGoal(e.target.value)} className="forge-input" />
          </label>
          <label className="space-y-1">
            <span className="forge-label block">Degree / Education</span>
            <input type="text" value={education} onChange={(e) => setEducation(e.target.value)} className="forge-input" />
          </label>
          <label className="space-y-1">
            <span className="forge-label block">Academic status</span>
            <input type="text" value={academicStatus} onChange={(e) => setAcademicStatus(e.target.value)} className="forge-input" />
          </label>
          <label className="space-y-1">
            <span className="forge-label block">College</span>
            <input type="text" value={college} onChange={(e) => setCollege(e.target.value)} className="forge-input" />
          </label>
          <label className="space-y-1">
            <span className="forge-label block">University</span>
            <input type="text" value={university} onChange={(e) => setUniversity(e.target.value)} className="forge-input" />
          </label>
          <label className="space-y-1">
            <span className="forge-label block">Daily available minutes</span>
            <input type="number" min={15} max={720} value={dailyMinutes} onChange={(e) => setDailyMinutes(Number(e.target.value))} className="forge-input tabular-nums" />
          </label>
        </div>
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-emerald-400">{profileMsg || ''}</span>
          <button type="submit" className="forge-btn-primary">
            Save profile
          </button>
        </div>
      </form>

      {/* JSON Backup & Restore */}
      <section className="forge-card rounded-2xl p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="forge-heading">Backup & Restore (JSON)</h2>
          <p className="forge-body">
            Export your entire roadmap progress, tasks, notes, projects, evaluation dataset, dictionary edits, reviews, and logged sessions to one portable JSON file.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleDownloadBackup} className="forge-btn-secondary">
            <Download className="w-4 h-4 text-[#45D6F5]" />
            Export JSON backup
          </button>
          <label className="forge-btn-secondary">
            <Upload className="w-4 h-4 text-[#45D6F5]" />
            Import JSON backup
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>
        </div>
        {backupMsg && <p className="text-xs text-[#45D6F5]">{backupMsg}</p>}
      </section>

      {/* Reset Danger Zone */}
      <section className="forge-card rounded-2xl border-red-500/25 p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="forge-heading">Reset Workspace Progress</h2>
          <p className="forge-body">
            Clears all saved topic progress, tasks, notes, sessions, custom additions, and reviews. Export a JSON backup first if you want to keep your history.
          </p>
        </div>
        <button type="button" onClick={() => setResetOpen(true)} className="forge-btn-danger">
          <Trash2 className="w-4 h-4" />
          Reset all progress
        </button>
      </section>

      <ConfirmDialog
        open={resetOpen}
        title="Reset all learning progress?"
        description="This permanently deletes your saved progress, notes, tasks, custom topics, sessions, and reviews from the active store (Firestore or local storage). This cannot be undone."
        confirmLabel="Yes, reset everything"
        destructive
        onConfirm={async () => {
          await resetAllProgress();
          setResetOpen(false);
        }}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
};
