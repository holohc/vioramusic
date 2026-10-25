import React, { useState, useEffect } from 'react';
import { Track } from '../types';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { TrackCard } from '../components/TrackCard';
import { TrackItem } from '../components/TrackItem';
import {
  Search,
  Mic,
  X,
  Filter,
  Radio,
  Youtube,
  History,
  Grid,
  List,
  Sparkles,
  Play,
  Loader2,
  Tv,
  ExternalLink,
} from 'lucide-react';

interface SearchViewProps {
  onOpenVoiceSearch: () => void;
  onNavigateToViora: (prompt?: string) => void;
  initialQuery?: string;
}

export const SearchView: React.FC<SearchViewProps> = ({
  onOpenVoiceSearch,
  onNavigateToViora,
  initialQuery = '',
}) => {
  const { recentSearches, addRecentSearch, clearRecentSearches } = useLibrary();
  const { resolveAndPlay, isResolvingVideo, playTrack, setVideoContainerState } = usePlayer();

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [instantResolving, setInstantResolving] = useState(false);

  // Filters
  const [language, setLanguage] = useState('All');
  const [genre, setGenre] = useState('All');
  const [mood, setMood] = useState('All');
  const [versionType, setVersionType] = useState('all');
  const [provider, setProvider] = useState<'all' | 'youtube' | 'licensed_audio'>('all');

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      performSearch(initialQuery);
    } else {
      performSearch('');
    }
  }, [initialQuery]);

  // Debounced search trigger when query or filters change
  useEffect(() => {
    const timer = setTimeout(() => {
      performSearch(query);
    }, 300);

    return () => clearTimeout(timer);
  }, [query, language, genre, mood, versionType, provider]);

  const performSearch = async (searchTerm: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchTerm.trim()) params.set('q', searchTerm.trim());
      if (language !== 'All') params.set('language', language);
      if (genre !== 'All') params.set('genre', genre);
      if (mood !== 'All') params.set('mood', mood);
      if (versionType !== 'all') params.set('versionType', versionType);
      if (provider !== 'all') params.set('provider', provider);

      const res = await fetch(`/api/music/search?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data.tracks || []);
        if (searchTerm.trim()) {
          addRecentSearch(searchTerm.trim(), 'Music Search');
        }
      }
    } catch (e) {
      console.warn('Search request error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleInstantPlay = async (targetQuery?: string) => {
    const text = (targetQuery || query).trim();
    if (!text) return;
    setInstantResolving(true);
    try {
      await resolveAndPlay(text, language !== 'All' ? language : undefined);
      addRecentSearch(text, 'Instant Video Play');
    } catch (err) {
      console.warn('Instant play resolution error:', err);
    } finally {
      setInstantResolving(false);
    }
  };

  const handleRecentSearchClick = (qText: string) => {
    setQuery(qText);
  };

  const clearQuery = () => {
    setQuery('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-24">
      {/* Search Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center space-x-2">
          <span>Music Search & Video Container</span>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-red-950/80 text-red-400 border border-red-500/30 font-mono font-medium">
            YouTube + Gemini
          </span>
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Give any song title or paste a YouTube link. Gemini extracts the real YouTube video and plays immediately in the video container!
        </p>
      </div>

      {/* Main Search & Instant Play Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleInstantPlay();
        }}
        className="relative flex items-center rounded-2xl bg-[#10121b] border border-white/10 focus-within:border-violet-500/50 shadow-xl transition-all p-2"
      >
        <Search className="w-5 h-5 text-zinc-400 ml-3 mr-2 flex-shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Give any song title (e.g. Kannazhaga, Munbe Vaa, Shape of You) or paste YouTube video link..."
          className="flex-1 bg-transparent py-2.5 text-sm sm:text-base text-white placeholder:text-zinc-500 outline-none"
        />

        {query && (
          <button
            type="button"
            onClick={clearQuery}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors mr-1"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenVoiceSearch}
          className="p-2.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 border border-violet-500/30 transition-colors mr-1"
          title="Voice Search"
        >
          <Mic className="w-4 h-4" />
        </button>

        {/* Instant Play with Gemini Button */}
        <button
          type="submit"
          disabled={!query.trim() || instantResolving || isResolvingVideo}
          className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 via-violet-600 to-indigo-600 hover:from-red-500 hover:to-indigo-500 disabled:opacity-40 text-white text-xs font-semibold shadow-lg shadow-violet-900/30 transition-all flex-shrink-0"
        >
          {instantResolving || isResolvingVideo ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span className="hidden sm:inline">Extracting...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <Play className="w-3 h-3 fill-current ml-0.5" />
              <span className="hidden sm:inline">Play with Gemini</span>
            </>
          )}
        </button>

        <div className="hidden sm:flex items-center space-x-1 pl-2 border-l border-white/5 ml-1">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`p-2 rounded-xl transition-colors ${
              viewMode === 'list' ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-white'
            }`}
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded-xl transition-colors ${
              viewMode === 'grid' ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-white'
            }`}
          >
            <Grid className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Instant Video Play Quick Chips */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <span className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold mr-1 flex items-center space-x-1">
          <Tv className="w-3 h-3 text-red-400" />
          <span>Quick Video Discovery:</span>
        </span>
        {[
          'Kannazhaga',
          'Munbe Vaa',
          'Kesariya',
          'Hukum Thalaivar',
          'Blinding Lights',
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
            className="text-xs px-3 py-1 rounded-xl bg-white/[0.04] hover:bg-red-950/40 hover:text-red-300 hover:border-red-500/30 border border-white/5 text-zinc-300 transition-colors flex items-center space-x-1"
          >
            <Play className="w-2.5 h-2.5 fill-current text-red-400" />
            <span>{song}</span>
          </button>
        ))}
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap gap-2 items-center text-xs pt-1">
        <div className="flex items-center space-x-1.5 text-zinc-400 mr-2">
          <Filter className="w-3.5 h-3.5 text-violet-400" />
          <span className="font-semibold uppercase text-[10px] tracking-wider">Filters:</span>
        </div>

        {/* Language Filter */}
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="bg-[#12141e] border border-white/10 rounded-xl px-3 py-1.5 text-zinc-200 outline-none hover:border-violet-500/40 cursor-pointer"
        >
          <option value="All">All Languages</option>
          <option value="Tamil">Tamil</option>
          <option value="Hindi">Hindi</option>
          <option value="Telugu">Telugu</option>
          <option value="Malayalam">Malayalam</option>
          <option value="English">English</option>
          <option value="Instrumental">Instrumental</option>
        </select>

        {/* Version Filter */}
        <select
          value={versionType}
          onChange={(e) => setVersionType(e.target.value)}
          className="bg-[#12141e] border border-white/10 rounded-xl px-3 py-1.5 text-zinc-200 outline-none hover:border-violet-500/40 cursor-pointer"
        >
          <option value="all">All Versions</option>
          <option value="original">Original Master</option>
          <option value="cover">Covers</option>
          <option value="acoustic">Acoustic / Unplugged</option>
          <option value="remix">Remixes</option>
          <option value="instrumental">Instrumentals</option>
        </select>

        {/* Provider Source Filter */}
        <select
          value={provider}
          onChange={(e) => setProvider(e.target.value as any)}
          className="bg-[#12141e] border border-white/10 rounded-xl px-3 py-1.5 text-zinc-200 outline-none hover:border-violet-500/40 cursor-pointer"
        >
          <option value="all">All Providers</option>
          <option value="youtube">YouTube Videos</option>
          <option value="licensed_audio">Licensed Background Audio</option>
        </select>

        {/* Mood Filter */}
        <select
          value={mood}
          onChange={(e) => setMood(e.target.value)}
          className="bg-[#12141e] border border-white/10 rounded-xl px-3 py-1.5 text-zinc-200 outline-none hover:border-violet-500/40 cursor-pointer"
        >
          <option value="All">All Moods</option>
          <option value="Calm">Calm</option>
          <option value="Romantic">Romantic</option>
          <option value="Emotional">Emotional</option>
          <option value="Focus">Focus</option>
          <option value="Workout">Workout</option>
          <option value="Sleep">Sleep</option>
        </select>
      </div>

      {/* Recent Searches */}
      {recentSearches.length > 0 && !query && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <div className="flex items-center space-x-1.5">
              <History className="w-3.5 h-3.5 text-violet-400" />
              <span className="font-semibold uppercase text-[10px] tracking-wider">Recent Searches</span>
            </div>
            <button
              onClick={clearRecentSearches}
              className="text-[11px] text-zinc-500 hover:text-rose-400 underline"
            >
              Clear History
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recentSearches.map((s) => (
              <button
                key={s.id}
                onClick={() => handleRecentSearchClick(s.query)}
                className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-violet-950/40 hover:text-violet-300 border border-white/5 text-zinc-300 text-xs transition-colors"
              >
                {s.query}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results Section */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>
            {loading ? 'Searching sound archives...' : `Found ${results.length} playable track${results.length === 1 ? '' : 's'}`}
          </span>
          {results.length > 0 && (
            <span className="text-[11px] text-zinc-500">
              Click any song or video to play immediately in the video container
            </span>
          )}
        </div>

        {loading ? (
          <div className="py-20 text-center space-y-3">
            <span className="inline-block w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin"></span>
            <p className="text-xs text-zinc-400">Querying real audio streams and official video sources with Gemini...</p>
          </div>
        ) : results.length > 0 ? (
          viewMode === 'list' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {results.map((track, i) => (
                <div key={track.id} className="relative group">
                  <TrackItem track={track} index={i} playlistContext={results} />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {results.map((track) => (
                <TrackCard key={track.id} track={track} playlistContext={results} />
              ))}
            </div>
          )
        ) : (
          <div className="py-16 text-center space-y-4 rounded-3xl bg-[#0f1118] border border-white/5 p-8 max-w-lg mx-auto">
            <Tv className="w-10 h-10 text-red-500/70 mx-auto" />
            <div>
              <h3 className="text-base font-bold text-white">Extract & Play with Gemini</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Enter any song title above and let Gemini extract the YouTube link and play it immediately inside the Viora+Music video container!
              </p>
            </div>
            <button
              onClick={() => handleInstantPlay(query)}
              disabled={!query.trim() || instantResolving}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-violet-600 hover:from-red-500 hover:to-violet-500 text-white text-xs font-semibold shadow-lg shadow-violet-900/40 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Extract & Play "{query || 'Song'}" in Video Container</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
