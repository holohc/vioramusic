import { ListenerTasteProfile, Track } from '../../src/types/index';

export interface ListeningSignal {
  track: Partial<Track>;
  playCount?: number;
  completionRate?: number; // 0.0 to 1.0
  skippedEarly?: boolean; // skipped within first 30s
  liked?: boolean;
  disliked?: boolean;
  timestamp?: string;
}

export class LanguageDetectionEngine {
  private static readonly LANGUAGE_KEYWORDS: Record<string, string[]> = {
    Tamil: ['tamil', 'anirudh', 'ar rahman', 'a.r. rahman', 'ilayaraja', 'yuvan', 'harris jayaraj', 'sid sriram', 'gv prakash', 'dhanush', 'vijay', 'ajith', 'leo', 'vikram', 'jailer', 'kaithi', 'master', '96', 'vinnaithaandi'],
    Malayalam: ['malayalam', 'mollywood', 'aavesham', 'manjummel', 'premalu', 'sushin shyam', 'hesam', 'vineeth sreenivasan', 'dulquer', 'fahadh', 'ks chithra', 'kj yesudas'],
    Telugu: ['telugu', 'tollywood', 'devi sri prasad', 'thaman', 'ss rajamouli', 'rrr', 'pushpa', 'allu arjun', 'prabhas', 'mahesh babu', 'sid sriram telugu'],
    Kannada: ['kannada', 'sandalwood', 'kgf', 'kantara', 'ravi basrur', 'ajaneesh', 'yash', 'rishab shetty'],
    Hindi: ['hindi', 'bollywood', 'arijit singh', 'pritam', 'shreya ghoshal', 'atif aslam', 'sonu nigam', 'vishal-shekhar', 'amit trivedi', 'kesariya', 'tum hi ho'],
    English: ['english', 'pop', 'synthwave', 'lo-fi', 'lofi', 'indie', 'the weeknd', 'daft punk', 'coldplay', 'ed sheeran', 'taylor swift', 'billie eilish', 'dua lipa'],
  };

  static detectLanguage(track: Partial<Track>): string {
    if (track.language && track.language.trim().length > 0) {
      return track.language.trim();
    }
    const haystack = `${track.title || ''} ${track.artist || ''} ${track.album || ''} ${track.movie || ''} ${track.genre || ''}`.toLowerCase();
    for (const [lang, keywords] of Object.entries(this.LANGUAGE_KEYWORDS)) {
      if (keywords.some((kw) => haystack.includes(kw))) {
        return lang;
      }
    }
    return 'Tamil'; // Default primary regional baseline
  }
}

export class TasteProfileEngine {
  static buildProfile(
    signals: ListeningSignal[],
    existingProfile?: Partial<ListenerTasteProfile>
  ): ListenerTasteProfile {
    const langScores: Record<string, number> = {};
    const genreScores: Record<string, number> = {};
    const moodScores: Record<string, number> = {};
    const artistScores: Record<string, number> = {};
    const dislikedIds = new Set<string>(existingProfile?.disliked_track_ids || []);
    const skippedArtists = new Set<string>(existingProfile?.skipped_artists || []);

    let totalSignals = 0;
    let familiarSignals = 0;

    for (const sig of signals) {
      const t = sig.track;
      if (!t) continue;

      if (sig.disliked && t.id) {
        dislikedIds.add(t.id);
      }

      // Calculate engagement weight
      let weight = 1.0;
      if (sig.liked) weight += 2.5;
      if (sig.playCount && sig.playCount > 1) {
        weight += Math.min(sig.playCount * 0.6, 4.0);
        familiarSignals += 1;
      }
      if (sig.completionRate !== undefined && sig.completionRate >= 0.8) {
        weight += 1.5;
      }
      if (sig.skippedEarly) {
        weight -= 1.8;
        if (t.artist) skippedArtists.add(t.artist);
      }
      if (sig.disliked) {
        weight -= 3.0;
      }

      totalSignals += 1;

      const lang = LanguageDetectionEngine.detectLanguage(t);
      langScores[lang] = (langScores[lang] || 0) + weight;

      if (t.genre) {
        genreScores[t.genre] = (genreScores[t.genre] || 0) + weight;
      }

      if (Array.isArray(t.moods)) {
        for (const m of t.moods) {
          moodScores[m] = (moodScores[m] || 0) + weight;
        }
      }

      if (t.artist) {
        const primaryArtist = t.artist.split(',')[0].trim();
        if (primaryArtist) {
          artistScores[primaryArtist] = (artistScores[primaryArtist] || 0) + weight;
        }
      }
    }

    const sortKeys = (map: Record<string, number>, fallback: string[]) => {
      const sorted = Object.entries(map)
        .filter(([, score]) => score > 0)
        .sort((a, b) => b[1] - a[1])
        .map(([k]) => k);
      return sorted.length > 0 ? sorted : fallback;
    };

    const rankedLangs = sortKeys(langScores, existingProfile?.primary_languages || ['Tamil', 'English']);
    const primary_languages = rankedLangs.slice(0, 2);
    const secondary_languages = rankedLangs.slice(2, 5);

    const preferred_genres = sortKeys(
      genreScores,
      existingProfile?.preferred_genres || ['Melody', 'Indie', 'Electronic']
    ).slice(0, 5);

    const preferred_moods = sortKeys(
      moodScores,
      existingProfile?.preferred_moods || ['Relaxed', 'Romantic', 'Energetic']
    ).slice(0, 5);

    const artist_affinity = Object.entries(artistScores)
      .filter(([, score]) => score > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([artist, score]) => ({ artist, score: Math.round(score * 10) / 10 }));

    const familiarityRatio =
      totalSignals > 0
        ? Math.min(0.85, Math.max(0.25, 0.5 + (familiarSignals / totalSignals) * 0.35))
        : existingProfile?.familiarity_preference ?? 0.65;

    return {
      primary_languages,
      secondary_languages,
      preferred_genres,
      preferred_moods,
      artist_affinity,
      familiarity_preference: Math.round(familiarityRatio * 100) / 100,
      discovery_preference: Math.round((1 - familiarityRatio) * 100) / 100,
      disliked_track_ids: Array.from(dislikedIds).slice(-100),
      skipped_artists: Array.from(skippedArtists).slice(-30),
      updatedAt: new Date().toISOString(),
    };
  }
}
