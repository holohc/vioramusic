import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Track } from '../types';
import { useLibrary } from './LibraryContext';

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

export interface SleepTimerConfig {
  active: boolean;
  paused: boolean;
  totalSeconds: number;
  remainingSeconds: number;
  durationMinutes: number;
  fadeVolume: boolean;
}

interface PlayerContextType {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: 'off' | 'all' | 'one';
  queue: Track[];
  queueIndex: number;
  playbackMode: 'youtube' | 'licensed_audio';
  isBuffering: boolean;
  isExpanded: boolean;
  showYouTubeEmbed: boolean;
  sleepTimer: SleepTimerConfig;
  playTrack: (track: Track, newQueue?: Track[]) => void;
  togglePlayPause: () => void;
  seekTo: (seconds: number) => void;
  setVolumeLevel: (level: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  playNext: () => void;
  playPrevious: () => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  setIsExpanded: (expanded: boolean) => void;
  setShowYouTubeEmbed: (show: boolean) => void;
  videoContainerState: 'minimized' | 'theater' | 'fullscreen' | 'closed';
  setVideoContainerState: (state: 'minimized' | 'theater' | 'fullscreen' | 'closed') => void;
  isResolvingVideo: boolean;
  resolveAndPlay: (queryOrUrl: string, language?: string) => Promise<Track | null>;
  startSleepTimer: (minutes: number, fadeVolume?: boolean) => void;
  cancelSleepTimer: () => void;
  pauseSleepTimer: () => void;
  resumeSleepTimer: () => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { recordPlayEvent } = useLibrary();

  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>('off');
  const [queue, setQueue] = useState<Track[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showYouTubeEmbed, setShowYouTubeEmbed] = useState(true);
  const [videoContainerState, setVideoContainerState] = useState<'minimized' | 'theater' | 'fullscreen' | 'closed'>('minimized');
  const [isResolvingVideo, setIsResolvingVideo] = useState(false);

  // Sleep Timer state
  const [sleepTimer, setSleepTimer] = useState<SleepTimerConfig>({
    active: false,
    paused: false,
    totalSeconds: 0,
    remainingSeconds: 0,
    durationMinutes: 0,
    fadeVolume: true,
  });

  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const ytPlayerRef = useRef<any>(null);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const playDurationTrackedRef = useRef<number>(0);
  const lastPlayEventLoggedRef = useRef<string | null>(null);

  const playbackMode: 'youtube' | 'licensed_audio' =
    currentTrack?.provider === 'licensed_audio' ? 'licensed_audio' : 'youtube';

  // Initialize Audio Element for Mode B (Licensed Audio)
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audioElementRef.current = audio;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      playDurationTrackedRef.current += 0.25;
    };

    const handleDurationChange = () => {
      setDuration(audio.duration || 0);
    };

    const handlePlaying = () => {
      setIsPlaying(true);
      setIsBuffering(false);
    };

    const handleWaiting = () => {
      setIsBuffering(true);
    };

    const handleEnded = () => {
      handleTrackEnded();
    };

    const handleError = (e: any) => {
      console.warn('Mode B HTML5 audio error:', e);
      setIsBuffering(false);
      setIsPlaying(false);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, []);

  // Update MediaSession API for lock-screen controls when playing Mode B or compatible
  useEffect(() => {
    if ('mediaSession' in navigator && currentTrack) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album || 'Viora+Music Experience',
        artwork: [
          { src: currentTrack.coverUrl, sizes: '96x96', type: 'image/jpeg' },
          { src: currentTrack.coverUrl, sizes: '256x256', type: 'image/jpeg' },
          { src: currentTrack.coverUrl, sizes: '512x512', type: 'image/jpeg' },
        ],
      });

      navigator.mediaSession.setActionHandler('play', () => {
        togglePlayPause();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        togglePlayPause();
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        playPrevious();
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        playNext();
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined) {
          seekTo(details.seekTime);
        }
      });
    }
  }, [currentTrack]);

  // Sleep Timer Interval Hook
  useEffect(() => {
    if (!sleepTimer.active || sleepTimer.paused) return;

    const interval = setInterval(() => {
      setSleepTimer((prev) => {
        if (!prev.active || prev.paused) return prev;

        const nextSec = prev.remainingSeconds - 1;

        // Gradual volume reduction during final 60 seconds if configured
        if (prev.fadeVolume && nextSec <= 60 && nextSec > 0 && audioElementRef.current) {
          const fadeFraction = Math.max(0.05, nextSec / 60);
          audioElementRef.current.volume = volume * fadeFraction;
        }

        if (nextSec <= 0) {
          // Timer finished - stop playback cleanly
          pausePlayback();
          return {
            ...prev,
            active: false,
            remainingSeconds: 0,
          };
        }

        return {
          ...prev,
          remainingSeconds: nextSec,
        };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [sleepTimer.active, sleepTimer.paused, volume]);

  // YouTube polling interval when YouTube player is active
  useEffect(() => {
    if (playbackMode !== 'youtube' || !isPlaying) return;

    const interval = setInterval(() => {
      const player = window.__viora_yt_player || ytPlayerRef.current;
      if (player && typeof player.getCurrentTime === 'function') {
        try {
          const cur = player.getCurrentTime();
          const dur = player.getDuration();
          if (typeof cur === 'number') setCurrentTime(cur);
          if (typeof dur === 'number' && dur > 0) setDuration(dur);
          playDurationTrackedRef.current += 1;
        } catch (e) {
          // player not ready
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [playbackMode, isPlaying]);

  // Check if playEvent should be recorded (after 10s of real listening)
  useEffect(() => {
    if (currentTrack && isPlaying && playDurationTrackedRef.current >= 10) {
      const eventKey = `${currentTrack.id}_${Math.floor(Date.now() / 60000)}`;
      if (lastPlayEventLoggedRef.current !== eventKey) {
        lastPlayEventLoggedRef.current = eventKey;
        recordPlayEvent(currentTrack, playDurationTrackedRef.current, false);
      }
    }
  }, [currentTrack, isPlaying, currentTime]);

  const pausePlayback = () => {
    if (audioElementRef.current && !audioElementRef.current.paused) {
      audioElementRef.current.pause();
    }
    const player = window.__viora_yt_player || ytPlayerRef.current;
    if (player && typeof player.pauseVideo === 'function') {
      try {
        player.pauseVideo();
      } catch (e) {
        // ignore
      }
    }
    setIsPlaying(false);
  };

  const playPlayback = () => {
    if (playbackMode === 'licensed_audio' && audioElementRef.current) {
      audioElementRef.current.play().catch((err) => console.warn('Audio play prevented:', err));
    } else {
      const player = window.__viora_yt_player || ytPlayerRef.current;
      if (player && typeof player.playVideo === 'function') {
        try {
          player.playVideo();
        } catch (e) {
          // ignore
        }
      }
    }
    setIsPlaying(true);
  };

  const playTrack = (track: Track, newQueue?: Track[]) => {
    // Stop existing playback
    pausePlayback();
    playDurationTrackedRef.current = 0;
    setCurrentTime(0);

    setCurrentTrack(track);

    if (newQueue && newQueue.length > 0) {
      setQueue(newQueue);
      const idx = newQueue.findIndex((t) => t.id === track.id);
      setQueueIndex(idx >= 0 ? idx : 0);
    } else if (!queue.some((t) => t.id === track.id)) {
      setQueue((prev) => [...prev, track]);
      setQueueIndex(queue.length);
    }

    if (track.provider === 'youtube') {
      if (videoContainerState === 'closed') {
        setVideoContainerState('minimized');
      }
    }

    if (track.provider === 'licensed_audio' && track.audioUrl) {
      // Setup HTML5 audio
      if (audioElementRef.current) {
        audioElementRef.current.src = track.audioUrl;
        audioElementRef.current.volume = isMuted ? 0 : volume;
        audioElementRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch((err) => {
            console.warn('Playback autoplay policy prevented direct play:', err);
            setIsPlaying(false);
          });
      }
    } else {
      // YouTube Mode A
      setIsBuffering(true);
      // Wait for YT player to load video
      if (ytPlayerRef.current && typeof ytPlayerRef.current.loadVideoById === 'function') {
        try {
          ytPlayerRef.current.loadVideoById(track.providerId);
          setIsPlaying(true);
          setIsBuffering(false);
        } catch (err) {
          console.warn('YT loadVideoById error:', err);
        }
      }
    }
  };

  const togglePlayPause = () => {
    if (!currentTrack) return;
    if (isPlaying) {
      pausePlayback();
    } else {
      playPlayback();
    }
  };

  const seekTo = (seconds: number) => {
    setCurrentTime(seconds);
    if (playbackMode === 'licensed_audio' && audioElementRef.current) {
      audioElementRef.current.currentTime = seconds;
    } else {
      const player = window.__viora_yt_player || ytPlayerRef.current;
      if (player && typeof player.seekTo === 'function') {
        try {
          player.seekTo(seconds, true);
        } catch (e) {
          // ignore
        }
      }
    }
  };

  const setVolumeLevel = (level: number) => {
    const clamped = Math.max(0, Math.min(1, level));
    setVolume(clamped);
    setIsMuted(false);

    if (audioElementRef.current) {
      audioElementRef.current.volume = clamped;
    }
    const player = window.__viora_yt_player || ytPlayerRef.current;
    if (player && typeof player.setVolume === 'function') {
      try {
        player.setVolume(Math.round(clamped * 100));
        player.unMute();
      } catch (e) {
        // ignore
      }
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);

    if (audioElementRef.current) {
      audioElementRef.current.muted = nextMuted;
    }
    const player = window.__viora_yt_player || ytPlayerRef.current;
    if (player) {
      try {
        if (nextMuted) {
          player.mute();
        } else {
          player.unMute();
        }
      } catch (e) {
        // ignore
      }
    }
  };

  const toggleShuffle = () => {
    setShuffle((prev) => !prev);
  };

  const cycleRepeatMode = () => {
    setRepeatMode((prev) => {
      if (prev === 'off') return 'all';
      if (prev === 'all') return 'one';
      return 'off';
    });
  };

  const handleTrackEnded = () => {
    if (currentTrack) {
      recordPlayEvent(currentTrack, playDurationTrackedRef.current, true);
    }

    if (repeatMode === 'one') {
      seekTo(0);
      playPlayback();
      return;
    }

    playNext();
  };

  const playNext = () => {
    if (queue.length === 0) return;

    if (repeatMode === 'one' && currentTrack) {
      seekTo(0);
      playPlayback();
      return;
    }

    let nextIdx = queueIndex + 1;
    if (shuffle) {
      nextIdx = Math.floor(Math.random() * queue.length);
    }

    if (nextIdx >= queue.length) {
      if (repeatMode === 'all') {
        nextIdx = 0;
      } else {
        pausePlayback();
        return;
      }
    }

    setQueueIndex(nextIdx);
    const nextTrack = queue[nextIdx];
    if (nextTrack) {
      playTrack(nextTrack);
    }
  };

  const playPrevious = () => {
    if (currentTime > 3) {
      seekTo(0);
      return;
    }

    if (queue.length === 0) return;
    let prevIdx = queueIndex - 1;
    if (prevIdx < 0) {
      prevIdx = queue.length - 1;
    }
    setQueueIndex(prevIdx);
    const prevTrack = queue[prevIdx];
    if (prevTrack) {
      playTrack(prevTrack);
    }
  };

  const addToQueue = (track: Track) => {
    setQueue((prev) => [...prev, track]);
  };

  const removeFromQueue = (index: number) => {
    setQueue((prev) => prev.filter((_, idx) => idx !== index));
    if (index === queueIndex) {
      playNext();
    } else if (index < queueIndex) {
      setQueueIndex((prev) => prev - 1);
    }
  };

  const clearQueue = () => {
    if (currentTrack) {
      setQueue([currentTrack]);
      setQueueIndex(0);
    } else {
      setQueue([]);
      setQueueIndex(0);
    }
  };

  const startSleepTimer = (minutes: number, fadeVolume = true) => {
    const totalSec = minutes * 60;
    setSleepTimer({
      active: true,
      paused: false,
      totalSeconds: totalSec,
      remainingSeconds: totalSec,
      durationMinutes: minutes,
      fadeVolume,
    });
  };

  const cancelSleepTimer = () => {
    setSleepTimer((prev) => ({
      ...prev,
      active: false,
      paused: false,
      remainingSeconds: 0,
    }));
    // Restore normal volume if faded
    if (audioElementRef.current) {
      audioElementRef.current.volume = volume;
    }
  };

  const pauseSleepTimer = () => {
    setSleepTimer((prev) => ({ ...prev, paused: true }));
  };

  const resumeSleepTimer = () => {
    setSleepTimer((prev) => ({ ...prev, paused: false }));
  };

  const resolveAndPlay = async (queryOrUrl: string, language?: string): Promise<Track | null> => {
    setIsResolvingVideo(true);
    try {
      const storedRecentLang =
        language ||
        localStorage.getItem('viora_recent_language') ||
        (queue[queueIndex]?.language && queue[queueIndex]?.language !== 'Global' ? queue[queueIndex].language : '') ||
        'Tamil';

      const res = await fetch('/api/music/resolve-and-play', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: queryOrUrl,
          language: storedRecentLang,
          recentLanguage: storedRecentLang,
        }),
      });
      if (!res.ok) {
        throw new Error('Failed to resolve song with Gemini / YouTube API');
      }
      const data = await res.json();
      if (data.track) {
        if (data.track.language && data.track.language !== 'Global' && data.track.language !== 'Music') {
          localStorage.setItem('viora_recent_language', data.track.language);
        }
        playTrack(data.track);
        setVideoContainerState('theater');
        return data.track;
      }
      return null;
    } catch (err) {
      console.error('resolveAndPlay error:', err);
      throw err;
    } finally {
      setIsResolvingVideo(false);
    }
  };

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        shuffle,
        repeatMode,
        queue,
        queueIndex,
        playbackMode,
        isBuffering,
        isExpanded,
        showYouTubeEmbed,
        videoContainerState,
        setVideoContainerState,
        isResolvingVideo,
        resolveAndPlay,
        sleepTimer,
        playTrack,
        togglePlayPause,
        seekTo,
        setVolumeLevel,
        toggleMute,
        toggleShuffle,
        cycleRepeatMode,
        playNext,
        playPrevious,
        addToQueue,
        removeFromQueue,
        clearQueue,
        setIsExpanded,
        setShowYouTubeEmbed,
        startSleepTimer,
        cancelSleepTimer,
        pauseSleepTimer,
        resumeSleepTimer,
      }}
    >
      {children}
      {/* Hidden YouTube Iframe Mount (managed via YouTubePlayerEmbed component) */}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
};
