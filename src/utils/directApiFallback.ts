/**
 * Direct Client-Side API & Instant Playback Accelerator
 * 
 * Provides instant zero-lag playback resolution:
 * 1. Immediate local matching against VERIFIED_CATALOG (0ms latency)
 * 2. Instant parsing of YouTube URLs & Video IDs (0ms latency)
 * 3. Client-side direct YouTube Data API v3 search fallback for lag-free performance
 */

import { Track } from '../types';
import { VERIFIED_CATALOG } from '../../server/musicCatalog';

// Embedded YouTube Data API Key for direct client-side resolution
export const EMBEDDED_YOUTUBE_API_KEY =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_YOUTUBE_API_KEY) ||
  'AIzaSyDAFbYoIarvA5pdAuuWAhiw25nhWce6ZAs';

/**
 * Extracts a YouTube Video ID from any URL or string if present
 */
export function extractDirectYouTubeVideoId(input: string): string | null {
  const clean = input.trim();
  if (!clean) return null;

  // Direct 11-character video ID regex (e.g. jfKfPfyJRdk, dQw4w9WgXcQ)
  if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) {
    return clean;
  }

  // YouTube URL patterns
  const urlPatterns = [
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i,
    /youtube\.com\/shorts\/([^"&?\/\s]{11})/i,
  ];

  for (const pattern of urlPatterns) {
    const match = clean.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

/**
 * Searches local verified catalog for instant 0ms match
 */
export function matchCatalogInstantly(query: string, languageHint?: string): Track | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  // 1. Direct title or title+artist match
  for (const track of VERIFIED_CATALOG) {
    const t = track.title.toLowerCase();
    const a = track.artist.toLowerCase();
    if (t === q || `${t} ${a}` === q || `${a} ${t}` === q) {
      return track;
    }
  }

  // 2. Contains match
  const matches = VERIFIED_CATALOG.filter((track) => {
    const t = track.title.toLowerCase();
    const a = track.artist.toLowerCase();
    return q.includes(t) || t.includes(q) || q.includes(a);
  });

  if (matches.length > 0) {
    if (languageHint) {
      const langMatch = matches.find(
        (m) => m.language.toLowerCase() === languageHint.toLowerCase()
      );
      if (langMatch) return langMatch;
    }
    return matches[0];
  }

  return null;
}

/**
 * Direct client-side search via YouTube Data API v3 (No server needed, lag-free)
 */
export async function directClientYouTubeSearch(
  query: string,
  language = 'Music'
): Promise<Track | null> {
  const directId = extractDirectYouTubeVideoId(query);
  if (directId) {
    return {
      id: `yt-${directId}`,
      title: query.length < 50 ? query : 'YouTube Track',
      artist: 'Official Audio',
      duration: 240,
      language: language || 'Global',
      genre: 'Music',
      moods: ['Flow'],
      provider: 'youtube',
      providerId: directId,
      coverUrl: `https://img.youtube.com/vi/${directId}/hqdefault.jpg`,
    };
  }

  const endpoint = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=5&q=${encodeURIComponent(
    `${query} official audio song`
  )}&type=video&videoEmbeddable=true&key=${EMBEDDED_YOUTUBE_API_KEY}`;

  try {
    const res = await fetch(endpoint, { method: 'GET', headers: { Accept: 'application/json' } });
    if (!res.ok) {
      console.warn(`[Direct YouTube API] status: ${res.status}`);
      return null;
    }

    const data = await res.json();
    if (!data.items || data.items.length === 0) {
      return null;
    }

    const item = data.items[0];
    const videoId = item.id?.videoId;
    if (!videoId) return null;

    const snippet = item.snippet || {};
    const title = snippet.title ? decodeHtmlEntities(snippet.title) : query;
    const channelTitle = snippet.channelTitle ? decodeHtmlEntities(snippet.channelTitle) : 'Artist';
    const thumbnail =
      snippet.thumbnails?.high?.url ||
      snippet.thumbnails?.medium?.url ||
      `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

    return {
      id: `yt-${videoId}`,
      title,
      artist: channelTitle,
      duration: 240,
      language: language || 'Music',
      genre: 'Soundtrack',
      moods: ['Acoustic'],
      provider: 'youtube',
      providerId: videoId,
      coverUrl: thumbnail,
    };
  } catch (err) {
    console.warn('[Direct YouTube API] search error:', err);
    return null;
  }
}

/**
 * Searches YouTube Data API directly from client returning up to 8 real playable tracks (0ms backend latency)
 */
export async function directClientYouTubeSearchList(
  query: string,
  language = 'Music'
): Promise<Track[]> {
  const clean = query.trim();
  if (!clean) return [];

  const directId = extractDirectYouTubeVideoId(clean);
  if (directId) {
    return [
      {
        id: `yt-${directId}`,
        title: clean.length < 50 ? clean : 'YouTube Video',
        artist: 'Official Audio',
        duration: 240,
        language: language || 'Global',
        genre: 'Music',
        moods: ['Flow'],
        provider: 'youtube',
        providerId: directId,
        coverUrl: `https://img.youtube.com/vi/${directId}/hqdefault.jpg`,
      },
    ];
  }

  const endpoint = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=8&q=${encodeURIComponent(
    `${clean} official song audio`
  )}&type=video&videoEmbeddable=true&key=${EMBEDDED_YOUTUBE_API_KEY}`;

  try {
    const res = await fetch(endpoint, { method: 'GET', headers: { Accept: 'application/json' } });
    if (!res.ok) return [];

    const data = await res.json();
    if (!data.items || !Array.isArray(data.items)) return [];

    const tracks: Track[] = [];
    for (const item of data.items) {
      const videoId = item.id?.videoId;
      if (!videoId) continue;
      const snippet = item.snippet || {};
      const title = snippet.title ? decodeHtmlEntities(snippet.title) : clean;
      const channelTitle = snippet.channelTitle ? decodeHtmlEntities(snippet.channelTitle) : 'Artist';
      const thumbnail =
        snippet.thumbnails?.high?.url ||
        snippet.thumbnails?.medium?.url ||
        `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

      tracks.push({
        id: `yt-${videoId}`,
        title,
        artist: channelTitle,
        duration: 240,
        language: language || 'Music',
        genre: 'Soundtrack',
        moods: ['Acoustic'],
        provider: 'youtube',
        providerId: videoId,
        coverUrl: thumbnail,
      });
    }

    return tracks;
  } catch (err) {
    console.warn('[Direct YouTube API] search list error:', err);
    return [];
  }
}

function decodeHtmlEntities(str: string): string {
  if (typeof document === 'undefined') return str;
  const txt = document.createElement('textarea');
  txt.innerHTML = str;
  return txt.value;
}
