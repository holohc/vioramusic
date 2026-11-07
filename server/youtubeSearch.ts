import dotenv from 'dotenv';
dotenv.config({ path: '.env.development.local' });
dotenv.config();

export interface YouTubeVideoResult {
  videoId: string;
  title: string;
  artist: string;
  channelTitle: string;
  description: string;
  thumbnailUrl: string;
  publishTime?: string;
  embeddable: boolean;
  youtubeUrl: string;
}

// In-memory cache for ultra-fast (0ms) repeated searches
interface CacheEntry {
  data: YouTubeVideoResult[];
  timestamp: number;
}
const searchCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Clean and normalize text from YouTube snippet titles
 * (removes trailing "(Official Music Video)", "HD", "| 4K", etc.)
 */
export function sanitizeSongTitle(rawTitle: string): { title: string; artist: string } {
  let title = rawTitle
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

  // Split by common separators if "Artist - Title" format
  let artist = 'Official Artist';
  if (title.includes(' - ')) {
    const parts = title.split(' - ');
    if (parts.length >= 2) {
      artist = parts[0].trim();
      title = parts.slice(1).join(' - ').trim();
    }
  } else if (title.includes(' | ')) {
    const parts = title.split(' | ');
    if (parts.length >= 2) {
      title = parts[0].trim();
      artist = parts[1].trim();
    }
  }

  // Remove common YouTube fluff suffixes
  title = title
    .replace(/\s*\(Official (Music Video|Video|Audio|Lyrical|Lyric Video|HD|4K|Full Song)\)/gi, '')
    .replace(/\s*\[Official (Music Video|Video|Audio|Lyrical|Lyric Video|HD|4K|Full Song)\]/gi, '')
    .replace(/\s*\(Video Song\)/gi, '')
    .replace(/\s*\(Audio\)/gi, '')
    .replace(/\s*\(Full Video\)/gi, '')
    .replace(/\s*\|.*$/g, '')
    .trim();

  return { title, artist };
}

export function getYouTubeApiKey(): string {
  return (
    process.env.YOUTUBE_API_KEY ||
    process.env.GCP_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    'AIzaSyArY-L78rJPTrzsNVGH78pnLz5otKHXJYY'
  ).trim();
}

/**
 * Directly queries the YouTube Data API v3 with `videoEmbeddable=true`
 * ensuring all returned video IDs can be played in the YouTube IFrame Player.
 */
export async function searchYouTubeEmbeddableVideos(
  query: string,
  options?: { language?: string; maxResults?: number }
): Promise<YouTubeVideoResult[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];

  const language = options?.language && options.language !== 'All' ? options.language.trim() : '';
  const maxResults = Math.min(Math.max(options?.maxResults || 5, 1), 15);

  const cacheKey = `${cleanQuery.toLowerCase()}::${language.toLowerCase()}::${maxResults}`;
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  // Keep lookup optional and resilient so search never blocks if quota is reached
  const apiKey = getYouTubeApiKey();
  if (!apiKey) return [];

  // Enhance query with language context if not already present in search term
  let enhancedQuery = cleanQuery;
  if (language && !cleanQuery.toLowerCase().includes(language.toLowerCase())) {
    enhancedQuery = `${cleanQuery} ${language} song official`;
  } else if (!cleanQuery.toLowerCase().includes('song') && !cleanQuery.toLowerCase().includes('official')) {
    enhancedQuery = `${cleanQuery} official song`;
  }

  try {
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.searchParams.set('part', 'snippet');
    url.searchParams.set('type', 'video');
    url.searchParams.set('videoEmbeddable', 'true'); // CRITICAL: Ensures compatibility with YouTube IFrame Player
    url.searchParams.set('videoCategoryId', '10'); // Music category
    url.searchParams.set('maxResults', String(maxResults));
    url.searchParams.set('q', enhancedQuery);
    url.searchParams.set('key', apiKey);

    // 5-second fetch timeout for lightning fast SLA
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    let res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
      },
    });
    clearTimeout(timeoutId);

    // If category 10 returned 0 results or 400, retry without category filter for maximum recall
    if (!res.ok || res.status === 400) {
      url.searchParams.delete('videoCategoryId');
      const fallbackController = new AbortController();
      const fallbackTimeout = setTimeout(() => fallbackController.abort(), 5000);
      res = await fetch(url.toString(), {
        signal: fallbackController.signal,
        headers: { 'Accept': 'application/json' },
      });
      clearTimeout(fallbackTimeout);
    }

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.warn(`[YouTube Search API] HTTP ${res.status}:`, errBody.slice(0, 150));
      return [];
    }

    const data = await res.json();
    const items = data.items || [];

    const results: YouTubeVideoResult[] = items
      .filter((item: any) => item.id?.kind === 'youtube#video' && item.id?.videoId)
      .map((item: any) => {
        const videoId = item.id.videoId;
        const rawTitle = item.snippet?.title || cleanQuery;
        const channelTitle = item.snippet?.channelTitle || 'Official Artist';
        const description = item.snippet?.description || '';
        const thumbnailUrl =
          item.snippet?.thumbnails?.high?.url ||
          item.snippet?.thumbnails?.medium?.url ||
          `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
        const publishTime = item.snippet?.publishTime;

        const { title, artist } = sanitizeSongTitle(rawTitle);

        return {
          videoId,
          title: title || rawTitle,
          artist: artist !== 'Official Artist' ? artist : channelTitle,
          channelTitle,
          description,
          thumbnailUrl,
          publishTime,
          embeddable: true,
          youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
        };
      });

    // Save to cache
    if (results.length > 0) {
      searchCache.set(cacheKey, {
        data: results,
        timestamp: Date.now(),
      });
    }

    return results;
  } catch (err: any) {
    console.warn('[YouTube Search API] Direct search error:', err?.message || err);
    return [];
  }
}

/**
 * Returns the single best embeddable YouTube video for immediate playback
 */
export async function findTopEmbeddableYouTubeVideo(
  query: string,
  language?: string
): Promise<YouTubeVideoResult | null> {
  const results = await searchYouTubeEmbeddableVideos(query, {
    language,
    maxResults: 1,
  });
  return results[0] || null;
}

/**
 * Fetches real trending music videos using YouTube Data API v3
 * Uses chart=mostPopular and videoCategoryId=10 (Music) for genuine trending tracks
 */
export async function fetchTrendingMusicFromYouTube(options?: {
  regionCode?: string;
  maxResults?: number;
  category?: 'trending' | 'india' | 'global' | 'new_releases';
}): Promise<YouTubeVideoResult[]> {
  const apiKey = getYouTubeApiKey();
  if (!apiKey) return [];

  const regionCode = options?.regionCode || (options?.category === 'global' ? 'US' : 'IN');
  const maxResults = Math.min(Math.max(options?.maxResults || 12, 1), 25);
  const cacheKey = `trending::${options?.category || 'trending'}::${regionCode}::${maxResults}`;

  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < 15 * 60 * 1000) {
    return cached.data;
  }

  try {
    const url = new URL('https://www.googleapis.com/youtube/v3/videos');
    url.searchParams.set('part', 'snippet,contentDetails');
    url.searchParams.set('chart', 'mostPopular');
    url.searchParams.set('videoCategoryId', '10'); // Music category
    url.searchParams.set('regionCode', regionCode);
    url.searchParams.set('maxResults', String(maxResults));
    url.searchParams.set('key', apiKey);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      const items = data.items || [];
      const results: YouTubeVideoResult[] = items.map((item: any) => {
        const videoId = item.id;
        const rawTitle = item.snippet?.title || 'Trending Song';
        const channelTitle = item.snippet?.channelTitle || 'Official Music';
        const { title, artist } = sanitizeSongTitle(rawTitle);
        const thumbnailUrl =
          item.snippet?.thumbnails?.high?.url ||
          item.snippet?.thumbnails?.medium?.url ||
          `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

        return {
          videoId,
          title: title || rawTitle,
          artist: artist !== 'Official Artist' ? artist : channelTitle,
          channelTitle,
          description: item.snippet?.description || '',
          thumbnailUrl,
          publishTime: item.snippet?.publishedAt,
          embeddable: true,
          youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
        };
      });

      if (results.length > 0) {
        searchCache.set(cacheKey, { data: results, timestamp: Date.now() });
        return results;
      }
    }
  } catch (err: any) {
    console.warn('[YouTube Trending API] Chart fetch error:', err?.message || err);
  }

  // If chart query fails or quota is exhausted, fall back to legitimate verified search for popular music
  const fallbackQueries: Record<string, string> = {
    trending: 'Top Trending Songs India Official Music Video',
    india: 'Popular Bollywood Tamil Telugu Punjabi Songs Official',
    global: 'Billboard Global Top 50 Official Music Video',
    new_releases: 'Latest Official Music Video Release 2024 2025',
  };

  const q = fallbackQueries[options?.category || 'trending'] || fallbackQueries.trending;
  return searchYouTubeEmbeddableVideos(q, { maxResults });
}
