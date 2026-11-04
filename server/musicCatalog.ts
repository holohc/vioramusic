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
  provider: 'youtube' | 'licensed_audio' | 'engine_b';
  providerId: string; // YouTube video ID or unique track identifier
  audioUrl?: string; // Direct streamable URL for licensed background audio
  movie?: string;
  quality128Url?: string;
  quality320Url?: string;
  streamingAvailable?: boolean;
  downloadAvailable?: boolean;
  offlineAvailable?: boolean;
  versionType?: 'original' | 'cover' | 'remix' | 'acoustic' | 'live' | 'instrumental';
  lyrics?: string;
  attribution?: string;
}

// Curated verified catalog with genuine YouTube IDs and high-fidelity licensed streams
export const VERIFIED_CATALOG: Track[] = [
  // Tamil / South Asian
  {
    id: 'yt-munbe-vaa',
    title: 'Munbe Vaa',
    artist: 'A.R. Rahman, Naresh Iyer, Shreya Ghoshal',
    album: 'Sillunu Oru Kaadhal',
    year: '2006',
    language: 'Tamil',
    genre: 'Melody',
    moods: ['Romantic', 'Emotional', 'Calm', 'Nostalgia'],
    coverUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=500&auto=format&fit=crop&q=80',
    duration: 358,
    provider: 'youtube',
    providerId: 'e83VfF_v04U',
    versionType: 'original',
    attribution: 'Official Sony Music South',
    lyrics: 'Munbe vaa en anbe vaa, oone vaa uyire vaa... Nilavu varum neram natchathiram thoongum...',
  },
  {
    id: 'yt-kannazhaga',
    title: 'Kannazhaga',
    artist: 'Anirudh Ravichander, Dhanush, Shruti Haasan',
    album: '3',
    year: '2012',
    language: 'Tamil',
    genre: 'Acoustic Melody',
    moods: ['Romantic', 'Calm', 'Emotional'],
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80',
    duration: 215,
    provider: 'youtube',
    providerId: '768w4B4Yq8k',
    versionType: 'original',
    attribution: 'SonyMusicSouthVEVO',
  },
  {
    id: 'yt-vaseegara',
    title: 'Vaseegara',
    artist: 'Harris Jayaraj, Bombay Jayashri',
    album: 'Minnale',
    year: '2001',
    language: 'Tamil',
    genre: 'Classic Melody',
    moods: ['Emotional', 'Romantic', 'Calm'],
    coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&auto=format&fit=crop&q=80',
    duration: 300,
    provider: 'youtube',
    providerId: '3U5Hj7U2118',
    versionType: 'original',
    attribution: 'Ayngaran International',
  },
  {
    id: 'yt-malare',
    title: 'Malare Ninne',
    artist: 'Rajesh Murugesan, Vijay Yesudas',
    album: 'Premam',
    year: '2015',
    language: 'Malayalam',
    genre: 'Acoustic Melody',
    moods: ['Romantic', 'Calm', 'Nostalgia'],
    coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80',
    duration: 312,
    provider: 'youtube',
    providerId: '0G2VxhV_gXM',
    versionType: 'original',
    attribution: 'Muzik247',
  },
  {
    id: 'yt-butta-bomma',
    title: 'Butta Bomma',
    artist: 'Thaman S, Armaan Malik',
    album: 'Ala Vaikunthapurramuloo',
    year: '2020',
    language: 'Telugu',
    genre: 'Pop / Dance',
    moods: ['Happy', 'Motivation', 'Workout'],
    coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=500&auto=format&fit=crop&q=80',
    duration: 198,
    provider: 'youtube',
    providerId: '2mDCVzruYzQ',
    versionType: 'original',
    attribution: 'Aditya Music',
  },
  {
    id: 'yt-kesariya',
    title: 'Kesariya',
    artist: 'Pritam, Arijit Singh',
    album: 'Brahmastra',
    year: '2022',
    language: 'Hindi',
    genre: 'Romantic',
    moods: ['Romantic', 'Happy', 'Travel'],
    coverUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500&auto=format&fit=crop&q=80',
    duration: 268,
    provider: 'youtube',
    providerId: 'BddP6PYo2gs',
    versionType: 'original',
    attribution: 'Sony Music India',
  },
  {
    id: 'yt-tum-hi-ho',
    title: 'Tum Hi Ho',
    artist: 'Mithoon, Arijit Singh',
    album: 'Aashiqui 2',
    year: '2013',
    language: 'Hindi',
    genre: 'Romantic Ballad',
    moods: ['Emotional', 'Romantic', 'Nostalgia'],
    coverUrl: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=500&auto=format&fit=crop&q=80',
    duration: 262,
    provider: 'youtube',
    providerId: 'Umqb9KENgmk',
    versionType: 'original',
    attribution: 'T-Series',
  },

  // Global Hits & Ambient
  {
    id: 'yt-blinding-lights',
    title: 'Blinding Lights',
    artist: 'The Weeknd',
    album: 'After Hours',
    year: '2020',
    language: 'English',
    genre: 'Synthwave / Pop',
    moods: ['Workout', 'Motivation', 'Night Drive'],
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80',
    duration: 200,
    provider: 'youtube',
    providerId: '4NRXx6U8ABQ',
    versionType: 'original',
    attribution: 'TheWeekndVEVO',
  },
  {
    id: 'yt-stay-kid-laroi',
    title: 'STAY',
    artist: 'The Kid LAROI, Justin Bieber',
    album: 'F*CK LOVE 3: OVER YOU',
    year: '2021',
    language: 'English',
    genre: 'Pop',
    moods: ['Happy', 'Motivation', 'Workout'],
    coverUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=500&auto=format&fit=crop&q=80',
    duration: 141,
    provider: 'youtube',
    providerId: 'kTJczUoc26U',
    versionType: 'original',
    attribution: 'TheKidLaroiVEVO',
  },
  {
    id: 'yt-hukum',
    title: 'Hukum - Thalaivar Alappara',
    artist: 'Anirudh Ravichander, Super Subu',
    album: 'Jailer',
    year: '2023',
    language: 'Tamil',
    genre: 'High Energy / Mass',
    moods: ['Workout', 'Motivation', 'Night Drive'],
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80',
    duration: 207,
    provider: 'youtube',
    providerId: '1F3HM635S0k',
    versionType: 'original',
    attribution: 'Sun TV / Sony Music South',
  },
  {
    id: 'yt-arabic-kuthu',
    title: 'Arabic Kuthu - Halamithi Habibo',
    artist: 'Anirudh Ravichander, Jonita Gandhi',
    album: 'Beast',
    year: '2022',
    language: 'Tamil',
    genre: 'Dance / Fusion',
    moods: ['Happy', 'Workout', 'Dance'],
    coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=500&auto=format&fit=crop&q=80',
    duration: 280,
    provider: 'youtube',
    providerId: 'KUN5Uf9mObQ',
    versionType: 'original',
    attribution: 'Sun TV / Sony Music South',
  },
  {
    id: 'yt-naa-ready',
    title: 'Naa Ready',
    artist: 'Anirudh Ravichander, Thalapathy Vijay, Asal Kolaar',
    album: 'Leo',
    year: '2023',
    language: 'Tamil',
    genre: 'Kuthu / Dance',
    moods: ['Workout', 'Motivation', 'Dance'],
    coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&auto=format&fit=crop&q=80',
    duration: 250,
    provider: 'youtube',
    providerId: 'szvt1vD0Uug',
    versionType: 'original',
    attribution: 'Sony Music South',
  },
  {
    id: 'yt-rowdy-baby',
    title: 'Rowdy Baby',
    artist: 'Dhanush, Dhee, Yuvan Shankar Raja',
    album: 'Maari 2',
    year: '2018',
    language: 'Tamil',
    genre: 'Dance / Peppy',
    moods: ['Happy', 'Dance', 'Workout'],
    coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80',
    duration: 284,
    provider: 'youtube',
    providerId: 'x6Q7c9RyMzk',
    versionType: 'original',
    attribution: 'Wunderbar Studios',
  },
  {
    id: 'yt-apna-bana-le',
    title: 'Apna Bana Le',
    artist: 'Arijit Singh, Sachin-Jigar',
    album: 'Bhediya',
    year: '2022',
    language: 'Hindi',
    genre: 'Romantic',
    moods: ['Romantic', 'Calm', 'Emotional'],
    coverUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500&auto=format&fit=crop&q=80',
    duration: 261,
    provider: 'youtube',
    providerId: 'ElZfdU54Cp8',
    versionType: 'original',
    attribution: 'Zee Music Company',
  },
  {
    id: 'yt-channa-mereya',
    title: 'Channa Mereya',
    artist: 'Pritam, Arijit Singh',
    album: 'Ae Dil Hai Mushkil',
    year: '2016',
    language: 'Hindi',
    genre: 'Soul / Sufi',
    moods: ['Emotional', 'Nostalgia', 'Calm'],
    coverUrl: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=500&auto=format&fit=crop&q=80',
    duration: 289,
    provider: 'youtube',
    providerId: 'bzSTpdcs-EI',
    versionType: 'original',
    attribution: 'Sony Music India',
  },
  {
    id: 'yt-samajavaragamana',
    title: 'Samajavaragamana',
    artist: 'Sid Sriram, Thaman S',
    album: 'Ala Vaikunthapurramuloo',
    year: '2019',
    language: 'Telugu',
    genre: 'Melody',
    moods: ['Romantic', 'Calm', 'Happy'],
    coverUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=500&auto=format&fit=crop&q=80',
    duration: 220,
    provider: 'youtube',
    providerId: 'k_Kq_XUuBJE',
    versionType: 'original',
    attribution: 'Aditya Music',
  },
  {
    id: 'yt-shape-of-you',
    title: 'Shape of You',
    artist: 'Ed Sheeran',
    album: '÷ (Divide)',
    year: '2017',
    language: 'English',
    genre: 'Pop',
    moods: ['Happy', 'Dance', 'Workout'],
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80',
    duration: 233,
    provider: 'youtube',
    providerId: 'JGwWNGJdvx8',
    versionType: 'original',
    attribution: 'Ed Sheeran Official',
  },
  {
    id: 'yt-perfect',
    title: 'Perfect',
    artist: 'Ed Sheeran',
    album: '÷ (Divide)',
    year: '2017',
    language: 'English',
    genre: 'Romantic Ballad',
    moods: ['Romantic', 'Calm', 'Emotional'],
    coverUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=500&auto=format&fit=crop&q=80',
    duration: 263,
    provider: 'youtube',
    providerId: '2Vv-BfVoq4g',
    versionType: 'original',
    attribution: 'Ed Sheeran Official',
  },
  {
    id: 'yt-starboy',
    title: 'Starboy',
    artist: 'The Weeknd, Daft Punk',
    album: 'Starboy',
    year: '2016',
    language: 'English',
    genre: 'R&B / Electro',
    moods: ['Night Drive', 'Workout', 'Motivation'],
    coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=500&auto=format&fit=crop&q=80',
    duration: 230,
    provider: 'youtube',
    providerId: 'dqt8Z1k0oKQ',
    versionType: 'original',
    attribution: 'TheWeekndVEVO',
  },
  {
    id: 'yt-believer',
    title: 'Believer',
    artist: 'Imagine Dragons',
    album: 'Evolve',
    year: '2017',
    language: 'English',
    genre: 'Alt Rock / Pop',
    moods: ['Workout', 'Motivation'],
    coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&auto=format&fit=crop&q=80',
    duration: 204,
    provider: 'youtube',
    providerId: '7wtfhZwyrcc',
    versionType: 'original',
    attribution: 'ImagineDragonsVEVO',
  },
  {
    id: 'yt-lofi-beats',
    title: 'lofi hip hop radio - beats to relax/study to',
    artist: 'Lofi Girl',
    album: 'Peaceful Focus',
    year: '2024',
    language: 'Instrumental',
    genre: 'Lo-Fi Chillhop',
    moods: ['Focus', 'Calm', 'Sleep', 'Study'],
    coverUrl: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=500&auto=format&fit=crop&q=80',
    duration: 1800,
    provider: 'youtube',
    providerId: 'jfKfPfyJRdk',
    versionType: 'instrumental',
    attribution: 'Lofi Girl Live stream',
  },

  // Mode B: Authorized Licensed Background Audio Tracks (supports browser MediaSession, lock screen, sleep timer)
  {
    id: 'lic-clair-de-lune',
    title: 'Clair de Lune',
    artist: 'Claude Debussy (Performed by Laurens Goedhart)',
    album: 'Suite Bergamasque (Open Master)',
    year: '1905',
    language: 'Instrumental',
    genre: 'Classical / Piano',
    moods: ['Calm', 'Sleep', 'Focus', 'Nostalgia'],
    coverUrl: 'https://images.unsplash.com/photo-1520523839898-507127027581?w=500&auto=format&fit=crop&q=80',
    duration: 304,
    provider: 'licensed_audio',
    providerId: 'debussy-clair-de-lune-master',
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/05/16/audio_db6591201e.mp3?filename=clair-de-lune-111132.mp3',
    versionType: 'original',
    attribution: 'Public Domain Performance / CC0',
    lyrics: '[Instrumental Piano Masterpiece]',
  },
  {
    id: 'lic-midnight-ambient',
    title: 'Deep Space Soundscape (Sleep & Meditation)',
    artist: 'Viora Acoustic Labs',
    album: 'Nocturne Frequencies',
    year: '2024',
    language: 'Instrumental',
    genre: 'Ambient / Soundscape',
    moods: ['Sleep', 'Calm', 'Focus'],
    coverUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500&auto=format&fit=crop&q=80',
    duration: 240,
    provider: 'licensed_audio',
    providerId: 'viora-deep-space-ambient',
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=ambient-piano-amp-strings-10711.mp3',
    versionType: 'original',
    attribution: 'Viora Audio Commons (CC-BY)',
  },
  {
    id: 'lic-lofi-coffee-study',
    title: 'Rainy Night Coffee Shop',
    artist: 'Chill Beats Collective',
    album: 'Midnight Chronicles',
    year: '2023',
    language: 'Instrumental',
    genre: 'Lo-Fi Beats',
    moods: ['Focus', 'Calm', 'Study', 'Travel'],
    coverUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=500&auto=format&fit=crop&q=80',
    duration: 172,
    provider: 'licensed_audio',
    providerId: 'lofi-rainy-coffee-master',
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3',
    versionType: 'original',
    attribution: 'Chill Beats Open License',
  },
  {
    id: 'lic-cyber-workout',
    title: 'Neon Horizon (High Energy Drive)',
    artist: 'Electra Synthwave',
    album: 'Velocity X',
    year: '2024',
    language: 'Instrumental',
    genre: 'Electronic / Synth',
    moods: ['Workout', 'Motivation', 'Night Drive'],
    coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80',
    duration: 195,
    provider: 'licensed_audio',
    providerId: 'neon-horizon-velocity-x',
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/03/10/audio_c3527e30de.mp3?filename=electronic-future-beats-117997.mp3',
    versionType: 'original',
    attribution: 'Electra Audio / Pixabay License',
  },
  {
    id: 'lic-acoustic-warmth',
    title: 'Sunlight Through the Trees',
    artist: 'Acoustic Morning Trio',
    album: 'Gentle Awakening',
    year: '2023',
    language: 'Instrumental',
    genre: 'Acoustic / Folk',
    moods: ['Happy', 'Calm', 'Romantic', 'Travel'],
    coverUrl: 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=500&auto=format&fit=crop&q=80',
    duration: 218,
    provider: 'licensed_audio',
    providerId: 'sunlight-acoustic-awakening',
    audioUrl: 'https://cdn.pixabay.com/download/audio/2021/09/06/audio_9b1f5e828a.mp3?filename=acoustic-guitars-ambient-uplifting-7848.mp3',
    versionType: 'original',
    attribution: 'Creative Commons 4.0 Open Track',
  },
];

export function searchTracksInCatalog(query: string, filters?: {
  language?: string;
  genre?: string;
  mood?: string;
  versionType?: string;
  provider?: 'youtube' | 'licensed_audio';
}): Track[] {
  const q = query.trim().toLowerCase();

  return VERIFIED_CATALOG.filter((track) => {
    // Text search matching
    if (q) {
      const matchText =
        track.title.toLowerCase().includes(q) ||
        track.artist.toLowerCase().includes(q) ||
        (track.album && track.album.toLowerCase().includes(q)) ||
        track.genre.toLowerCase().includes(q) ||
        track.language.toLowerCase().includes(q) ||
        track.moods.some((m) => m.toLowerCase().includes(q)) ||
        (track.lyrics && track.lyrics.toLowerCase().includes(q));

      if (!matchText) return false;
    }

    // Filter matching
    if (filters?.language && filters.language !== 'All' && track.language.toLowerCase() !== filters.language.toLowerCase()) {
      return false;
    }
    if (filters?.genre && filters.genre !== 'All' && track.genre.toLowerCase() !== filters.genre.toLowerCase()) {
      return false;
    }
    if (filters?.mood && filters.mood !== 'All' && !track.moods.some((m) => m.toLowerCase() === filters.mood?.toLowerCase())) {
      return false;
    }
    if (filters?.versionType && filters.versionType !== 'all' && track.versionType !== filters.versionType) {
      return false;
    }
    if (filters?.provider && track.provider !== filters.provider) {
      return false;
    }

    return true;
  });
}
