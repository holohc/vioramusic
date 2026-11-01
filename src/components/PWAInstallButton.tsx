import React, { useState } from 'react';
import { Download, Smartphone, Check, X, Share2, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'navbar' | 'sidebar' | 'banner' | 'compact';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'navbar',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);

  // If already installed in standalone mode, show subtle confirmed badge or hide
  if (isInstalled) {
    if (variant === 'sidebar') {
      return (
        <div className="flex items-center space-x-2 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/5 text-[11px] text-zinc-400">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>Viora Installed</span>
        </div>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (isIOS) {
      setShowIOSModal(true);
      return;
    }

    if (isInstallable) {
      await promptInstall();
    } else {
      // In non-prompting browsers (or desktop Chrome before prompt fired), provide helpful info
      setShowIOSModal(true);
    }
  };

  return (
    <>
      {variant === 'navbar' && (
        <button
          onClick={handleClick}
          title="Install Viora+Music App"
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-medium border border-white/15 transition-all active:scale-95 shadow-sm ${className}`}
        >
          <Download className="w-3.5 h-3.5 text-violet-400" />
          <span className="hidden sm:inline">Install App</span>
          <span className="sm:hidden">Install</span>
        </button>
      )}

      {variant === 'sidebar' && (
        <button
          onClick={handleClick}
          className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-medium text-zinc-300 hover:text-white bg-gradient-to-r from-violet-950/40 to-black hover:from-violet-900/50 hover:to-zinc-900 border border-violet-500/20 hover:border-violet-500/40 transition-all ${className}`}
        >
          <div className="w-7 h-7 rounded-lg bg-violet-600/20 flex items-center justify-center text-violet-300">
            <Smartphone className="w-4 h-4" />
          </div>
          <div className="text-left">
            <div className="text-white font-medium">Install Viora App</div>
            <div className="text-[10px] text-zinc-400">For background music & lock screen</div>
          </div>
        </button>
      )}

      {variant === 'compact' && (
        <button
          onClick={handleClick}
          title="Install Viora App"
          className={`p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors ${className}`}
        >
          <Download className="w-4 h-4 text-violet-400" />
        </button>
      )}

      {/* iOS & Manual Installation Instructions Modal */}
      {showIOSModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#101015] border border-white/15 rounded-2xl p-6 max-w-sm w-full shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowIOSModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-violet-600 flex items-center justify-center shadow-lg shadow-violet-600/30">
                <Smartphone className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Install Viora+Music</h3>
                <p className="text-[11px] text-zinc-400">Add to your device home screen</p>
              </div>
            </div>

            <p className="text-xs text-zinc-300 mb-4 leading-relaxed">
              Install Viora for the best experience with full background audio playback, lock-screen controls, and zero browser distractions.
            </p>

            <div className="space-y-3 bg-white/[0.03] p-3.5 rounded-xl border border-white/5 text-xs text-zinc-300 mb-5">
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">
                  1
                </div>
                <div className="flex-1">
                  <span>Tap the </span>
                  <span className="font-semibold text-white inline-flex items-center">
                    <Share2 className="w-3 h-3 mx-1 inline" /> Share
                  </span>
                  <span> button in your browser toolbar.</span>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">
                  2
                </div>
                <div className="flex-1">
                  <span>Scroll down and select </span>
                  <span className="font-semibold text-white inline-flex items-center">
                    <PlusSquare className="w-3 h-3 mx-1 inline" /> Add to Home Screen
                  </span>
                  <span>.</span>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">
                  3
                </div>
                <div className="flex-1">
                  <span>Tap </span>
                  <span className="font-semibold text-white">Add</span>
                  <span> in the top-right corner. Launch Viora anytime from your home screen!</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowIOSModal(false)}
              className="w-full py-2.5 rounded-xl bg-white text-black hover:bg-zinc-200 font-medium text-xs transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
