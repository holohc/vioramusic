import React from 'react';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { AudioSeekBar } from './AudioSeekBar';
import { VisualEqualizer } from './VisualEqualizer';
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
  Tv,
  Clock,
  Sparkles,
  Loader2,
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
    isAutoplayLoading,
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
          Select any track, search any song title, or ask <span className="text-violet-400 font-semibold">Viora</span> to begin listening.
        </p>
      </div>
    );
  }

  const isFav = isFavorite(currentTrack.id.replace(/[^a-zA-Z0-9_-]/g, '_'));

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#0c0e18]/95 backdrop-blur-2xl border-t border-white/10 shadow-2xl transition-all">
      {/* Accurate Scrubber with Smooth Dragging */}
      <AudioSeekBar
        currentTime={currentTime}
        duration={duration}
        onSeek={seekTo}
        showTimeLabels={false}
        className="-mt-1.5"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between">
        {/* Left: Track Details, Cover & Interactive Visual Equalizer */}
        <div className="flex items-center space-x-3 min-w-0 max-w-[45%] sm:max-w-xs">
          <div
            onClick={() => setIsExpanded(true)}
            className="relative w-11 h-11 rounded-xl overflow-hidden flex-shrink-0 bg-zinc-900 border border-white/10 shadow cursor-pointer group"
          >
            <img
              src={currentTrack.coverUrl}
              alt={currentTrack.title}
              className="w-full h-full object-cover transition-transform group-hover:scale-105"
            />
            {isBuffering && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <span className="w-4 h-4 border-2 border-violet-400 border-t-transparent rounded-full animate-spin"></span>
              </div>
            )}
          </div>

          <div className="min-w-0 pr-1">
            <div className="flex items-center space-x-1.5">
              <h4
                onClick={() => setIsExpanded(true)}
                className="text-sm font-semibold text-white truncate cursor-pointer hover:text-violet-400 transition-colors"
              >
                {currentTrack.title}
              </h4>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-violet-950/60 text-violet-300 font-mono border border-violet-500/20 flex-shrink-0">
                {currentTrack.language}
              </span>
            </div>
            <p className="text-xs text-zinc-400 truncate">{currentTrack.artist}</p>
          </div>

          {/* Like Button */}
          <button
            onClick={() => toggleFavorite(currentTrack)}
            className={`p-1.5 rounded-lg transition-colors ${
              isFav ? 'text-rose-500' : 'text-zinc-500 hover:text-white hover:bg-white/5'
            }`}
            title={isFav ? 'Favorited' : 'Like'}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Center: Playback Controls & Time Indicator */}
        <div className="flex flex-col items-center">
          <div className="flex items-center space-x-2 sm:space-x-4">
            <button
              onClick={toggleShuffle}
              className={`hidden sm:inline-block p-1.5 rounded-lg transition-colors ${
                shuffle ? 'text-violet-400 bg-violet-500/10' : 'text-zinc-500 hover:text-white'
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
              className="w-10 h-10 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white flex items-center justify-center shadow-lg shadow-violet-950/50 active:scale-95 transition-all"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>

            <button
              onClick={playNext}
              disabled={isAutoplayLoading}
              className="p-1.5 rounded-full text-zinc-300 hover:text-white hover:bg-white/10 active:scale-90 transition-all disabled:opacity-50"
              title="Next"
            >
              {isAutoplayLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-violet-400" />
              ) : (
                <SkipForward className="w-5 h-5" />
              )}
            </button>

            <button
              onClick={cycleRepeatMode}
              className={`hidden sm:inline-block p-1.5 rounded-lg transition-colors ${
                repeatMode !== 'off' ? 'text-violet-400 bg-violet-500/10' : 'text-zinc-500 hover:text-white'
              }`}
              title={`Repeat: ${repeatMode}`}
            >
              {repeatMode === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
            </button>
          </div>

          {/* Time display with minutes and seconds */}
          <div className="hidden sm:flex items-center space-x-1.5 text-[11px] font-mono text-zinc-400 mt-1">
            <span>
              {Math.floor(currentTime / 60)}:
              {Math.floor(currentTime % 60) < 10 ? '0' : ''}
              {Math.floor(currentTime % 60)}
            </span>
            <span className="text-zinc-600">/</span>
            <span className="text-zinc-500">
              {Math.floor(duration / 60)}:
              {Math.floor(duration % 60) < 10 ? '0' : ''}
              {Math.floor(duration % 60)}
            </span>

            {isAutoplayLoading && (
              <span className="text-[10px] text-violet-400 flex items-center space-x-1 ml-2">
                <Sparkles className="w-3 h-3 animate-spin" />
                <span>Viora AI Autoplay analyzing...</span>
              </span>
            )}
          </div>
        </div>

        {/* Right: Interactive Visual Equalizer, Video Toggle, Volume & Expand */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Interactive Visual Equalizer with Genre Adaptability */}
          <VisualEqualizer currentTrack={currentTrack} isPlaying={isPlaying} />

          {/* Video Container Visibility Toggle (Exclusively controlled in PlayerBar) */}
          <div className="flex items-center">
            <button
              onClick={() => {
                if (videoContainerState === 'closed') {
                  setVideoContainerState('minimized');
                } else if (videoContainerState === 'minimized') {
                  setVideoContainerState('theater');
                } else {
                  setVideoContainerState('closed');
                }
              }}
              className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                videoContainerState === 'theater' || videoContainerState === 'fullscreen'
                  ? 'bg-violet-600 text-white shadow-md shadow-violet-950/50'
                  : videoContainerState === 'minimized'
                  ? 'bg-red-950/60 text-red-300 border border-red-500/30'
                  : 'bg-white/[0.04] text-zinc-400 hover:text-white hover:bg-white/[0.08] border border-white/5'
              }`}
              title={
                videoContainerState === 'closed'
                  ? 'Video is Hidden (Audio Only). Click to show floating video!'
                  : videoContainerState === 'minimized'
                  ? 'Video is Minimized. Click to expand to Theater mode!'
                  : 'Video is in Theater mode. Click to hide video (audio continues in background)!'
              }
            >
              <Tv className={`w-3.5 h-3.5 ${videoContainerState !== 'closed' ? 'text-red-400 animate-pulse' : 'text-zinc-400'}`} />
              <span className="hidden sm:inline-block text-[11px]">
                {videoContainerState === 'closed'
                  ? 'Show Video'
                  : videoContainerState === 'minimized'
                  ? 'Mini Video'
                  : 'Theater'}
              </span>
            </button>
          </div>

          {/* Sleep Timer Indicator (Off by default) */}
          {sleepTimer.active && (
            <div
              title={`Sleep timer active (${Math.ceil(sleepTimer.remainingSeconds / 60)}m remaining)`}
              className="hidden lg:flex items-center space-x-1 px-2 py-1 rounded-lg bg-violet-950/60 border border-violet-500/30 text-violet-300 text-xs font-mono"
            >
              <Clock className="w-3 h-3 text-violet-400 animate-pulse" />
              <span>{Math.ceil(sleepTimer.remainingSeconds / 60)}m</span>
            </div>
          )}

          {/* Volume Control */}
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
              className="w-18 h-1 bg-zinc-800 rounded-lg appearance-none accent-violet-500 cursor-pointer"
            />
          </div>

          {/* Expand Full Player */}
          <button
            onClick={() => setIsExpanded(true)}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
            title="Expand Full Player"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
