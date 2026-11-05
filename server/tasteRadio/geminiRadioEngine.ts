import { GoogleGenAI, Type } from '@google/genai';
import { ListenerTasteProfile, RadioMode, RadioRecommendation, Track } from '../../src/types/index';
import { VERIFIED_CATALOG, searchTracksInCatalog } from '../musicCatalog';
import { findTopEmbeddableYouTubeVideo } from '../youtubeSearch';
import { PredictiveNextTrackEngine } from './predictiveRanker';

let aiClient: GoogleGenAI | null = null;
let geminiCooldownUntil = 0;

function getAiClient(): GoogleGenAI | null {
  if (!process.env.GEMINI_API_KEY) return null;
  if (Date.now() < geminiCooldownUntil) return null;
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return aiClient;
}

export class GeminiRecommendationEngine {
  static async generateNextTracks(params: {
    mode: RadioMode;
    currentTrack?: Track | null;
    recentTrackIds: string[];
    recentLanguages: string[];
    tasteProfile: ListenerTasteProfile;
    familiarityRatio?: number;
    excludedArtists?: string[];
    excludedGenres?: string[];
    count?: number;
  }): Promise<RadioRecommendation[]> {
    const targetCount = params.count || 6;
    const candidatePool: Track[] = [...(VERIFIED_CATALOG as Track[])];

    // 1. Ask Gemini for 4-6 tailored candidate song queries based on taste profile & mode
    const ai = getAiClient();
    if (ai) {
      try {
        const prompt = `You are Viora AI Taste Radio. Recommend 5 real songs for a listener.
Mode: ${params.mode}
Primary Languages: ${params.tasteProfile.primary_languages.join(', ')}
Secondary Languages: ${params.tasteProfile.secondary_languages.join(', ')}
Preferred Genres: ${params.tasteProfile.preferred_genres.join(', ')}
Preferred Moods: ${params.tasteProfile.preferred_moods.join(', ')}
Top Artists: ${params.tasteProfile.artist_affinity.slice(0, 5).map((a) => a.artist).join(', ')}
Current Track: ${params.currentTrack ? `${params.currentTrack.title} by ${params.currentTrack.artist}` : 'None'}
Familiarity vs Discovery: ${Math.round((params.familiarityRatio ?? 0.65) * 100)}% familiar.
Return JSON array of { "title": string, "artist": string, "language": string }.`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  artist: { type: Type.STRING },
                  language: { type: Type.STRING },
                },
                required: ['title', 'artist', 'language'],
              },
            },
          },
        });

        const parsed = JSON.parse(response.text || '[]');
        if (Array.isArray(parsed)) {
          // Resolve top 3 Gemini candidates against Engine B & YouTube in parallel
          const lookups = parsed.slice(0, 3).map(async (item: { title: string; artist: string; language?: string }) => {
            const q = `${item.title} ${item.artist}`.trim();
            const cat = searchTracksInCatalog(q);
            if (cat && cat.length > 0) return cat[0] as Track;
            try {
              const yt = await findTopEmbeddableYouTubeVideo(q);
              if (yt) {
                return {
                  id: `yt-${yt.videoId}`,
                  title: yt.title,
                  artist: yt.channelTitle,
                  coverUrl: yt.thumbnailUrl,
                  duration: 240,
                  provider: 'youtube',
                  providerId: yt.videoId,
                  language: item.language || 'Tamil',
                  genre: 'Pop',
                  moods: ['Energetic'],
                } as Track;
              }
            } catch {}
            return null;
          });

          const resolved = await Promise.all(lookups);
          for (const t of resolved) {
            if (t && !candidatePool.some((c) => c.id === t.id)) {
              candidatePool.unshift(t);
            }
          }
        }
      } catch (err: any) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
          geminiCooldownUntil = Date.now() + 15 * 60 * 1000;
        } else {
          console.warn('[Viora AI Radio] Gemini fallback to fast ranker:', msg);
        }
      }
    }

    // 2. Rank all candidates using the weighted PredictiveNextTrackEngine
    return PredictiveNextTrackEngine.rankCandidates(candidatePool, {
      mode: params.mode,
      currentTrack: params.currentTrack,
      recentTrackIds: params.recentTrackIds,
      recentLanguages: params.recentLanguages,
      tasteProfile: params.tasteProfile,
      familiarityRatio: params.familiarityRatio,
      excludedArtists: params.excludedArtists,
      excludedGenres: params.excludedGenres,
      limit: targetCount,
    });
  }
}
