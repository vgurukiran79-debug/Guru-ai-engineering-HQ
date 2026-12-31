import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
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
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Tv,
  X,
} from 'lucide-react';
import { useHQ } from '../context/HQContext';
import { NavSection } from '../types/hq';
import { GlobalSearchModal } from './GlobalSearchModal';
import { PWAInstallButton } from './PWAInstallButton';

interface NavItemDef {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroupDef {
  group: string;
  items: NavItemDef[];
}

const NAV_GROUPS: NavGroupDef[] = [
  {
    group: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: Home },
      { id: 'tasks', label: 'Daily Tasks', icon: CheckSquare },
    ],
  },
  {
    group: 'Learning',
    items: [
      { id: 'roadmap', label: 'Learning Roadmap', icon: Compass },
      { id: 'skills', label: 'Skill Library', icon: BookOpen },
      { id: 'projects', label: 'Projects', icon: FolderKanban },
    ],
  },
  {
    group: 'Knowledge',
    items: [
      { id: 'notes', label: 'Learning Notes', icon: FileText },
      { id: 'resources', label: 'Resources', icon: Library },
      { id: 'dictionary', label: 'AI Dictionary', icon: BookOpen },
    ],
  },
  {
    group: 'Growth',
    items: [
      { id: 'stickmaniverse', label: 'Stickmaniverse', icon: Tv },
      { id: 'career', label: 'Career Prep', icon: Briefcase },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items.map((item) => ({ ...item, group: g.group })));

const BrandMark: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 28 28" fill="none" className="shrink-0" aria-hidden="true">
    <rect
      x="1"
      y="1"
      width="26"
      height="26"
      rx="8"
      fill="rgba(18, 30, 50, 0.9)"
      stroke="rgba(69, 214, 245, 0.45)"
      strokeWidth="1.5"
    />
    <path d="M9 17.5V12.5C9 10.567 10.567 9 12.5 9H19" stroke="#45D6F5" strokeWidth="2" strokeLinecap="round" />
    <path d="M13 19H16.5C17.881 19 19 17.881 19 16.5V14H15" stroke="#5687FF" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeNav, setActiveNav, syncState, isCloudMode, lastSyncError, user, profile, signInWithGoogle } = useHQ();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('guru_ai_forge_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('guru_ai_forge_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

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

  const currentItem = ALL_NAV_ITEMS.find((i) => i.id === activeNav) || ALL_NAV_ITEMS[0];

  const renderSyncIndicator = (compact = false) => {
    if (syncState === 'loading') {
      return (
        <div className={`flex items-center gap-2 text-xs text-[#45D6F5] ${compact ? 'justify-center' : ''}`} title="Loading cloud data">
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          {!compact && <span className="truncate">Loading cloud data</span>}
        </div>
      );
    }
    if (syncState === 'saving') {
      return (
        <div className={`flex items-center gap-2 text-xs text-[#45D6F5] ${compact ? 'justify-center' : ''}`} title="Saving changes">
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          {!compact && <span className="truncate">Saving changes</span>}
        </div>
      );
    }
    if (syncState === 'error') {
      return (
        <div className={`flex items-center gap-2 text-xs text-red-400 ${compact ? 'justify-center' : ''}`} title={lastSyncError || 'Sync error'}>
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {!compact && <span className="truncate">Sync error — see Settings</span>}
        </div>
      );
    }
    if (isCloudMode && syncState === 'synced') {
      return (
        <div className={`flex items-center gap-2 text-xs text-emerald-400 ${compact ? 'justify-center' : ''}`} title="Saved to Firestore">
          <Cloud className="w-3.5 h-3.5 shrink-0" />
          {!compact && <span className="truncate">Saved to Firestore</span>}
        </div>
      );
    }
    return (
      <div className={`flex items-center gap-2 text-xs text-amber-300 ${compact ? 'justify-center' : ''}`} title="Local mode only">
        <HardDrive className="w-3.5 h-3.5 shrink-0" />
        {!compact && <span className="truncate">Local mode</span>}
      </div>
    );
  };

  return (
    <div className="min-h-screen forge-ambient-bg text-[#F4F7FC] flex">
      {/* Desktop Glass Sidebar (Collapsible) */}
      <aside
        className={`hidden lg:flex lg:flex-col shrink-0 forge-glass-sidebar sticky top-0 h-screen transition-[width] duration-200 ease-out z-20 ${
          collapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        {/* Brand Row */}
        <div className={`h-14 px-4 border-b border-white/[0.08] flex items-center ${collapsed ? 'justify-center' : 'justify-between gap-2'}`}>
          <button
            type="button"
            onClick={() => setActiveNav('dashboard')}
            className={`flex items-center gap-2.5 text-left cursor-pointer min-w-0 ${collapsed ? 'justify-center' : ''}`}
            title="GURU AI FORGE"
          >
            <BrandMark />
            {!collapsed && (
              <span className="font-display font-semibold text-sm tracking-[-0.01em] text-[#F4F7FC] truncate whitespace-nowrap">
                GURU AI FORGE
              </span>
            )}
          </button>
          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="p-1.5 rounded-lg text-[#748198] hover:text-[#F4F7FC] hover:bg-white/[0.05] transition-colors cursor-pointer shrink-0"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Search Trigger */}
        <div className="p-4 pb-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className={`w-full h-9 flex items-center rounded-lg bg-[#080D18]/70 border border-white/[0.08] text-xs text-[#748198] hover:text-[#F4F7FC] hover:border-[#45D6F5]/30 transition-colors cursor-pointer ${
              collapsed ? 'justify-center px-0' : 'justify-between px-3 gap-2'
            }`}
            title="Search Forge (Ctrl K)"
            aria-label="Search workspace"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0" />
              {!collapsed && <span>Search</span>}
            </span>
            {!collapsed && <span className="font-mono text-xs text-[#748198]">⌘K</span>}
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-4" aria-label="Primary navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.group} className="space-y-1">
              {!collapsed ? (
                <div className="px-3 pb-1 text-xs font-medium text-[#748198]">{group.group}</div>
              ) : (
                <div className="mx-3 my-2 border-t border-white/[0.06]" />
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveNav(item.id)}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={`relative w-full h-9 flex items-center rounded-lg text-sm transition-all duration-150 cursor-pointer ${
                      collapsed ? 'justify-center px-0' : 'gap-3 px-3 text-left'
                    } ${
                      active
                        ? 'bg-[#45D6F5]/[0.12] text-[#F4F7FC] font-medium shadow-[inset_0_0_0_1px_rgba(69,214,245,0.28)]'
                        : 'text-[#A4B0C2] font-normal hover:text-[#F4F7FC] hover:bg-white/[0.04]'
                    }`}
                  >
                    {active && !collapsed && (
                      <span
                        className="absolute right-2.5 w-1.5 h-1.5 rounded-full bg-[#45D6F5]"
                        aria-hidden="true"
                      />
                    )}
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#45D6F5]' : 'text-[#748198]'}`} />
                    {!collapsed && <span className="truncate whitespace-nowrap pr-3">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-white/[0.08] space-y-2">
          {collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="w-full h-9 flex items-center justify-center rounded-lg text-[#A4B0C2] hover:text-[#F4F7FC] hover:bg-white/[0.05] transition-colors cursor-pointer"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}
          {!collapsed && <PWAInstallButton variant="sidebar" />}
          {renderSyncIndicator(collapsed)}
          {!collapsed && (
            isCloudMode && user ? (
              <div className="flex items-center justify-between gap-2 pt-2">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#F4F7FC] truncate">{profile.name}</div>
                  <div className="text-xs text-[#748198] truncate">{user.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNav('settings')}
                  className="text-xs text-[#A4B0C2] hover:text-[#45D6F5] transition-colors shrink-0 cursor-pointer"
                >
                  Account
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => signInWithGoogle().catch(() => setActiveNav('settings'))}
                className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-lg bg-[#121E32]/75 hover:bg-[#121E32] text-xs font-medium text-[#F4F7FC] border border-white/[0.08] hover:border-[#45D6F5]/30 transition-colors cursor-pointer"
              >
                <CloudOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Enable Cloud Sync</span>
              </button>
            )
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 forge-backdrop" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[84vw] forge-glass-sidebar flex flex-col h-full">
            <div className="h-14 px-4 border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BrandMark />
                <span className="font-display font-semibold text-sm text-[#F4F7FC]">GURU AI FORGE</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-[#A4B0C2] hover:text-[#F4F7FC] cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
              {NAV_GROUPS.map((group) => (
                <div key={group.group} className="space-y-1">
                  <div className="px-3 pb-1 text-xs font-medium text-[#748198]">{group.group}</div>
                  {group.items.map((item) => {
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
                        className={`w-full h-10 flex items-center gap-3 px-3 rounded-lg text-sm transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#45D6F5]/[0.12] text-[#F4F7FC] font-medium shadow-[inset_0_0_0_1px_rgba(69,214,245,0.28)]'
                            : 'text-[#A4B0C2] hover:text-[#F4F7FC] hover:bg-white/[0.04]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#45D6F5]' : 'text-[#748198]'}`} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
            <div className="p-4 border-t border-white/[0.08] space-y-2">
              <PWAInstallButton variant="sidebar" />
              {renderSyncIndicator()}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 lg:px-8 forge-glass-header flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#A4B0C2] hover:text-[#F4F7FC] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#748198] whitespace-nowrap">{currentItem.group}</span>
              <span className="hidden sm:inline text-[#748198]/60" aria-hidden="true">/</span>
              <span className="font-medium text-[#F4F7FC] truncate whitespace-nowrap">
                {currentItem.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            {profile.examModePaused && (
              <span className="hidden sm:inline text-xs font-medium text-amber-300 whitespace-nowrap">
                Paused for exams
              </span>
            )}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="lg:hidden p-2 text-[#A4B0C2] hover:text-[#F4F7FC] cursor-pointer"
              aria-label="Global search"
            >
              <Search className="w-4 h-4" />
            </button>
            <PWAInstallButton variant="header" />
            <button
              type="button"
              onClick={() => setActiveNav('tasks')}
              className="forge-btn-primary forge-btn-sm"
            >
              Daily Focus
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-24 lg:pb-12 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Compact Mobile Bottom Bar (56px, keeps total sticky chrome under 15% of viewport) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-[#080D18]/92 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-5"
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
              className={`flex flex-col items-center justify-center gap-0.5 text-xs font-medium cursor-pointer transition-colors ${
                active ? 'text-[#45D6F5]' : 'text-[#748198]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
};
