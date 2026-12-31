import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  CheckSquare,
  Cloud,
  CloudOff,
  Compass,
  FileText,
  FolderKanban,
  HardDrive,
  Home,
  Library,
  Loader2,
  Menu,
  Search,
  Settings,
  Tv,
  X,
  AlertCircle,
} from 'lucide-react';
import { useHQ } from '../context/HQContext';
import { NavSection } from '../types/hq';
import { GlobalSearchModal } from './GlobalSearchModal';
import { PWAInstallButton } from './PWAInstallButton';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'roadmap', label: 'My Learning Roadmap', icon: Compass },
  { id: 'skills', label: 'Skill Library', icon: BookOpen },
  { id: 'tasks', label: 'Daily Tasks', icon: CheckSquare },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'notes', label: 'Learning Notes', icon: FileText },
  { id: 'resources', label: 'Resources', icon: Library },
  { id: 'dictionary', label: 'AI Concepts Dictionary', icon: BookOpen },
  { id: 'stickmaniverse', label: 'STICKMANIVERSE', icon: Tv },
  { id: 'career', label: 'Career Preparation', icon: Briefcase },
  { id: 'analytics', label: 'Progress & Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeNav, setActiveNav, syncState, isCloudMode, lastSyncError, user, profile, signInWithGoogle } = useHQ();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentItem = NAV_ITEMS.find((i) => i.id === activeNav) || NAV_ITEMS[0];

  const renderSyncIndicator = () => {
    if (syncState === 'loading') {
      return (
        <div className="flex items-center gap-2 text-xs text-cyan-400">
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          <span className="truncate">Loading cloud data</span>
        </div>
      );
    }
    if (syncState === 'saving') {
      return (
        <div className="flex items-center gap-2 text-xs text-cyan-400">
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          <span className="truncate">Saving changes</span>
        </div>
      );
    }
    if (syncState === 'error') {
      return (
        <div className="flex items-center gap-2 text-xs text-red-400" title={lastSyncError || 'Sync error'}>
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Sync error — see Settings</span>
        </div>
      );
    }
    if (isCloudMode && syncState === 'synced') {
      return (
        <div className="flex items-center gap-2 text-xs text-emerald-400">
          <Cloud className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Saved to Firestore</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2 text-xs text-amber-400">
        <HardDrive className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">Local mode only</span>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-68 shrink-0 border-r border-slate-800/80 bg-[#0A101D] sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-slate-800/70">
          <button
            type="button"
            onClick={() => setActiveNav('dashboard')}
            className="flex items-center gap-2.5 text-left w-full cursor-pointer group"
          >
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none" className="shrink-0">
              <rect x="1" y="1" width="26" height="26" rx="7" fill="#0D1422" stroke="#06B6D4" strokeOpacity="0.6" strokeWidth="1.5" />
              <path d="M9 17.5V12.5C9 10.567 10.567 9 12.5 9H19" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
              <path d="M13 19H16.5C17.881 19 19 17.881 19 16.5V14H15" stroke="#06B6D4" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span className="font-display font-bold text-sm tracking-tight text-white truncate">
              GURU AI HQ
            </span>
          </button>
        </div>

        <div className="px-3 py-3">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0" />
              Search HQ
            </span>
            <span className="font-mono text-[10px] text-slate-500">Ctrl K</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-0.5" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer text-left ${
                  active
                    ? 'bg-cyan-500/12 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/70 space-y-2.5">
          <PWAInstallButton variant="sidebar" />
          {renderSyncIndicator()}
          {isCloudMode && user ? (
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="min-w-0">
                <div className="text-xs font-medium text-slate-200 truncate">{profile.name}</div>
                <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
              </div>
              <button
                type="button"
                onClick={() => setActiveNav('settings')}
                className="text-xs text-slate-400 hover:text-white shrink-0 cursor-pointer"
              >
                Account
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => signInWithGoogle().catch(() => setActiveNav('settings'))}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800/70 hover:bg-slate-800 text-xs font-medium text-slate-200 border border-slate-700/70 transition-colors cursor-pointer"
            >
              <CloudOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              Enable Cloud Sync
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-[#0A101D] border-r border-slate-800 flex flex-col h-full">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <span className="font-display font-bold text-sm text-white">GURU AI HQ</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      active ? 'bg-cyan-500/12 text-cyan-300' : 'text-slate-300 hover:bg-slate-800/60'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-800 space-y-2.5">
              <PWAInstallButton variant="sidebar" />
              {renderSyncIndicator()}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 lg:px-8 border-b border-slate-800/80 bg-[#070B14]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-slate-200 truncate whitespace-nowrap">
              {currentItem.label}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {profile.examModePaused && (
              <span className="hidden sm:inline text-xs font-medium text-amber-400 whitespace-nowrap">
                Paused for exams
              </span>
            )}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="lg:hidden p-2 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Global search"
            >
              <Search className="w-4 h-4" />
            </button>
            <PWAInstallButton variant="header" />
            <button
              type="button"
              onClick={() => setActiveNav('tasks')}
              className="px-3.5 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Daily Focus
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Compact Mobile Bottom Bar */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-15 bg-[#0A101D]/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-5"
        aria-label="Mobile navigation"
      >
        {[
          { id: 'dashboard' as NavSection, label: 'Home', icon: Home },
          { id: 'roadmap' as NavSection, label: 'Roadmap', icon: Compass },
          { id: 'tasks' as NavSection, label: 'Tasks', icon: CheckSquare },
          { id: 'projects' as NavSection, label: 'Projects', icon: FolderKanban },
          { id: 'notes' as NavSection, label: 'Notes', icon: FileText },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveNav(item.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer ${
                active ? 'text-cyan-400' : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
};
