import React, { useState } from 'react';
import { ViewType } from '../types';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { Menu, Search, Mic, Sparkles, LogIn, Loader2, Play } from 'lucide-react';

interface NavbarProps {
  onOpenMobileSidebar: () => void;
  onOpenVoiceSearch: () => void;
  onNavigate: (view: ViewType) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenMobileSidebar, onOpenVoiceSearch, onNavigate }) => {
  const { user, userProfile, signIn } = useAuth();
  const { resolveAndPlay, isResolvingVideo } = usePlayer();
  const [navQuery, setNavQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = navQuery.trim();
    if (!clean) return;

    setLoading(true);
    try {
      await resolveAndPlay(clean, userProfile?.primaryLanguage);
      setNavQuery('');
    } catch (err) {
      console.warn('Navbar direct resolve failed, navigating to search view:', err);
      onNavigate('search');
    } finally {
      setLoading(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 w-full h-16 bg-[#08090d]/85 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-4 sm:px-8">
      {/* Left: Mobile Menu & Breadcrumbs / Quick Info */}
      <div className="flex items-center space-x-3">
        <button
          onClick={onOpenMobileSidebar}
          className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 lg:hidden transition-colors"
          title="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center space-x-2 text-xs text-zinc-400">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span className="font-medium text-zinc-300">Viora Intelligence Ecosystem</span>
          <span className="text-zinc-600">•</span>
          <span className="font-mono text-zinc-500">Find your sound. Let Viora understand.</span>
        </div>
      </div>

      {/* Center: Search & Viora Prompt Input */}
      <div className="flex items-center space-x-2 w-full max-w-lg mx-4">
        <form
          onSubmit={handleSearchSubmit}
          className="flex-1 flex items-center px-3 py-1.5 rounded-xl bg-white/[0.04] focus-within:bg-white/[0.08] border border-white/5 focus-within:border-violet-500/40 text-xs text-zinc-200 transition-all shadow-inner"
        >
          <Search className="w-3.5 h-3.5 text-zinc-500 mr-2 flex-shrink-0" />
          <input
            type="text"
            value={navQuery}
            onChange={(e) => setNavQuery(e.target.value)}
            placeholder="Type any song title or YouTube link..."
            className="flex-1 bg-transparent py-1 text-xs text-white placeholder:text-zinc-500 outline-none"
          />
          {navQuery.trim() && (
            <button
              type="submit"
              disabled={loading || isResolvingVideo}
              className="flex items-center space-x-1 px-2 py-0.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-semibold transition-all ml-1 shadow-sm"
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

        {/* Voice Search Button */}
        <button
          onClick={onOpenVoiceSearch}
          className="p-2 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 border border-violet-500/30 transition-all flex items-center justify-center shadow-sm"
          title="Voice Search & AI Assistant"
        >
          <Mic className="w-4 h-4 text-violet-400" />
        </button>

        {/* Ask Viora Assistant Shortcut */}
        <button
          onClick={() => onNavigate('viora')}
          className="hidden sm:flex items-center space-x-1 px-3 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-md shadow-violet-950/40 transition-all"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Viora AI</span>
        </button>
      </div>

      {/* Right: Auth Profile */}
      <div className="flex items-center space-x-2">
        {user ? (
          <button
            onClick={() => onNavigate('settings')}
            className="flex items-center space-x-2 p-1.5 rounded-full hover:bg-white/5 transition-colors"
          >
            {user.photoURL ? (
              <img src={user.photoURL} alt="" className="w-8 h-8 rounded-full object-cover border border-violet-500/40" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-violet-600 text-white font-bold flex items-center justify-center text-xs">
                {user.displayName?.charAt(0) || user.email?.charAt(0) || 'U'}
              </div>
            )}
          </button>
        ) : (
          <button
            onClick={signIn}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-medium border border-white/10 transition-colors"
          >
            <LogIn className="w-3.5 h-3.5 text-violet-400" />
            <span className="hidden sm:inline">Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
};
