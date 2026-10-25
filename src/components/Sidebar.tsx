import React from 'react';
import { ViewType } from '../types';
import { useAuth } from '../context/AuthContext';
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
  Radio,
} from 'lucide-react';

interface SidebarProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate, isOpenMobile, onCloseMobile }) => {
  const { user, userProfile, guestMode, signIn, signOutUser, continueAsGuest } = useAuth();

  const navItems: Array<{ id: ViewType; label: string; icon: React.FC<{ className?: string }>; badge?: string }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'search', label: 'Search', icon: Search },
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
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden animate-in fade-in"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-[#0a0b12] border-r border-white/5 flex flex-col justify-between p-4 transition-transform duration-300 lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col space-y-6 overflow-y-auto pr-1">
          {/* Logo & Brand Identity */}
          <div
            onClick={() => handleItemClick('home')}
            className="flex items-center space-x-3 px-2 py-2 cursor-pointer group"
          >
            {/* Viora Sound Orbit Symbol */}
            <div className="relative w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-cyan-400 p-0.5 flex items-center justify-center shadow-lg shadow-violet-900/40 group-hover:scale-105 transition-transform">
              <div className="w-full h-full bg-[#0a0b12] rounded-[10px] flex items-center justify-center">
                <span className="text-base font-black tracking-tighter bg-gradient-to-br from-violet-400 to-cyan-300 bg-clip-text text-transparent">
                  V+
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-center space-x-1">
                <span className="font-extrabold text-lg tracking-tight text-white font-sans">
                  Viora<span className="text-violet-400">+</span>Music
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
                      ? 'bg-violet-600/20 text-violet-300 font-semibold border border-violet-500/30'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-violet-400' : 'text-zinc-500'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-mono font-bold shadow-sm shadow-violet-900/50">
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
                      ? 'bg-violet-600/20 text-violet-300 font-semibold border border-violet-500/30'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-violet-400' : 'text-zinc-500'}`} />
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
            {toolItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-violet-600/20 text-violet-300 font-semibold border border-violet-500/30'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-violet-400' : 'text-zinc-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* User Account / Auth Section at Bottom */}
        <div className="pt-4 border-t border-white/5">
          {user ? (
            <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.03] border border-white/5">
              <div className="flex items-center space-x-2.5 min-w-0 pr-1">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="" className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-violet-600 text-white font-bold flex items-center justify-center text-xs">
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
                className="p-1.5 text-zinc-500 hover:text-rose-400 hover:bg-white/5 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                onClick={signIn}
                className="w-full flex items-center justify-center space-x-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-md shadow-violet-900/30 transition-all"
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
