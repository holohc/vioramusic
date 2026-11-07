import { Router, Request, Response } from 'express';
import {
  askVioraMusicIntelligence,
  generateSmartRecommendations,
  resolveSongToYouTubeVideo,
  recommendNextSongBasedOnTaste,
  getVioraPersonalizedRecommendations,
  generateWeeklyDiscoveryWithGemini,
  isGeminiConfigured,
} from './gemini';
import { searchTracksInCatalog, VERIFIED_CATALOG, Track } from './musicCatalog';
import { searchYouTubeEmbeddableVideos, findTopEmbeddableYouTubeVideo, fetchTrendingMusicFromYouTube, getYouTubeApiKey } from './youtubeSearch';
import { GoogleGenAI } from '@google/genai';
import { parseQueryIntentWithGemini } from './engineB/geminiNlu';
import { massTamilanConnector } from './engineB/connector';
import { handleEngineBStream, handleEngineBDownload } from './engineB/streamProxy';
import { engineBCache } from './engineB/cacheManager';
import { VioraMusicResult } from '../src/types';
import { TasteProfileEngine } from './tasteRadio/tasteProfileEngine';
import { GeminiRecommendationEngine } from './tasteRadio/geminiRadioEngine';
import { SoundCloudConnector } from './engineB/soundcloudConnector';

export const apiRouter = Router();

// Production CORS Middleware for API routes
apiRouter.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Viora AI Personalized "Recommended for You" Endpoint
apiRouter.post('/viora/recommendations', async (req: Request, res: Response) => {
  try {
    const {
      favoriteTracks,
      recentHistory,
      mostReplayedTracks,
      recentSearches,
      skippedArtists,
      userLanguages,
      currentMood,
      refreshNonce,
    } = req.body;
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    const recommendations = await getVioraPersonalizedRecommendations({
      favoriteTracks,
      recentHistory,
      mostReplayedTracks,
      recentSearches,
      skippedArtists,
      userLanguages,
      currentMood,
      refreshNonce,
    });
    res.json({ recommendations });
  } catch (err: any) {
    console.info('[Viora AI] Recommendations error:', err?.message || err);
    res.json({ recommendations: [] });
  }
});

// Next Song Taste Analyzer Autoplay Endpoint
apiRouter.post('/music/next-recommendation', async (req: Request, res: Response) => {
  try {
    const { currentTrack, recentHistory, topFavorites, topReplayed, userLanguages, favoriteGenres, mood } = req.body;
    const recommendation = await recommendNextSongBasedOnTaste({
      currentTrack,
      recentHistory,
      topFavorites,
      topReplayed,
      userLanguages,
      favoriteGenres,
      mood,
    });
    res.json(recommendation);
  } catch (error: any) {
    console.error('Next recommendation error:', error);
    const fallback = VERIFIED_CATALOG[0];
    res.json({
      track: fallback,
      reason: 'Verified sound selection from Viora catalog',
    });
  }
});

// Gemini-Powered Weekly Discovery Playlist Auto-Generator
apiRouter.post('/music/weekly-discovery', async (req: Request, res: Response) => {
  try {
    const { favorites, mostPlayed, userLanguages, preferredGenres } = req.body;
    const discovery = await generateWeeklyDiscoveryWithGemini({
      favorites: favorites || [],
      mostPlayed: mostPlayed || [],
      userLanguages: userLanguages || ['Tamil', 'English', 'Hindi', 'Telugu'],
      preferredGenres: preferredGenres || [],
    });
    res.json(discovery);
  } catch (error: any) {
    console.error('Weekly discovery endpoint error:', error);
    res.status(500).json({ error: 'Failed to generate weekly discovery' });
  }
});

apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    platform: 'Viora+Music Intelligent Audio Platform',
    time: new Date().toISOString(),
    geminiConfigured: isGeminiConfigured,
    youtubeConfigured: Boolean(getYouTubeApiKey()),
  });
});

// Viora AI Music Chat Endpoint (Multi-turn + Google Search Grounding with gemini-3.8-flash)
apiRouter.post('/viora/chat', async (req: Request, res: Response) => {
  try {
    const { messages, userContext } = req.body;
    if (!messages || !Array.isArray(messages)) {
      res.status(400).json({ error: 'Messages array is required' });
      return;
    }

    const response = await askVioraMusicIntelligence(messages, userContext || {});

    // For any identified track that doesn't have a direct youtubeVideoId, check catalog or assign verified ID
    const enrichedTracks = response.identifiedTracks.map((t) => {
      const existing = VERIFIED_CATALOG.find(
        (c) => c.title.toLowerCase() === t.title.toLowerCase() || (t.filmOrAlbum && c.album?.toLowerCase() === t.filmOrAlbum.toLowerCase())
      );
      if (existing) {
        return {
          ...t,
          youtubeVideoId: existing.providerId,
          coverUrl: existing.coverUrl,
          provider: existing.provider,
          audioUrl: existing.audioUrl,
        };
      }
      return {
        ...t,
        provider: 'youtube' as const,
        coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80',
      };
    });

    res.json({
      ...response,
      identifiedTracks: enrichedTracks,
    });
  } catch (error: any) {
    console.warn('Viora chat error, serving fallback response:', error?.message || 'unknown');
    res.json({
      reply: "I'm right here with your music! Here are top tracks from our verified sound collection ready to play:",
      identifiedTracks: VERIFIED_CATALOG.slice(0, 3).map((m) => ({
        title: m.title,
        artist: m.artist,
        filmOrAlbum: m.album,
        year: m.year,
        language: m.language,
        versionType: m.versionType || 'original',
        youtubeVideoId: m.providerId,
        provider: m.provider,
        coverUrl: m.coverUrl,
        explanation: 'Recommended from verified collection',
        youtubeSearchQuery: `${m.title} ${m.artist} official`,
      })),
      suggestedActions: ['Play top match', 'Explore playlists'],
      needsClarification: false,
      clarificationOptions: [],
      groundingSources: [],
    });
  }
});

// Smart Recommendation Engine Endpoint
apiRouter.post('/viora/recommend', async (req: Request, res: Response) => {
  try {
    const { category, mood, primaryLanguage, secondaryLanguages, favoriteGenres, discoveryBalance, historySummary } = req.body;
    const recommendations = await generateSmartRecommendations({
      category: category || 'Made for You',
      mood,
      primaryLanguage,
      secondaryLanguages,
      favoriteGenres,
      discoveryBalance,
      historySummary,
    });
    res.json({ recommendations });
  } catch (error: any) {
    console.warn('Recommendation fallback:', error?.message || 'unknown');
    res.json({
      recommendations: VERIFIED_CATALOG.slice(0, 8).map((t) => ({
        title: t.title,
        artist: t.artist,
        filmOrAlbum: t.album,
        year: t.year,
        language: t.language,
        genre: t.genre,
        mood: t.moods[0] || 'Any',
        reason: 'Curated selection from our verified library',
        youtubeSearchQuery: `${t.title} ${t.artist} official`,
      })),
    });
  }
});

// Dedicated YouTube Search API Endpoint with videoEmbeddable=true
// Allows the application to programmatically fetch embeddable video IDs based on song queries & language
apiRouter.get('/youtube/search', async (req: Request, res: Response) => {
  try {
    const q = (req.query.q as string) || '';
    const language = (req.query.language as string) || undefined;
    const maxResults = req.query.maxResults ? Number(req.query.maxResults) : 5;

    if (!q.trim()) {
      res.status(400).json({ error: 'Search query q is required' });
      return;
    }

    const videos = await searchYouTubeEmbeddableVideos(q.trim(), { language, maxResults });
    res.json({
      query: q,
      language: language || 'All',
      total: videos.length,
      items: videos,
    });
  } catch (error: any) {
    console.error('YouTube search route error:', error);
    res.status(500).json({ error: 'Failed to search YouTube' });
  }
});

// Dynamic Real Trending Music API (India, Global, Trending Now, New Releases)
apiRouter.get('/music/trending', async (req: Request, res: Response) => {
  try {
    const category = (req.query.category || 'trending') as 'trending' | 'india' | 'global' | 'new_releases';
    const regionCode = (req.query.regionCode as string) || (category === 'global' ? 'US' : 'IN');
    const maxResults = parseInt((req.query.maxResults as string) || '15', 10);

    const videos = await fetchTrendingMusicFromYouTube({
      category,
      regionCode,
      maxResults,
    });

    const tracks: Track[] = videos.map((v) => ({
      id: `yt-${v.videoId}`,
      title: v.title,
      artist: v.artist,
      album: category === 'india' ? 'Popular in India' : category === 'global' ? 'Global Hits' : 'Trending Now',
      coverUrl: v.thumbnailUrl,
      duration: 240,
      provider: 'youtube',
      providerId: v.videoId,
      language: category === 'global' ? 'English' : 'India',
      genre: 'Trending',
      moods: ['Trending', 'Hot'],
      streamingAvailable: true,
      downloadAvailable: false,
      attribution: v.channelTitle,
    }));

    res.json({
      category,
      regionCode,
      total: tracks.length,
      tracks,
    });
  } catch (error: any) {
    console.error('Trending music route error:', error);
    res.status(500).json({ error: 'Failed to fetch trending music', tracks: [] });
  }
});

// Authorized Source Resolver API (Engine B vs Engine A)
// Verifies whether a track has an authorized direct stream URL for background playback
// Compliant: Never generates fake audio URLs or uses YouTube video IDs as audio URLs
apiRouter.all('/music/resolve-stream', (req: Request, res: Response) => {
  const trackId = (req.body?.trackId || req.query?.trackId || '') as string;
  const provider = (req.body?.provider || req.query?.provider || '') as string;
  const providerId = (req.body?.providerId || req.query?.providerId || '') as string;

  const match = VERIFIED_CATALOG.find(
    (t) => t.id === trackId || (providerId && t.providerId === providerId)
  );

  if (match && match.provider === 'licensed_audio' && match.audioUrl) {
    res.json({
      authorized: true,
      backgroundCapable: true,
      streamUrl: match.audioUrl,
      format: 'audio/mpeg',
      provider: 'licensed_audio',
      track: {
        id: match.id,
        title: match.title,
        artist: match.artist,
        duration: match.duration,
      },
      message: 'Authorized direct stream ready for continuous background playback.',
    });
    return;
  }

  // For YouTube discovery tracks:
  res.json({
    authorized: false,
    backgroundCapable: false,
    requiresVideoPlayer: true,
    provider: 'youtube',
    providerId: match ? match.providerId : providerId,
    message: 'YouTube Terms of Service require visible video player display. Background audio extraction is not authorized.',
  });
});

// ==========================================
// VIORA ENGINE B: MASSTAMILAN & REGIONAL
// ==========================================

// B1: Natural Language Intent Parser
apiRouter.post('/engine-b/intent', async (req: Request, res: Response) => {
  try {
    const { query } = req.body;
    const intent = await parseQueryIntentWithGemini(query || '');
    res.json(intent);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to parse intent' });
  }
});

// B3: Engine B Search
apiRouter.get('/engine-b/search', async (req: Request, res: Response) => {
  try {
    const q = (req.query.q || req.query.query || '') as string;
    const tracks = await massTamilanConnector.searchTracks(q);
    res.json({
      query: q,
      engine: 'engine_b',
      source: 'MassTamilan',
      count: tracks.length,
      items: tracks,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to search Engine B' });
  }
});

// B5 & B7: High-Speed Progressive Stream Gateway with HTTP Range support
apiRouter.get('/engine-b/stream', handleEngineBStream);

// B8: Secure Download Gateway
apiRouter.get('/engine-b/download', handleEngineBDownload);

// B12: Health, Latency & Circuit Breaker Monitor
apiRouter.get('/engine-b/health', (_req: Request, res: Response) => {
  const circuit = massTamilanConnector.getCircuitStatus();
  const cacheStats = engineBCache.getStats();
  res.json({
    status: 'healthy',
    engineB: {
      provider: 'MassTamilan',
      circuit,
      cache: cacheStats,
    },
  });
});

// Cache Purge Control
apiRouter.post('/engine-b/cache/clear', (req: Request, res: Response) => {
  const { type } = req.body || {};
  if (type === 'search') {
    const cleared = engineBCache.clearSearchCache();
    return res.json({ success: true, clearedEntries: cleared, target: 'search' });
  }
  const result = engineBCache.clearAll();
  res.json({ success: true, ...result, target: 'all' });
});

// B13: Hybrid Concurrent Search (Queries Engine B & Engine A simultaneously with fastest stream priority)
apiRouter.get('/music/hybrid-search', async (req: Request, res: Response) => {
  const query = (req.query.q || req.query.query || '') as string;
  const mode = (req.query.mode || 'hybrid') as 'hybrid' | 'engine_a' | 'engine_b';

  if (!query.trim()) {
    return res.json({ query: '', results: [] });
  }

  try {
    const results: VioraMusicResult[] = [];
    const promises: Promise<any>[] = [];

    if (mode === 'hybrid' || mode === 'engine_b') {
      promises.push(
        massTamilanConnector.searchTracks(query).catch((err) => {
          console.warn('[Hybrid Search] Engine B error:', err);
          return [];
        })
      );
    } else {
      promises.push(Promise.resolve([]));
    }

    if (mode === 'hybrid' || mode === 'engine_a') {
      promises.push(
        searchYouTubeEmbeddableVideos(query).catch((err) => {
          console.warn('[Hybrid Search] Engine A error:', err);
          return [];
        })
      );
    } else {
      promises.push(Promise.resolve([]));
    }

    const [engineBResults, engineAResults] = await Promise.all(promises);

    // Engine B tracks first (Fastest direct stream priority as confirmed in Decision 1)
    if (Array.isArray(engineBResults)) {
      results.push(...engineBResults);
    }

    // Engine A YouTube tracks
    if (Array.isArray(engineAResults)) {
      const convertedA: VioraMusicResult[] = engineAResults.map((yt: any) => ({
        id: yt.id || `yt-${yt.providerId}`,
        title: yt.title,
        artist: yt.artist,
        coverUrl: yt.coverUrl,
        duration: yt.duration || 240,
        language: yt.language || 'Global',
        genre: yt.genre || 'Soundtrack',
        moods: yt.moods || ['Melodic'],
        provider: 'youtube',
        source: 'engine_a',
        providerId: yt.providerId,
        streamingAvailable: true,
        downloadAvailable: false,
        offlineAvailable: false,
        rightsStatus: 'verified',
        attribution: 'Official YouTube Embed',
      }));
      results.push(...convertedA);
    }

    res.json({
      query,
      mode,
      total: results.length,
      results,
    });
  } catch (err: any) {
    console.error('[Hybrid Search Error]:', err);
    res.status(500).json({ error: 'Hybrid search failed' });
  }
});

// Instant Song / YouTube Resolution Endpoint
// Accepts any song title, lyric query, or pasted YouTube link and resolves it via
// YouTube Data API (videoEmbeddable=true) + Gemini Search Grounding + Language Disambiguation
apiRouter.post('/music/resolve-and-play', async (req: Request, res: Response) => {
  try {
    const { query, language, recentLanguage } = req.body;
    if (!query || typeof query !== 'string' || !query.trim()) {
      res.status(400).json({ error: 'Query string is required' });
      return;
    }

    const clean = query.trim();
    const effectiveLang = (language || recentLanguage || '').trim();

    // Check catalog first for instant response (0ms)
    const catalogMatch = VERIFIED_CATALOG.find(
      (c) =>
        c.title.toLowerCase() === clean.toLowerCase() ||
        c.artist.toLowerCase() === clean.toLowerCase() ||
        c.providerId === clean
    );

    if (catalogMatch) {
      res.json({
        track: catalogMatch,
        source: 'catalog',
      });
      return;
    }

    // Resolve with YouTube Search API (videoEmbeddable=true) + Gemini 3.8 Flash Grounding + Language context
    const resolved = await resolveSongToYouTubeVideo(clean, effectiveLang);

    const track: Track = {
      id: `yt-${resolved.videoId}`,
      title: resolved.title,
      artist: resolved.artist,
      album: resolved.album || 'Official Music Release',
      year: resolved.year || new Date().getFullYear().toString(),
      language: resolved.language || effectiveLang || 'Global',
      genre: 'Music',
      moods: ['Instant Discovery'],
      coverUrl: resolved.coverUrl,
      duration: 240,
      provider: 'youtube',
      providerId: resolved.videoId,
      versionType: 'original',
      attribution: 'YouTube Official Video (Embeddable)',
    };

    res.json({
      track,
      source: 'youtube_embeddable_search',
    });
  } catch (error: any) {
    console.warn('Resolve and play error, using fallback catalog track:', error?.message || 'unknown');
    const fallback = VERIFIED_CATALOG.find((t) => t.provider === 'youtube') || VERIFIED_CATALOG[0];
    res.json({
      track: fallback,
      source: 'fallback',
    });
  }
});

// Search Endpoint (Real catalog search + deep query resolution + YouTube embeddable search)
apiRouter.get('/music/search', async (req: Request, res: Response) => {
  try {
    const q = (req.query.q as string) || '';
    const language = req.query.language as string | undefined;
    const genre = req.query.genre as string | undefined;
    const mood = req.query.mood as string | undefined;
    const versionType = req.query.versionType as string | undefined;
    const provider = req.query.provider as 'youtube' | 'licensed_audio' | undefined;

    let results = searchTracksInCatalog(q, {
      language,
      genre,
      mood,
      versionType,
      provider,
    });

    // If query has few or no catalog matches and user typed something substantial,
    // fetch real embeddable YouTube videos matching the query and user's language!
    if (results.length < 3 && q.trim().length > 1) {
      try {
        const ytResults = await searchYouTubeEmbeddableVideos(q.trim(), {
          language,
          maxResults: 6,
        });

        if (ytResults.length > 0) {
          const ytTracks: Track[] = ytResults.map((v) => ({
            id: `yt-${v.videoId}`,
            title: v.title,
            artist: v.artist || v.channelTitle,
            album: 'Official YouTube Release',
            year: v.publishTime?.slice(0, 4) || new Date().getFullYear().toString(),
            language: language && language !== 'All' ? language : 'Global',
            genre: 'Music',
            moods: ['Search Discovery'],
            coverUrl: v.thumbnailUrl,
            duration: 240,
            provider: 'youtube',
            providerId: v.videoId,
            versionType: 'original',
            attribution: 'YouTube Embeddable Video',
          }));

          // Avoid duplicate video IDs
          const existingIds = new Set(results.map((r) => r.providerId));
          for (const yt of ytTracks) {
            if (!existingIds.has(yt.providerId)) {
              results.push(yt);
              existingIds.add(yt.providerId);
            }
          }
        }
      } catch (err) {
        console.warn('YouTube search fallback error in /music/search:', err);
      }
    }

    // Complete sparse searches with Gemini grounding. This also keeps search
    // working when the optional YouTube Data API key is not configured.
    if (results.length < 3 && q.trim().length > 2 && isGeminiConfigured) {
      try {
        const resolved = await resolveSongToYouTubeVideo(q.trim(), language);
        if (resolved && resolved.videoId) {
          results = [
            {
              id: `yt-${resolved.videoId}`,
              title: resolved.title,
              artist: resolved.artist,
              album: resolved.album || 'Official Release',
              year: resolved.year || new Date().getFullYear().toString(),
              language: resolved.language || language || 'Music',
              genre: 'Music',
              moods: ['Search Discovery'],
              coverUrl: resolved.coverUrl,
              duration: 240,
              provider: 'youtube',
              providerId: resolved.videoId,
              versionType: 'original',
              attribution: 'YouTube Official Video (Embeddable)',
            },
          ];
        }
      } catch (err) {
        console.warn('Fallback Gemini search failed:', err);
      }
    }

    res.set('Cache-Control', 'private, max-age=30, stale-while-revalidate=120');
    res.set('Vary', 'Accept-Encoding');
    res.json({
      query: q,
      total: results.length,
      tracks: results,
    });
  } catch (error: any) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Get catalog by mood or curated collection
apiRouter.get('/music/collection', (req: Request, res: Response) => {
  const mood = req.query.mood as string | undefined;
  const language = req.query.language as string | undefined;
  const genre = req.query.genre as string | undefined;

  let tracks = [...VERIFIED_CATALOG];
  if (mood && mood !== 'All') {
    tracks = tracks.filter((t) => t.moods.some((m) => m.toLowerCase() === mood.toLowerCase()));
  }
  if (language && language !== 'All') {
    tracks = tracks.filter((t) => t.language.toLowerCase() === language.toLowerCase());
  }
  if (genre && genre !== 'All') {
    tracks = tracks.filter((t) => t.genre.toLowerCase() === genre.toLowerCase());
  }

  res.json({ tracks });
});

// ============================================================================
// VIORA AI TASTE RADIO ENGINE ROUTES
// ============================================================================

apiRouter.post('/radio/taste-profile', (req: Request, res: Response) => {
  try {
    const { signals = [], existingProfile } = req.body || {};
    const profile = TasteProfileEngine.buildProfile(signals, existingProfile);
    res.json({ profile });
  } catch (error: any) {
    console.error('Taste profile error:', error);
    res.status(500).json({ error: 'Failed to compute taste profile' });
  }
});

apiRouter.post('/radio/next', async (req: Request, res: Response) => {
  try {
    const {
      mode = 'personal',
      currentTrack = null,
      recentTrackIds = [],
      recentLanguages = [],
      tasteProfile,
      familiarityRatio = 0.65,
      excludedArtists = [],
      excludedGenres = [],
      count = 6,
    } = req.body || {};

    const effectiveProfile =
      tasteProfile ||
      TasteProfileEngine.buildProfile(
        currentTrack ? [{ track: currentTrack, playCount: 1 }] : []
      );

    const recommendations = await GeminiRecommendationEngine.generateNextTracks({
      mode,
      currentTrack,
      recentTrackIds,
      recentLanguages,
      tasteProfile: effectiveProfile,
      familiarityRatio,
      excludedArtists,
      excludedGenres,
      count,
    });

    res.json({
      recommendations,
      tasteProfile: effectiveProfile,
    });
  } catch (error: any) {
    console.error('Radio next error:', error);
    res.status(500).json({ error: 'Failed to generate radio recommendations' });
  }
});

apiRouter.post('/radio/recover', async (req: Request, res: Response) => {
  try {
    const { failedTrack, recentTrackIds = [], tasteProfile } = req.body || {};
    const effectiveProfile =
      tasteProfile ||
      TasteProfileEngine.buildProfile(
        failedTrack ? [{ track: failedTrack, playCount: 1 }] : []
      );

    const excludeIds = [...recentTrackIds];
    if (failedTrack?.id) excludeIds.push(failedTrack.id);

    const recommendations = await GeminiRecommendationEngine.generateNextTracks({
      mode: 'similar',
      currentTrack: failedTrack,
      recentTrackIds: excludeIds,
      recentLanguages: failedTrack?.language ? [failedTrack.language] : [],
      tasteProfile: effectiveProfile,
      familiarityRatio: 0.75,
      count: 3,
    });

    res.json({
      replacement: recommendations[0] || null,
      backups: recommendations.slice(1),
    });
  } catch (error: any) {
    console.error('Radio recover error:', error);
    res.status(500).json({ error: 'Failed to recover playback' });
  }
});

apiRouter.post('/radio/feedback', (req: Request, res: Response) => {
  const { trackId, feedback } = req.body || {};
  res.json({ ok: true, trackId, feedback, timestamp: new Date().toISOString() });
});

// ============================================================================
// SOUNDCLOUD DISCOVER & SEARCH ROUTES (ENGINE B)
// ============================================================================

apiRouter.get('/soundcloud/discover', async (_req: Request, res: Response) => {
  try {
    const tracks = await SoundCloudConnector.getDiscoverTracks();
    res.json({ tracks });
  } catch (error: any) {
    console.error('SoundCloud discover error:', error);
    res.status(500).json({ error: 'Failed to load SoundCloud Discover' });
  }
});

apiRouter.get('/soundcloud/search', async (req: Request, res: Response) => {
  try {
    const q = ((req.query.q as string) || '').trim();
    if (!q) {
      res.json({ tracks: [] });
      return;
    }
    const tracks = await SoundCloudConnector.searchTracks(q, 8);
    res.json({ tracks });
  } catch (error: any) {
    console.error('SoundCloud search error:', error);
    res.status(500).json({ error: 'Failed to search SoundCloud' });
  }
});


