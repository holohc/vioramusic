export interface Track {
  id: string;
  title: string;
  artist: string;
  album?: string;
  movie?: string;
  composers?: string;
  year?: string;
  language: string;
  genre: string;
  moods: string[];
  coverUrl: string;
  duration: number; // in seconds
  provider: 'youtube' | 'licensed_audio' | 'engine_b';
  source?: 'engine_a' | 'engine_b';
  providerId: string; // YouTube video ID or stream key
  audioUrl?: string; // Direct streamable URL for licensed background audio
  quality128Url?: string; // 128kbps stream URL
  quality320Url?: string; // 320kbps HD stream URL
  streamingAvailable?: boolean;
  downloadAvailable?: boolean;
  offlineAvailable?: boolean;
  rightsStatus?: 'verified' | 'restricted' | 'unknown';
  quality?: '128k' | '320k' | 'auto';
  versionType?: 'original' | 'cover' | 'remix' | 'acoustic' | 'live' | 'instrumental';
  lyrics?: string;
  attribution?: string;
}

export interface MusicSearchIntent {
  query: string;
  language?: string;
  artist?: string;
  movie?: string;
  album?: string;
  genre?: string;
  mood?: string;
  year?: number;
  instrumental?: boolean;
  transliteration?: string;
}

export interface VioraMusicResult extends Track {
  source: 'engine_a' | 'engine_b';
  streamingAvailable: boolean;
  downloadAvailable: boolean;
  offlineAvailable: boolean;
  rightsStatus: 'verified' | 'restricted' | 'unknown';
}

export type DownloadQuality = '128k' | '320k';

export interface DownloadItem {
  id: string;
  trackId: string;
  title: string;
  artist: string;
  movie?: string;
  album?: string;
  coverUrl: string;
  quality: DownloadQuality;
  status: 'pending' | 'downloading' | 'completed' | 'paused' | 'failed' | 'cancelled';
  progress: number; // 0 to 100
  downloadedBytes: number;
  totalBytes: number;
  speedBps?: number;
  error?: string;
  localBlobUrl?: string;
  downloadedAt?: string;
  isPinned?: boolean;
}

export interface OfflineStoredTrack {
  id: string; // trackId
  title: string;
  artist: string;
  movie?: string;
  album?: string;
  coverUrl: string;
  duration: number;
  quality: DownloadQuality;
  mimeType: string;
  sizeBytes: number;
  downloadedAt: string;
  lastPlayedAt: string;
  isPinned: boolean; // if true, exempt from 14-day LRU auto eviction
  blob: Blob;
}

export interface CacheStats {
  offlineTrackCount: number;
  totalStorageBytes: number;
  oldestTrackDate?: string;
  autoEvictionDays: number;
  serverCacheHits: number;
  serverCacheMisses: number;
  lastEvictionRun?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  primaryLanguage?: string;
  secondaryLanguages?: string;
  favoriteGenres?: string;
  favoriteArtists?: string;
  theme?: 'dark' | 'light';
  discoveryBalance?: string;
  backgroundPlayback?: boolean;
  autoplay?: boolean;
  audioQuality?: 'auto' | 'high' | 'normal';
  updatedAt?: any;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  isVioraCurated?: boolean;
  moodTag?: string;
  tracks: Track[];
  trackCount: number;
  createdAt?: any;
  updatedAt?: any;
}

export interface PlayEvent {
  id: string;
  trackKey: string;
  title: string;
  artist: string;
  coverUrl?: string;
  provider: string;
  providerId: string;
  playbackDuration?: number;
  completed?: boolean;
  playedAt?: any;
}

export interface FavoriteTrack {
  trackKey: string;
  title: string;
  artist: string;
  album?: string;
  coverUrl?: string;
  provider: string;
  providerId: string;
  audioUrl?: string;
  duration?: number;
  language?: string;
  genre?: string;
  createdAt?: any;
}

export interface RecentSearchItem {
  id: string;
  query: string;
  category?: string;
  timestamp?: any;
}

export type ViewType =
  | 'home'
  | 'search'
  | 'radio'
  | 'viora'
  | 'discover'
  | 'moods'
  | 'library'
  | 'playlists'
  | 'recently_played'
  | 'most_played'
  | 'favorites'
  | 'sleep_timer'
  | 'settings';

export type RadioMode =
  | 'personal'
  | 'tamil'
  | 'regional'
  | 'favorite_artists'
  | 'mood'
  | 'similar'
  | 'hidden_gems'
  | 'multilingual'
  | 'trending'
  | 'artist_journey'
  | 'new_discoveries';

export type PlaybackFeedback = 'like' | 'dislike' | 'skip' | 'complete' | 'replay';

export interface ListenerTasteProfile {
  primary_languages: string[];
  secondary_languages: string[];
  preferred_genres: string[];
  preferred_moods: string[];
  artist_affinity: { artist: string; score: number }[];
  discovery_preference: number; // 0.0 to 1.0
  familiarity_preference: number; // 0.0 to 1.0
  disliked_track_ids?: string[];
  skipped_artists?: string[];
  updatedAt?: string;
}

export interface RadioStation {
  id: string;
  name: string;
  mode: RadioMode;
  familiarityRatio: number; // 0.0 to 1.0
  preferredLanguages: string[];
  excludedArtists: string[];
  excludedGenres: string[];
  createdAt: string;
}

export interface RadioRecommendation {
  track: Track;
  reason: string;
  score: number;
  language: string;
  isDiscovery: boolean;
}

