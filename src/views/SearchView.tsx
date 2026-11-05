import { apiFetch } from "../utils/apiClient";
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Track } from '../types';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { TrackCard } from '../components/TrackCard';
import { TrackItem } from '../components/TrackItem';
import { VERIFIED_CATALOG } from '../../server/musicCatalog';
import { directClientYouTubeSearchList } from '../utils/directApiFallback';
import {
  Search,
  Mic,
  X,
  Filter,
  History,
  Grid,
  List,
  Sparkles,
  Play,
  Loader2,
  Flame,
  Globe,
  Music2,
  TrendingUp,
  Heart,
  Plus,
  Radio,
  Youtube,
} from 'lucide-react';

interface SearchViewProps {
  onOpenVoiceSearch: () => void;
  onNavigateToViora: (prompt?: string) => void;
  initialQuery?: string;
  userLanguages?: string[];
}

export const SearchView: React.FC<SearchViewProps> = ({
  onOpenVoiceSearch,
  onNavigateToViora,
  initialQuery = '',
  userLanguages = ['Tamil', 'English', 'Hindi', 'Telugu'],
}) => {
  const { recentSearches, addRecentSearch, clearRecentSearches, mostPlayedLanguages, mostPlayedTracks, isFavorite, toggleFavorite } = useLibrary();
  const { resolveAndPlay, globalSearch, isResolvingVideo, playTrack, addToQueue } = usePlayer();

  const [query, setQuery] = useState(initialQuery);
  const [liveApiResults, setLiveApiResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [instantResolving, setInstantResolving] = useState(false);
  const searchAbortControllerRef = useRef<AbortController | null>(null);

  // Reorder user languages placing most played language first
  const prioritizedLanguages = useMemo(() => {
    const topNames = mostPlayedLanguages.map((l) => l.language.toLowerCase());
    return [...userLanguages].sort((a, b) => {
      const idxA = topNames.indexOf(a.toLowerCase());
      const idxB = topNames.indexOf(b.toLowerCase());
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return 0;
    });
  }, [userLanguages, mostPlayedLanguages]);

  // Active language tab when query is empty: 'all_popular' | prioritized language
  const [activeBrowseTab, setActiveBrowseTab] = useState<string>('all_popular');

  // Filters
  const [languageFilter, setLanguageFilter] = useState('All');
  const [genreFilter, setGenreFilter] = useState('All');
  const [versionType, setVersionType] = useState('all');
  const [sourceMode, setSourceMode] = useState<'hybrid' | 'engine_b' | 'engine_a'>('hybrid');
  const [nluIntent, setNluIntent] = useState<any>(null);

  // =========================================================================
  // 0ms INSTANT LIVE RELATED SONGS ENGINE (Matches immediately as user types)
  // =========================================================================
  const instantLocalMatches = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) return [];

    const words = clean.split(/\s+/).filter(Boolean);
    const playCountMap = new Map<string, number>();
    for (const item of mostPlayedTracks) {
      playCountMap.set(item.trackKey, item.count || 1);
    }

    return VERIFIED_CATALOG.filter((track) => {
      const tokens = `${track.title} ${track.artist} ${track.album || ''}`
        .toLowerCase()
        .split(/[\s,.-]+/)
        .filter(Boolean);

      // Every typed word must prefix-match at least one token in title/artist/album
      return words.every((word) => tokens.some((token) => token.startsWith(word)));
    })
      .sort((a, b) => {
        const aPlays = playCountMap.get(a.id) || 0;
        const bPlays = playCountMap.get(b.id) || 0;
        if (bPlays !== aPlays) return bPlays - aPlays;

        const aTitle = a.title.toLowerCase();
        const bTitle = b.title.toLowerCase();
        if (aTitle.startsWith(clean) && !bTitle.startsWith(clean)) return -1;
        if (!aTitle.startsWith(clean) && bTitle.startsWith(clean)) return 1;
        return 0;
      })
      .slice(0, 5);
  }, [query, mostPlayedTracks]);

  // Combined real-time results (0ms local matches + live YouTube client/server matches)
  const displayedRelatedTracks = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) {
      // When query is empty, filter catalog by active tab & filters
      let base = VERIFIED_CATALOG;
      if (activeBrowseTab !== 'all_popular') {
        base = base.filter((t) => t.language.toLowerCase() === activeBrowseTab.toLowerCase());
      }
      if (languageFilter !== 'All') {
        base = base.filter((t) => t.language.toLowerCase() === languageFilter.toLowerCase());
      }
      if (genreFilter !== 'All') {
        base = base.filter((t) => t.genre.toLowerCase().includes(genreFilter.toLowerCase()));
      }
      if (versionType !== 'all') {
        base = base.filter((t) => t.versionType === versionType);
      }
      return base;
    }

    // When query is typed: merge instant local matches with live API results seamlessly
    const seen = new Set<string>();
    const merged: Track[] = [];

    for (const t of liveApiResults) {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        merged.push(t);
      }
    }

    for (const t of instantLocalMatches) {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        merged.push(t);
      }
    }

    let filtered = merged;
    if (sourceMode === 'engine_b') {
      filtered = filtered.filter((t) => t.provider === 'engine_b' || t.provider === 'licensed_audio');
    } else if (sourceMode === 'engine_a') {
      filtered = filtered.filter((t) => t.provider === 'youtube');
    }

    const qLower = query.trim().toLowerCase();
    const prefLangs = new Set(userLanguages.map((l) => l.toLowerCase()));

    filtered.sort((a, b) => {
      const scoreTrack = (t: Track) => {
        let s = 0;
        const title = (t.title || '').toLowerCase();
        const artist = (t.artist || '').toLowerCase();
        const album = (t.album || t.movie || '').toLowerCase();
        if (title === qLower) s += 100;
        else if (title.startsWith(qLower)) s += 60;
        else if (title.includes(qLower)) s += 35;
        if (artist.includes(qLower)) s += 25;
        if (album.includes(qLower)) s += 15;
        if (t.language && prefLangs.has(t.language.toLowerCase())) s += 15;
        if (t.provider === 'engine_b' || t.provider === 'licensed_audio') s += 10;
        return s;
      };
      return scoreTrack(b) - scoreTrack(a);
    });

    return filtered;
  }, [query, instantLocalMatches, liveApiResults, activeBrowseTab, languageFilter, genreFilter, versionType, sourceMode, userLanguages]);

  // Run fast background live hybrid search (Engine B + Engine A + Gemini NLU)
  useEffect(() => {
    const cleanSearch = query.trim();
    if (!cleanSearch) {
      setLiveApiResults([]);
      setNluIntent(null);
      setLoading(false);
      return;
    }

    if (searchAbortControllerRef.current) {
      searchAbortControllerRef.current.abort();
    }
    const abortCtrl = new AbortController();
    searchAbortControllerRef.current = abortCtrl;

    const timer = setTimeout(async () => {
      setLoading(true);

      // Gemini NLU query intent parser for queries with 3+ words
      if (cleanSearch.split(/\s+/).length >= 3) {
        apiFetch('/api/engine-b/intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: cleanSearch }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((intent) => {
            if (!abortCtrl.signal.aborted && intent && (intent.artist || intent.movie || intent.mood || intent.year)) {
              setNluIntent(intent);
            }
          })
          .catch(() => {});
      } else {
        setNluIntent(null);
      }

      try {
        // Concurrent Hybrid Search (MassTamilan Engine B + YouTube Engine A)
        const hybridPromise = apiFetch(
          `/api/music/hybrid-search?q=${encodeURIComponent(cleanSearch)}&mode=${sourceMode}`
        );

        // Client-side & Global YouTube Data API + SoundCloud search promises
        const clientYtPromise = directClientYouTubeSearchList(cleanSearch, userLanguages[0] || 'Tamil');
        const globalYtPromise = globalSearch(cleanSearch, userLanguages[0] || 'Tamil');
        const soundCloudPromise =
          sourceMode !== 'engine_a'
            ? apiFetch(`/api/soundcloud/search?q=${encodeURIComponent(cleanSearch)}`)
                .then((r) => (r.ok ? r.json() : { tracks: [] }))
                .then((d) => (Array.isArray(d.tracks) ? d.tracks : []))
                .catch(() => [])
            : Promise.resolve([]);

        const [hybridRes, clientResults, globalResults, scResults] = await Promise.all([
          hybridPromise.catch(() => null),
          clientYtPromise.catch(() => []),
          globalYtPromise.catch(() => []),
          soundCloudPromise,
        ]);

        if (!abortCtrl.signal.aborted) {
          const combined: Track[] = [];
          const seen = new Set<string>();

          if (hybridRes && hybridRes.ok) {
            const data = await hybridRes.json();
            if (Array.isArray(data.results)) {
              for (const r of data.results) {
                if (!seen.has(r.id)) {
                  seen.add(r.id);
                  combined.push(r);
                }
              }
            }
          }

          if (scResults && scResults.length > 0) {
            for (const sc of scResults) {
              if (!seen.has(sc.id)) {
                seen.add(sc.id);
                combined.push(sc);
              }
            }
          }

          if (globalResults && globalResults.length > 0 && sourceMode !== 'engine_b') {
            for (const g of globalResults) {
              if (!seen.has(g.id)) {
                seen.add(g.id);
                combined.push(g);
              }
            }
          }

          if (clientResults && clientResults.length > 0 && sourceMode !== 'engine_b') {
            for (const c of clientResults) {
              if (!seen.has(c.id)) {
                seen.add(c.id);
                combined.push(c);
              }
            }
          }

          if (combined.length > 0) {
            setLiveApiResults(combined);
          }
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.warn('Hybrid search error:', err);
        }
      } finally {
        if (!abortCtrl.signal.aborted) {
          setLoading(false);
        }
      }
    }, 50);

    return () => {
      clearTimeout(timer);
      abortCtrl.abort();
    };
  }, [query, sourceMode, languageFilter, genreFilter, versionType, userLanguages]);

  const handleInstantPlay = async (targetQuery?: string) => {
    const text = (targetQuery || query).trim();
    if (!text) return;
    setInstantResolving(true);
    try {
      const lang = languageFilter !== 'All' ? languageFilter : userLanguages[0] || 'Tamil';
      await resolveAndPlay(text, lang);
      addRecentSearch(text, 'Instant Play');
    } catch (err) {
      console.warn('Instant play resolution error:', err);
    } finally {
      setInstantResolving(false);
    }
  };

  const handleTrackSelect = (track: Track) => {
    playTrack(track, displayedRelatedTracks);
    if (query.trim()) {
      addRecentSearch(query.trim(), 'Music Search');
    }
  };

  const isBrowsingEmpty = !query.trim();

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Search Header - Transparent B&W Minimalism */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center space-x-2.5">
          <span>Search & Instant Music</span>
          <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white/10 text-white border border-white/20 font-mono font-medium">
            Live 0ms Results
          </span>
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Type any song name, movie, singer, or lyric. Related songs appear immediately below as you type.
        </p>
      </div>

      {/* Main Search Bar & Quick Controls */}
      <div className="space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleInstantPlay();
          }}
          className="relative flex items-center rounded-2xl bg-[#0a0a0c]/90 backdrop-blur-2xl border border-white/20 focus-within:border-white shadow-2xl transition-all p-2"
        >
          <Search className="w-5 h-5 text-zinc-400 ml-3 mr-2 flex-shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any song (e.g. Kannazhaga, Munbe Vaa, Kesariya, Leo, Shape of You)..."
            className="flex-1 bg-transparent py-2.5 text-sm sm:text-base text-white placeholder:text-zinc-500 outline-none"
            autoFocus
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setLiveApiResults([]);
              }}
              className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors mr-1"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenVoiceSearch}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors mr-1"
            title="Voice Search"
          >
            <Mic className="w-4 h-4" />
          </button>

          {/* Instant Play Button */}
          <button
            type="submit"
            disabled={!query.trim() || instantResolving || isResolvingVideo}
            className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 disabled:opacity-40 text-black text-xs font-bold shadow-lg transition-all flex-shrink-0 active:scale-95"
          >
            {instantResolving || isResolvingVideo ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-black" />
                <span className="hidden sm:inline">Playing...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <Play className="w-3 h-3 fill-current ml-0.5" />
                <span className="hidden sm:inline">Play Now</span>
              </>
            )}
          </button>

          <div className="hidden sm:flex items-center space-x-1 pl-2 border-l border-white/10 ml-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-xl transition-colors ${
                viewMode === 'list' ? 'bg-white/15 text-white' : 'text-zinc-500 hover:text-white'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-xl transition-colors ${
                viewMode === 'grid' ? 'bg-white/15 text-white' : 'text-zinc-500 hover:text-white'
              }`}
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* Engine Source Selector (Hybrid Concurrency / Engine B / Engine A) */}
        <div className="flex items-center space-x-2 pt-0.5 overflow-x-auto scrollbar-none">
          <span className="text-[11px] text-zinc-500 font-mono uppercase mr-1">Source:</span>
          <button
            type="button"
            onClick={() => setSourceMode('hybrid')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
              sourceMode === 'hybrid'
                ? 'bg-white text-black border-white shadow-sm'
                : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
            }`}
          >
            All (Hybrid Concurrency)
          </button>
          <button
            type="button"
            onClick={() => setSourceMode('engine_b')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center space-x-1.5 ${
              sourceMode === 'engine_b'
                ? 'bg-emerald-500 text-black border-emerald-400 shadow-sm'
                : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
            }`}
          >
            <Radio className="w-3 h-3 text-emerald-400" />
            <span>Engine B (Direct Audio)</span>
          </button>
          <button
            type="button"
            onClick={() => setSourceMode('engine_a')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center space-x-1.5 ${
              sourceMode === 'engine_a'
                ? 'bg-red-500 text-white border-red-400 shadow-sm'
                : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
            }`}
          >
            <Youtube className="w-3 h-3 text-red-500" />
            <span>Engine A (YouTube)</span>
          </button>
        </div>

        {/* Gemini NLU Query Understanding Banner */}
        {nluIntent && (
          <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-xl bg-violet-950/40 border border-violet-500/30 text-xs text-violet-200">
            <Sparkles className="w-3.5 h-3.5 text-violet-400 flex-shrink-0 animate-pulse" />
            <span className="font-semibold text-white">Gemini Understood:</span>
            {nluIntent.artist && (
              <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/10 text-[11px]">
                Artist: <strong className="text-white">{nluIntent.artist}</strong>
              </span>
            )}
            {nluIntent.movie && (
              <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/10 text-[11px]">
                Film: <strong className="text-white">{nluIntent.movie}</strong>
              </span>
            )}
            {nluIntent.mood && (
              <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/10 text-[11px]">
                Mood: <strong className="text-white">{nluIntent.mood}</strong>
              </span>
            )}
            {nluIntent.year && (
              <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/10 text-[11px]">
                Year: <strong className="text-white">{nluIntent.year}</strong>
              </span>
            )}
            {nluIntent.transliteration && (
              <span className="px-2 py-0.5 rounded-md bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 text-[11px]">
                Tamil: {nluIntent.transliteration}
              </span>
            )}
          </div>
        )}

        {/* 1-TAP INSTANT STREAM LAUNCHER (When user is typing any custom song) */}
        {query.trim().length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-2xl bg-[#0e0f14]/90 border border-white/15 gap-3 shadow-lg">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-white text-black flex items-center justify-center flex-shrink-0 shadow">
                <Play className="w-4 h-4 fill-current ml-0.5" />
              </div>
              <div className="truncate">
                <p className="text-xs font-bold text-white truncate">
                  1-Tap Instant Stream: "{query.trim()}"
                </p>
                <p className="text-[11px] text-zinc-400">
                  Direct YouTube & Viora+Music stream resolution with zero waiting
                </p>
              </div>
            </div>

            <button
              onClick={() => handleInstantPlay(query)}
              disabled={instantResolving || isResolvingVideo}
              className="flex items-center justify-center space-x-1.5 px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-bold transition-all shadow-md active:scale-95 flex-shrink-0"
            >
              {instantResolving || isResolvingVideo ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3 h-3 fill-current" />
              )}
              <span>Play "{query.trim()}"</span>
            </button>
          </div>
        )}
      </div>

      {/* Language Categories & Quick Playlists (Browsing Mode) */}
      {isBrowsingEmpty && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center space-x-1.5">
              <Flame className="w-3.5 h-3.5 text-white" />
              <span>Explore Music Catalog:</span>
            </span>
            <span className="text-[11px] text-zinc-500">
              Popular across all languages first
            </span>
          </div>

          {/* Language Selection Tabs */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setActiveBrowseTab('all_popular')}
              className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                activeBrowseTab === 'all_popular'
                  ? 'bg-white text-black border-white shadow-md'
                  : 'bg-white/[0.04] border-white/10 text-zinc-400 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Popular Across All Languages</span>
            </button>

            {prioritizedLanguages.map((lang, idx) => (
              <button
                key={lang}
                onClick={() => setActiveBrowseTab(lang)}
                className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                  activeBrowseTab === lang
                    ? 'bg-white text-black border-white shadow-md'
                    : 'bg-white/[0.04] border-white/10 text-zinc-400 hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                {idx === 0 && <TrendingUp className="w-3 h-3 text-amber-400" />}
                <span>{lang} Hits</span>
              </button>
            ))}

            <button
              onClick={() => setActiveBrowseTab('Lo-Fi')}
              className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                activeBrowseTab === 'Lo-Fi'
                  ? 'bg-white text-black border-white shadow-md'
                  : 'bg-white/[0.04] border-white/10 text-zinc-400 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              <Music2 className="w-3.5 h-3.5" />
              <span>Lo-Fi Chill</span>
            </button>
          </div>
        </div>
      )}

      {/* Quick Search Chips */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <span className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold mr-1 flex items-center space-x-1">
          <TrendingUp className="w-3 h-3 text-white" />
          <span>Quick Hits:</span>
        </span>
        {[
          'Kannazhaga',
          'Munbe Vaa',
          'Kesariya',
          'Hukum Thalaivar',
          'Blinding Lights',
          'Arabic Kuthu',
          'Clair de Lune',
          'lofi hip hop radio',
        ].map((song) => (
          <button
            key={song}
            type="button"
            onClick={() => {
              setQuery(song);
              handleInstantPlay(song);
            }}
            className="text-xs px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/15 hover:text-white border border-white/10 text-zinc-300 transition-colors flex items-center space-x-1"
          >
            <Play className="w-2.5 h-2.5 fill-current text-white" />
            <span>{song}</span>
          </button>
        ))}
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap gap-2 items-center text-xs pt-1">
        <div className="flex items-center space-x-1.5 text-zinc-400 mr-2">
          <Filter className="w-3.5 h-3.5 text-zinc-300" />
          <span className="font-semibold uppercase text-[10px] tracking-wider">Filter By:</span>
        </div>

        <select
          value={languageFilter}
          onChange={(e) => setLanguageFilter(e.target.value)}
          aria-label="Filter by Language"
          className="bg-[#0e0f14] border border-white/10 rounded-xl px-3 py-1.5 text-zinc-200 outline-none hover:border-white/30 cursor-pointer"
        >
          <option value="All">All Languages</option>
          {userLanguages.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
          <option value="Tamil">Tamil</option>
          <option value="English">English</option>
          <option value="Hindi">Hindi</option>
          <option value="Telugu">Telugu</option>
          <option value="Malayalam">Malayalam</option>
          <option value="Instrumental">Instrumental</option>
        </select>

        <select
          value={genreFilter}
          onChange={(e) => setGenreFilter(e.target.value)}
          aria-label="Filter by Genre"
          className="bg-[#0e0f14] border border-white/10 rounded-xl px-3 py-1.5 text-zinc-200 outline-none hover:border-white/30 cursor-pointer"
        >
          <option value="All">All Genres</option>
          <option value="Melody">Melody & Film</option>
          <option value="Pop">Pop</option>
          <option value="Synthwave">Synthwave / EDM</option>
          <option value="Classical">Classical</option>
          <option value="Lo-Fi">Lo-Fi & Chill</option>
          <option value="Rock">Rock</option>
        </select>

        <select
          value={versionType}
          onChange={(e) => setVersionType(e.target.value)}
          aria-label="Filter by Version Type"
          className="bg-[#0e0f14] border border-white/10 rounded-xl px-3 py-1.5 text-zinc-200 outline-none hover:border-white/30 cursor-pointer"
        >
          <option value="all">All Versions</option>
          <option value="original">Original Master</option>
          <option value="cover">Covers</option>
          <option value="acoustic">Acoustic / Unplugged</option>
          <option value="remix">Remixes</option>
        </select>
      </div>

      {/* Recent Searches (Shown when query is empty) */}
      {recentSearches.length > 0 && !query && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <div className="flex items-center space-x-1.5">
              <History className="w-3.5 h-3.5 text-zinc-300" />
              <span className="font-semibold uppercase text-[10px] tracking-wider">Recent Searches</span>
            </div>
            <button
              onClick={clearRecentSearches}
              className="text-[11px] text-zinc-500 hover:text-white underline"
            >
              Clear History
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recentSearches.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setQuery(s.query);
                  handleInstantPlay(s.query);
                }}
                className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/15 hover:text-white border border-white/10 text-zinc-300 text-xs transition-colors"
              >
                {s.query}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          IMMEDIATELY DISPLAYED RELATED SONGS LIST (Shown below search bar)
         ========================================================================= */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <div className="flex items-center space-x-2">
            <Music2 className="w-4 h-4 text-white" />
            <span className="font-bold text-white text-sm">
              {query.trim()
                ? `Related Songs for "${query.trim()}"`
                : activeBrowseTab === 'all_popular'
                ? 'Popular Across All Languages'
                : `${activeBrowseTab} Hits & Featured Songs`}
            </span>
            <span className="text-zinc-400 font-mono text-xs">
              ({displayedRelatedTracks.length} tracks)
            </span>
            {loading && (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-400 ml-1" />
            )}
          </div>
          <span className="text-[11px] text-zinc-500 hidden sm:inline">
            Tap any song to play immediately
          </span>
        </div>

        {displayedRelatedTracks.length > 0 ? (
          viewMode === 'list' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {displayedRelatedTracks.map((track, i) => (
                <div
                  key={`track-${track.id}-${i}`}
                  onClick={() => handleTrackSelect(track)}
                  className="group relative flex items-center justify-between p-3 rounded-2xl bg-[#0a0a0c]/85 hover:bg-white/10 border border-white/10 hover:border-white/30 transition-all cursor-pointer shadow-md min-h-[52px]"
                >
                  <div className="flex items-center space-x-3 truncate flex-1 min-w-0 pr-2">
                    {/* Cover Art with Instant Play Overlay */}
                    <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-zinc-900 border border-white/10 flex-shrink-0">
                      <img
                        src={track.coverUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80'}
                        alt={track.title}
                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Play className="w-4 h-4 fill-current text-white" />
                      </div>
                    </div>

                    {/* Metadata */}
                    <div className="truncate">
                      <div className="flex items-center space-x-2">
                        <h4 className="text-sm font-bold text-white truncate group-hover:text-zinc-100">
                          {track.title}
                        </h4>
                        {track.language && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/10 text-zinc-300 font-mono border border-white/10 flex-shrink-0">
                            {track.language}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 truncate">
                        {track.artist} {track.album ? `• ${track.album}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Actions (Touch-friendly 44px targets) */}
                  <div className="flex items-center space-x-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(track);
                      }}
                      className={`p-2 rounded-xl transition-colors ${
                        isFavorite(track.id.replace(/[^a-zA-Z0-9_-]/g, '_'))
                          ? 'text-rose-500'
                          : 'text-zinc-500 hover:text-white hover:bg-white/10'
                      }`}
                      title="Like song"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isFavorite(track.id.replace(/[^a-zA-Z0-9_-]/g, '_')) ? 'fill-current' : ''
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addToQueue(track);
                      }}
                      className="p-2 rounded-xl text-zinc-500 hover:text-white hover:bg-white/10 transition-colors"
                      title="Add to queue"
                    >
                      <Plus className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTrackSelect(track);
                      }}
                      className="p-2 rounded-xl bg-white text-black hover:bg-zinc-200 transition-colors shadow-sm ml-1"
                      title="Play song"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {displayedRelatedTracks.map((track, i) => (
                <TrackCard key={`search-grid-${track.id}-${i}`} track={track} playlistContext={displayedRelatedTracks} />
              ))}
            </div>
          )
        ) : loading ? (
          <div className="py-20 text-center space-y-3">
            <span className="inline-block w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            <p className="text-xs text-zinc-400">Searching sound streams for "{query}"...</p>
          </div>
        ) : (
          <div className="py-12 text-center space-y-4 rounded-3xl bg-[#0a0a0c] border border-white/10 p-8 max-w-lg mx-auto">
            <Sparkles className="w-10 h-10 text-white mx-auto animate-pulse" />
            <div>
              <h3 className="text-base font-bold text-white">Stream Any Song</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Click below to instantly resolve and play "{query}" on Viora+Music!
              </p>
            </div>
            {query.trim() && (
              <button
                onClick={() => handleInstantPlay(query)}
                disabled={instantResolving || isResolvingVideo}
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-bold shadow-lg transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play "{query}" Now</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
