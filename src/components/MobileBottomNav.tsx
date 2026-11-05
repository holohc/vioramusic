import React, { useEffect, useRef } from 'react';
import { ViewType } from '../types';
import { Home, Search, Radio, Sparkles, Library } from 'lucide-react';

interface MobileBottomNavProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ currentView, onNavigate }) => {
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const preventScroll = (e: TouchEvent) => {
      e.preventDefault();
    };
    el.addEventListener('touchmove', preventScroll, { passive: false });
    return () => {
      el.removeEventListener('touchmove', preventScroll);
    };
  }, []);

  const navItems = [
    {
      id: 'home' as ViewType,
      label: 'Home',
      icon: Home,
    },
    {
      id: 'search' as ViewType,
      label: 'Search',
      icon: Search,
    },
    {
      id: 'radio' as ViewType,
      label: 'AI Radio',
      icon: Radio,
      highlight: true,
    },
    {
      id: 'viora' as ViewType,
      label: 'Ask Viora',
      icon: Sparkles,
    },
    {
      id: 'library' as ViewType,
      label: 'Library',
      icon: Library,
    },
  ];

  return (
    <nav
      ref={navRef}
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-[#050507]/95 backdrop-blur-2xl border-t border-white/10 px-2 pt-2 pb-safe select-none will-change-transform gpu-accelerated"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 8px)' }}
    >
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            currentView === item.id ||
            (item.id === 'library' &&
              (currentView === 'playlists' ||
                currentView === 'recently_played' ||
                currentView === 'most_played' ||
                currentView === 'favorites'));

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              onTouchEnd={(e) => {
                e.preventDefault();
                onNavigate(item.id);
              }}
              className={`flex flex-col items-center justify-center flex-1 py-1 px-1 transition-all relative min-h-[44px] ${
                isActive
                  ? 'text-white'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <div className="relative">
                <Icon
                  className={`w-5 h-5 transition-transform ${
                    isActive ? 'scale-110 text-white' : ''
                  }`}
                />
                {item.highlight && (
                  <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-violet-400 ring-2 ring-black animate-pulse" />
                )}
              </div>
              <span
                className={`text-[10px] mt-1 tracking-tight truncate max-w-[64px] ${
                  isActive ? 'font-semibold text-white' : 'font-normal'
                }`}
              >
                {item.label}
              </span>
              {isActive && (
                <span className="absolute bottom-0 w-6 h-0.5 bg-white rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
