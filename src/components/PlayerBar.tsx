import React from 'react';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { useDownloads } from '../context/DownloadContext';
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
  Download,
  CheckCircle2,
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
    isAutoplayEnabled,
    toggleAutoplay,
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
    playbackError,
    clearPlaybackError,
    audioQuality,
    setAudioQuality,
  } = usePlayer();

  const { isFavorite, toggleFavorite } = useLibrary();
  const { startDownload, isDownloaded, isDownloading, getDownloadItem } = useDownloads();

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
      {/* Network / Stream Recovery Alert */}
      {playbackError && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-1.5 flex items-center justify-between text-[11px] text-amber-200 animate-in fade-in">
          <span>{playbackError}</span>
          <button
            onClick={clearPlaybackError}
            className="text-[10px] text-amber-300 font-semibold hover:text-white px-2 py-0.5 rounded bg-black/40 ml-2"
          >
            Dismiss
          </button>
        </div>
      )}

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
            <h4
              onClick={() => setIsExpanded(true)}
              className="text-sm font-semibold text-white truncate cursor-pointer hover:text-zinc-200 transition-colors leading-tight"
            >
              {currentTrack.title}
            </h4>
            <p className="text-xs text-zinc-400 truncate mt-0.5">
              {currentTrack.artist}
              {currentTrack.language ? ` • ${currentTrack.language}` : ''}
            </p>
          </div>

          {/* Like Button */}
          <button
            onClick={() => toggleFavorite(currentTrack)}
            className={`p-1.5 rounded-lg transition-colors flex-shrink-0 ${
              isFav ? 'text-rose-500' : 'text-zinc-500 hover:text-white hover:bg-white/5'
            }`}
            title={isFav ? 'Favorited' : 'Like'}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
          </button>

          {/* Engine B Download Button */}
          {currentTrack.downloadAvailable !== false && (
            <button
              onClick={() => startDownload(currentTrack, audioQuality)}
              disabled={isDownloading(currentTrack.id)}
              className={`p-1.5 rounded-lg transition-colors flex-shrink-0 ${
                isDownloaded(currentTrack.id)
                  ? 'text-emerald-400 bg-emerald-500/10'
                  : isDownloading(currentTrack.id)
                  ? 'text-amber-400 animate-pulse'
                  : 'text-zinc-500 hover:text-white hover:bg-white/5'
              }`}
              title={
                isDownloaded(currentTrack.id)
                  ? 'Downloaded & Ready in Offline Vault'
                  : isDownloading(currentTrack.id)
                  ? `Downloading ${getDownloadItem(currentTrack.id)?.progress || 0}%`
                  : 'Download to Offline Vault'
              }
            >
              {isDownloaded(currentTrack.id) ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : isDownloading(currentTrack.id) ? (
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
              ) : (
                <Download className="w-4 h-4" />
              )}
            </button>
          )}

          {/* Quality Selector Badge (128k Data Saver / 320k HD) */}
          <button
            onClick={() => setAudioQuality(audioQuality === '128k' ? '320k' : '128k')}
            className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-bold transition-all border ${
              audioQuality === '320k'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm'
                : 'bg-white/10 text-zinc-300 hover:text-white border-white/15'
            }`}
            title={`Audio Quality: ${audioQuality === '320k' ? '320 kbps HD Audio' : '128 kbps Data Saver'}. Click to toggle.`}
          >
            {audioQuality === '320k' ? '320K' : '128K'}
          </button>
        </div>

        {/* Center: Playback Controls & Clean Time Indicator */}
        <div className="flex flex-col items-center">
          <div className="flex items-center space-x-2 sm:space-x-4">
            {/* Smart Shuffle Toggle (Off -> Standard -> Smart -> Off) */}
            <button
              onClick={toggleShuffle}
              className={`relative p-2 rounded-xl transition-all flex items-center justify-center ${
                shuffleMode === 'smart'
                  ? 'text-white bg-white/20 border border-white/35 shadow-sm'
                  : shuffleMode === 'standard'
                  ? 'text-white bg-white/10 border border-white/20 shadow-sm'
                  : 'text-zinc-500 hover:text-white hover:bg-white/5'
              }`}
              title={
                shuffleMode === 'smart'
                  ? 'Smart Shuffle: ON (Prioritizes listener history & current mood) • Click to Turn Off'
                  : shuffleMode === 'standard'
                  ? 'Standard Shuffle: ON • Click for Smart Shuffle'
                  : 'Shuffle: OFF • Click to Turn On'
              }
            >
              <Shuffle className="w-4 h-4" />
              {shuffleMode === 'smart' && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-violet-400 ring-2 ring-black animate-pulse" />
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
              className={`relative p-2 rounded-xl transition-all flex items-center justify-center ${
                repeatMode !== 'off'
                  ? 'text-white bg-white/20 border border-white/25 shadow-sm'
                  : 'text-zinc-500 hover:text-white hover:bg-white/5'
              }`}
              title={
                repeatMode === 'off'
                  ? 'Repeat: OFF'
                  : repeatMode === 'all'
                  ? 'Repeat: ALL QUEUE'
                  : 'Repeat: SINGLE TRACK'
              }
            >
              {repeatMode === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
              {repeatMode !== 'off' && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-white ring-2 ring-black" />
              )}
            </button>

            {/* AI Autoplay Engine Toggle */}
            <button
              onClick={toggleAutoplay}
              className={`hidden sm:flex relative p-2 rounded-xl transition-all items-center space-x-1 ${
                isAutoplayEnabled
                  ? 'text-white bg-violet-600/30 border border-violet-400/40 shadow-sm'
                  : 'text-zinc-500 hover:text-white hover:bg-white/5'
              }`}
              title={
                isAutoplayEnabled
                  ? 'AI Autoplay: ON (Continuous non-stop YouTube & Taste discovery) • Click to Turn Off'
                  : 'AI Autoplay: OFF • Click to Turn On'
              }
            >
              <Sparkles className={`w-3.5 h-3.5 ${isAutoplayEnabled ? 'text-violet-300 animate-pulse' : 'text-zinc-500'}`} />
              <span className="text-[10px] font-pixel font-bold">AUTO</span>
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
                <span>AI analyzing next track...</span>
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
