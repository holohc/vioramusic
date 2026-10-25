import React, { useState } from 'react';
import { usePlayer } from '../context/PlayerContext';
import { Moon, Play, Pause, X, Volume2, ShieldAlert, Check } from 'lucide-react';

export const SleepTimerView: React.FC = () => {
  const { sleepTimer, startSleepTimer, cancelSleepTimer, pauseSleepTimer, resumeSleepTimer } = usePlayer();
  const [customMinutes, setCustomMinutes] = useState('20');
  const [fadeVolume, setFadeVolume] = useState(true);

  const presets = [5, 10, 15, 30, 45, 60];

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleStartCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(customMinutes, 10);
    if (!isNaN(val) && val > 0 && val <= 360) {
      startSleepTimer(val, fadeVolume);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-24">
      {/* Header */}
      <div>
        <div className="flex items-center space-x-2 text-violet-400 text-xs font-semibold uppercase tracking-wider">
          <Moon className="w-4 h-4" />
          <span>Automation & Night Routine</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
          Intelligent Sleep Timer
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Automatically stops playback and gently lowers the volume as you drift off to sleep.
        </p>
      </div>

      {/* Main Dial / Active Timer Status */}
      <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-[#121422] to-[#090b12] border border-white/10 text-center relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-violet-600/10 blur-3xl pointer-events-none"></div>

        {sleepTimer.active ? (
          <div className="space-y-6 relative z-10">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse"></span>
              <span>Timer Running • {sleepTimer.durationMinutes} min preset</span>
            </div>

            {/* Big Countdown display */}
            <div className="text-6xl sm:text-8xl font-black font-mono tracking-tight text-white">
              {formatCountdown(sleepTimer.remainingSeconds)}
            </div>

            <p className="text-xs text-zinc-400 max-w-md mx-auto">
              Playback will safely conclude in{' '}
              <span className="text-violet-300 font-semibold font-mono">
                {Math.ceil(sleepTimer.remainingSeconds / 60)} minutes
              </span>
              . Gradual volume reduction is {sleepTimer.fadeVolume ? 'active' : 'disabled'}.
            </p>

            {/* Timer Controls */}
            <div className="flex items-center justify-center space-x-3 pt-2">
              {sleepTimer.paused ? (
                <button
                  onClick={resumeSleepTimer}
                  className="flex items-center space-x-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-950/40 transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Resume Timer</span>
                </button>
              ) : (
                <button
                  onClick={pauseSleepTimer}
                  className="flex items-center space-x-2 px-6 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-zinc-200 text-xs font-semibold transition-colors"
                >
                  <Pause className="w-4 h-4" />
                  <span>Pause Timer</span>
                </button>
              )}

              <button
                onClick={cancelSleepTimer}
                className="flex items-center space-x-2 px-6 py-3 rounded-2xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-colors"
              >
                <X className="w-4 h-4" />
                <span>Cancel Timer</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6 relative z-10">
            <div className="w-16 h-16 rounded-3xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center mx-auto text-violet-400">
              <Moon className="w-8 h-8" />
            </div>

            <div className="max-w-md mx-auto">
              <h2 className="text-xl font-bold text-white">No Timer Currently Active</h2>
              <p className="text-xs text-zinc-400 mt-1">
                Choose a quick preset duration or enter custom minutes below to begin.
              </p>
            </div>

            {/* Presets Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 max-w-lg mx-auto">
              {presets.map((min) => (
                <button
                  key={min}
                  onClick={() => startSleepTimer(min, fadeVolume)}
                  className="py-3 px-2 rounded-2xl bg-white/[0.04] hover:bg-violet-600 hover:text-white border border-white/5 hover:border-violet-500 text-zinc-300 text-xs font-bold transition-all hover:scale-105"
                >
                  {min} min
                </button>
              ))}
            </div>

            {/* Custom Minutes Input */}
            <form onSubmit={handleStartCustom} className="flex items-center justify-center space-x-2 max-w-xs mx-auto pt-2">
              <input
                type="number"
                min="1"
                max="360"
                value={customMinutes}
                onChange={(e) => setCustomMinutes(e.target.value)}
                placeholder="Minutes"
                className="w-24 bg-[#181a26] border border-white/10 rounded-xl px-3 py-2 text-center text-sm text-white font-mono outline-none focus:border-violet-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-md shadow-violet-900/40 transition-colors"
              >
                Set Custom
              </button>
            </form>

            {/* Volume Fade Option */}
            <div className="flex items-center justify-center space-x-2 pt-2 text-xs text-zinc-400">
              <input
                type="checkbox"
                id="fadeToggle"
                checked={fadeVolume}
                onChange={(e) => setFadeVolume(e.target.checked)}
                className="w-4 h-4 rounded accent-violet-600 cursor-pointer"
              />
              <label htmlFor="fadeToggle" className="cursor-pointer">
                Gradual volume fade during final 60 seconds (for Mode B Audio)
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Technical Honesty & Limitations Disclosure */}
      <div className="p-4 rounded-2xl bg-zinc-950/60 border border-white/5 flex items-start space-x-3 text-xs text-zinc-400">
        <ShieldAlert className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-zinc-200">Device & Browser Lifecycle Transparency</p>
          <p className="leading-relaxed">
            Browsers may throttle background timers if the tab is completely suspended by operating system memory savers.
            For optimal background sleep automation, keep this tab open or use Mode B authorized audio with supported OS media sessions.
          </p>
        </div>
      </div>
    </div>
  );
};
