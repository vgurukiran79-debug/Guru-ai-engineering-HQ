import React, { useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'sidebar' | 'settings';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  if (isInstalled) {
    if (variant === 'settings') {
      return (
        <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          App is installed on this device
        </div>
      );
    }
    return null;
  }

  return (
    <>
      {variant === 'header' && (
        <button
          type="button"
          onClick={handleClick}
          className="forge-btn-accent-soft forge-btn-sm"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Install App</span>
          <span className="sm:hidden">Install</span>
        </button>
      )}

      {variant === 'sidebar' && (
        <button
          type="button"
          onClick={handleClick}
          className="forge-btn-accent-soft forge-btn-sm w-full"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          Install App
        </button>
      )}

      {variant === 'settings' && (
        <button
          type="button"
          onClick={handleClick}
          className="forge-btn-primary"
        >
          <Download className="w-4 h-4 shrink-0" />
          Install GURU AI FORGE
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center forge-backdrop p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md forge-modal rounded-2xl p-6 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#45D6F5]/[0.12] text-[#45D6F5] shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h2 id="pwa-guide-title" className="forge-heading">
                    Install GURU AI FORGE
                  </h2>
                  <p className="forge-meta mt-0.5">Run as a standalone app on desktop or mobile</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-[#748198] hover:text-[#F4F7FC] hover:bg-white/[0.05] cursor-pointer"
                aria-label="Close install instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-[#A4B0C2]">
              {isIOS ? (
                <div className="p-4 rounded-xl forge-subsurface space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F7FC]">
                    <Share className="w-4 h-4 text-[#45D6F5]" />
                    iPhone & iPad (Safari)
                  </div>
                  <ol className="list-decimal pl-5 space-y-1 text-xs leading-relaxed">
                    <li>Tap the <strong className="text-[#F4F7FC]">Share</strong> button in Safari’s toolbar.</li>
                    <li>Scroll down and tap <strong className="text-[#F4F7FC]">Add to Home Screen</strong>.</li>
                    <li>Tap <strong className="text-[#F4F7FC]">Add</strong> to launch Guru AI Forge directly.</li>
                  </ol>
                </div>
              ) : (
                <>
                  <div className="p-4 rounded-xl forge-subsurface space-y-2">
                    <div className="text-sm font-semibold text-[#F4F7FC]">Desktop (Chrome / Edge)</div>
                    <ol className="list-decimal pl-5 space-y-1 text-xs leading-relaxed">
                      <li>Open this app in Chrome or Edge on your deployed HTTPS Vercel URL.</li>
                      <li>Click the <strong className="text-[#F4F7FC]">Install</strong> icon in the address bar or browser menu.</li>
                    </ol>
                  </div>
                  <div className="p-4 rounded-xl forge-subsurface space-y-2">
                    <div className="text-sm font-semibold text-[#F4F7FC]">Android (Chrome)</div>
                    <ol className="list-decimal pl-5 space-y-1 text-xs leading-relaxed">
                      <li>Tap the three-dot menu in the top right corner.</li>
                      <li>Tap <strong className="text-[#F4F7FC]">Install app</strong> or <strong className="text-[#F4F7FC]">Add to Home screen</strong>.</li>
                    </ol>
                  </div>
                  <div className="p-4 rounded-xl forge-subsurface space-y-1">
                    <div className="text-sm font-semibold text-[#F4F7FC]">iPhone / iPad (Safari)</div>
                    <p className="text-xs leading-relaxed">
                      Tap <strong className="text-[#F4F7FC]">Share</strong> → <strong className="text-[#F4F7FC]">Add to Home Screen</strong> → <strong className="text-[#F4F7FC]">Add</strong>.
                    </p>
                  </div>
                </>
              )}
              <p className="forge-meta">
                One-click installation activates when opened directly on your HTTPS Vercel domain.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="forge-btn-secondary w-full"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
