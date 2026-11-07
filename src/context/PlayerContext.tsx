import { apiFetch } from "../utils/apiClient";
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Track, ListenerTasteProfile, RadioMode, RadioRecommendation, PlaybackFeedback } from '../types';
import { useLibrary } from './LibraryContext';
import { updateMediaSession, showTrackNotification, requestNotificationPermission } from '../utils/mediaNotifications';
import { matchCatalogInstantly, extractDirectYouTubeVideoId, directClientYouTubeSearch } from '../utils/directApiFallback';
import { saveDevicePlaybackSession, loadDevicePlaybackSession } from '../utils/deviceManager';
import { VERIFIED_CATALOG } from '../../server/musicCatalog';
import { getOfflineTrack, updateLastPlayedOfflineTrack } from '../utils/offlineStorage';

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
    __viora_yt_player?: any;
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
  shuffleMode: 'off' | 'standard' | 'smart';
  repeatMode: 'off' | 'all' | 'one';
  queue: Track[];
  queueIndex: number;
  playbackMode: 'youtube' | 'licensed_audio' | 'engine_b';
  audioQuality: '128k' | '320k';
  setAudioQuality: (quality: '128k' | '320k') => void;
  isBuffering: boolean;
  isExpanded: boolean;
  showYouTubeEmbed: boolean;
  isBackgroundAudioActive: boolean;
  sleepTimer: SleepTimerConfig;
  playTrack: (track: Track, newQueue?: Track[]) => void;
  togglePlayPause: () => void;
  seekTo: (seconds: number) => void;
  setVolumeLevel: (level: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  setShuffleMode: (mode: 'off' | 'standard' | 'smart') => void;
  cycleRepeatMode: () => void;
  playNext: () => void;
  playPrevious: () => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  setIsExpanded: (expanded: boolean) => void;
  setShowYouTubeEmbed: (show: boolean) => void;
  videoContainerState: 'closed' | 'minimized' | 'theater' | 'fullscreen';
  setVideoContainerState: (state: 'closed' | 'minimized' | 'theater' | 'fullscreen') => void;
  isResolvingVideo: boolean;
  resolveAndPlay: (queryOrUrl: string, language?: string) => Promise<Track | null>;
  globalSearch: (query: string, language?: string) => Promise<Track[]>;
  startSleepTimer: (minutes: number, fadeVolume?: boolean) => void;
  cancelSleepTimer: () => void;
  pauseSleepTimer: () => void;
  resumeSleepTimer: () => void;
  isAutoplayLoading: boolean;
  isAutoplayEnabled: boolean;
  toggleAutoplay: () => void;
  analyzeAndPlayUserTaste: (moodPreference?: string) => Promise<void>;
  isAnalyzingTaste: boolean;
  smartShufflePlaylist: (tracks: Track[], startTrack?: Track) => void;
  activeMoodPattern: string;
  playbackError: string | null;
  clearPlaybackError: () => void;
  radioMode: RadioMode;
  setRadioMode: (mode: RadioMode) => void;
  radioBuffer: RadioRecommendation[];
  isDiscoveringRadio: boolean;
  currentRadioReason: string | null;
  tasteProfile: ListenerTasteProfile | null;
  familiarityRatio: number;
  setFamiliarityRatio: (ratio: number) => void;
  sendRadioFeedback: (track: Track, feedback: PlaybackFeedback) => Promise<void>;
  regenerateRadio: (overrideMode?: RadioMode) => Promise<void>;
  resetTasteProfile: () => void;
  isRadioActive: boolean;
  setIsRadioActive: (active: boolean) => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { recordPlayEvent, playEvents, favorites, mostPlayedTracks, playlists } = useLibrary();

  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRadioActive, setIsRadioActiveState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('viora_radio_active');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });
  const setIsRadioActive = (active: boolean) => {
    setIsRadioActiveState(active);
    try {
      localStorage.setItem('viora_radio_active', String(active));
    } catch {}
  };
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [radioMode, setRadioModeState] = useState<RadioMode>('personal');
  const [radioBuffer, setRadioBuffer] = useState<RadioRecommendation[]>([]);
  const [isDiscoveringRadio, setIsDiscoveringRadio] = useState(false);
  const [currentRadioReason, setCurrentRadioReason] = useState<string | null>(null);
  const [tasteProfile, setTasteProfile] = useState<ListenerTasteProfile | null>(null);
  const [familiarityRatio, setFamiliarityRatio] = useState<number>(0.65);
  const [shuffleMode, setShuffleModeState] = useState<'off' | 'standard' | 'smart'>(() => {
    try {
      const saved = localStorage.getItem('viora_shuffle_mode');
      if (saved === 'standard' || saved === 'smart' || saved === 'off') return saved;
      return localStorage.getItem('viora_shuffle') === 'true' ? 'smart' : 'off';
    } catch {
      return 'off';
    }
  });

  const shuffle = shuffleMode !== 'off';
  const [isBackgroundAudioActive] = useState(true);
  const wakeLockRef = useRef<any>(null);
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>(() => {
    try {
      const saved = localStorage.getItem('viora_repeat');
      if (saved === 'all' || saved === 'one') return saved;
      return 'off';
    } catch {
      return 'off';
    }
  });
  const [queue, setQueue] = useState<Track[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showYouTubeEmbed, setShowYouTubeEmbed] = useState(true);

  // Video container default is strictly 'minimized' as requested (highly minimized, fully controlled by Viora+Music)
  const [videoContainerState, setVideoContainerState] = useState<'closed' | 'minimized' | 'theater' | 'fullscreen'>('minimized');
  const [isResolvingVideo, setIsResolvingVideo] = useState(false);
  const [isAutoplayLoading, setIsAutoplayLoading] = useState(false);
  const [isAutoplayEnabled, setIsAutoplayEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('viora_autoplay_enabled');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const toggleAutoplay = () => {
    setIsAutoplayEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('viora_autoplay_enabled', String(next));
      } catch {}
      return next;
    });
  };
  const [isAnalyzingTaste, setIsAnalyzingTaste] = useState(false);
  const [activeMoodPattern, setActiveMoodPattern] = useState<string>('Acoustic Melody & Chill');

  // Sleep Timer strictly OFF by default
  const [sleepTimer, setSleepTimer] = useState<SleepTimerConfig>({
    active: false,
    paused: false,
    totalSeconds: 0,
    remainingSeconds: 0,
    durationMinutes: 0,
    fadeVolume: true,
  });

  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const currentTrackRef = useRef<Track | null>(null);
  const currentTimeRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(false);
  const retryCountRef = useRef<number>(0);
  const reconnectTimerRef = useRef<any>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const lastDeviceSyncRef = useRef<number>(0);
  const playDurationTrackedRef = useRef<number>(0);
  const lastPlayEventLoggedRef = useRef<string | null>(null);
  const isFetchingAutoplayRef = useRef<boolean>(false);
  const actionsRef = useRef({
    togglePlayPause: () => {},
    playNext: () => {},
    playPrevious: () => {},
  });

  useEffect(() => {
    currentTrackRef.current = currentTrack;
  }, [currentTrack]);

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const clearPlaybackError = () => {
    setPlaybackError(null);
  };

  const playbackMode: 'youtube' | 'licensed_audio' | 'engine_b' =
    currentTrack?.provider === 'engine_b'
      ? 'engine_b'
      : currentTrack?.provider === 'licensed_audio'
      ? 'licensed_audio'
      : 'youtube';

  const [audioQuality, setAudioQualityState] = useState<'128k' | '320k'>(() => {
    try {
      const saved = localStorage.getItem('viora_audio_quality');
      if (saved === '320k' || saved === '128k') return saved as '128k' | '320k';
      return '128k'; // Default Data Saver per Decision 2
    } catch {
      return '128k';
    }
  });

  const setAudioQuality = (newQuality: '128k' | '320k') => {
    setAudioQualityState(newQuality);
    try {
      localStorage.setItem('viora_audio_quality', newQuality);
    } catch {}

    if (
      currentTrack &&
      (currentTrack.provider === 'engine_b' || currentTrack.provider === 'licensed_audio') &&
      audioElementRef.current
    ) {
      const currentPos = audioElementRef.current.currentTime;
      const wasPlaying = !audioElementRef.current.paused;
      const targetSrc =
        newQuality === '320k' && currentTrack.quality320Url
          ? currentTrack.quality320Url
          : currentTrack.quality128Url || currentTrack.audioUrl;

      if (targetSrc && audioElementRef.current.src !== targetSrc) {
        audioElementRef.current.src = targetSrc;
        audioElementRef.current.currentTime = currentPos;
        if (wasPlaying) {
          audioElementRef.current.play().catch(() => {});
        }
      }
    }
  };

  // Restore remembered song and position on this specific device from Firebase / local storage
  useEffect(() => {
    let isMounted = true;
    loadDevicePlaybackSession()
      .then((session) => {
        if (!isMounted || !session) return;
        setCurrentTrack((prev) => {
          if (prev) return prev;
          const matched = VERIFIED_CATALOG.find((t) => t.id === session.lastPlayedTrackId);
          if (matched) {
            setQueue([matched]);
            setQueueIndex(0);
            if (session.playbackPosition > 0) setCurrentTime(session.playbackPosition);
            return matched;
          } else if (session.lastPlayedProviderId) {
            const restored: Track = {
              id: session.lastPlayedTrackId,
              title: session.lastPlayedTitle,
              artist: session.lastPlayedArtist,
              coverUrl: session.lastPlayedCoverUrl,
              language: session.lastPlayedLanguage,
              genre: 'Music',
              moods: ['Device History'],
              duration: 240,
              provider: 'youtube',
              providerId: session.lastPlayedProviderId,
            };
            setQueue([restored]);
            setQueueIndex(0);
            if (session.playbackPosition > 0) setCurrentTime(session.playbackPosition);
            return restored;
          }
          return null;
        });
      })
      .catch((err) => console.warn('Could not restore device session:', err));

    return () => {
      isMounted = false;
    };
  }, []);

  // Sync current playing song and position to Firebase Firestore on device name
  useEffect(() => {
    if (!currentTrack) return;
    const now = Date.now();
    if (now - lastDeviceSyncRef.current > 4000 || !isPlaying) {
      lastDeviceSyncRef.current = now;
      saveDevicePlaybackSession(currentTrack, currentTime).catch(() => {});
    }
  }, [currentTrack, currentTime, isPlaying]);

  // Network Online / Offline auto-recovery for uninterrupted background playback
  useEffect(() => {
    const handleOnline = () => {
      setPlaybackError(null);
      if (
        isPlayingRef.current &&
        currentTrackRef.current?.provider === 'licensed_audio' &&
        audioElementRef.current?.paused
      ) {
        audioElementRef.current.play().catch(() => {});
      }
    };
    const handleOffline = () => {
      setPlaybackError('Network connection lost. Playback will resume when reconnected.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Standard user activation hook (no hacks or artificial audio)
  const unlockAudioContext = () => {
    // Standards-compliant user activation
  };

  // Maintain audio playback without unwanted pausing on visibilitychange or tab switch
  useEffect(() => {
    const handleVisibilityChange = () => {
      // Never pause audio when page is hidden or screen is locked
      if (!document.hidden && isPlayingRef.current) {
        if (currentTrackRef.current?.provider === 'licensed_audio') {
          if (audioElementRef.current?.paused) {
            audioElementRef.current.play().catch(() => {});
          }
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Android Screen Wake Lock API: prevents device sleep and keeps audio focus
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;

    if (isPlaying) {
      (navigator as any).wakeLock
        ?.request('screen')
        .then((lock: any) => {
          wakeLockRef.current = lock;
        })
        .catch(() => {});
    } else {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    }

    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [isPlaying]);

  // Handle media action events from Service Worker (Notification shade controls on Android web)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.serviceWorker) return;

    const handleServiceWorkerMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'VIORA_MEDIA_ACTION') {
        if (event.data.action === 'playpause') {
          actionsRef.current.togglePlayPause();
        } else if (event.data.action === 'next') {
          actionsRef.current.playNext();
        } else if (event.data.action === 'prev') {
          actionsRef.current.playPrevious();
        }
      }
    };

    navigator.serviceWorker.addEventListener('message', handleServiceWorkerMessage);
    return () => {
      navigator.serviceWorker?.removeEventListener('message', handleServiceWorkerMessage);
    };
  }, []);

  // Update browser tab title dynamically
  useEffect(() => {
    if (currentTrack && isPlaying) {
      document.title = `▶ ${currentTrack.title} • ${currentTrack.artist} | Viora+Music`;
    } else if (currentTrack) {
      document.title = `⏸ ${currentTrack.title} • ${currentTrack.artist} | Viora+Music`;
    } else {
      document.title = 'Viora+Music | Smart AI Music Streamer';
    }
  }, [currentTrack, isPlaying]);

  // Initialize HTML5 Audio Element for licensed audio mode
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
      setPlaybackError(null);
      retryCountRef.current = 0;
    };

    const handleWaiting = () => {
      setIsBuffering(true);
    };

    const handleEnded = () => {
      handleTrackEnded();
    };

    const handleError = () => {
      const err = audio.error;
      console.warn('HTML5 audio stream error:', err);
      setIsBuffering(false);

      const track = currentTrackRef.current;
      if (retryCountRef.current < 2 && track && track.provider === 'licensed_audio' && track.audioUrl) {
        retryCountRef.current += 1;
        setPlaybackError('Stream buffering interrupted. Reconnecting...');
        if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = setTimeout(() => {
          if (audioElementRef.current && track?.audioUrl) {
            audioElementRef.current.src = track.audioUrl;
            if (currentTimeRef.current > 0) audioElementRef.current.currentTime = currentTimeRef.current;
            audioElementRef.current
              .play()
              .then(() => {
                setPlaybackError(null);
                setIsPlaying(true);
              })
              .catch(() => {});
          }
        }, 1200 * retryCountRef.current);
      } else {
        setIsPlaying(false);
        setPlaybackError('Unable to load audio stream. Please check network connection.');
      }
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

  // Sync with MediaSession and Notifications
  useEffect(() => {
    if (currentTrack) {
      updateMediaSession(currentTrack, isPlaying, currentTime, duration, {
        onPlay: () => playPlayback(),
        onPause: () => pausePlayback(),
        onPrevious: () => playPrevious(),
        onNext: () => playNext(),
        onSeekTo: (seconds) => seekTo(seconds),
      });

      // Show notification on track change with interactive playback controls
      showTrackNotification(currentTrack, isPlaying, () => togglePlayPause(), () => playNext());
    }
  }, [currentTrack?.id, isPlaying]);

  // Update MediaSession position state continuously
  useEffect(() => {
    if (currentTrack && duration > 0) {
      updateMediaSession(currentTrack, isPlaying, currentTime, duration, {
        onPlay: () => playPlayback(),
        onPause: () => pausePlayback(),
        onPrevious: () => playPrevious(),
        onNext: () => playNext(),
        onSeekTo: (seconds) => seekTo(seconds),
      });
    }
  }, [currentTime, duration, isPlaying]);

  // Sleep Timer countdown interval
  useEffect(() => {
    if (!sleepTimer.active || sleepTimer.paused) return;

    const interval = setInterval(() => {
      setSleepTimer((prev) => {
        if (!prev.active || prev.paused) return prev;

        const nextSec = prev.remainingSeconds - 1;

        if (prev.fadeVolume && nextSec <= 60 && nextSec > 0 && audioElementRef.current) {
          const fadeFraction = Math.max(0.05, nextSec / 60);
          audioElementRef.current.volume = volume * fadeFraction;
        }

        if (nextSec <= 0) {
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
      const player = window.__viora_yt_player;
      if (player && typeof player.getCurrentTime === 'function') {
        try {
          const cur = player.getCurrentTime();
          const dur = player.getDuration();
          if (typeof cur === 'number' && !isNaN(cur)) setCurrentTime(cur);
          if (typeof dur === 'number' && dur > 0 && !isNaN(dur)) setDuration(dur);
          playDurationTrackedRef.current += 1;
        } catch {
          // player not ready
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [playbackMode, isPlaying]);

  // Record play event after 10s of real listening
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
    const player = window.__viora_yt_player;
    if (player && typeof player.pauseVideo === 'function') {
      try {
        player.pauseVideo();
      } catch {
        // ignore
      }
    }
    setIsPlaying(false);
  };

  const playPlayback = () => {
    requestNotificationPermission();

    if ((playbackMode === 'licensed_audio' || playbackMode === 'engine_b') && audioElementRef.current) {
      // Ensure YouTube player is stopped/paused when playing licensed or Engine B audio
      const player = window.__viora_yt_player;
      if (player && typeof player.pauseVideo === 'function') {
        try { player.pauseVideo(); } catch {}
      }
      audioElementRef.current.play().catch((err) => {
        console.warn('Audio play prevented:', err);
        setPlaybackError('Press Play to start audio stream.');
      });
    } else {
      // Ensure HTML5 audio is paused when playing YouTube
      if (audioElementRef.current && !audioElementRef.current.paused) {
        audioElementRef.current.pause();
      }
      const player = window.__viora_yt_player;
      if (player && typeof player.playVideo === 'function') {
        try {
          player.playVideo();
        } catch {
          // ignore
        }
      }
    }
    setIsPlaying(true);
  };

  const playTrack = (track: Track, newQueue?: Track[]) => {
    playDurationTrackedRef.current = 0;
    setCurrentTime(0);

    // Auto-Route to background audio when available
    let targetTrack = track;
    if (track.provider !== 'licensed_audio' && track.provider !== 'engine_b') {
      const match = VERIFIED_CATALOG.find(
        (c) =>
          (c.provider === 'licensed_audio' || c.provider === 'engine_b') &&
          c.audioUrl &&
          (c.id === track.id || c.title.toLowerCase() === track.title.toLowerCase())
      );
      if (match) {
        targetTrack = match;
      }
    }

    setCurrentTrack(targetTrack);
    setIsExpanded(false); // Docked Mini-Player default posture

    const isAudioEngine = targetTrack.provider === 'licensed_audio' || targetTrack.provider === 'engine_b';

    // Dual-Engine Container State:
    // Engine B / Licensed background audio: close video container
    // Engine A (YouTube): visible video player in minimized/theater mode
    if (isAudioEngine) {
      setVideoContainerState('closed');
    } else {
      setVideoContainerState((prevState) => (prevState === 'closed' ? 'minimized' : prevState));
    }

    if (newQueue && newQueue.length > 0) {
      setQueue(newQueue);
      const idx = newQueue.findIndex((t) => t.id === targetTrack.id);
      setQueueIndex(idx >= 0 ? idx : 0);
    } else {
      // Auto queue creation & addition
      const existingIds = new Set([targetTrack.id]);
      const lang = targetTrack.language?.toLowerCase() || '';
      const genre = targetTrack.genre?.toLowerCase() || '';
      const moods = targetTrack.moods?.map((m) => m.toLowerCase()) || [];

      const candidates = VERIFIED_CATALOG.filter((t) => !existingIds.has(t.id));
      const scored = candidates.map((cand) => {
        let score = 0;
        if (cand.language?.toLowerCase() === lang) score += 6;
        if (cand.genre?.toLowerCase() === genre) score += 4;
        if (cand.artist?.toLowerCase() === targetTrack.artist?.toLowerCase()) score += 5;
        if (cand.moods?.some((m) => moods.includes(m.toLowerCase()))) score += 3;
        if (favorites.some((f) => f.trackKey === cand.id.replace(/[^a-zA-Z0-9_-]/g, '_') || f.title.toLowerCase() === cand.title.toLowerCase())) score += 4;
        if (mostPlayedTracks.some((m) => m.trackKey === cand.id || m.title.toLowerCase() === cand.title.toLowerCase())) score += 3;
        return { track: cand, score };
      });
      scored.sort((a, b) => b.score - a.score);
      const autoTracks = scored.slice(0, 5).map((s) => s.track);
      setQueue([targetTrack, ...autoTracks]);
      setQueueIndex(0);
    }

    // Optimistic instant playback state
    setIsPlaying(true);
    setIsBuffering(false);
    setPlaybackError(null);
    retryCountRef.current = 0;

    if (isAudioEngine) {
      if (window.__viora_yt_player && typeof window.__viora_yt_player.pauseVideo === 'function') {
        try { window.__viora_yt_player.pauseVideo(); } catch {}
      }
      if (audioElementRef.current) {
        // 1. Check Offline Storage Vault first (0ms instantaneous playback)
        getOfflineTrack(targetTrack.id)
          .then((offline) => {
            if (offline && offline.blob && audioElementRef.current) {
              const blobUrl = URL.createObjectURL(offline.blob);
              audioElementRef.current.src = blobUrl;
              audioElementRef.current.volume = isMuted ? 0 : volume;
              audioElementRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
              updateLastPlayedOfflineTrack(targetTrack.id);
              return;
            }

            // 2. High-speed progressive stream URL (Data Saver 128k or HD 320k)
            const streamUrl =
              audioQuality === '320k' && targetTrack.quality320Url
                ? targetTrack.quality320Url
                : targetTrack.audioUrl ||
                  targetTrack.quality128Url ||
                  `/api/engine-b/stream?sourceId=${encodeURIComponent(targetTrack.providerId || targetTrack.id)}&q=${audioQuality}`;

            if (audioElementRef.current) {
              audioElementRef.current.src = streamUrl;
              audioElementRef.current.volume = isMuted ? 0 : volume;
              audioElementRef.current
                .play()
                .then(() => setIsPlaying(true))
                .catch((err) => {
                  console.warn('Playback autoplay policy prevented direct play:', err);
                  setIsPlaying(false);
                  setPlaybackError('Playback was paused by browser autoplay policy. Press Play.');
                });
            }
          })
          .catch(() => {
            const streamUrl =
              targetTrack.audioUrl ||
              `/api/engine-b/stream?sourceId=${encodeURIComponent(targetTrack.providerId || targetTrack.id)}&q=${audioQuality}`;
            if (audioElementRef.current) {
              audioElementRef.current.src = streamUrl;
              audioElementRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
            }
          });
      }
    } else {
      if (audioElementRef.current && !audioElementRef.current.paused) {
        audioElementRef.current.pause();
      }
      const player = window.__viora_yt_player;
      if (player && typeof player.loadVideoById === 'function') {
        try {
          // Immediately load and play with low-resolution fast buffering
          player.loadVideoById({
            videoId: targetTrack.providerId,
            suggestedQuality: 'small',
          });
          if (typeof player.playVideo === 'function') {
            player.playVideo();
          }
        } catch {
          try {
            player.loadVideoById(targetTrack.providerId);
          } catch (err) {
            console.warn('YT loadVideoById error:', err);
            setPlaybackError('Unable to load video.');
          }
        }
      }
    }
  };

  const togglePlayPause = () => {
    unlockAudioContext();
    if (!currentTrack) return;
    if (isPlaying) {
      pausePlayback();
    } else {
      playPlayback();
    }
  };

  const seekTo = (seconds: number) => {
    const clamped = Math.max(0, Math.min(duration || 9999, seconds));
    setCurrentTime(clamped);

    if (playbackMode === 'licensed_audio' && audioElementRef.current) {
      audioElementRef.current.currentTime = clamped;
    } else {
      const player = window.__viora_yt_player;
      if (player && typeof player.seekTo === 'function') {
        try {
          player.seekTo(clamped, true);
        } catch {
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
    const player = window.__viora_yt_player;
    if (player && typeof player.setVolume === 'function') {
      try {
        player.setVolume(Math.round(clamped * 100));
        player.unMute();
      } catch {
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
    const player = window.__viora_yt_player;
    if (player) {
      try {
        if (nextMuted) {
          player.mute();
        } else {
          player.unMute();
        }
      } catch {
        // ignore
      }
    }
  };

  const setShuffleMode = (mode: 'off' | 'standard' | 'smart') => {
    setShuffleModeState(mode);
    try {
      localStorage.setItem('viora_shuffle_mode', mode);
      localStorage.setItem('viora_shuffle', String(mode !== 'off'));
    } catch {
      // ignore
    }
  };

  const toggleShuffle = () => {
    setShuffleModeState((prev) => {
      const next: 'off' | 'standard' | 'smart' =
        prev === 'off' ? 'standard' : prev === 'standard' ? 'smart' : 'off';
      try {
        localStorage.setItem('viora_shuffle_mode', next);
        localStorage.setItem('viora_shuffle', String(next !== 'off'));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const cycleRepeatMode = () => {
    setRepeatMode((prev) => {
      const next: 'off' | 'all' | 'one' = prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off';
      try {
        localStorage.setItem('viora_repeat', next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Autoplay next song with Gemini taste analysis
  const autoFetchAndPlayNextRecommendation = async () => {
    if (isFetchingAutoplayRef.current) return;
    isFetchingAutoplayRef.current = true;
    setIsAutoplayLoading(true);

    try {
      const savedLangs = localStorage.getItem('viora_user_languages');
      let userLanguages = ['Tamil', 'English', 'Hindi', 'Telugu'];
      if (savedLangs) {
        try {
          const parsed = JSON.parse(savedLangs);
          if (Array.isArray(parsed) && parsed.length > 0) userLanguages = parsed;
        } catch {
          // ignore
        }
      }

      const recentHistory = playEvents.slice(0, 6).map((e) => ({
        title: e.title,
        artist: e.artist,
      }));

      const topFavorites = favorites.slice(0, 8).map((f) => ({
        title: f.title,
        artist: f.artist,
        language: f.language,
        genre: f.genre,
      }));

      const topReplayed = mostPlayedTracks.slice(0, 5).map((m) => ({
        title: m.title,
        artist: m.artist,
        playCount: m.count,
      }));

      const res = await apiFetch('/api/music/next-recommendation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentTrack: currentTrack
            ? {
                title: currentTrack.title,
                artist: currentTrack.artist,
                genre: currentTrack.genre,
                language: currentTrack.language,
              }
            : undefined,
          recentHistory,
          topFavorites,
          topReplayed,
          userLanguages,
          favoriteGenres: currentTrack?.genre || 'Diverse Melodies & Hits',
          mood: currentTrack?.moods?.[0] || 'Melodic',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.track) {
          setQueue((prev) => [...prev, data.track]);
          setQueueIndex(queue.length);
          playTrack(data.track);
          return;
        }
      }
    } catch (err) {
      console.warn('Autoplay recommendation failed:', err);
    } finally {
      isFetchingAutoplayRef.current = false;
      setIsAutoplayLoading(false);
    }
  };

  // Proactive Next Track Prediction:
  // Decides and prepares what will play next 25 seconds before the current track finishes
  const prefetchNextRecommendation = async () => {
    if (isFetchingAutoplayRef.current) return;
    if (queueIndex < queue.length - 1) return; // Next track already exists in queue!
    isFetchingAutoplayRef.current = true;

    try {
      const savedLangs = localStorage.getItem('viora_user_languages');
      let userLanguages = ['Tamil', 'English', 'Hindi', 'Telugu'];
      if (savedLangs) {
        try {
          const parsed = JSON.parse(savedLangs);
          if (Array.isArray(parsed) && parsed.length > 0) userLanguages = parsed;
        } catch {
          // ignore
        }
      }

      const recentHistory = playEvents.slice(0, 6).map((e) => ({
        title: e.title,
        artist: e.artist,
      }));

      const topFavorites = favorites.slice(0, 8).map((f) => ({
        title: f.title,
        artist: f.artist,
        language: f.language,
        genre: f.genre,
      }));

      const topReplayed = mostPlayedTracks.slice(0, 5).map((m) => ({
        title: m.title,
        artist: m.artist,
        playCount: m.count,
      }));

      const res = await apiFetch('/api/music/next-recommendation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentTrack: currentTrack
            ? {
                title: currentTrack.title,
                artist: currentTrack.artist,
                genre: currentTrack.genre,
                language: currentTrack.language,
              }
            : undefined,
          recentHistory,
          topFavorites,
          topReplayed,
          userLanguages,
          favoriteGenres: currentTrack?.genre || 'Diverse Melodies & Hits',
          mood: currentTrack?.moods?.[0] || 'Melodic',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.track) {
          setQueue((prev) => {
            if (prev.some((t) => t.id === data.track.id)) return prev;
            return [...prev, data.track];
          });
        }
      }
    } catch (err) {
      console.warn('Proactive next track prefetch failed:', err);
    } finally {
      isFetchingAutoplayRef.current = false;
    }
  };

  // Ultra-Fast Next Song Prediction (Song Taste):
  // Immediately predicts and queues the best matching tracks from catalog based on taste, language & artist
  const predictNextTrackFromTaste = () => {
    if (!currentTrack || queueIndex < queue.length - 2) return;

    const currentQIds = new Set(queue.map((q) => q.id));
    const lang = currentTrack.language?.toLowerCase() || '';
    const genre = currentTrack.genre?.toLowerCase() || '';
    const moods = currentTrack.moods?.map((m) => m.toLowerCase()) || [];

    const candidates = VERIFIED_CATALOG.filter((t) => !currentQIds.has(t.id));
    if (candidates.length === 0) return;

    const scored = candidates.map((cand) => {
      let score = 0;
      if (cand.language?.toLowerCase() === lang) score += 6;
      if (cand.genre?.toLowerCase() === genre) score += 4;
      if (cand.artist?.toLowerCase() === currentTrack.artist?.toLowerCase()) score += 5;
      if (cand.moods?.some((m) => moods.includes(m.toLowerCase()))) score += 3;
      if (favorites.some((f) => f.trackKey === cand.id.replace(/[^a-zA-Z0-9_-]/g, '_') || f.title.toLowerCase() === cand.title.toLowerCase())) score += 4;
      if (mostPlayedTracks.some((m) => m.trackKey === cand.id || m.title.toLowerCase() === cand.title.toLowerCase())) score += 3;
      return { track: cand, score };
    });

    scored.sort((a, b) => b.score - a.score);
    const topNew = scored.slice(0, 3).map((s) => s.track);

    if (topNew.length > 0) {
      setQueue((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        const filtered = topNew.filter((t) => !existingIds.has(t.id));
        return filtered.length > 0 ? [...prev, ...filtered] : prev;
      });
    }
  };

  // Immediate Proactive Taste Prediction Trigger:
  // Starts right when track begins playing (0ms lag when song finishes)
  useEffect(() => {
    if (!currentTrack || !isPlaying) return;
    if (queueIndex >= queue.length - 2) {
      predictNextTrackFromTaste();
      // Background AI deep refinement
      prefetchNextRecommendation();
    }
  }, [currentTrack?.id, isPlaying, queueIndex, queue.length]);

  const handleTrackEnded = () => {
    if (currentTrack) {
      recordPlayEvent(currentTrack, playDurationTrackedRef.current, true);
    }

    // Repeat Single (One): immediately loop current track from 0
    if (repeatMode === 'one' && currentTrack) {
      seekTo(0);
      playPlayback();
      return;
    }

    // Repeat All or Normal Next
    if (queue.length > 0) {
      if (queueIndex + 1 < queue.length || repeatMode === 'all' || shuffle) {
        playNext();
        return;
      }
    }

    // End of queue with repeat off -> Autoplay related recommendations if autoplay is enabled
    if (isAutoplayEnabled) {
      autoFetchAndPlayNextRecommendation();
    } else {
      setIsPlaying(false);
    }
  };

  // Smart Shuffle: Uses listener history (favorites, most played, play events) and current mood patterns
  // to dynamically prioritize songs that match the active listening vibe with temperature-weighted randomness
  const pickNextTrackIndexWithSmartShuffle = (
    currentQueue: Track[],
    currentIndex: number,
    current: Track | null
  ): number => {
    if (currentQueue.length <= 1) return 0;

    const candidateIndices = currentQueue
      .map((_, i) => i)
      .filter((i) => i !== currentIndex);

    if (candidateIndices.length === 1) return candidateIndices[0];

    // 1. Extract active mood pattern from current song & recent session
    const currentMoods = current?.moods?.map((m) => m.toLowerCase()) || [];
    const currentGenre = current?.genre?.toLowerCase() || '';
    const currentArtist = current?.artist?.toLowerCase() || '';
    const currentLang = current?.language?.toLowerCase() || '';

    // Cluster moods from the last 3 play events
    const recentPlayMoods = playEvents.slice(0, 3).flatMap((e) => {
      const match = VERIFIED_CATALOG.find((t) => t.title.toLowerCase() === e.title.toLowerCase());
      return match?.moods?.map((m) => m.toLowerCase()) || [];
    });
    const combinedMoodPattern = new Set([...currentMoods, ...recentPlayMoods]);

    // Recency penalty to prevent immediate repetition within the last 8 played tracks
    const recentPlayKeys = new Set(
      playEvents.slice(0, 8).map((e) => e.title.toLowerCase())
    );

    // Time-of-day vibe pattern
    const hour = new Date().getHours();
    const timeBasedMoods =
      hour >= 5 && hour < 12
        ? ['acoustic', 'calm', 'melody', 'morning', 'focus']
        : hour >= 12 && hour < 18
        ? ['upbeat', 'workout', 'motivation', 'dance', 'happy', 'party']
        : ['night drive', 'romantic', 'emotional', 'calm', 'lo-fi', 'chill'];

    // 2. Score candidate tracks
    const scoredCandidates = candidateIndices.map((idx) => {
      const cand = currentQueue[idx];
      let score = 10; // baseline

      const cMoods = cand.moods?.map((m) => m.toLowerCase()) || [];
      const cGenre = cand.genre?.toLowerCase() || '';
      const cArtist = cand.artist?.toLowerCase() || '';
      const cLang = cand.language?.toLowerCase() || '';
      const cTitle = cand.title.toLowerCase();

      // A. Mood pattern alignment
      const matchingMoodCount = cMoods.filter((m) => combinedMoodPattern.has(m)).length;
      score += matchingMoodCount * 8;

      // Time-of-day alignment
      const timeMatches = cMoods.filter((m) => timeBasedMoods.includes(m)).length;
      score += timeMatches * 4;

      // B. Genre alignment
      if (cGenre && currentGenre && cGenre === currentGenre) {
        score += 6;
      }

      // C. Language continuity
      if (cLang && currentLang && cLang === currentLang) {
        score += 5;
      }

      // D. Artist affinity / connection
      if (cArtist && currentArtist && cArtist === currentArtist) {
        score += 7;
      }

      // E. Listener history: Favorites
      const isFav = favorites.some((f) => f.title.toLowerCase() === cTitle);
      if (isFav) score += 6;

      // F. Listener history: Most Played Replay habits
      const mostPlayed = mostPlayedTracks.find((m) => m.title.toLowerCase() === cTitle);
      if (mostPlayed) {
        score += Math.min(10, (mostPlayed.count || 1) * 2);
      }

      // G. Fatigue prevention (penalize recently played songs)
      if (recentPlayKeys.has(cTitle)) {
        score -= 20;
      }

      // Ensure positive score
      score = Math.max(1, score);

      return { index: idx, score };
    });

    // 3. Temperature-scaled selection
    const temperature = 0.5;
    const maxScore = Math.max(...scoredCandidates.map((c) => c.score));
    const expWeights = scoredCandidates.map((c) =>
      Math.exp((c.score - maxScore) / (maxScore * temperature || 1))
    );
    const totalWeight = expWeights.reduce((acc, w) => acc + w, 0);

    let randomVal = Math.random() * totalWeight;
    for (let i = 0; i < scoredCandidates.length; i++) {
      randomVal -= expWeights[i];
      if (randomVal <= 0) {
        return scoredCandidates[i].index;
      }
    }

    return scoredCandidates[0].index;
  };

  // Helper to compute human-readable active mood pattern
  const computeActiveMoodPattern = (sourceMoods?: string[]): string => {
    const hour = new Date().getHours();
    const timeVibe =
      hour >= 5 && hour < 12
        ? 'Morning Acoustic'
        : hour >= 12 && hour < 17
        ? 'Afternoon Flow'
        : hour >= 17 && hour < 22
        ? 'Evening Melodic'
        : 'Late Night Chill';

    if (sourceMoods && sourceMoods.length > 0) {
      return `${sourceMoods.slice(0, 2).join(' & ')} • ${timeVibe}`;
    }
    return timeVibe;
  };

  // Smart Shuffle a given list of tracks (e.g. from a playlist, album, or queue)
  const smartShufflePlaylist = (tracks: Track[], startTrack?: Track) => {
    if (!tracks || tracks.length === 0) return;
    unlockAudioContext();

    if (tracks.length === 1) {
      playTrack(tracks[0], tracks);
      return;
    }

    // 1. Determine anchor track for mood pattern
    const anchor = startTrack || currentTrack || tracks[0];
    const anchorMoods = anchor.moods?.map((m) => m.toLowerCase()) || [];
    const anchorGenre = anchor.genre?.toLowerCase() || '';
    const anchorLang = anchor.language?.toLowerCase() || '';
    const anchorArtist = anchor.artist?.toLowerCase() || '';

    // Collect recent listening moods from playEvents (last 6)
    const recentHistoryMoods = playEvents.slice(0, 6).flatMap((e) => {
      const match = VERIFIED_CATALOG.find((t) => t.title.toLowerCase() === e.title.toLowerCase());
      return match?.moods?.map((m) => m.toLowerCase()) || [];
    });
    const combinedMoodPattern = new Set([...anchorMoods, ...recentHistoryMoods]);

    // Recency fatigue penalty set (last 8 played tracks)
    const recentPlayedTitles = new Set(playEvents.slice(0, 8).map((e) => e.title.toLowerCase()));

    // Time of day alignment moods
    const hour = new Date().getHours();
    const timeBasedMoods =
      hour >= 5 && hour < 12
        ? ['acoustic', 'calm', 'melody', 'morning', 'focus']
        : hour >= 12 && hour < 18
        ? ['upbeat', 'workout', 'motivation', 'dance', 'happy', 'party']
        : ['night drive', 'romantic', 'emotional', 'calm', 'lo-fi', 'chill'];

    // Update active mood pattern label for pixel HUD
    const patternLabel = computeActiveMoodPattern(anchor.moods);
    setActiveMoodPattern(patternLabel);

    // 2. Score every track in the playlist
    const scored = tracks.map((track) => {
      // If this is the chosen startTrack, give it absolute priority
      if (startTrack && track.id === startTrack.id) {
        return { track, score: 99999 };
      }

      let score = 10;
      const tMoods = track.moods?.map((m) => m.toLowerCase()) || [];
      const tGenre = track.genre?.toLowerCase() || '';
      const tLang = track.language?.toLowerCase() || '';
      const tArtist = track.artist?.toLowerCase() || '';
      const tTitle = track.title.toLowerCase();

      // Mood pattern match (+9 per match)
      const matchingMoodCount = tMoods.filter((m) => combinedMoodPattern.has(m)).length;
      score += matchingMoodCount * 9;

      // Time of day match (+5)
      const timeMatches = tMoods.filter((m) => timeBasedMoods.includes(m)).length;
      score += timeMatches * 5;

      // Genre continuity (+6)
      if (tGenre && anchorGenre && tGenre === anchorGenre) score += 6;

      // Language continuity (+5)
      if (tLang && anchorLang && tLang === anchorLang) score += 5;

      // Artist synergy (+8)
      if (tArtist && anchorArtist && tArtist === anchorArtist) score += 8;

      // Listener history: Favorites (+7)
      const isFav = favorites.some((f) => f.title.toLowerCase() === tTitle);
      if (isFav) score += 7;

      // Listener history: Most Played replay frequency (+2.5 * count, max +12)
      const mostPlayed = mostPlayedTracks.find((m) => m.title.toLowerCase() === tTitle);
      if (mostPlayed) {
        score += Math.min(12, (mostPlayed.count || 1) * 2.5);
      }

      // Fatigue penalty (prevent repeating recently played songs)
      if (recentPlayedTitles.has(tTitle)) {
        score -= 25;
      }

      // Temperature jitter for organic variety on each shuffle
      score += Math.random() * 6;

      return { track, score: Math.max(1, score) };
    });

    // 3. Sort by score descending to form the Smart Shuffled queue
    scored.sort((a, b) => b.score - a.score);
    const smartOrderedTracks = scored.map((s) => s.track);

    // 4. Set shuffleMode to 'smart' and play first track
    setShuffleMode('smart');
    playTrack(smartOrderedTracks[0], smartOrderedTracks);
  };

  const regenerateRadio = async (overrideMode?: RadioMode) => {
    if (isDiscoveringRadio) return;
    setIsDiscoveringRadio(true);
    try {
      const recentIds = playEvents.slice(0, 20).map((e) => e.id);
      const recentLangs = currentTrack?.language ? [currentTrack.language] : ['Tamil'];

      const res = await apiFetch('/api/radio/next', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: overrideMode || radioMode,
          currentTrack,
          recentTrackIds: recentIds,
          recentLanguages: recentLangs,
          tasteProfile,
          familiarityRatio,
          count: 6,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.recommendations)) {
          setRadioBuffer(data.recommendations);
        }
        if (data.tasteProfile) {
          setTasteProfile(data.tasteProfile);
        }
      }
    } catch (err) {
      console.warn('[Viora AI Radio] Buffer refresh warning:', err);
    } finally {
      setIsDiscoveringRadio(false);
    }
  };

  const sendRadioFeedback = async (track: Track, feedback: PlaybackFeedback) => {
    try {
      await apiFetch('/api/radio/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackId: track.id, feedback }),
      });

      if (feedback === 'dislike') {
        setRadioBuffer((prev) => prev.filter((r) => r.track.id !== track.id));
        setTasteProfile((prev) =>
          prev
            ? {
                ...prev,
                disliked_track_ids: [...(prev.disliked_track_ids || []), track.id],
              }
            : prev
        );
        if (currentTrack?.id === track.id) {
          playNext();
        }
      } else if (feedback === 'like') {
        regenerateRadio();
      }
    } catch {}
  };

  const resetTasteProfile = () => {
    setTasteProfile(null);
    setRadioBuffer([]);
    setCurrentRadioReason(null);
    regenerateRadio();
  };

  const globalSearch = async (query: string, language = 'Tamil'): Promise<Track[]> => {
    const clean = query.trim();
    if (!clean) return [];
    try {
      const res = await apiFetch(
        `/api/youtube/search?q=${encodeURIComponent(clean)}&language=${encodeURIComponent(language)}&maxResults=10`
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.items)) {
          return data.items.map((v: any) => ({
            id: `yt-${v.videoId}`,
            title: v.title,
            artist: v.channelTitle || 'YouTube',
            coverUrl: v.thumbnailUrl || 'https://images.unsplash.com/photo-1614613535768-52799979ce3c?w=400&q=80',
            duration: 240,
            provider: 'youtube' as const,
            providerId: v.videoId,
            language,
            genre: 'Pop',
            moods: ['Energetic'],
          }));
        }
      }
    } catch {}
    return [];
  };

  // SmartAutoplayController: proactively maintain a 5+ track AI Radio buffer
  useEffect(() => {
    if (isRadioActive && currentTrack && radioBuffer.length < 5 && !isDiscoveringRadio) {
      regenerateRadio();
    }
  }, [currentTrack?.id, isRadioActive, radioBuffer.length]);

  // BackgroundPlaybackManager: proactively manage MediaSession state & resume audio on visibilitychange
  useEffect(() => {
    const handleFocusResume = () => {
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = isPlayingRef.current ? 'playing' : 'paused';
      }
      if (isPlayingRef.current && audioElementRef.current && audioElementRef.current.paused && audioElementRef.current.src) {
        audioElementRef.current.play().catch(() => {});
      }
    };
    window.addEventListener('focus', handleFocusResume);
    document.addEventListener('visibilitychange', handleFocusResume);
    return () => {
      window.removeEventListener('focus', handleFocusResume);
      document.removeEventListener('visibilitychange', handleFocusResume);
    };
  }, []);

  // Wake Lock controller: keep device/browser audio session active while playing
  useEffect(() => {
    let wakeLock: any = null;
    const requestWakeLock = async () => {
      try {
        if (isPlaying && 'wakeLock' in navigator && (navigator as any).wakeLock) {
          wakeLock = await (navigator as any).wakeLock.request('screen');
        }
      } catch {}
    };

    if (isPlaying) {
      requestWakeLock();
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && isPlaying) {
        requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (wakeLock && typeof wakeLock.release === 'function') {
        wakeLock.release().catch(() => {});
      }
    };
  }, [isPlaying]);

  const playNext = () => {
    if (queue.length === 0) {
      if (radioBuffer.length > 0) {
        const [nextRec, ...restBuffer] = radioBuffer;
        setRadioBuffer(restBuffer);
        setCurrentRadioReason(nextRec.reason);
        const nextQueue = [nextRec.track];
        setQueue(nextQueue);
        setQueueIndex(0);
        playTrack(nextRec.track, nextQueue);
        if (restBuffer.length < 5) {
          regenerateRadio();
        }
        return;
      }
      autoFetchAndPlayNextRecommendation();
      return;
    }

    let nextIdx: number;

    if (shuffleMode === 'smart') {
      nextIdx = pickNextTrackIndexWithSmartShuffle(queue, queueIndex, currentTrack);
    } else if (shuffleMode === 'standard') {
      // Pick random track from queue (different from current if queue > 1)
      if (queue.length > 1) {
        const otherIndices = queue.map((_, i) => i).filter((i) => i !== queueIndex);
        nextIdx = otherIndices[Math.floor(Math.random() * otherIndices.length)];
      } else {
        nextIdx = 0;
      }
    } else {
      nextIdx = queueIndex + 1;
    }

    if (nextIdx >= queue.length) {
      if (repeatMode === 'all') {
        nextIdx = 0;
      } else {
        // AI Taste Radio Smart Autoplay: play from buffered AI recommendations
        if (radioBuffer.length > 0) {
          const [nextRec, ...restBuffer] = radioBuffer;
          setRadioBuffer(restBuffer);
          setCurrentRadioReason(nextRec.reason);
          playTrack(nextRec.track);
          if (restBuffer.length < 4) {
            regenerateRadio();
          }
          return;
        }
        autoFetchAndPlayNextRecommendation();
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

    let prevIdx: number;
    if (shuffleMode === 'smart') {
      prevIdx = pickNextTrackIndexWithSmartShuffle(queue, queueIndex, currentTrack);
    } else if (shuffleMode === 'standard') {
      if (queue.length > 1) {
        const otherIndices = queue.map((_, i) => i).filter((i) => i !== queueIndex);
        prevIdx = otherIndices[Math.floor(Math.random() * otherIndices.length)];
      } else {
        prevIdx = 0;
      }
    } else {
      prevIdx = queueIndex - 1;
      if (prevIdx < 0) {
        if (repeatMode === 'all') {
          prevIdx = queue.length - 1;
        } else {
          prevIdx = 0;
        }
      }
    }

    setQueueIndex(prevIdx);
    const prevTrack = queue[prevIdx];
    if (prevTrack) {
      playTrack(prevTrack);
    }
  };

  actionsRef.current = {
    togglePlayPause,
    playNext,
    playPrevious,
  };

  const addToQueue = (track: Track) => {
    setQueue((prev) => {
      if (prev.length === 0) return [track];
      const insertAt = Math.min(prev.length, Math.max(0, queueIndex + 1));
      return [...prev.slice(0, insertAt), track, ...prev.slice(insertAt)];
    });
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

      // 1. Instant 0ms Match from local verified catalog (Zero network delay)
      const instantMatch = matchCatalogInstantly(queryOrUrl, storedRecentLang);
      if (instantMatch) {
        playTrack(instantMatch);
        return instantMatch;
      }

      // 2. Instant extraction of direct YouTube URL or 11-char Video ID (Zero network delay)
      const directId = extractDirectYouTubeVideoId(queryOrUrl);
      if (directId) {
        const directTrack: Track = {
          id: `yt-${directId}`,
          title: queryOrUrl.length < 50 ? queryOrUrl : 'YouTube Track',
          artist: 'Official Audio',
          duration: 240,
          language: storedRecentLang,
          genre: 'Soundtrack',
          moods: ['Melodic'],
          provider: 'youtube',
          providerId: directId,
          coverUrl: `https://img.youtube.com/vi/${directId}/hqdefault.jpg`,
        };
        playTrack(directTrack);
        return directTrack;
      }

      // 3. Fast Server-side resolve with 2-second timeout
      let resolvedTrack: Track | null = null;
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2200);

        const res = await apiFetch('/api/music/resolve-and-play', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            query: queryOrUrl,
            language: storedRecentLang,
            recentLanguage: storedRecentLang,
          }),
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          if (data.track) {
            resolvedTrack = data.track;
          }
        }
      } catch (serverErr) {
        console.warn('Server resolve timed out or unavailable, using direct in-app API fallback:', serverErr);
      }

      if (resolvedTrack) {
        if (resolvedTrack.language && resolvedTrack.language !== 'Global' && resolvedTrack.language !== 'Music') {
          localStorage.setItem('viora_recent_language', resolvedTrack.language);
        }
        playTrack(resolvedTrack);
        return resolvedTrack;
      }

      // 4. Direct Client-Side YouTube API search (No server required, lag-free)
      const clientTrack = await directClientYouTubeSearch(queryOrUrl, storedRecentLang);
      if (clientTrack) {
        playTrack(clientTrack);
        return clientTrack;
      }

      return null;
    } catch (err) {
      console.error('resolveAndPlay error:', err);
      throw err;
    } finally {
      setIsResolvingVideo(false);
    }
  };

  // Deep multi-dimensional taste analyzer & radio engine
  const analyzeAndPlayUserTaste = async (moodPreference?: string): Promise<void> => {
    setIsAnalyzingTaste(true);
    unlockAudioContext();
    requestNotificationPermission();

    try {
      const storedLang = localStorage.getItem('viora_recent_language') || 'Tamil';
      const userLangs = ['Tamil', 'English', 'Hindi', 'Telugu'];

      // 1. Synthesize multi-dimensional acoustic profile from local state
      const favSummaries = favorites.map((f) => ({
        title: f.title,
        artist: f.artist,
        language: f.language,
        genre: f.genre,
      }));

      const mostPlayedSummaries = mostPlayedTracks.map((m) => {
        const cat = VERIFIED_CATALOG.find((t) => t.id === m.trackKey || t.title.toLowerCase() === m.title.toLowerCase());
        return {
          title: m.title,
          artist: m.artist,
          language: cat?.language || storedLang,
          genre: cat?.genre || 'Melody',
          playCount: m.count,
        };
      });

      // Calculate genre and artist affinities
      const langCounts: Record<string, number> = {};
      const genreCounts: Record<string, number> = {};
      const artistCounts: Record<string, number> = {};

      favorites.forEach((item) => {
        if (item.language) langCounts[item.language] = (langCounts[item.language] || 0) + 3;
        if (item.genre) genreCounts[item.genre] = (genreCounts[item.genre] || 0) + 2;
        if (item.artist) artistCounts[item.artist] = (artistCounts[item.artist] || 0) + 3;
      });

      mostPlayedTracks.forEach((item) => {
        const cat = VERIFIED_CATALOG.find((t) => t.id === item.trackKey || t.title.toLowerCase() === item.title.toLowerCase());
        const lang = cat?.language;
        const genre = cat?.genre;
        if (lang) langCounts[lang] = (langCounts[lang] || 0) + item.count;
        if (genre) genreCounts[genre] = (genreCounts[genre] || 0) + item.count;
        if (item.artist) artistCounts[item.artist] = (artistCounts[item.artist] || 0) + item.count * 2;
      });

      const topGenres = Object.entries(genreCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([g]) => g)
        .slice(0, 3);

      // 2. Query Gemini Discovery API first with 3.5s timeout
      let tasteTracks: Track[] = [];
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);

        const res = await apiFetch('/api/music/weekly-discovery', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            favorites: favSummaries,
            mostPlayed: mostPlayedSummaries,
            userLanguages: userLangs,
            preferredGenres: topGenres,
            mood: moodPreference,
          }),
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.tracks) && data.tracks.length > 0) {
            tasteTracks = data.tracks;
          }
        }
      } catch (err) {
        console.warn('Taste analysis server fetch timed out or offline, applying client-side scoring:', err);
      }

      // 3. Robust client-side affinity scoring over catalog for instantaneous fallback
      if (tasteTracks.length === 0) {
        const candidates = [...VERIFIED_CATALOG];
        const scored = candidates.map((cand) => {
          let score = 0;
          const cLang = cand.language?.toLowerCase() || '';
          const cGenre = cand.genre?.toLowerCase() || '';
          const cMoods = cand.moods?.map((m) => m.toLowerCase()) || [];

          if (cLang === storedLang.toLowerCase()) score += 8;
          else if (langCounts[cand.language]) score += Math.min(10, langCounts[cand.language] * 2);

          if (topGenres.some((g) => g.toLowerCase() === cGenre)) score += 6;
          if (artistCounts[cand.artist]) score += Math.min(12, artistCounts[cand.artist] * 2);

          if (moodPreference && cMoods.includes(moodPreference.toLowerCase())) score += 7;

          // Mix favorites with fresh discovery
          const isFav = favorites.some((f) => f.title.toLowerCase() === cand.title.toLowerCase());
          if (isFav) score += 4;

          const isPlayed = mostPlayedTracks.some((m) => m.title.toLowerCase() === cand.title.toLowerCase());
          if (isPlayed) score += 3;

          // Add slight diversity jitter so each session feels freshly tuned
          score += Math.random() * 2.5;

          return { track: cand, score };
        });

        scored.sort((a, b) => b.score - a.score);
        tasteTracks = scored.slice(0, 10).map((s) => s.track);
      }

      // 4. Immediately trigger playback with the curated taste queue
      if (tasteTracks.length > 0) {
        playTrack(tasteTracks[0], tasteTracks);
      }
    } catch (err) {
      console.error('analyzeAndPlayUserTaste error:', err);
      if (VERIFIED_CATALOG.length > 0) {
        playTrack(VERIFIED_CATALOG[0]);
      }
    } finally {
      setIsAnalyzingTaste(false);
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
        shuffleMode,
        repeatMode,
        queue,
        queueIndex,
        playbackMode,
        isBuffering,
        isExpanded,
        showYouTubeEmbed,
        isBackgroundAudioActive,
        videoContainerState,
        setVideoContainerState,
        isResolvingVideo,
        resolveAndPlay,
        globalSearch,
        sleepTimer,
        playTrack,
        togglePlayPause,
        seekTo,
        setVolumeLevel,
        toggleMute,
        toggleShuffle,
        setShuffleMode,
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
        isAutoplayLoading,
        isAutoplayEnabled,
        toggleAutoplay,
        analyzeAndPlayUserTaste,
        isAnalyzingTaste,
        smartShufflePlaylist,
        activeMoodPattern,
        playbackError,
        clearPlaybackError,
        audioQuality,
        setAudioQuality,
        radioMode,
        setRadioMode: (mode: RadioMode) => {
          setRadioModeState(mode);
          regenerateRadio(mode);
        },
        radioBuffer,
        isDiscoveringRadio,
        currentRadioReason,
        tasteProfile,
        familiarityRatio,
        setFamiliarityRatio,
        sendRadioFeedback,
        regenerateRadio,
        resetTasteProfile,
        isRadioActive,
        setIsRadioActive,
      }}
    >
      {children}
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
