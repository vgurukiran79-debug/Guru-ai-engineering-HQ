import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      className="fixed bottom-16 lg:bottom-6 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#121E32]/95 backdrop-blur-md px-4 py-2 text-xs font-medium text-amber-300 border border-amber-400/35 shadow-lg"
      role="status"
      aria-live="polite"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline — viewing cached app data</span>
    </div>
  );
};
