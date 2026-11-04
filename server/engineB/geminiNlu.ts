import { GoogleGenAI } from '@google/genai';
import { MusicSearchIntent } from '../../src/types';

const ai = new GoogleGenAI();

export async function parseQueryIntentWithGemini(naturalQuery: string): Promise<MusicSearchIntent> {
  const clean = naturalQuery.trim();
  if (!clean) {
    return { query: '' };
  }

  // Fallback heuristic parser in case Gemini is offline or unconfigured
  const heuristicIntent: MusicSearchIntent = {
    query: clean,
    language: /tamil|தமிழ்/i.test(clean)
      ? 'Tamil'
      : /hindi|हिंदी/i.test(clean)
      ? 'Hindi'
      : /telugu|తెలుగు/i.test(clean)
      ? 'Telugu'
      : 'Tamil',
  };

  try {
    const prompt = `You are Viora Engine B's intelligent music query parser.
Analyze the user's natural language music query (which may be in English, Tamil, or Tamil transliterated English/Tanglish).
Extract structured search parameters. Do NOT invent songs, download links, or audio URLs.

User Query: "${clean}"

Respond ONLY with a valid JSON object matching this TypeScript interface:
{
  "query": "core optimized keywords for catalog search",
  "language": "Tamil | English | Hindi | Telugu | Instrumental",
  "artist": "singer or composer if mentioned, or null",
  "movie": "movie name if mentioned, or null",
  "album": "album name if mentioned, or null",
  "genre": "Melody | Folk | Kuthu | Acoustic | Classical | EDM | Rock | null",
  "mood": "Romantic | Calm | High Energy | Sad | Devotional | Happy | Workout | null",
  "year": 4-digit number or null,
  "instrumental": boolean or null,
  "transliteration": "standardized English spelling if the query was in Tanglish or Tamil script, or null"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    });

    const text = response.text?.trim();
    if (!text) return heuristicIntent;

    const parsed = JSON.parse(text);
    return {
      query: parsed.query || clean,
      language: parsed.language || heuristicIntent.language,
      artist: parsed.artist || undefined,
      movie: parsed.movie || undefined,
      album: parsed.album || undefined,
      genre: parsed.genre || undefined,
      mood: parsed.mood || undefined,
      year: typeof parsed.year === 'number' ? parsed.year : undefined,
      instrumental: typeof parsed.instrumental === 'boolean' ? parsed.instrumental : undefined,
      transliteration: parsed.transliteration || undefined,
    };
  } catch (err: any) {
    console.warn('[Viora Engine B] Gemini NLU parse failed, using heuristic:', err?.message || err);
    return heuristicIntent;
  }
}
