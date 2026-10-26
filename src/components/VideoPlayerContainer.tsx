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
  Volume2,
} from 'lucide-react';

export const VideoPlayerContainer: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    playNext,
    volume,
    isMuted,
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

              // User Requirement: video quality at default lowest for lightning speed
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
              // Auto-advance immediately if playback is restricted on embedded player (150/101),
              // not found (100), or has an invalid ID (2)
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

  const isClosed = videoContainerState === 'closed';
  const youtubeWatchUrl = currentTrack ? `https://www.youtube.com/watch?v=${currentTrack.providerId}` : '#';

  // Container styling based on mode:
  // When 'closed': completely hidden off-screen, audio continues playing uninterrupted!
  // When 'minimized': sleek small floating box
  // When 'theater': immersive large player
  // When 'fullscreen': whole screen viewport
  const containerClasses = isClosed
    ? 'pointer-events-none opacity-0 invisible fixed -left-[9999px] -top-[9999px] w-1 h-1 overflow-hidden'
    : videoContainerState === 'fullscreen'
    ? 'fixed inset-0 z-50 bg-black flex flex-col'
    : videoContainerState === 'theater'
    ? 'fixed bottom-24 right-4 sm:right-8 z-40 w-[95vw] sm:w-[680px] lg:w-[780px] h-[52vh] sm:h-[460px] rounded-3xl shadow-2xl border border-violet-500/30 bg-[#0c0d16]/95 backdrop-blur-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200'
    : 'fixed bottom-24 right-4 sm:right-6 z-40 w-72 sm:w-88 h-44 sm:h-54 rounded-2xl shadow-2xl border border-white/10 bg-[#0c0d16]/95 backdrop-blur-xl flex flex-col overflow-hidden animate-in fade-in duration-150';

  return (
    <div className={containerClasses}>
      {/* Top Bar with Title & Mode Controls */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#080910] border-b border-white/10 text-xs text-zinc-300 flex-shrink-0">
        <div className="flex items-center space-x-2 truncate pr-2">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
          <span className="font-semibold text-white truncate text-xs sm:text-sm">
            {currentTrack?.title || 'YouTube Video Container'}
          </span>
          <span className="hidden sm:inline-block text-[9px] px-1.5 py-0.5 rounded bg-red-950/80 text-red-400 border border-red-500/30 font-mono">
            Lowest Quality (Fast)
          </span>
        </div>

        {/* View Switchers */}
        <div className="flex items-center space-x-1.5">
          {videoContainerState === 'theater' && (
            <button
              onClick={() => setVideoContainerState('minimized')}
              className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              title="Minimize to floating window"
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
          )}

          {videoContainerState === 'minimized' && (
            <button
              onClick={() => setVideoContainerState('theater')}
              className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              title="Expand to Theater View"
            >
              <Tv className="w-3.5 h-3.5" />
            </button>
          )}

          {videoContainerState !== 'fullscreen' ? (
            <button
              onClick={() => setVideoContainerState('fullscreen')}
              className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              title="Fullscreen"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={() => setVideoContainerState('theater')}
              className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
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
              className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              title="Open video on YouTube"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          <button
            onClick={() => setVideoContainerState('closed')}
            className="p-1.5 text-zinc-400 hover:text-rose-400 rounded-lg hover:bg-white/10 transition-colors"
            title="Hide video (keep audio playing in background)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Quick Input Bar inside Theater / Fullscreen Mode */}
      {(videoContainerState === 'theater' || videoContainerState === 'fullscreen') && (
        <form
          onSubmit={handleQuickPlay}
          className="flex items-center px-3 py-1.5 bg-[#0e101c] border-b border-white/5 space-x-2"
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
            className="flex items-center space-x-1.5 px-3 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-xs font-semibold shadow transition-all"
          >
            {localResolving || isResolvingVideo ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Finding...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3 h-3" />
                <span>Play with Viora AI</span>
              </>
            )}
          </button>
        </form>
      )}

      {/* Video Viewport */}
      <div className="relative flex-1 bg-black overflow-hidden">
        {/* Stable unmanaged DOM mount point in isolated absolute layer */}
        <div className="absolute inset-0 w-full h-full">
          <div ref={iframeHolderRef} className="w-full h-full" />
        </div>

        {/* Resolving indicator overlay - always in DOM, toggled via CSS to prevent insertBefore collision */}
        <div
          className={`absolute inset-0 z-20 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-3 transition-opacity duration-200 ${
            localResolving || isResolvingVideo ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center text-violet-400 animate-pulse">
            <Sparkles className="w-6 h-6 animate-spin" style={{ animationDuration: '3s' }} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Viora Music Intelligence</h3>
            <p className="text-xs text-zinc-400 mt-1">
              Searching YouTube and extracting the official video link...
            </p>
          </div>
        </div>

        {/* Error Fallback Overlay - always in DOM, toggled via CSS to prevent insertBefore collision */}
        <div
          className={`absolute inset-0 z-10 flex flex-col items-center justify-center p-6 text-center bg-zinc-950/95 text-zinc-300 text-xs space-y-3 transition-opacity duration-200 ${
            hasPlaybackError ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <AlertCircle className="w-8 h-8 text-amber-400" />
          <div>
            <p className="font-bold text-white text-sm">Playback Restricted on Embedded Player</p>
            <p className="text-zinc-400 text-xs mt-1 max-w-sm">
              Embedded playback is restricted by content owner. Viora is automatically advancing to your next track...
            </p>
          </div>
          <a
            href={youtubeWatchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs shadow-lg transition-colors"
          >
            <span>Watch on YouTube</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Footer Info for Theater / Fullscreen Mode */}
      {(videoContainerState === 'theater' || videoContainerState === 'fullscreen') && currentTrack && (
        <div className="px-4 py-2.5 bg-[#080910] border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
          <div className="truncate pr-4">
            <p className="font-medium text-white truncate">{currentTrack.title}</p>
            <p className="text-[11px] text-zinc-400 truncate">
              {currentTrack.artist} {currentTrack.album ? `• ${currentTrack.album}` : ''}
            </p>
          </div>
          <div className="flex items-center space-x-2 flex-shrink-0">
            <span className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-zinc-300 font-mono">
              {currentTrack.language}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-violet-950/60 text-violet-300 font-mono border border-violet-500/20">
              Low-Bandwidth Video
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
