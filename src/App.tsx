import React from 'react';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HQProvider, useHQ } from './context/HQContext';
import { OnboardingView } from './components/OnboardingView';
import { AppShell } from './components/AppShell';
import { DashboardView } from './views/DashboardView';
import { RoadmapView } from './views/RoadmapView';
import { SkillLibraryView } from './views/SkillLibraryView';
import { TasksView } from './views/TasksView';
import { ProjectsView } from './views/ProjectsView';
import { NotesView } from './views/NotesView';
import { ResourcesView } from './views/ResourcesView';
import { DictionaryView } from './views/DictionaryView';
import { StickmaniverseView } from './views/StickmaniverseView';
import { CareerView } from './views/CareerView';
import { AnalyticsView } from './views/AnalyticsView';
import { SettingsView } from './views/SettingsView';
import { OfflineIndicator } from './components/OfflineIndicator';

const WorkspaceRouter: React.FC = () => {
  const { authReady, syncState, profile, activeNav } = useHQ();

  if (!authReady || (syncState === 'loading' && !profile.onboardingCompleted)) {
    return (
      <div className="min-h-screen forge-ambient-bg text-[#A4B0C2] flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-5 h-5 text-[#45D6F5] animate-spin" />
        <p className="text-sm font-medium text-[#A4B0C2]">Loading GURU AI FORGE...</p>
      </div>
    );
  }

  if (!profile.onboardingCompleted) {
    return <OnboardingView />;
  }

  const renderView = () => {
    switch (activeNav) {
      case 'dashboard':
        return <DashboardView />;
      case 'roadmap':
        return <RoadmapView />;
      case 'skills':
        return <SkillLibraryView />;
      case 'tasks':
        return <TasksView />;
      case 'projects':
        return <ProjectsView />;
      case 'notes':
        return <NotesView />;
      case 'resources':
        return <ResourcesView />;
      case 'dictionary':
        return <DictionaryView />;
      case 'stickmaniverse':
        return <StickmaniverseView />;
      case 'career':
        return <CareerView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return <AppShell>{renderView()}</AppShell>;
};

export default function App() {
  return (
    <ErrorBoundary>
      <HQProvider>
        <WorkspaceRouter />
        <OfflineIndicator />
      </HQProvider>
    </ErrorBoundary>
  );
}
