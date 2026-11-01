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
    shuffleMode,
    isBackgroundAudioActive,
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
    activeMoodPattern,
  } = usePlayer();

  const { isFavorite, toggleFavorite } = useLibrary();

  if (!currentTrack) {
    return (
      <div className="fixed bottom-[calc(50px+max(env(safe-area-inset-bottom,0px),8px))] lg:bottom-0 left-0 right-0 z-40 bg-black/90 backdrop-blur-2xl border-t border-white/10 py-2.5 px-4 text-center">
        <p className="text-[11px] text-zinc-400">
          Select any track, search any song title, or press <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white font-mono text-[10px]">V</kbd> for voice search.
        </p>
      </div>
    );
  }

  const isFav = isFavorite(currentTrack.id.replace(/[^a-zA-Z0-9_-]/g, '_'));

  return (
    <div className="fixed bottom-[calc(50px+max(env(safe-area-inset-bottom,0px),8px))] lg:bottom-0 left-0 right-0 z-40 bg-black/95 backdrop-blur-2xl border-t border-white/10 shadow-2xl transition-all">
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
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              </div>
            )}
          </div>

          <div className="min-w-0 pr-1">
            <div className="flex items-center space-x-1.5">
              <h4
                onClick={() => setIsExpanded(true)}
                className="text-sm font-semibold text-white truncate cursor-pointer hover:text-zinc-200 transition-colors"
              >
                {currentTrack.title}
              </h4>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/10 text-zinc-300 font-mono border border-white/10 flex-shrink-0">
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
            {/* Smart Shuffle Toggle (Off -> Standard -> Smart -> Off) */}
            <button
              onClick={toggleShuffle}
              className={`relative p-2 rounded-xl transition-all flex items-center space-x-1 ${
                shuffleMode === 'smart'
                  ? 'text-white bg-white/20 border border-white/35 shadow-sm shadow-white/20'
                  : shuffleMode === 'standard'
                  ? 'text-white bg-white/10 border border-white/20 shadow-sm'
                  : 'text-zinc-500 hover:text-white hover:bg-white/5'
              }`}
              title={
                shuffleMode === 'smart'
                  ? 'Smart Shuffle: ON (Prioritizes listener history & current mood patterns) • Click to Turn Off'
                  : shuffleMode === 'standard'
                  ? 'Standard Shuffle: ON (Random permutation) • Click for Smart Shuffle'
                  : 'Shuffle: OFF • Click for Standard Shuffle'
              }
            >
              <Shuffle className="w-4 h-4" />
              {shuffleMode === 'smart' && (
                <span className="flex items-center text-[9px] font-mono font-bold leading-none px-1 py-0.5 rounded bg-white text-black tracking-tighter">
                  <Sparkles className="w-2 h-2 fill-current mr-0.5" />
                  SMART
                </span>
              )}
              {shuffleMode === 'standard' && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-white ring-2 ring-black" />
              )}
            </button>

            <button
              onClick={playPrevious}
              className="p-1.5 rounded-full text-zinc-300 hover:text-white hover:bg-white/10 active:scale-90 transition-all"
              title="Previous (ArrowLeft)"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            {/* High-Contrast Crisp Minimalist White Play Button */}
            <button
              onClick={togglePlayPause}
              className="w-10 h-10 rounded-full bg-white text-black hover:bg-zinc-200 flex items-center justify-center shadow-lg shadow-white/10 active:scale-95 transition-all"
              title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>

            <button
              onClick={playNext}
              disabled={isAutoplayLoading}
              className="p-1.5 rounded-full text-zinc-300 hover:text-white hover:bg-white/10 active:scale-90 transition-all disabled:opacity-50"
              title="Next (ArrowRight)"
            >
              {isAutoplayLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-white" />
              ) : (
                <SkipForward className="w-5 h-5" />
              )}
            </button>

            {/* Repeat Toggle (Off -> All -> Single 1 -> Off) */}
            <button
              onClick={cycleRepeatMode}
              className={`relative p-2 rounded-xl transition-all flex items-center space-x-1 ${
                repeatMode !== 'off'
                  ? 'text-white bg-white/20 border border-white/25 shadow-sm'
                  : 'text-zinc-500 hover:text-white hover:bg-white/5'
              }`}
              title={
                repeatMode === 'off'
                  ? 'Repeat: OFF (Click for Repeat All)'
                  : repeatMode === 'all'
                  ? 'Repeat: ALL QUEUE (Click for Repeat Single)'
                  : 'Repeat: SINGLE TRACK (Click to turn off)'
              }
            >
              {repeatMode === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
              {repeatMode !== 'off' && (
                <span className="text-[9px] font-mono font-bold leading-none px-1 py-0.5 rounded bg-white text-black">
                  {repeatMode === 'one' ? '1' : 'ALL'}
                </span>
              )}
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
              <span className="text-[10px] text-zinc-300 flex items-center space-x-1 ml-2">
                <Sparkles className="w-3 h-3 animate-spin text-white" />
                <span>Viora AI analyzing next track...</span>
              </span>
            )}

            {/* Pixel-Look Background Audio Status Indicator */}
            <span
              className="hidden md:inline-flex items-center space-x-1.5 px-2 py-0.5 rounded border border-white/10 bg-white/[0.04] text-[9px] font-pixel tracking-wider ml-2"
              title="Real Android & Web Background Play active with Audio Lock, MediaSession, and Keepalive Service Worker"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-600'}`} />
              <span className="text-zinc-400">BKG:{isPlaying ? 'LIVE' : 'ARMED'}</span>
              <span className="text-zinc-600">|</span>
              <span className="text-zinc-300">44.1kHz</span>
            </span>

            {shuffleMode === 'smart' && (
              <span
                className="hidden lg:inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-white text-black text-[9px] font-pixel font-bold ml-2 shadow-sm"
                title={`Smart Shuffle prioritizing: ${activeMoodPattern}`}
              >
                <Sparkles className="w-2.5 h-2.5 fill-current mr-0.5" />
                <span>MOOD:{activeMoodPattern.split('•')[0].trim().toUpperCase()}</span>
              </span>
            )}
          </div>
        </div>

        {/* Right: Interactive Visual Equalizer, Video Toggle, Volume & Expand */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Interactive Visual Equalizer */}
          <VisualEqualizer currentTrack={currentTrack} isPlaying={isPlaying} />

          {/* Video Container Visibility Toggle */}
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
                  ? 'bg-white text-black shadow-md shadow-white/10'
                  : videoContainerState === 'minimized'
                  ? 'bg-white/15 text-white border border-white/20'
                  : 'bg-white/[0.04] text-zinc-400 hover:text-white hover:bg-white/[0.08] border border-white/5'
              }`}
              title={
                videoContainerState === 'closed'
                  ? 'Video is Hidden (Audio Only). Click to show mini video dock!'
                  : videoContainerState === 'minimized'
                  ? 'Video is in Mini Dock. Click to expand to Theater mode!'
                  : 'Video is in Theater mode. Click to hide video dock!'
              }
            >
              <Tv className={`w-3.5 h-3.5 ${videoContainerState !== 'closed' ? 'text-white' : 'text-zinc-400'}`} />
              <span className="hidden sm:inline-block text-[11px]">
                {videoContainerState === 'closed'
                  ? 'Show Video'
                  : videoContainerState === 'minimized'
                  ? 'Mini Dock'
                  : 'Theater'}
              </span>
            </button>
          </div>

          {/* Sleep Timer Indicator */}
          {sleepTimer.active && (
            <div
              title={`Sleep timer active (${Math.ceil(sleepTimer.remainingSeconds / 60)}m remaining)`}
              className="hidden lg:flex items-center space-x-1 px-2 py-1 rounded-lg bg-white/10 border border-white/15 text-white text-xs font-mono"
            >
              <Clock className="w-3 h-3 text-white animate-pulse" />
              <span>{Math.ceil(sleepTimer.remainingSeconds / 60)}m</span>
            </div>
          )}

          {/* Volume Control */}
          <div className="hidden md:flex items-center space-x-2">
            <button onClick={toggleMute} className="text-zinc-400 hover:text-white transition-colors" title="Mute/Unmute (M)">
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolumeLevel(parseFloat(e.target.value))}
              className="w-18 h-1 bg-zinc-800 rounded-lg appearance-none accent-white cursor-pointer"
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
