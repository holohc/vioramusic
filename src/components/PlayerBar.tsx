import React from 'react';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Heart,
  Maximize2,
  Radio,
  Youtube,
  Clock,
  ListMusic,
  Tv,
} from 'lucide-react';

export const PlayerBar: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    sleepTimer,
    isBuffering,
    togglePlayPause,
    seekTo,
    setVolumeLevel,
    toggleMute,
    toggleShuffle,
    cycleRepeatMode,
    playNext,
    playPrevious,
    videoContainerState,
    setVideoContainerState,
    setIsExpanded,
  } = usePlayer();

  const { isFavorite, toggleFavorite } = useLibrary();

  if (!currentTrack) {
    return (
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#090b11]/90 backdrop-blur-xl border-t border-white/5 py-3 px-4 text-center">
        <p className="text-xs text-zinc-500">
          Select any track or ask <span className="text-violet-400 font-semibold">Viora</span> to start listening.
        </p>
      </div>
    );
  }

  const isFav = isFavorite(currentTrack.id.replace(/[^a-zA-Z0-9_-]/g, '_'));

  const formatTime = (sec: number) => {
    if (!sec || isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#0c0e16]/95 backdrop-blur-2xl border-t border-white/10 shadow-2xl">
      {/* Continuous Scrubber for desktop/mobile */}
      <div
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const clickX = e.clientX - rect.left;
          const ratio = Math.max(0, Math.min(1, clickX / rect.width));
          seekTo(ratio * duration);
        }}
        className="group relative w-full h-1 bg-zinc-800 hover:h-2 cursor-pointer transition-all duration-150"
      >
        <div
          className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 relative"
          style={{ width: `${progressPercent}%` }}
        >
          <span className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow opacity-0 group-hover:opacity-100 transition-opacity"></span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between">
        {/* Left: Track Details & Album Art */}
        <div
          onClick={() => setIsExpanded(true)}
          className="flex items-center space-x-3 min-w-0 max-w-[45%] sm:max-w-xs cursor-pointer group"
        >
          <div className="relative w-11 h-11 rounded-lg overflow-hidden flex-shrink-0 bg-zinc-900 border border-white/10 shadow">
            <img src={currentTrack.coverUrl} alt={currentTrack.title} className="w-full h-full object-cover" />
            {isBuffering && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <span className="w-4 h-4 border-2 border-violet-400 border-t-transparent rounded-full animate-spin"></span>
              </div>
            )}
          </div>

          <div className="min-w-0 pr-2">
            <div className="flex items-center space-x-1.5">
              <h4 className="text-sm font-semibold text-white truncate group-hover:text-violet-400 transition-colors">
                {currentTrack.title}
              </h4>
              {currentTrack.provider === 'licensed_audio' ? (
                <span
                  title="Licensed Background Audio (Lock-Screen Active)"
                  className="px-1.5 py-0.2 rounded bg-cyan-950/60 text-cyan-400 text-[9px] font-mono border border-cyan-500/20"
                >
                  Mode B
                </span>
              ) : (
                <span
                  title="Official YouTube Embedded Video"
                  className="px-1.5 py-0.2 rounded bg-red-950/60 text-red-400 text-[9px] font-mono border border-red-500/20"
                >
                  YouTube
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 truncate">{currentTrack.artist}</p>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(currentTrack);
            }}
            className={`hidden sm:inline-block p-1.5 rounded-lg transition-colors ${
              isFav ? 'text-rose-500' : 'text-zinc-500 hover:text-white hover:bg-white/5'
            }`}
            title={isFav ? 'Favorited' : 'Like'}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Center: Playback Controls */}
        <div className="flex flex-col items-center">
          <div className="flex items-center space-x-2 sm:space-x-4">
            <button
              onClick={toggleShuffle}
              className={`hidden sm:inline-block p-1.5 rounded-lg transition-colors ${
                shuffle ? 'text-violet-400' : 'text-zinc-500 hover:text-white'
              }`}
              title="Shuffle"
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              onClick={playPrevious}
              className="p-1.5 rounded-full text-zinc-300 hover:text-white hover:bg-white/10 active:scale-90 transition-all"
              title="Previous"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              onClick={togglePlayPause}
              className="w-10 h-10 rounded-full bg-violet-600 hover:bg-violet-500 text-white flex items-center justify-center shadow-lg shadow-violet-900/40 active:scale-95 transition-all"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>

            <button
              onClick={playNext}
              className="p-1.5 rounded-full text-zinc-300 hover:text-white hover:bg-white/10 active:scale-90 transition-all"
              title="Next"
            >
              <SkipForward className="w-5 h-5" />
            </button>

            <button
              onClick={cycleRepeatMode}
              className={`hidden sm:inline-block p-1.5 rounded-lg transition-colors ${
                repeatMode !== 'off' ? 'text-violet-400' : 'text-zinc-500 hover:text-white'
              }`}
              title={`Repeat: ${repeatMode}`}
            >
              {repeatMode === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
            </button>
          </div>

          {/* Time indicator underneath on desktop */}
          <div className="hidden sm:flex items-center space-x-2 text-[11px] font-mono text-zinc-500 mt-1">
            <span>{formatTime(currentTime)}</span>
            <span>/</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: Volume, Sleep Timer, Fullscreen Drawer */}
        <div className="flex items-center space-x-3">
          {sleepTimer.active && (
            <div
              title={`Sleep timer active (${Math.ceil(sleepTimer.remainingSeconds / 60)}m remaining)`}
              className="flex items-center space-x-1 px-2 py-0.5 rounded-md bg-violet-950/60 border border-violet-500/30 text-violet-300 text-xs font-mono"
            >
              <Clock className="w-3 h-3 text-violet-400 animate-pulse" />
              <span>{Math.ceil(sleepTimer.remainingSeconds / 60)}m</span>
            </div>
          )}

          {/* Volume Control (Desktop) */}
          <div className="hidden md:flex items-center space-x-2">
            <button onClick={toggleMute} className="text-zinc-400 hover:text-white transition-colors">
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolumeLevel(parseFloat(e.target.value))}
              className="w-20 h-1 bg-zinc-800 rounded-lg appearance-none accent-violet-500 cursor-pointer"
            />
          </div>

          {/* Video Container Viewport Switcher */}
          <button
            onClick={() => {
              if (videoContainerState === 'closed') {
                setVideoContainerState('theater');
              } else if (videoContainerState === 'minimized') {
                setVideoContainerState('theater');
              } else {
                setVideoContainerState('minimized');
              }
            }}
            className={`p-2 rounded-lg transition-colors ${
              videoContainerState !== 'closed'
                ? 'text-cyan-300 bg-cyan-950/50 border border-cyan-500/30 shadow'
                : 'text-zinc-400 hover:text-white hover:bg-white/10'
            }`}
            title={videoContainerState === 'theater' ? 'Minimize Video Viewport' : 'Open Video Container'}
          >
            <Tv className="w-4 h-4" />
          </button>

          {/* Expand Full Player */}
          <button
            onClick={() => setIsExpanded(true)}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            title="Expand Full Player"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
