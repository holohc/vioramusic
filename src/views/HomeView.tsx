import { apiFetch } from "../utils/apiClient";
import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { ViewType, Track } from '../types';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { TrackCard } from '../components/TrackCard';
import { TrackItem } from '../components/TrackItem';
import { VERIFIED_CATALOG } from '../../server/musicCatalog';
import {
  Sparkles,
  Play,
  Radio,
  ArrowRight,
  Clock,
  Heart,
  Headphones,
  Flame,
  RotateCw,
} from 'lucide-react';

interface HomeViewProps {
  onNavigate: (view: ViewType) => void;
  onOpenVoiceSearch: () => void;
  onTriggerVioraPrompt: (prompt: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  onOpenVoiceSearch,
  onTriggerVioraPrompt,
}) => {
  const { user, userProfile } = useAuth();
  const { playTrack, analyzeAndPlayUserTaste, isAnalyzingTaste } = usePlayer();
  const {
    favorites,
    playlists,
    recentlyPlayedTracks,
    mostPlayedTracks,
    mostPlayedLanguages,
    recentSearches,
    playEvents,
    generateWeeklyDiscoveryPlaylist,
    isGeneratingWeeklyDiscovery,
  } = useLibrary();

  const weeklyDiscoveryPlaylist = useMemo(() => {
    return playlists.find((p) => p.isVioraCurated || p.name.toLowerCase().includes('weekly discovery'));
  }, [playlists]);

  const [trendingTracks, setTrendingTracks] = useState<Track[]>([]);
  const [trendingCategory, setTrendingCategory] = useState<'trending' | 'india' | 'global' | 'new_releases'>('trending');
  const [isLoadingTrending, setIsLoadingTrending] = useState(true);
  const [trendingError, setTrendingError] = useState<string | null>(null);
  const [recommendedTracks, setRecommendedTracks] = useState<Array<Track & { recommendationReason?: string }>>([]);
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false);
  const [refreshCounter, setRefreshCounter] = useState(1);
  const [pullDistance, setPullDistance] = useState(0);
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);

  const fetchTrendingTracks = useCallback(async (cat: 'trending' | 'india' | 'global' | 'new_releases') => {
    setIsLoadingTrending(true);
    setTrendingError(null);
    try {
      const res = await apiFetch(`/api/music/trending?category=${cat}&maxResults=18`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.tracks) && data.tracks.length > 0) {
          setTrendingTracks(data.tracks);
          return;
        }
      }
      setTrendingTracks([]);
    } catch {
      setTrendingTracks([]);
      setTrendingError('No trending songs available right now.');
    } finally {
      setIsLoadingTrending(false);
    }
  }, []);

  useEffect(() => {
    fetchTrendingTracks(trendingCategory);
  }, [fetchTrendingTracks, trendingCategory]);

  // Time-aware greeting
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  // Filter and prioritize catalog by user's most highly played language first
  const activePrimaryLanguage = useMemo(() => {
    if (userProfile?.primaryLanguage) return userProfile.primaryLanguage;
    if (mostPlayedLanguages.length > 0) return mostPlayedLanguages[0].language;
    return 'Tamil';
  }, [userProfile, mostPlayedLanguages]);

  // Convert FavoriteTrack[] to Track[] for display & playback
  const favoriteTracksAsTracks = useMemo<Track[]>(() => {
    return favorites.map((fav) => ({
      id: fav.trackKey || `fav-${fav.providerId}`,
      title: fav.title,
      artist: fav.artist,
      album: fav.album,
      coverUrl: fav.coverUrl || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80',
      duration: fav.duration || 240,
      language: fav.language || 'Music',
      genre: fav.genre || 'Melody',
      moods: ['Favorite'],
      provider: fav.provider === 'licensed_audio' ? 'licensed_audio' : 'youtube',
      providerId: fav.providerId,
      audioUrl: fav.audioUrl,
    }));
  }, [favorites]);

  // Convert mostPlayedTracks to Track items
  const mostPlayedTracksAsTracks = useMemo<Array<{ track: Track; count: number }>>(() => {
    return mostPlayedTracks.map((m) => ({
      track: {
        id: m.trackKey,
        title: m.title,
        artist: m.artist,
        coverUrl: m.coverUrl || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80',
        duration: 240,
        language: 'Music',
        genre: 'Melody',
        moods: ['Heavy Rotation'],
        provider: 'youtube',
        providerId: m.trackKey.replace(/^yt-/, ''),
      },
      count: m.count,
    }));
  }, [mostPlayedTracks]);

  const preferredTracks = useMemo(() => {
    const primaryMatches = VERIFIED_CATALOG.filter(
      (t) => t.language.toLowerCase() === activePrimaryLanguage.toLowerCase()
    );
    const secondaryLang = mostPlayedLanguages[1]?.language;
    const secondaryMatches = (secondaryLang && secondaryLang.toLowerCase() !== activePrimaryLanguage.toLowerCase())
      ? VERIFIED_CATALOG.filter((t) => t.language.toLowerCase() === secondaryLang.toLowerCase())
      : [];
    
    // Strict deduplication by unique ID to prevent any duplicate key errors
    const seen = new Set<string>();
    const combined: Track[] = [];
    for (const track of [...primaryMatches, ...secondaryMatches]) {
      if (!seen.has(track.id)) {
        seen.add(track.id);
        combined.push(track);
      }
    }
    return combined.length > 0 ? combined : VERIFIED_CATALOG.slice(0, 8);
  }, [activePrimaryLanguage, mostPlayedLanguages]);

  // Licensed background audio tracks (Mode B)
  const licensedTracks = useMemo(() => {
    return VERIFIED_CATALOG.filter((t) => t.provider === 'licensed_audio');
  }, []);

  // Fetch dynamic Viora AI recommendations based on user favorites, playEvents, and skips
  const fetchPersonalizedRecommendations = useCallback(async (nonce?: number) => {
    setIsLoadingRecommendations(true);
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

      // Identify skipped artists from short duration play events
      const skippedArtists = Array.from(
        new Set(
          playEvents
            .filter((e) => (e.playbackDuration || 0) < 25 && !e.completed)
            .map((e) => e.artist?.split(',')[0]?.trim())
            .filter(Boolean)
        )
      ).slice(0, 5);

      const res = await apiFetch('/api/viora/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          favoriteTracks: favorites.slice(0, 8).map((f) => ({
            title: f.title,
            artist: f.artist,
            language: f.language,
            genre: f.genre,
          })),
          recentHistory: recentlyPlayedTracks.slice(0, 8).map((t) => ({
            title: t.title,
            artist: t.artist,
          })),
          mostReplayedTracks: mostPlayedTracks.slice(0, 5).map((m) => ({
            title: m.title,
            artist: m.artist,
            playCount: m.count,
          })),
          recentSearches: recentSearches.slice(0, 5).map((s) => ({
            query: s.query,
          })),
          skippedArtists,
          userLanguages,
          currentMood: 'Melodic & Acoustic Discovery',
          refreshNonce: nonce ?? refreshCounter,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.recommendations) && data.recommendations.length > 0) {
          const seen = new Set<string>();
          const deduped: Array<Track & { recommendationReason?: string }> = [];
          for (const item of data.recommendations) {
            if (!seen.has(item.id)) {
              seen.add(item.id);
              deduped.push(item);
            }
          }
          setRecommendedTracks(deduped);
          return;
        }
      }
      setRecommendedTracks([]);
    } catch {
      setRecommendedTracks([]);
    } finally {
      setIsLoadingRecommendations(false);
    }
  }, [favorites, recentlyPlayedTracks, mostPlayedTracks, recentSearches, playEvents, refreshCounter]);

  // Pull-to-refresh & manual refresh handler
  const handleRefreshFeed = useCallback(async () => {
    setIsPullRefreshing(true);
    const nextNonce = Date.now();
    setRefreshCounter((prev) => prev + 1);
    try {
      await Promise.all([
        fetchPersonalizedRecommendations(nextNonce),
        fetchTrendingTracks(trendingCategory),
      ]);
    } finally {
      setIsPullRefreshing(false);
      setPullDistance(0);
    }
  }, [fetchPersonalizedRecommendations, fetchTrendingTracks, trendingCategory]);

  useEffect(() => {
    fetchPersonalizedRecommendations();
  }, [fetchPersonalizedRecommendations]);

  const quickPrompts = [
    'Find an emotional Tamil melody from early 2000s sung by a female singer',
    'Play the original version of Munbe Vaa, not a cover or remix',
    'Ambient soundscape for deep sleep and focus',
    'High energy workout synthwave and pump tracks',
  ];

  return (
    <div className="space-y-10 pb-20 max-w-7xl mx-auto">
      {/* Hero Welcome & Viora AI Prompt Box */}
      <section className="relative overflow-hidden rounded-3xl bg-black/80 backdrop-blur-2xl border border-white/10 p-6 sm:p-10 shadow-2xl pixel-dot-grid">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/[0.03] blur-3xl pointer-events-none"></div>

        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center space-x-2 text-zinc-300 text-xs font-semibold tracking-wider pixel-badge px-2.5 py-1 bg-white/10 text-white">
            <Sparkles className="w-3.5 h-3.5 text-violet-300" />
            <span className="font-pixel">VIORA AI • TASTE FREQUENCY</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            {greeting},{' '}
            <span className="text-white font-pixel text-2xl sm:text-4xl text-violet-200">
              {user?.displayName || userProfile?.displayName || 'Listener'}
            </span>
          </h1>

          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed font-sans">
            "Find your sound. Let Viora understand." Discover music by era, lyric fragments, composer, or mood with real-time intelligent music exploration.
          </p>

          {/* Quick Voice / Text Ask Viora Trigger & Play My Taste */}
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3">
            <button
              onClick={() => analyzeAndPlayUserTaste()}
              disabled={isAnalyzingTaste}
              className="flex items-center justify-center space-x-2.5 px-6 py-3.5 rounded-2xl bg-white text-black hover:bg-zinc-200 text-sm font-semibold shadow-lg shadow-white/10 active:scale-95 transition-all group"
            >
              {isAnalyzingTaste ? (
                <RotateCw className="w-4 h-4 animate-spin text-black" />
              ) : (
                <Radio className="w-4 h-4 text-black group-hover:scale-110 transition-transform" />
              )}
              <span>{isAnalyzingTaste ? 'Analyzing Taste...' : 'Play My Taste'}</span>
            </button>

            <button
              onClick={() => onNavigate('viora')}
              className="flex items-center justify-center space-x-2.5 px-5 py-3.5 rounded-2xl bg-white/[0.08] hover:bg-white/15 text-white border border-white/15 text-sm font-semibold active:scale-95 transition-all"
            >
              <Sparkles className="w-4 h-4 text-white" />
              <span>Ask Viora</span>
            </button>

            <button
              onClick={onOpenVoiceSearch}
              className="flex items-center justify-center space-x-2 px-4 py-3.5 rounded-2xl bg-white/[0.05] hover:bg-white/10 text-white border border-white/10 text-sm font-medium transition-all"
            >
              <Headphones className="w-4 h-4 text-white" />
              <span>Voice</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-white/10 text-[10px] text-zinc-300 font-mono">V</kbd>
            </button>
          </div>

          {/* Suggestion Chips */}
          <div className="pt-3">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold mb-2">
              Try asking Viora:
            </p>
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => onTriggerVioraPrompt(prompt)}
                  className="text-left text-xs px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/10 hover:text-white border border-white/10 text-zinc-300 transition-colors"
                >
                  "{prompt}"
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* GEMINI WEEKLY DISCOVERY SPOTLIGHT CARD */}
      <section className="relative overflow-hidden rounded-3xl bg-[#0a0a0c]/80 backdrop-blur-2xl border border-white/10 p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white text-black flex items-center justify-center flex-shrink-0 shadow-md">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  Weekly Discovery
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white font-mono border border-white/15">
                  Gemini Acoustic AI
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5 max-w-md">
                Personalized discovery playlist analyzed from your favorites & replay count.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 self-start sm:self-center">
            {weeklyDiscoveryPlaylist && weeklyDiscoveryPlaylist.tracks?.length > 0 && (
              <button
                onClick={() => playTrack(weeklyDiscoveryPlaylist.tracks[0], weeklyDiscoveryPlaylist.tracks)}
                className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-bold shadow-md transition-all active:scale-95"
              >
                <Play className="w-3.5 h-3.5 fill-current text-black" />
                <span>Play Discovery</span>
              </button>
            )}

            <button
              onClick={() => generateWeeklyDiscoveryPlaylist()}
              disabled={isGeneratingWeeklyDiscovery}
              className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-semibold transition-all active:scale-95 disabled:opacity-50"
            >
              {isGeneratingWeeklyDiscovery ? (
                <>
                  <RotateCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Curating...</span>
                </>
              ) : (
                <>
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>{weeklyDiscoveryPlaylist ? 'Refresh Mix' : 'Generate Mix'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* REAL TRENDING MUSIC SECTION (Live YouTube Music Data) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <Flame className="w-5 h-5 text-amber-400" />
              <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                Real Trending Music
              </h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 font-pixel">
                LIVE CHARTS
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Genuine real-time popular music directly from verified YouTube Music trends.
            </p>
          </div>

          <div className="flex items-center space-x-2 self-start sm:self-center">
            <button
              onClick={() => fetchTrendingTracks(trendingCategory)}
              disabled={isLoadingTrending}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-zinc-300 hover:text-white transition-all disabled:opacity-50"
              title="Refresh trending songs"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isLoadingTrending ? 'animate-spin text-white' : ''}`} />
              <span>{isLoadingTrending ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {/* Category Tabs: Trending Now, Popular in India, Global Hits, New Releases */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'trending', label: 'Trending Now' },
            { id: 'india', label: 'Popular in India' },
            { id: 'global', label: 'Global Hits' },
            { id: 'new_releases', label: 'New Releases' },
          ].map((cat) => {
            const isActive = trendingCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setTrendingCategory(cat.id as any)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-white text-black shadow-md'
                    : 'bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-zinc-200 border border-white/5'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Real Trending Songs List / Clean Empty State */}
        {isLoadingTrending ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={`loading-${i}`} className="animate-pulse flex flex-col p-3 rounded-2xl bg-[#0a0a0c]/60 border border-white/5 space-y-3">
                <div className="aspect-square w-full rounded-xl bg-white/5"></div>
                <div className="h-3 w-3/4 rounded bg-white/10"></div>
                <div className="h-2.5 w-1/2 rounded bg-white/5"></div>
              </div>
            ))}
          </div>
        ) : trendingTracks.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {trendingTracks.slice(0, 12).map((track, i) => (
              <TrackCard key={`trend-${track.id}-${i}`} track={track} playlistContext={trendingTracks} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-black/40 p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-zinc-300">
              {trendingError || 'No trending songs available right now.'}
            </p>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              Please check your network or tap retry to query live music charts.
            </p>
            <button
              onClick={() => fetchTrendingTracks(trendingCategory)}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-white text-black text-xs font-bold hover:bg-zinc-200 transition-colors active:scale-95 shadow-md"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}
      </section>

      {/* RECOMMENDED FOR YOU (Personalized Smart Music Feed) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-violet-400" />
              <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                Recommended for You
              </h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-950/80 text-violet-300 border border-violet-500/30 font-pixel">
                SMART TASTE FEED
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Personalized on every refresh using your listening behavior, completed plays, and favorite artists.
            </p>
          </div>

          <div className="flex items-center space-x-2 self-start sm:self-center">
            <button
              onClick={() => handleRefreshFeed()}
              disabled={isLoadingRecommendations}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-400/30 text-xs text-violet-200 hover:text-white transition-all active:scale-95 disabled:opacity-50"
              title="Refresh smart feed with fresh recommendations"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isLoadingRecommendations ? 'animate-spin text-violet-300' : ''}`} />
              <span>{isLoadingRecommendations ? 'Learning & Curating...' : 'Refresh Feed'}</span>
            </button>
          </div>
        </div>

        {/* Pull To Refresh subtle indicator */}
        {pullDistance > 0 && (
          <div
            className="flex items-center justify-center space-x-2 py-2 text-xs text-violet-300 transition-all"
            style={{ opacity: Math.min(pullDistance / 60, 1) }}
          >
            <RotateCw className={`w-4 h-4 ${pullDistance > 50 ? 'animate-spin' : ''}`} />
            <span>{pullDistance > 50 ? 'Release to refresh your feed' : 'Pull down to refresh'}</span>
          </div>
        )}

        {isLoadingRecommendations && recommendedTracks.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={`rec-load-${i}`} className="animate-pulse flex flex-col p-3 rounded-2xl bg-[#0a0a0c]/60 border border-white/5 space-y-3">
                <div className="aspect-square w-full rounded-xl bg-violet-500/10"></div>
                <div className="h-3 w-3/4 rounded bg-white/10"></div>
                <div className="h-2.5 w-1/2 rounded bg-white/5"></div>
              </div>
            ))}
          </div>
        ) : recommendedTracks.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {recommendedTracks.slice(0, 8).map((track, i) => (
              <div key={`rec-${track.id}-${i}`} className="flex flex-col">
                <TrackCard track={track} playlistContext={recommendedTracks} />
                {track.recommendationReason && (
                  <p className="text-[10px] text-violet-300/80 mt-1 line-clamp-1 italic px-0.5">
                    ✦ {track.recommendationReason}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-6 text-center space-y-2">
            <Sparkles className="w-8 h-8 text-zinc-600 mx-auto" />
            <p className="text-sm font-semibold text-zinc-300">Listening to songs trains your smart feed</p>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              Play any trending track or search for your favorite songs to begin training your personal AI companion.
            </p>
            <button
              onClick={() => handleRefreshFeed()}
              className="mt-2 inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs text-white transition-all active:scale-95"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Refresh Now</span>
            </button>
          </div>
        )}
      </section>

      {/* USER'S FAVORITE SONGS (Prominently displayed on Dashboard) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Heart className="w-4 h-4 text-rose-500 fill-current" />
            <h2 className="text-xl font-bold text-white tracking-tight">Your Favorite Songs</h2>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-950/60 text-rose-300 border border-rose-500/30 font-mono">
              {favorites.length} {favorites.length === 1 ? 'Track' : 'Tracks'}
            </span>
          </div>

          {favoriteTracksAsTracks.length > 0 && (
            <div className="flex items-center space-x-3">
              <button
                onClick={() => playTrack(favoriteTracksAsTracks[0], favoriteTracksAsTracks)}
                className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white text-xs font-semibold shadow-md active:scale-95 transition-all"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play All</span>
              </button>
              <button
                onClick={() => onNavigate('favorites')}
                className="flex items-center space-x-1 text-xs text-zinc-400 hover:text-white transition-colors"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {favoriteTracksAsTracks.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {favoriteTracksAsTracks.slice(0, 6).map((track, i) => (
              <TrackCard key={`fav-${track.id}-${i}`} track={track} playlistContext={favoriteTracksAsTracks} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-6 text-center space-y-2">
            <Heart className="w-8 h-8 text-zinc-600 mx-auto" />
            <p className="text-sm font-semibold text-zinc-300">No favorite songs yet</p>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              Tap the heart icon on any song while listening to pin your personal favorites to this dashboard.
            </p>
          </div>
        )}
      </section>

      {/* HEAVY ROTATION / MOST REPLAYED (Calculated from real user play events) */}
      {mostPlayedTracksAsTracks.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Flame className="w-4 h-4 text-amber-400" />
              <h2 className="text-xl font-bold text-white tracking-tight">Most Replayed</h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-950/60 text-amber-300 border border-amber-500/30 font-mono">
                Heavy Rotation
              </span>
            </div>
            <p className="hidden sm:block text-xs text-zinc-500">Your top-played anthems</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {mostPlayedTracksAsTracks.slice(0, 6).map(({ track, count }, i) => (
              <div key={`most-${track.id}-${i}`} className="relative group">
                <TrackCard track={track} playlistContext={mostPlayedTracksAsTracks.map((m) => m.track)} />
                <div className="absolute top-2 left-2 z-10 px-1.5 py-0.5 rounded bg-black/75 backdrop-blur-md text-[9px] font-mono text-amber-300 border border-amber-500/30">
                  {count} plays
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CONTINUE LISTENING / RECENTLY PLAYED */}
      {recentlyPlayedTracks.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-violet-400" />
              <h2 className="text-xl font-bold text-white tracking-tight">Recently Played</h2>
            </div>
            <button
              onClick={() => onNavigate('recently_played')}
              className="flex items-center space-x-1 text-xs text-zinc-400 hover:text-white transition-colors"
            >
              <span>View History</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {recentlyPlayedTracks.slice(0, 6).map((track, i) => (
              <TrackCard key={`recent-${track.id}-${i}`} track={track} playlistContext={recentlyPlayedTracks} />
            ))}
          </div>
        </section>
      )}

      {/* Dynamic Regional Trending Collection */}
      {trendingTracks.length > 6 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
                <span>Top Regional & Chart Hits</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-950/80 text-violet-300 border border-violet-500/30 font-mono">
                  Trending Now
                </span>
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Authentic popular chart-topping songs verified for instant playback.
              </p>
            </div>
            <button
              onClick={() => onNavigate('discover')}
              className="flex items-center space-x-1 text-xs text-zinc-400 hover:text-white transition-colors"
            >
              <span>Explore More</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {trendingTracks.slice(6, 12).map((track, i) => (
              <TrackItem key={`preferred-${track.id}-${i}`} track={track} index={i} playlistContext={trendingTracks} />
            ))}
          </div>
        </section>
      )}

      {/* Mood Quick Stations */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white tracking-tight">Explore by Mood</h2>
          <button
            onClick={() => onNavigate('moods')}
            className="flex items-center space-x-1 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <span>All Moods</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {[
            { name: 'Calm', gradient: 'from-blue-600/30 to-indigo-800/30', border: 'border-blue-500/30' },
            { name: 'Romantic', gradient: 'from-rose-600/30 to-pink-800/30', border: 'border-rose-500/30' },
            { name: 'Emotional', gradient: 'from-purple-600/30 to-violet-800/30', border: 'border-purple-500/30' },
            { name: 'Focus', gradient: 'from-emerald-600/30 to-teal-800/30', border: 'border-emerald-500/30' },
            { name: 'Workout', gradient: 'from-amber-600/30 to-orange-800/30', border: 'border-amber-500/30' },
            { name: 'Sleep', gradient: 'from-indigo-600/30 to-slate-900/30', border: 'border-indigo-500/30' },
          ].map((m) => (
            <button
              key={m.name}
              onClick={() => onNavigate('moods')}
              className={`p-4 rounded-2xl bg-gradient-to-br ${m.gradient} border ${m.border} text-left hover:scale-105 transition-all group`}
            >
              <h3 className="font-bold text-white text-sm group-hover:text-violet-300 transition-colors">
                {m.name}
              </h3>
              <p className="text-[11px] text-zinc-400 mt-1">Instant soundscape</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
