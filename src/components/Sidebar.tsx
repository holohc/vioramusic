import React from 'react';
import { ViewType } from '../types';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import {
  Home,
  Search,
  Sparkles,
  Compass,
  Smile,
  Library,
  ListMusic,
  Clock,
  Flame,
  Heart,
  Moon,
  Settings,
  LogIn,
  LogOut,
  Music2,
  Radio,
  Loader2,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate, isOpenMobile, onCloseMobile }) => {
  const { user, guestMode, signIn, signOutUser, continueAsGuest } = useAuth();
  const { analyzeAndPlayUserTaste, isAnalyzingTaste } = usePlayer();

  const navItems: Array<{ id: ViewType; label: string; icon: React.FC<{ className?: string }>; badge?: string }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'radio', label: 'AI Radio', icon: Radio, badge: 'LIVE' },
    { id: 'viora', label: 'Ask Viora', icon: Sparkles, badge: 'AI' },
    { id: 'discover', label: 'Discover', icon: Compass },
    { id: 'moods', label: 'Moods', icon: Smile },
  ];

  const libraryItems: Array<{ id: ViewType; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'library', label: 'My Library', icon: Library },
    { id: 'playlists', label: 'Playlists', icon: ListMusic },
    { id: 'recently_played', label: 'Recently Played', icon: Clock },
    { id: 'most_played', label: 'Most Played', icon: Flame },
    { id: 'favorites', label: 'Favorites', icon: Heart },
  ];

  const toolItems: Array<{ id: ViewType; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'sleep_timer', label: 'Sleep Timer', icon: Moon },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleItemClick = (view: ViewType) => {
    onNavigate(view);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm lg:hidden animate-in fade-in"
        />
      )}

      {/* Transparent Black & White Minimalist Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-black/95 backdrop-blur-2xl border-r border-white/10 flex flex-col justify-between p-4 transition-transform duration-300 lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col space-y-6 overflow-y-auto pr-1">
          {/* Logo & Brand Identity */}
          <div
            onClick={() => handleItemClick('home')}
            className="flex items-center space-x-3 px-2 py-2 cursor-pointer group"
          >
            <div className="relative w-9 h-9 rounded-xl bg-white text-black p-0.5 flex items-center justify-center shadow-lg shadow-white/10 group-hover:scale-105 transition-transform">
              <Music2 className="w-5 h-5 text-black" />
            </div>

            <div>
              <div className="flex items-center space-x-1">
                <span className="font-extrabold text-lg tracking-tight text-white font-sans">
                  Viora<span className="text-zinc-400">+</span>Music
                </span>
              </div>
              <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono">
                Intelligent Audio
              </p>
            </div>
          </div>

          {/* Core Navigation */}
          <div className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Explore
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-white/15 text-white font-semibold border border-white/20'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-zinc-500'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white text-black font-mono font-bold shadow-sm">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Library Navigation */}
          <div className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Personal Collection
            </div>
            {libraryItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-white/15 text-white font-semibold border border-white/20'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-zinc-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Utilities */}
          <div className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Tools & Control
            </div>

            {/* 1-Tap Taste Radio */}
            <button
              onClick={() => {
                analyzeAndPlayUserTaste();
                onCloseMobile();
              }}
              disabled={isAnalyzingTaste}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/[0.05] transition-all"
            >
              <div className="flex items-center space-x-3">
                {isAnalyzingTaste ? (
                  <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
                ) : (
                  <Radio className="w-4 h-4 text-violet-400" />
                )}
                <span>Taste Radio</span>
              </div>
              <span className="text-[10px] text-zinc-500 font-mono">1-Tap</span>
            </button>

            {toolItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-white/15 text-white font-semibold border border-white/20'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-zinc-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* PWA App Installation Action */}
          <div className="pt-2">
            <PWAInstallButton variant="sidebar" />
          </div>
        </div>

        {/* User Account / Auth Section at Bottom */}
        <div className="pt-4 border-t border-white/10">
          {user ? (
            <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.04] border border-white/10">
              <div className="flex items-center space-x-2.5 min-w-0 pr-1">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="" className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-white text-black font-bold flex items-center justify-center text-xs">
                    {user.displayName?.charAt(0) || user.email?.charAt(0) || 'U'}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {user.displayName || 'Viora Member'}
                  </p>
                  <p className="text-[10px] text-zinc-500 truncate">{user.email}</p>
                </div>
              </div>
              <button
                onClick={signOutUser}
                title="Sign out"
                className="p-1.5 text-zinc-500 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                onClick={signIn}
                className="w-full flex items-center justify-center space-x-2 px-3 py-2.5 rounded-xl bg-white text-black hover:bg-zinc-200 text-xs font-semibold shadow-md shadow-white/10 transition-all"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In with Google</span>
              </button>
              {!guestMode && (
                <button
                  onClick={continueAsGuest}
                  className="w-full text-center text-[11px] text-zinc-400 hover:text-white py-1 transition-colors"
                >
                  Continue as Guest
                </button>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
