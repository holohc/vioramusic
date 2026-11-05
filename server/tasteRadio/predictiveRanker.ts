import { ListenerTasteProfile, RadioMode, RadioRecommendation, Track } from '../../src/types/index';
import { LanguageDetectionEngine } from './tasteProfileEngine';

export interface RankingContext {
  mode: RadioMode;
  currentTrack?: Track | null;
  recentTrackIds: string[];
  recentLanguages: string[];
  tasteProfile: ListenerTasteProfile;
  familiarityRatio?: number; // 0.0 to 1.0
  excludedArtists?: string[];
  excludedGenres?: string[];
  limit?: number;
}

export class PredictiveNextTrackEngine {
  static rankCandidates(candidates: Track[], ctx: RankingContext): RadioRecommendation[] {
    const recentSet = new Set(ctx.recentTrackIds);
    const dislikedSet = new Set(ctx.tasteProfile.disliked_track_ids || []);
    const excludedArtists = new Set((ctx.excludedArtists || []).map((a) => a.toLowerCase()));
    const excludedGenres = new Set((ctx.excludedGenres || []).map((g) => g.toLowerCase()));
    const familiarity = ctx.familiarityRatio ?? ctx.tasteProfile.familiarity_preference ?? 0.65;
    const discovery = 1 - familiarity;

    const primaryLangs = ctx.tasteProfile.primary_languages.map((l) => l.toLowerCase());
    const secondaryLangs = ctx.tasteProfile.secondary_languages.map((l) => l.toLowerCase());
    const prefGenres = ctx.tasteProfile.preferred_genres.map((g) => g.toLowerCase());
    const prefMoods = ctx.tasteProfile.preferred_moods.map((m) => m.toLowerCase());
    const artistMap = new Map(
      ctx.tasteProfile.artist_affinity.map((a) => [a.artist.toLowerCase(), a.score])
    );

    const currentLang = ctx.currentTrack
      ? LanguageDetectionEngine.detectLanguage(ctx.currentTrack).toLowerCase()
      : primaryLangs[0] || 'tamil';

    // Adaptive language-mixing intelligence:
    // If last 2 tracks were in the same primary language and user has secondary languages,
    // allow a natural multilingual bridge (e.g., Tamil -> Tamil -> Malayalam -> Tamil)
    const lastTwoSameLang =
      ctx.recentLanguages.length >= 2 &&
      ctx.recentLanguages[0]?.toLowerCase() === ctx.recentLanguages[1]?.toLowerCase();

    const scored: RadioRecommendation[] = [];

    for (const track of candidates) {
      if (!track || !track.id) continue;
      if (recentSet.has(track.id) || dislikedSet.has(track.id)) continue;
      if (ctx.currentTrack && track.id === ctx.currentTrack.id) continue;

      const trackArtistLower = (track.artist || '').toLowerCase();
      const trackGenreLower = (track.genre || '').toLowerCase();

      if (
        Array.from(excludedArtists).some((ex) => trackArtistLower.includes(ex)) ||
        (trackGenreLower && excludedGenres.has(trackGenreLower))
      ) {
        continue;
      }

      const lang = LanguageDetectionEngine.detectLanguage(track);
      const langLower = lang.toLowerCase();

      // 1. Personal Taste Similarity (25%)
      let personalScore = 0.4;
      if (prefGenres.includes(trackGenreLower)) personalScore += 0.35;
      const trackMoods = (track.moods || []).map((m) => m.toLowerCase());
      if (trackMoods.some((m) => prefMoods.includes(m))) personalScore += 0.25;

      // 2. Language Preference & Mixing Intelligence (20%)
      let langScore = 0.2;
      if (ctx.mode === 'tamil') {
        langScore = langLower === 'tamil' ? 1.0 : 0.1;
      } else if (ctx.mode === 'regional') {
        langScore = ['tamil', 'malayalam', 'telugu', 'kannada'].includes(langLower) ? 0.95 : 0.2;
      } else if (ctx.mode === 'multilingual') {
        langScore = lastTwoSameLang && langLower !== currentLang ? 1.0 : 0.7;
      } else {
        if (primaryLangs.includes(langLower)) {
          langScore = lastTwoSameLang && secondaryLangs.length > 0 ? 0.75 : 1.0;
        } else if (secondaryLangs.includes(langLower)) {
          langScore = lastTwoSameLang ? 0.95 : 0.65;
        }
      }

      // 3. Artist & Genre Affinity (15%)
      let affinityScore = 0.2;
      for (const [favArtist, val] of artistMap.entries()) {
        if (trackArtistLower.includes(favArtist)) {
          affinityScore = Math.min(1.0, 0.5 + val * 0.1);
          break;
        }
      }
      if (ctx.currentTrack && ctx.currentTrack.artist) {
        const curPrimary = ctx.currentTrack.artist.split(',')[0].trim().toLowerCase();
        if (trackArtistLower.includes(curPrimary)) {
          affinityScore = Math.max(affinityScore, 0.85);
        }
      }

      // 4. Collaborative Listening Patterns (15%)
      let collabScore = 0.5;
      if (track.provider === 'engine_b' || track.provider === 'licensed_audio') {
        collabScore += 0.35; // High-availability direct stream boost
      }
      if (ctx.currentTrack && ctx.currentTrack.genre === track.genre) {
        collabScore += 0.15;
      }

      // 5. Mood & Energy Compatibility (10%)
      let moodScore = 0.4;
      if (ctx.currentTrack?.moods && trackMoods.length > 0) {
        const curMoods = ctx.currentTrack.moods.map((m) => m.toLowerCase());
        if (trackMoods.some((m) => curMoods.includes(m))) {
          moodScore = 1.0;
        }
      }

      // 6. Novelty & Discovery (10%)
      const isKnownArtist = Array.from(artistMap.keys()).some((a) => trackArtistLower.includes(a));
      const noveltyScore = isKnownArtist ? familiarity * 0.8 : discovery * 1.0;

      // 7. Session Context (5%)
      let contextScore = 0.5;
      if (ctx.mode === 'hidden_gems' || ctx.mode === 'new_discoveries') {
        contextScore = isKnownArtist ? 0.2 : 1.0;
      } else if (ctx.mode === 'favorite_artists' || ctx.mode === 'artist_journey') {
        contextScore = isKnownArtist ? 1.0 : 0.2;
      }

      const totalScore =
        personalScore * 0.25 +
        langScore * 0.20 +
        affinityScore * 0.15 +
        collabScore * 0.15 +
        moodScore * 0.10 +
        noveltyScore * 0.10 +
        contextScore * 0.05;

      // Build human-readable recommendation reason
      let reason = `Matches your ${lang} & ${track.genre || 'music'} taste`;
      if (ctx.mode === 'tamil') {
        reason = `Tamil Radio • Curated for your Tamil listening profile`;
      } else if (ctx.mode === 'new_discoveries' || (!isKnownArtist && discovery > 0.45)) {
        reason = `New Discovery • Fresh ${lang} ${track.genre || 'track'} matching your mood`;
      } else if (isKnownArtist) {
        reason = `Because you listen to ${track.artist.split(',')[0].trim()}`;
      } else if (ctx.currentTrack && ctx.currentTrack.genre === track.genre) {
        reason = `Similar ${track.genre} vibe to "${ctx.currentTrack.title}"`;
      }

      scored.push({
        track: { ...track, language: lang },
        reason,
        score: Math.round(totalScore * 1000) / 1000,
        language: lang,
        isDiscovery: !isKnownArtist,
      });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, ctx.limit || 8);
  }
}
