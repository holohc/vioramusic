import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ViewType, Track } from '../types';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { VERIFIED_CATALOG } from '../../server/musicCatalog';
import {
  Menu,
  Search,
  Mic,
  Sparkles,
  LogIn,
  LogOut,
  Loader2,
  Play,
  Pause,
  Heart,
  Globe,
  Music2,
  User as UserIcon,
  ChevronDown,
  Radio,
  ArrowRight,
  X,
} from 'lucide-react';

interface NavbarProps {
  onOpenMobileSidebar: () => void;
  onOpenVoiceSearch: () => void;
  onNavigate: (view: ViewType) => void;
  onOpenLanguageModal: () => void;
  userLanguages: string[];
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenMobileSidebar,
  onOpenVoiceSearch,
  onNavigate,
  onOpenLanguageModal,
  userLanguages,
}) => {
  const { user, userProfile, signIn, signOutUser, loading: authLoading } = useAuth();
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    togglePlayPause,
    playTrack,
    resolveAndPlay,
    isResolvingVideo,
  } = usePlayer();
  const { favorites, recentlyPlayedTracks } = useLibrary();

  const [navQuery, setNavQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Format seconds to mm:ss
  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds <= 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Instant live catalog & related search matching
  const matchingTracks = useMemo(() => {
    const q = navQuery.trim().toLowerCase();
    if (!q) return [];

    return VERIFIED_CATALOG.filter((t) => {
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        (t.album && t.album.toLowerCase().includes(q)) ||
        t.language.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q)
      );
    }).sort((a, b) => {
      // Prioritize exact or prefix title match
      const aTitle = a.title.toLowerCase();
      const bTitle = b.title.toLowerCase();
      if (aTitle.startsWith(q) && !bTitle.startsWith(q)) return -1;
      if (!aTitle.startsWith(q) && bTitle.startsWith(q)) return 1;

      // Then prioritize user's selected languages
      const aLangMatch = userLanguages.some((l) => l.toLowerCase() === a.language.toLowerCase());
      const bLangMatch = userLanguages.some((l) => l.toLowerCase() === b.language.toLowerCase());
      if (aLangMatch && !bLangMatch) return -1;
      if (!aLangMatch && bLangMatch) return 1;

      return 0;
    }).slice(0, 6);
  }, [navQuery, userLanguages]);

  const handleSearchSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = navQuery.trim();
    if (!clean) return;

    setLoading(true);
    setSearchDropdownOpen(false);
    try {
      await resolveAndPlay(clean, userLanguages[0] || userProfile?.primaryLanguage);
      setNavQuery('');
    } catch (err) {
      console.warn('Navbar direct resolve failed, navigating to search view:', err);
      onNavigate('search');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTrack = (track: Track) => {
    playTrack(track, [track, ...matchingTracks]);
    setNavQuery('');
    setSearchDropdownOpen(false);
  };

  // Last played song fallback when nothing is actively loaded
  const lastPlayedTrack: Track | undefined = !currentTrack && recentlyPlayedTracks.length > 0
    ? recentlyPlayedTracks[0]
    : undefined;

  return (
    <header className="sticky top-0 z-30 w-full h-16 bg-[#08090e]/95 backdrop-blur-2xl border-b border-white/5 flex items-center justify-between px-3 sm:px-5 gap-2">
      {/* Left: Mobile Menu & Brand Pill */}
      <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
        <button
          onClick={onOpenMobileSidebar}
          className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 lg:hidden transition-colors"
          title="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div
          onClick={() => onNavigate('home')}
          className="flex items-center space-x-2 cursor-pointer group"
        >
          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-violet-950/40">
            <Music2 className="w-4 h-4" />
          </div>
          <span className="font-extrabold text-sm sm:text-base tracking-tight text-white group-hover:text-violet-400 transition-colors">
            Viora<span className="text-violet-400">+</span>Music
          </span>
        </div>

        {/* 4 Languages Selector Trigger */}
        <button
          onClick={onOpenLanguageModal}
          className="hidden xl:flex items-center space-x-1.5 px-2.5 py-1 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/5 text-zinc-300 text-xs transition-colors"
          title="Configure your 4 music discovery languages"
        >
          <Globe className="w-3.5 h-3.5 text-cyan-400" />
          <span className="font-medium truncate max-w-[130px]">
            {userLanguages.slice(0, 3).join(', ')}
            {userLanguages.length > 3 ? ` +${userLanguages.length - 3}` : ''}
          </span>
        </button>
      </div>

      {/* Center 1: Live Playing Time & Last Playing Song Widget */}
      <div className="hidden lg:flex items-center space-x-2 px-3 py-1.5 rounded-2xl bg-white/[0.03] border border-white/5 max-w-xs flex-shrink-0">
        {currentTrack ? (
          <>
            <button
              onClick={togglePlayPause}
              className="w-7 h-7 rounded-xl bg-violet-600/30 hover:bg-violet-600/50 text-violet-300 border border-violet-500/30 flex items-center justify-center transition-all flex-shrink-0"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
            </button>
            <div className="min-w-0 pr-1 truncate">
              <p className="text-[11px] font-bold text-white truncate leading-tight">
                {currentTrack.title}
              </p>
              <div className="flex items-center space-x-1.5 text-[10px] text-zinc-400 font-mono">
                <span className="text-violet-300 font-semibold">{formatTime(currentTime)}</span>
                <span className="text-zinc-600">/</span>
                <span>{formatTime(duration)}</span>
                <span className="text-zinc-500 truncate max-w-[65px]">• {currentTrack.artist}</span>
              </div>
            </div>
          </>
        ) : lastPlayedTrack ? (
          <>
            <button
              onClick={() => playTrack(lastPlayedTrack)}
              className="w-7 h-7 rounded-xl bg-white/5 hover:bg-violet-600 hover:text-white text-zinc-300 border border-white/10 flex items-center justify-center transition-all flex-shrink-0"
              title="Resume last playing song"
            >
              <Play className="w-3.5 h-3.5 fill-current ml-0.5 text-violet-400" />
            </button>
            <div className="min-w-0 pr-1 truncate">
              <span className="text-[9px] uppercase tracking-wider text-violet-400 font-bold block">
                Last Playing:
              </span>
              <p className="text-[11px] font-medium text-zinc-300 truncate leading-tight">
                {lastPlayedTrack.title}
              </p>
            </div>
          </>
        ) : (
          <div className="flex items-center space-x-1.5 text-zinc-400 text-xs py-0.5">
            <Radio className="w-3.5 h-3.5 text-violet-400 animate-pulse" />
            <span className="text-[11px]">Ready to play</span>
          </div>
        )}
      </div>

      {/* Center 2: Advanced Interactive Search Bar with Live Typeahead Dropdown */}
      <div ref={searchContainerRef} className="relative flex items-center space-x-2 flex-1 max-w-sm sm:max-w-md mx-1 sm:mx-2">
        <form
          onSubmit={handleSearchSubmit}
          className="flex-1 flex items-center px-3 py-1.5 rounded-xl bg-white/[0.04] focus-within:bg-white/[0.08] border border-white/5 focus-within:border-violet-500/40 text-xs text-zinc-200 transition-all shadow-inner"
        >
          <Search className="w-3.5 h-3.5 text-zinc-500 mr-2 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={navQuery}
            onFocus={() => setSearchDropdownOpen(true)}
            onChange={(e) => {
              setNavQuery(e.target.value);
              setSearchDropdownOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setSearchDropdownOpen(false);
              }
            }}
            placeholder="Search songs, artists, lyrics, or YouTube..."
            className="flex-1 bg-transparent py-1 text-xs text-white placeholder:text-zinc-500 outline-none"
          />

          {navQuery.trim() && (
            <button
              type="button"
              onClick={() => {
                setNavQuery('');
                setSearchDropdownOpen(false);
              }}
              className="p-1 text-zinc-500 hover:text-white transition-colors mr-1"
            >
              <X className="w-3 h-3" />
            </button>
          )}

          {navQuery.trim() && (
            <button
              type="submit"
              disabled={loading || isResolvingVideo}
              className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-red-600 to-violet-600 hover:from-red-500 hover:to-violet-500 text-white text-[11px] font-semibold transition-all ml-1 shadow-sm flex-shrink-0"
            >
              {loading || isResolvingVideo ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <>
                  <Play className="w-2.5 h-2.5 fill-current" />
                  <span>Play</span>
                </>
              )}
            </button>
          )}
        </form>

        <button
          onClick={onOpenVoiceSearch}
          className="p-2 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 border border-violet-500/30 transition-all flex items-center justify-center shadow-sm flex-shrink-0"
          title="Voice Search"
        >
          <Mic className="w-4 h-4 text-violet-400" />
        </button>

        {/* Live Search Results Dropdown Overlay */}
        {searchDropdownOpen && navQuery.trim().length > 0 && (
          <div className="absolute top-full left-0 right-10 mt-2 bg-[#0d0f18]/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="px-3.5 py-2 border-b border-white/5 flex items-center justify-between text-[11px] text-zinc-400">
              <span className="font-semibold text-white">Matching Songs in Viora</span>
              <span className="text-[10px] text-violet-400 font-mono">Instant 1-Click Play</span>
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-white/5">
              {matchingTracks.length > 0 ? (
                matchingTracks.map((track, i) => (
                  <div
                    key={`nav-match-${track.id}-${i}`}
                    onClick={() => handleSelectTrack(track)}
                    className="flex items-center justify-between px-3.5 py-2.5 hover:bg-white/[0.06] cursor-pointer group transition-colors"
                  >
                    <div className="flex items-center space-x-3 min-w-0 pr-2">
                      <img
                        src={track.coverUrl}
                        alt=""
                        className="w-9 h-9 rounded-lg object-cover flex-shrink-0 bg-zinc-900 border border-white/10"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate group-hover:text-violet-300 transition-colors">
                          {track.title}
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate">
                          {track.artist} {track.album ? `• ${track.album}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 flex-shrink-0">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-violet-950/60 text-violet-300 border border-violet-500/20 font-mono">
                        {track.language}
                      </span>
                      <button
                        className="w-7 h-7 rounded-full bg-violet-600/30 group-hover:bg-violet-600 text-white flex items-center justify-center transition-colors"
                        title="Play now"
                      >
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-xs text-zinc-400">
                  <p>No local catalog matches for "{navQuery}".</p>
                  <p className="text-[11px] text-zinc-500 mt-1">
                    Press "Play" or use Viora AI to instantly find and play this song online!
                  </p>
                </div>
              )}
            </div>

            {/* Instant Online Search / Resolve Action */}
            <div className="p-2 bg-white/[0.02] border-t border-white/5">
              <button
                onClick={() => handleSearchSubmit()}
                disabled={loading || isResolvingVideo}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 border border-violet-500/30 text-xs font-medium transition-colors"
              >
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                  <span>Search YouTube online for "{navQuery}"</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right: Favorites & Google Profile (Video container button cleanly moved to PlayerBar alone) */}
      <div className="flex items-center space-x-1.5 sm:space-x-2.5 flex-shrink-0">
        {/* Favorites Quick Button */}
        <button
          onClick={() => onNavigate('favorites')}
          className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.03] hover:bg-rose-950/30 hover:border-rose-500/30 border border-white/5 text-zinc-300 hover:text-rose-400 transition-colors"
          title="Favorites & Liked Songs"
        >
          <Heart className="w-3.5 h-3.5 text-rose-500 fill-current" />
          <span className="hidden sm:inline-block text-xs font-semibold">Favorites</span>
          {favorites.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-300 font-mono font-bold">
              {favorites.length}
            </span>
          )}
        </button>

        {/* Ask Viora Assistant Shortcut */}
        <button
          onClick={() => onNavigate('viora')}
          className="hidden md:flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-md shadow-violet-950/40 transition-all"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Ask Viora</span>
        </button>

        {/* Real-Time Google Account Profile */}
        <div className="relative">
          {user ? (
            <div>
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center space-x-1.5 p-1 rounded-full hover:bg-white/10 transition-colors border border-violet-500/30"
                title={`${user.displayName || user.email} (Google Account)`}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-violet-600 text-white font-bold flex items-center justify-center text-xs">
                    {user.displayName?.charAt(0) || user.email?.charAt(0) || 'U'}
                  </div>
                )}
                <ChevronDown className="w-3 h-3 text-zinc-400 mr-1 hidden sm:block" />
              </button>

              {/* Profile Dropdown */}
              {profileDropdownOpen && (
                <div
                  onMouseLeave={() => setProfileDropdownOpen(false)}
                  className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#0f111a] border border-white/10 shadow-2xl p-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-150 space-y-1"
                >
                  <div className="px-3 py-2 border-b border-white/5">
                    <p className="font-semibold text-white truncate">{user.displayName || 'Viora User'}</p>
                    <p className="text-[11px] text-zinc-400 truncate">{user.email}</p>
                    <div className="flex items-center space-x-1.5 mt-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      <span className="text-[10px] text-emerald-400 font-medium">Firestore Real-Time Sync</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      onOpenLanguageModal();
                    }}
                    className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl hover:bg-white/5 text-zinc-300 hover:text-white transition-colors"
                  >
                    <Globe className="w-3.5 h-3.5 text-cyan-400" />
                    <span>My 4 Music Languages</span>
                  </button>

                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      onNavigate('favorites');
                    }}
                    className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl hover:bg-white/5 text-zinc-300 hover:text-white transition-colors"
                  >
                    <Heart className="w-3.5 h-3.5 text-rose-400" />
                    <span>Liked Songs ({favorites.length})</span>
                  </button>

                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      onNavigate('settings');
                    }}
                    className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl hover:bg-white/5 text-zinc-300 hover:text-white transition-colors"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-violet-400" />
                    <span>Account & Preferences</span>
                  </button>

                  <div className="pt-1 border-t border-white/5">
                    <button
                      onClick={async () => {
                        setProfileDropdownOpen(false);
                        await signOutUser();
                      }}
                      className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl hover:bg-rose-950/40 text-rose-400 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={signIn}
              disabled={authLoading}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-violet-600/90 to-indigo-600/90 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold border border-violet-500/30 transition-all shadow-md shadow-violet-950/40"
            >
              {authLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogIn className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Google Sign In</span>
              <span className="sm:hidden">Login</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
