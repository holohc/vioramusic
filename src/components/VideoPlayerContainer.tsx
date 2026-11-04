import React, { useEffect, useRef, useState } from 'react';
import { usePlayer } from '../context/PlayerContext';
import {
  Maximize2,
  Minimize2,
  X,
  ExternalLink,
  Sparkles,
  Search,
  Tv,
  AlertCircle,
  Loader2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
} from 'lucide-react';

export const VideoPlayerContainer: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    playNext,
    playPrevious,
    togglePlayPause,
    seekTo,
    shuffle,
    shuffleMode,
    toggleShuffle,
    repeatMode,
    cycleRepeatMode,
    volume,
    setVolumeLevel,
    isMuted,
    toggleMute,
    videoContainerState,
    setVideoContainerState,
    resolveAndPlay,
    isResolvingVideo,
  } = usePlayer();

  const iframeHolderRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const [playerReady, setPlayerReady] = useState(false);
  const [hasPlaybackError, setHasPlaybackError] = useState(false);
  const [quickInput, setQuickInput] = useState('');
  const [localResolving, setLocalResolving] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const isYouTubeTrack = currentTrack?.provider === 'youtube';

  // Initialize YT player instance cleanly in an unmanaged DOM container
  useEffect(() => {
    let checkInterval: any = null;

    const setupPlayer = () => {
      if (!window.YT || !window.YT.Player) return;
      if (!iframeHolderRef.current) return;
      if (playerRef.current) return;

      try {
        iframeHolderRef.current.innerHTML = '';
        const mountDiv = document.createElement('div');
        mountDiv.style.width = '100%';
        mountDiv.style.height = '100%';
        iframeHolderRef.current.appendChild(mountDiv);

        playerRef.current = new window.YT.Player(mountDiv, {
          height: '100%',
          width: '100%',
          playerVars: {
            autoplay: 1,
            controls: 1,
            modestbranding: 1,
            rel: 0,
            origin: window.location.origin,
            playsinline: 1,
          },
          events: {
            onReady: (event: any) => {
              setPlayerReady(true);
              window.__viora_yt_player = event.target;
              event.target.setVolume(Math.round(volume * 100));
              if (isMuted) event.target.mute();

              // Video quality at lowest for lightning speed
              if (typeof event.target.setPlaybackQuality === 'function') {
                event.target.setPlaybackQuality('small');
              }

              if (currentTrack?.providerId) {
                event.target.loadVideoById(currentTrack.providerId);
              }
            },
            onStateChange: (event: any) => {
              if (event.data === window.YT.PlayerState.ENDED) {
                playNext();
              }
            },
            onError: (event: any) => {
              console.warn('YouTube IFrame Player error code:', event.data);
              setHasPlaybackError(true);
              const timer = setTimeout(() => {
                playNext();
              }, 700);
              return () => clearTimeout(timer);
            },
          },
        });

        window.__viora_yt_player = playerRef.current;
      } catch (err) {
        console.warn('Error creating YT.Player:', err);
      }
    };

    if (window.YT && window.YT.Player) {
      setupPlayer();
    } else {
      checkInterval = setInterval(() => {
        if (window.YT && window.YT.Player) {
          setupPlayer();
          clearInterval(checkInterval);
        }
      }, 300);
    }

    return () => {
      if (checkInterval) clearInterval(checkInterval);
    };
  }, []);

  // When currentTrack changes, load video at lowest quality
  useEffect(() => {
    setHasPlaybackError(false);
    if (isYouTubeTrack && playerRef.current && playerReady && currentTrack?.providerId) {
      try {
        playerRef.current.loadVideoById(currentTrack.providerId);
        if (typeof playerRef.current.setPlaybackQuality === 'function') {
          playerRef.current.setPlaybackQuality('small');
        }
      } catch (err) {
        console.warn('Error loading video by ID:', err);
      }
    }
  }, [currentTrack?.providerId, isYouTubeTrack, playerReady]);

  // isPlaying synchronization with YouTube iframe
  useEffect(() => {
    if (playerRef.current && playerReady) {
      try {
        if (isPlaying) {
          if (typeof playerRef.current.playVideo === 'function') {
            playerRef.current.playVideo();
          }
        } else {
          if (typeof playerRef.current.pauseVideo === 'function') {
            playerRef.current.pauseVideo();
          }
        }
      } catch {
        // ignore
      }
    }
  }, [isPlaying, playerReady]);

  // Volume & mute synchronization
  useEffect(() => {
    if (playerRef.current && playerReady) {
      try {
        playerRef.current.setVolume(Math.round(volume * 100));
        if (isMuted) {
          playerRef.current.mute();
        } else {
          playerRef.current.unMute();
        }
      } catch {
        // ignore
      }
    }
  }, [volume, isMuted, playerReady]);

  const handleQuickPlay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickInput.trim()) return;
    setLocalResolving(true);
    try {
      await resolveAndPlay(quickInput.trim());
      setQuickInput('');
    } catch (err) {
      console.warn('Quick play failed:', err);
    } finally {
      setLocalResolving(false);
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '0:00';
    const mins = Math.floor(secs / 60);
    const remaining = Math.floor(secs % 60);
    return `${mins}:${remaining < 10 ? '0' : ''}${remaining}`;
  };

  const isClosed = videoContainerState === 'closed';
  const youtubeWatchUrl = currentTrack ? `https://www.youtube.com/watch?v=${currentTrack.providerId}` : '#';

  // Transparent Black and White Minimalist Container Classes
  const containerClasses = isClosed
    ? 'pointer-events-none opacity-0 invisible fixed -left-[9999px] -top-[9999px] w-1 h-1 overflow-hidden'
    : videoContainerState === 'fullscreen'
    ? 'fixed inset-0 z-50 bg-black flex flex-col'
    : videoContainerState === 'theater'
    ? 'fixed bottom-24 right-4 sm:right-8 z-40 w-[95vw] sm:w-[680px] lg:w-[780px] h-[52vh] sm:h-[460px] rounded-3xl shadow-2xl border border-white/15 bg-black/95 backdrop-blur-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200'
    : 'fixed bottom-24 right-4 sm:right-6 z-40 w-72 sm:w-80 h-44 sm:h-48 rounded-2xl shadow-2xl border border-white/15 bg-black/90 backdrop-blur-2xl flex flex-col overflow-hidden animate-in fade-in duration-150 group';

  return (
    <div
      className={containerClasses}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Top Bar with Minimalist B&W Styling & Mode Controls */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-black/90 border-b border-white/10 text-xs text-zinc-300 flex-shrink-0">
        <div className="flex items-center space-x-2 truncate pr-2">
          <span className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-white animate-pulse' : 'bg-zinc-500'}`}></span>
          <span className="font-semibold text-white truncate text-xs">
            {currentTrack?.title || 'Viora Video Player'}
          </span>
          <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/10 text-zinc-300 border border-white/10 font-mono">
            Fast Low-Res
          </span>
        </div>

        {/* View Switchers */}
        <div className="flex items-center space-x-1">
          {videoContainerState === 'theater' && (
            <button
              onClick={() => setVideoContainerState('minimized')}
              className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              title="Minimize to floating dock"
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
          )}

          {videoContainerState === 'minimized' && (
            <button
              onClick={() => setVideoContainerState('theater')}
              className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              title="Expand to Theater View"
            >
              <Tv className="w-3.5 h-3.5" />
            </button>
          )}

          {videoContainerState !== 'fullscreen' ? (
            <button
              onClick={() => setVideoContainerState('fullscreen')}
              className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              title="Fullscreen"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={() => setVideoContainerState('theater')}
              className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              title="Exit Fullscreen"
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
          )}

          {currentTrack && (
            <a
              href={youtubeWatchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              title="Open video on YouTube"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          <button
            onClick={() => {
              if (isYouTubeTrack && isPlaying) {
                togglePlayPause();
              }
              setVideoContainerState('closed');
            }}
            className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
            title={isYouTubeTrack ? 'Close and pause video' : 'Close video player'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Quick Input Bar inside Theater / Fullscreen Mode */}
      {(videoContainerState === 'theater' || videoContainerState === 'fullscreen') && (
        <form
          onSubmit={handleQuickPlay}
          className="flex items-center px-3 py-1.5 bg-zinc-950 border-b border-white/10 space-x-2"
        >
          <Search className="w-3.5 h-3.5 text-zinc-500" />
          <input
            type="text"
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
            placeholder="Enter any song title or paste YouTube video link..."
            disabled={localResolving || isResolvingVideo}
            className="flex-1 bg-transparent text-xs text-white placeholder:text-zinc-500 outline-none"
          />
          <button
            type="submit"
            disabled={!quickInput.trim() || localResolving || isResolvingVideo}
            className="flex items-center space-x-1.5 px-3 py-1 rounded-lg bg-white text-black hover:bg-zinc-200 disabled:opacity-40 text-xs font-semibold shadow transition-all"
          >
            {localResolving || isResolvingVideo ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Finding...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3 h-3" />
                <span>Play with Viora</span>
              </>
            )}
          </button>
        </form>
      )}

      {/* Video Viewport with Fully Controlled VioraMusic Overlay */}
      <div className="relative flex-1 bg-black overflow-hidden group">
        {/* Isolated unmanaged DOM mount for YouTube iframe */}
        <div className="absolute inset-0 w-full h-full">
          <div ref={iframeHolderRef} className="w-full h-full" />
        </div>

        {/* Minimized Viora Hover Controls Overlay - fully controls playback */}
        {videoContainerState === 'minimized' && (
          <div
            className={`absolute inset-0 z-10 bg-black/60 backdrop-blur-[2px] transition-opacity duration-200 flex flex-col justify-between p-2.5 ${
              isHovered ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          >
            {/* Top track preview */}
            <div className="flex items-center justify-between text-[11px] text-zinc-300">
              <span className="truncate max-w-[180px] font-semibold text-white">
                {currentTrack?.artist || 'Viora Music'}
              </span>
              <button
                onClick={toggleMute}
                className="p-1 rounded-lg bg-black/60 text-zinc-300 hover:text-white"
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Center Viora controls */}
            <div className="flex items-center justify-center space-x-2.5">
              {/* Shuffle button (Off -> Standard -> Smart -> Off) */}
              <button
                onClick={toggleShuffle}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                  shuffleMode === 'smart'
                    ? 'bg-white text-black font-bold shadow ring-2 ring-white/50'
                    : shuffleMode === 'standard'
                    ? 'bg-white/80 text-black font-bold shadow'
                    : 'bg-black/70 hover:bg-white/20 text-zinc-400 hover:text-white border border-white/10'
                }`}
                title={
                  shuffleMode === 'smart'
                    ? 'Smart Shuffle: ON (Mood & Taste Prioritized)'
                    : shuffleMode === 'standard'
                    ? 'Standard Shuffle: ON'
                    : 'Shuffle: OFF'
                }
              >
                {shuffleMode === 'smart' ? <Sparkles className="w-3.5 h-3.5 fill-current" /> : <Shuffle className="w-3.5 h-3.5" />}
              </button>

              <button
                onClick={playPrevious}
                className="w-8 h-8 rounded-full bg-black/70 hover:bg-white/20 text-white flex items-center justify-center border border-white/10 active:scale-90 transition-all"
                title="Previous track (ArrowLeft)"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                onClick={togglePlayPause}
                className="w-10 h-10 rounded-full bg-white text-black hover:bg-zinc-200 flex items-center justify-center shadow-lg active:scale-95 transition-all"
                title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
              </button>

              <button
                onClick={playNext}
                className="w-8 h-8 rounded-full bg-black/70 hover:bg-white/20 text-white flex items-center justify-center border border-white/10 active:scale-90 transition-all"
                title="Next track (ArrowRight)"
              >
                <SkipForward className="w-4 h-4" />
              </button>

              {/* Repeat button */}
              <button
                onClick={cycleRepeatMode}
                className={`relative w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                  repeatMode !== 'off'
                    ? 'bg-white text-black font-bold shadow'
                    : 'bg-black/70 hover:bg-white/20 text-zinc-400 hover:text-white border border-white/10'
                }`}
                title={
                  repeatMode === 'off'
                    ? 'Repeat: OFF'
                    : repeatMode === 'all'
                    ? 'Repeat: ALL'
                    : 'Repeat: SINGLE TRACK'
                }
              >
                {repeatMode === 'one' ? <Repeat1 className="w-3.5 h-3.5" /> : <Repeat className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Bottom mini scrubber & timestamps */}
            <div className="space-y-1">
              <div
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pct = (e.clientX - rect.left) / rect.width;
                  seekTo(Math.max(0, Math.min(duration, pct * duration)));
                }}
                className="w-full h-1.5 bg-white/20 hover:h-2 rounded-full cursor-pointer relative overflow-hidden transition-all"
              >
                <div
                  className="h-full bg-white rounded-full transition-all duration-100"
                  style={{ width: `${Math.min(100, (currentTime / (duration || 1)) * 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Resolving indicator overlay */}
        <div
          className={`absolute inset-0 z-20 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-4 text-center space-y-2 transition-opacity duration-200 ${
            localResolving || isResolvingVideo ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-white animate-pulse">
            <Sparkles className="w-5 h-5 animate-spin" style={{ animationDuration: '3s' }} />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white">Viora Music Intelligence</h3>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Finding official video and syncing playback...
            </p>
          </div>
        </div>

        {/* Error Fallback Overlay */}
        <div
          className={`absolute inset-0 z-10 flex flex-col items-center justify-center p-4 text-center bg-black/95 text-zinc-300 text-xs space-y-2 transition-opacity duration-200 ${
            hasPlaybackError ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <AlertCircle className="w-6 h-6 text-zinc-400" />
          <div>
            <p className="font-bold text-white text-xs">Playback Restricted on Embedded Player</p>
            <p className="text-zinc-400 text-[11px] mt-0.5 max-w-xs">
              Advancing automatically to next track...
            </p>
          </div>
          <a
            href={youtubeWatchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-colors"
          >
            <span>Watch on YouTube</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Footer Info for Theater / Fullscreen Mode */}
      {(videoContainerState === 'theater' || videoContainerState === 'fullscreen') && currentTrack && (
        <div className="px-4 py-2.5 bg-black border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
          <div className="truncate pr-4">
            <p className="font-medium text-white truncate">{currentTrack.title}</p>
            <p className="text-[11px] text-zinc-400 truncate">
              {currentTrack.artist} {currentTrack.album ? `• ${currentTrack.album}` : ''}
            </p>
          </div>
          <div className="flex items-center space-x-2 flex-shrink-0">
            <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-zinc-200 font-mono">
              {currentTrack.language}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-zinc-200 font-mono border border-white/10">
              Low-Bandwidth Video
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
