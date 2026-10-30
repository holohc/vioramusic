import { apiFetch } from "../utils/apiClient";
import React, { useState, useEffect, useMemo } from 'react';
import { Track } from '../types';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { TrackCard } from '../components/TrackCard';
import { TrackItem } from '../components/TrackItem';
import { VERIFIED_CATALOG } from '../../server/musicCatalog';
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
  const { recentSearches, addRecentSearch, clearRecentSearches, mostPlayedLanguages } = useLibrary();
  const { resolveAndPlay, isResolvingVideo, playTrack } = usePlayer();

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<Track[]>(() => VERIFIED_CATALOG.slice(0, 20));
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [instantResolving, setInstantResolving] = useState(false);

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

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      performSearch(initialQuery);
    } else {
      performSearch('');
    }
  }, [initialQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      performSearch(query);
    }, 250);

    return () => clearTimeout(timer);
  }, [query, languageFilter, genreFilter, versionType, activeBrowseTab]);

  const performSearch = async (searchTerm: string) => {
    const cleanSearch = searchTerm.trim().toLowerCase();

    // 1. Instant local catalog filter so music list displays with 0ms lag
    let localMatches = VERIFIED_CATALOG;
    if (cleanSearch) {
      localMatches = VERIFIED_CATALOG.filter(
        (t) =>
          t.title.toLowerCase().includes(cleanSearch) ||
          t.artist.toLowerCase().includes(cleanSearch) ||
          t.album?.toLowerCase().includes(cleanSearch) ||
          t.language.toLowerCase().includes(cleanSearch) ||
          t.genre.toLowerCase().includes(cleanSearch)
      );
    } else if (activeBrowseTab !== 'all_popular') {
      localMatches = VERIFIED_CATALOG.filter(
        (t) => t.language.toLowerCase() === activeBrowseTab.toLowerCase()
      );
    }

    if (languageFilter !== 'All') {
      localMatches = localMatches.filter(
        (t) => t.language.toLowerCase() === languageFilter.toLowerCase()
      );
    }
    if (genreFilter !== 'All') {
      localMatches = localMatches.filter((t) =>
        t.genre.toLowerCase().includes(genreFilter.toLowerCase())
      );
    }
    if (versionType !== 'all') {
      localMatches = localMatches.filter((t) => t.versionType === versionType);
    }

    if (localMatches.length > 0) {
      setResults(localMatches);
    }

    // 2. Fetch serverless search API in background for additional dynamic streams
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (cleanSearch) {
        params.set('q', cleanSearch);
      } else if (activeBrowseTab !== 'all_popular') {
        params.set('language', activeBrowseTab);
      }

      if (languageFilter !== 'All') params.set('language', languageFilter);
      if (genreFilter !== 'All') params.set('genre', genreFilter);
      if (versionType !== 'all') params.set('versionType', versionType);

      const res = await apiFetch(`/api/music/search?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        const rawTracks: Track[] = data.tracks || [];
        const seen = new Set<string>();
        const combined: Track[] = [];

        // Prioritize dynamic server hits then catalog tracks
        for (const t of rawTracks) {
          if (!seen.has(t.id)) {
            seen.add(t.id);
            combined.push(t);
          }
        }
        for (const t of localMatches) {
          if (!seen.has(t.id)) {
            seen.add(t.id);
            combined.push(t);
          }
        }

        if (combined.length > 0) {
          setResults(combined);
        }
        if (cleanSearch) {
          addRecentSearch(searchTerm.trim(), 'Music Search');
        }
      }
    } catch (e) {
      console.warn('Search API request error (fallback applied):', e);
    } finally {
      setLoading(false);
    }
  };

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

  const isBrowsingEmpty = !query.trim();

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-8">
      {/* Search Header - Transparent B&W Minimalism */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center space-x-2.5">
          <span>Search & Music List</span>
          <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white/10 text-white border border-white/20 font-mono font-medium">
            Zero-Lag Play
          </span>
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Explore curated music lists, search any song across all languages, and play instantly in background.
        </p>
      </div>

      {/* Main Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleInstantPlay();
        }}
        className="relative flex items-center rounded-2xl bg-[#0a0a0c]/90 backdrop-blur-2xl border border-white/15 focus-within:border-white/50 shadow-2xl transition-all p-2"
      >
        <Search className="w-5 h-5 text-zinc-400 ml-3 mr-2 flex-shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search any song title (e.g. Kannazhaga, Munbe Vaa, Kesariya, Shape of You) or paste YouTube link..."
          className="flex-1 bg-transparent py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none"
        />

        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors mr-1"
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
          className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 disabled:opacity-40 text-black text-xs font-semibold shadow-lg transition-all flex-shrink-0"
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

      {/* Language Categories & Quick Playlists */}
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
            {/* Global Popular First */}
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

            {/* Then User's Chosen Languages */}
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
          <span>Quick Play:</span>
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

      {/* Recent Searches */}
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

      {/* Music List Section - Organized, High-Speed & Playable */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <div className="flex items-center space-x-2">
            <Music2 className="w-4 h-4 text-white" />
            <span className="font-semibold text-white">
              {query.trim()
                ? `Results for "${query.trim()}"`
                : activeBrowseTab === 'all_popular'
                ? 'Popular Across All Languages'
                : `${activeBrowseTab} Hits & Featured Songs`}
            </span>
            <span className="text-zinc-500 font-mono text-[11px]">
              ({results.length} songs)
            </span>
          </div>
          <span className="text-[11px] text-zinc-500 hidden sm:inline">
            Click any track to play instantly
          </span>
        </div>

        {results.length > 0 ? (
          viewMode === 'list' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {results.map((track, i) => (
                <div key={`search-list-${track.id}-${i}`} className="relative group">
                  <TrackItem track={track} index={i} playlistContext={results} />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {results.map((track, i) => (
                <TrackCard key={`search-grid-${track.id}-${i}`} track={track} playlistContext={results} />
              ))}
            </div>
          )
        ) : loading ? (
          <div className="py-20 text-center space-y-3">
            <span className="inline-block w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            <p className="text-xs text-zinc-400">Loading music list...</p>
          </div>
        ) : (
          <div className="py-16 text-center space-y-4 rounded-3xl bg-[#0a0a0c] border border-white/10 p-8 max-w-lg mx-auto">
            <Sparkles className="w-10 h-10 text-white mx-auto animate-pulse" />
            <div>
              <h3 className="text-base font-bold text-white">Find Any Song</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Enter any song title or artist above to play immediately in Viora+Music!
              </p>
            </div>
            {query.trim() && (
              <button
                onClick={() => handleInstantPlay(query)}
                disabled={instantResolving}
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold shadow-lg transition-colors"
              >
                <span>Play "{query}"</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
