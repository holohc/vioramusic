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
  AlertTriangle,
  Command,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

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
  const {
    user,
    signIn,
    signOutUser,
    continueAsGuest,
    loading: authLoading,
    authError,
    clearAuthError,
  } = useAuth();

  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    togglePlayPause,
    playTrack,
    resolveAndPlay,
    isResolvingVideo,
    analyzeAndPlayUserTaste,
    isAnalyzingTaste,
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
    })
      .sort((a, b) => {
        const aTitle = a.title.toLowerCase();
        const bTitle = b.title.toLowerCase();
        if (aTitle.startsWith(q) && !bTitle.startsWith(q)) return -1;
        if (!aTitle.startsWith(q) && bTitle.startsWith(q)) return 1;

        const aLangMatch = userLanguages.some((l) => l.toLowerCase() === a.language.toLowerCase());
        const bLangMatch = userLanguages.some((l) => l.toLowerCase() === b.language.toLowerCase());
        if (aLangMatch && !bLangMatch) return -1;
        if (!aLangMatch && bLangMatch) return 1;

        return 0;
      })
      .slice(0, 6);
  }, [navQuery, userLanguages]);

  const handleSearchSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = navQuery.trim();
    if (!clean) return;

    setLoading(true);
    setSearchDropdownOpen(false);
    try {
      await resolveAndPlay(clean, userLanguages[0]);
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

  const lastPlayedTrack: Track | undefined =
    !currentTrack && recentlyPlayedTracks.length > 0 ? recentlyPlayedTracks[0] : undefined;

  return (
    <div className="sticky top-0 z-30 w-full flex flex-col">
      {/* Non-blocking Firebase Auth Error Banner */}
      {authError && (
        <div className="w-full bg-black/95 border-b border-white/20 px-4 py-2.5 flex items-center justify-between text-xs text-zinc-200 animate-in fade-in duration-200">
          <div className="flex items-center space-x-2.5 pr-2">
            <AlertTriangle className="w-4 h-4 text-zinc-300 flex-shrink-0" />
            <p className="line-clamp-1">{authError}</p>
          </div>
          <div className="flex items-center space-x-2 flex-shrink-0">
            <button
              onClick={() => {
                continueAsGuest();
                clearAuthError();
              }}
              className="px-2.5 py-1 rounded-lg bg-white text-black font-semibold text-[11px] hover:bg-zinc-200 transition-colors"
            >
              Continue as Guest
            </button>
            <button
              onClick={clearAuthError}
              className="p-1 text-zinc-400 hover:text-white rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Transparent Black & White Navbar */}
      <header className="w-full h-16 bg-black/90 backdrop-blur-2xl border-b border-white/10 flex items-center justify-between px-3 sm:px-5 gap-2 will-change-transform gpu-accelerated">
        {/* Left: Mobile Menu & Brand Pill */}
        <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
          <button
            onClick={onOpenMobileSidebar}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 lg:hidden transition-colors"
            title="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div
            onClick={() => onNavigate('home')}
            className="flex items-center space-x-2.5 cursor-pointer group select-none"
          >
            <div className="w-8 h-8 rounded-xl bg-white text-black flex items-center justify-center font-bold text-xs shadow-md shadow-white/10 transition-transform group-hover:scale-105">
              <Music2 className="w-4.5 h-4.5 text-black" />
            </div>
            <span className="font-extrabold text-base tracking-tight text-white group-hover:text-zinc-200 transition-colors">
              Viora<span className="text-zinc-400">+</span>Music
            </span>
          </div>
        </div>

        {/* Center: Advanced Clean Interactive Search Bar with Live Typeahead Dropdown */}
        <div
          ref={searchContainerRef}
          className="relative flex items-center space-x-2 flex-1 max-w-xl mx-2 sm:mx-6"
        >
          <form
            onSubmit={handleSearchSubmit}
            className="w-full flex items-center px-3.5 py-2 rounded-2xl bg-white/[0.06] focus-within:bg-white/[0.09] border border-white/10 focus-within:border-white/30 text-xs text-zinc-200 transition-all shadow-inner"
          >
            <Search className="w-4 h-4 text-zinc-400 mr-2.5 flex-shrink-0" />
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
              placeholder="Search tracks, artists, albums, or paste YouTube link..."
              className="flex-1 bg-transparent py-0.5 text-xs text-white placeholder:text-zinc-500 outline-none"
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
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* In-bar Voice Search Trigger */}
            <button
              type="button"
              onClick={onOpenVoiceSearch}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors mr-1"
              title="Voice Search (Press V)"
            >
              <Mic className="w-3.5 h-3.5" />
            </button>

            {navQuery.trim() && (
              <button
                type="submit"
                disabled={loading || isResolvingVideo}
                className="flex items-center space-x-1 px-3 py-1 rounded-xl bg-white text-black hover:bg-zinc-200 text-[11px] font-semibold transition-all ml-1 shadow-sm flex-shrink-0"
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

          {/* Live Search Results Dropdown Overlay */}
          {searchDropdownOpen && navQuery.trim().length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-black/95 backdrop-blur-2xl border border-white/15 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-3.5 py-2 border-b border-white/10 flex items-center justify-between text-[11px] text-zinc-400">
                <span className="font-semibold text-white">Matching Songs in Catalog</span>
                <span className="text-[10px] text-zinc-400 font-mono">1-Click Play</span>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-white/5">
                {matchingTracks.length > 0 ? (
                  matchingTracks.map((track, i) => (
                    <div
                      key={`nav-match-${track.id}-${i}`}
                      onClick={() => handleSelectTrack(track)}
                      className="flex items-center justify-between px-3.5 py-2.5 hover:bg-white/10 cursor-pointer group transition-colors"
                    >
                      <div className="flex items-center space-x-3 min-w-0 pr-2">
                        <img
                          src={track.coverUrl}
                          alt=""
                          className="w-9 h-9 rounded-lg object-cover flex-shrink-0 bg-zinc-900 border border-white/10"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate group-hover:text-zinc-200 transition-colors">
                            {track.title}
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate">
                            {track.artist} {track.album ? `• ${track.album}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 flex-shrink-0">
                        <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-zinc-300 border border-white/10 font-mono">
                          {track.language}
                        </span>
                        <button
                          className="w-7 h-7 rounded-full bg-white text-black flex items-center justify-center transition-transform group-hover:scale-105"
                          title="Play now"
                        >
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5 text-black" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4 text-center text-xs text-zinc-400">
                    <p>No local matches for "{navQuery}".</p>
                    <p className="text-[11px] text-zinc-500 mt-1">
                      Press "Play" to stream directly online with background playback!
                    </p>
                  </div>
                )}
              </div>

              {/* Instant Online Search / Resolve Action */}
              <div className="p-2 bg-white/[0.03] border-t border-white/10">
                <button
                  onClick={() => handleSearchSubmit()}
                  disabled={loading || isResolvingVideo}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/15 text-xs font-medium transition-colors"
                >
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-3.5 h-3.5 text-white" />
                    <span>Search Web & Stream "{navQuery}"</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Clean Unified App Menu & Profile Trigger */}
        <div className="flex items-center space-x-2 sm:space-x-2.5 flex-shrink-0">
          {/* Install Viora PWA Button (Clean & Compact) */}
          <PWAInstallButton variant="navbar" />

          {/* Unified Profile & Tools Dropdown Menu */}
          <div className="relative">
            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center space-x-1.5 p-1 rounded-full hover:bg-white/10 transition-colors border border-white/20"
              title="Menu & Account Settings"
            >
              {user?.photoURL ? (
                <img src={user.photoURL} alt="" className="w-7 h-7 rounded-full object-cover" />
              ) : user ? (
                <div className="w-7 h-7 rounded-full bg-white text-black font-bold flex items-center justify-center text-xs">
                  {user.displayName?.charAt(0) || user.email?.charAt(0) || 'U'}
                </div>
              ) : (
                <div className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center">
                  <UserIcon className="w-3.5 h-3.5 text-zinc-300" />
                </div>
              )}
              <ChevronDown className="w-3 h-3 text-zinc-400 mr-1 hidden sm:block" />
            </button>

            {/* Profile & Secondary Tools Dropdown */}
            {profileDropdownOpen && (
              <div
                onMouseLeave={() => setProfileDropdownOpen(false)}
                className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#090a10]/95 backdrop-blur-2xl border border-white/15 shadow-2xl p-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-150 space-y-1"
              >
                {/* Account Header */}
                <div className="px-3 py-2.5 border-b border-white/10">
                  {user ? (
                    <>
                      <p className="font-semibold text-white truncate">{user.displayName || 'Viora Member'}</p>
                      <p className="text-[11px] text-zinc-400 truncate">{user.email}</p>
                      <div className="flex items-center space-x-1.5 mt-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        <span className="text-[10px] text-emerald-300 font-medium">Cloud Vault Synced</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="font-semibold text-white">Guest Session</p>
                      <p className="text-[11px] text-zinc-400">Offline & Background Play Active</p>
                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          signIn();
                        }}
                        disabled={authLoading}
                        className="mt-2 w-full flex items-center justify-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-colors"
                      >
                        {authLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <LogIn className="w-3 h-3" />}
                        <span>Sign In with Google</span>
                      </button>
                    </>
                  )}
                </div>

                {/* Secondary Quick Access Tools */}
                <div className="py-1 space-y-0.5">
                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      analyzeAndPlayUserTaste();
                    }}
                    disabled={isAnalyzingTaste}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/10 text-zinc-200 transition-colors"
                  >
                    <div className="flex items-center space-x-2.5">
                      <Radio className="w-3.5 h-3.5 text-violet-400" />
                      <span className="font-medium">Taste Radio</span>
                    </div>
                    {isAnalyzingTaste ? (
                      <Loader2 className="w-3 h-3 animate-spin text-zinc-400" />
                    ) : (
                      <span className="text-[10px] text-zinc-500 font-mono">1-Tap</span>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      onOpenLanguageModal();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/10 text-zinc-200 transition-colors"
                  >
                    <div className="flex items-center space-x-2.5">
                      <Globe className="w-3.5 h-3.5 text-cyan-400" />
                      <span className="font-medium">Music Languages</span>
                    </div>
                    <span className="text-[10px] text-zinc-400 truncate max-w-[80px]">
                      {userLanguages[0]}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      onNavigate('sleep_timer');
                    }}
                    className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl hover:bg-white/10 text-zinc-200 transition-colors"
                  >
                    <Command className="w-3.5 h-3.5 text-amber-400" />
                    <span className="font-medium">Sleep Timer</span>
                  </button>

                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      onNavigate('favorites');
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/10 text-zinc-200 transition-colors"
                  >
                    <div className="flex items-center space-x-2.5">
                      <Heart className="w-3.5 h-3.5 text-rose-500" />
                      <span className="font-medium">Liked Songs</span>
                    </div>
                    {favorites.length > 0 && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/10 text-white font-mono">
                        {favorites.length}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      onNavigate('settings');
                    }}
                    className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl hover:bg-white/10 text-zinc-200 transition-colors"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-zinc-400" />
                    <span className="font-medium">Settings & Audio Engine</span>
                  </button>
                </div>

                {user && (
                  <div className="pt-1 border-t border-white/10">
                    <button
                      onClick={async () => {
                        setProfileDropdownOpen(false);
                        await signOutUser();
                      }}
                      className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
    </div>
  );
};
