export interface Track {
  id: string;
  title: string;
  artist: string;
  album?: string;
  year?: string;
  language: string;
  genre: string;
  moods: string[];
  coverUrl: string;
  duration: number; // in seconds
  provider: 'youtube' | 'licensed_audio';
  providerId: string; // YouTube video ID or stream key
  audioUrl?: string; // Direct streamable URL for licensed background audio
  versionType?: 'original' | 'cover' | 'remix' | 'acoustic' | 'live' | 'instrumental';
  lyrics?: string;
  attribution?: string;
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
