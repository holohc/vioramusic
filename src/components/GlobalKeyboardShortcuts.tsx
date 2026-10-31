import React, { useEffect, useState, useCallback } from 'react';
import { usePlayer } from '../context/PlayerContext';
import { Volume2, VolumeX, Play, Pause, SkipForward, SkipBack, Mic, Command, X, Shuffle, Sparkles, Repeat, Repeat1 } from 'lucide-react';

interface GlobalKeyboardShortcutsProps {
  onOpenVoiceSearch: () => void;
}

export const GlobalKeyboardShortcuts: React.FC<GlobalKeyboardShortcutsProps> = ({ onOpenVoiceSearch }) => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    shuffleMode,
    toggleShuffle,
    repeatMode,
    cycleRepeatMode,
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    setVolumeLevel,
    toggleMute,
    videoContainerState,
    setVideoContainerState,
  } = usePlayer();

  const [activeFeedback, setActiveFeedback] = useState<{
    text: string;
    icon: React.ReactNode;
  } | null>(null);

  const [showHelperModal, setShowHelperModal] = useState(false);

  const showToast = useCallback((text: string, icon: React.ReactNode) => {
    setActiveFeedback({ text, icon });
    const timer = setTimeout(() => {
      setActiveFeedback(null);
    }, 1400);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Safety guard: NEVER intercept shortcuts if user is typing in form controls
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          target.getAttribute('role') === 'textbox')
      ) {
        return;
      }

      // 1. Play / Pause Toggle with Spacebar
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        togglePlayPause();
        showToast(
          isPlaying ? 'Paused' : 'Playing',
          isPlaying ? <Pause className="w-4 h-4 text-white" /> : <Play className="w-4 h-4 text-white fill-current" />
        );
        return;
      }

      // 2. Next Track or Fast-Forward 10s with ArrowRight
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (e.shiftKey) {
          // Seek forward 10 seconds
          const targetTime = Math.min(duration || 0, currentTime + 10);
          seekTo(targetTime);
          showToast(
            `+10s (${Math.floor(targetTime / 60)}:${Math.floor(targetTime % 60).toString().padStart(2, '0')})`,
            <SkipForward className="w-4 h-4 text-white" />
          );
        } else {
          playNext();
          showToast('Next Track', <SkipForward className="w-4 h-4 text-white" />);
        }
        return;
      }

      // 3. Previous Track or Rewind 10s with ArrowLeft
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (e.shiftKey) {
          // Seek backward 10 seconds
          const targetTime = Math.max(0, currentTime - 10);
          seekTo(targetTime);
          showToast(
            `-10s (${Math.floor(targetTime / 60)}:${Math.floor(targetTime % 60).toString().padStart(2, '0')})`,
            <SkipBack className="w-4 h-4 text-white" />
          );
        } else {
          playPrevious();
          showToast('Previous Track', <SkipBack className="w-4 h-4 text-white" />);
        }
        return;
      }

      // 4. Volume Up with ArrowUp
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        const newVol = Math.min(1, Math.round((volume + 0.05) * 100) / 100);
        setVolumeLevel(newVol);
        showToast(`Volume ${Math.round(newVol * 100)}%`, <Volume2 className="w-4 h-4 text-white" />);
        return;
      }

      // 5. Volume Down with ArrowDown
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const newVol = Math.max(0, Math.round((volume - 0.05) * 100) / 100);
        setVolumeLevel(newVol);
        showToast(
          newVol === 0 ? 'Muted' : `Volume ${Math.round(newVol * 100)}%`,
          newVol === 0 ? <VolumeX className="w-4 h-4 text-zinc-400" /> : <Volume2 className="w-4 h-4 text-white" />
        );
        return;
      }

      // 6. Voice Search Trigger with 'v' or 'V' or Shift+V
      if ((e.key === 'v' || e.key === 'V') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        onOpenVoiceSearch();
        showToast('Voice Search', <Mic className="w-4 h-4 text-white animate-pulse" />);
        return;
      }

      // 7. Mute toggle with 'm' or 'M'
      if ((e.key === 'm' || e.key === 'M') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        toggleMute();
        showToast(
          isMuted ? 'Unmuted' : 'Muted',
          isMuted ? <Volume2 className="w-4 h-4 text-white" /> : <VolumeX className="w-4 h-4 text-zinc-400" />
        );
        return;
      }

      // 8. Toggle Video Dock with 't' or 'T' (Theater / Minimized / Closed)
      if ((e.key === 't' || e.key === 'T') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (videoContainerState === 'minimized') {
          setVideoContainerState('theater');
          showToast('Theater Mode', <Command className="w-4 h-4 text-white" />);
        } else if (videoContainerState === 'theater') {
          setVideoContainerState('closed');
          showToast('Video Hidden (Audio Only)', <Command className="w-4 h-4 text-white" />);
        } else {
          setVideoContainerState('minimized');
          showToast('Mini Video Dock', <Command className="w-4 h-4 text-white" />);
        }
        return;
      }

      // 9. Shuffle Toggle with 's' or 'S' (Off -> Standard -> Smart -> Off)
      if ((e.key === 's' || e.key === 'S') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        toggleShuffle();
        const nextMode =
          shuffleMode === 'off'
            ? 'Standard Shuffle'
            : shuffleMode === 'standard'
            ? 'Smart Shuffle (Mood & History Prioritized)'
            : 'Shuffle OFF';
        showToast(
          nextMode,
          shuffleMode === 'standard' ? (
            <Sparkles className="w-4 h-4 text-white" />
          ) : (
            <Shuffle className="w-4 h-4 text-white" />
          )
        );
        return;
      }

      // 10. Repeat Toggle with 'r' or 'R' (Off -> All -> Single 1 -> Off)
      if ((e.key === 'r' || e.key === 'R') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        cycleRepeatMode();
        const nextMode = repeatMode === 'off' ? 'Repeat ALL' : repeatMode === 'all' ? 'Repeat 1 (Single)' : 'Repeat OFF';
        showToast(nextMode, repeatMode === 'all' ? <Repeat1 className="w-4 h-4 text-white" /> : <Repeat className="w-4 h-4 text-white" />);
        return;
      }

      // 11. Help Modal with '?' (Shift + /)
      if (e.key === '?' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setShowHelperModal((prev) => !prev);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    videoContainerState,
    shuffle,
    toggleShuffle,
    repeatMode,
    cycleRepeatMode,
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    setVolumeLevel,
    toggleMute,
    setVideoContainerState,
    onOpenVoiceSearch,
    showToast,
  ]);

  return (
    <>
      {/* Sleek Minimalist Transparent Feedback Toast */}
      {activeFeedback && (
        <div className="fixed top-20 right-6 z-50 flex items-center space-x-2.5 px-4 py-2 rounded-2xl bg-black/80 backdrop-blur-2xl border border-white/15 text-white text-xs font-semibold shadow-2xl animate-in fade-in slide-in-from-top-2 duration-150 pointer-events-none">
          <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center">
            {activeFeedback.icon}
          </div>
          <span className="tracking-tight">{activeFeedback.text}</span>
        </div>
      )}

      {/* Transparent Black & White Keyboard Shortcuts Modal */}
      {showHelperModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-black/90 backdrop-blur-2xl border border-white/15 rounded-3xl p-6 shadow-2xl text-white space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-white border border-white/15">
                  <Command className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold tracking-tight text-white">Keyboard Shortcuts</h3>
                  <p className="text-[11px] text-zinc-400">Control Viora+Music effortlessly</p>
                </div>
              </div>
              <button
                onClick={() => setShowHelperModal(false)}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-zinc-300">Play / Pause</span>
                <kbd className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-mono text-[11px] border border-white/15">
                  Space
                </kbd>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-zinc-300">Next Track</span>
                <kbd className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-mono text-[11px] border border-white/15">
                  → (ArrowRight)
                </kbd>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-zinc-300">Previous Track</span>
                <kbd className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-mono text-[11px] border border-white/15">
                  ← (ArrowLeft)
                </kbd>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-zinc-300">Seek Forward / Rewind 10s</span>
                <kbd className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-mono text-[11px] border border-white/15">
                  Shift + ← / →
                </kbd>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-zinc-300">Volume Up / Down (5%)</span>
                <kbd className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-mono text-[11px] border border-white/15">
                  ↑ / ↓ (ArrowUp / Down)
                </kbd>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-zinc-300">Trigger Voice Search</span>
                <kbd className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-mono text-[11px] border border-white/15">
                  V
                </kbd>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-zinc-300">Mute / Unmute</span>
                <kbd className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-mono text-[11px] border border-white/15">
                  M
                </kbd>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-zinc-300">Toggle Video Dock / Theater</span>
                <kbd className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-mono text-[11px] border border-white/15">
                  T
                </kbd>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-white/5">
                <span className="text-zinc-300">Shuffle Tracks (Toggle)</span>
                <kbd className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-mono text-[11px] border border-white/15">
                  S
                </kbd>
              </div>

              <div className="flex items-center justify-between py-1.5">
                <span className="text-zinc-300">Repeat Mode (Off / All / Single)</span>
                <kbd className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-mono text-[11px] border border-white/15">
                  R
                </kbd>
              </div>
            </div>

            <div className="pt-2 text-center">
              <button
                onClick={() => setShowHelperModal(false)}
                className="w-full py-2.5 rounded-xl bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-colors shadow-lg shadow-white/10"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
