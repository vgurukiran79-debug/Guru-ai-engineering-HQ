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
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/50 bg-cyan-500/10 text-cyan-300 text-xs font-medium hover:bg-cyan-500/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          Install App
        </button>
      )}

      {variant === 'sidebar' && (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-cyan-500/12 hover:bg-cyan-500/20 text-xs font-medium text-cyan-300 border border-cyan-500/40 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          Install App
        </button>
      )}

      {variant === 'settings' && (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4 shrink-0" />
          Install GURU AI HQ
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md bg-[#0D1422] border border-slate-700/90 rounded-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-cyan-500/15 text-cyan-400 shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="pwa-guide-title" className="text-base font-semibold text-white">
                    Install GURU AI HQ
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">Run as a standalone app on desktop or mobile</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close install instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
              {isIOS ? (
                <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800 space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-white">
                    <Share className="w-3.5 h-3.5 text-cyan-400" />
                    iPhone & iPad (Safari)
                  </div>
                  <ol className="list-decimal pl-5 space-y-1 text-slate-300">
                    <li>Tap the <strong>Share</strong> button in Safari’s toolbar.</li>
                    <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                    <li>Tap <strong>Add</strong> to launch Guru AI HQ like a native app.</li>
                  </ol>
                </div>
              ) : (
                <>
                  <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800 space-y-2">
                    <div className="font-semibold text-white">Desktop (Chrome / Edge)</div>
                    <ol className="list-decimal pl-5 space-y-1 text-slate-300">
                      <li>Open this app in Chrome or Edge on your deployed HTTPS Vercel URL.</li>
                      <li>Click the <strong>Install</strong> icon in the address bar (or browser menu → <strong>Install GURU AI HQ</strong>).</li>
                    </ol>
                  </div>
                  <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800 space-y-2">
                    <div className="font-semibold text-white">Android (Chrome)</div>
                    <ol className="list-decimal pl-5 space-y-1 text-slate-300">
                      <li>Tap the three-dot menu in the top right corner.</li>
                      <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                    </ol>
                  </div>
                  <div className="p-4 rounded-xl bg-[#070B14] border border-slate-800 space-y-1.5">
                    <div className="font-semibold text-white">iPhone / iPad (Safari)</div>
                    <p className="text-slate-300">
                      Tap <strong>Share</strong> → <strong>Add to Home Screen</strong> → <strong>Add</strong>.
                    </p>
                  </div>
                </>
              )}
              <p className="text-[11px] text-slate-500">
                Note: Browsers enable one-click installation when opened directly on your HTTPS Vercel domain (not inside an embedded preview frame).
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-medium text-white transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
