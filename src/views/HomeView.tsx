import React, { useMemo } from 'react';
import { ViewType, Track } from '../types';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { TrackCard } from '../components/TrackCard';
import { TrackItem } from '../components/TrackItem';
import { VERIFIED_CATALOG } from '../../server/musicCatalog';
import {
  Sparkles,
  Play,
  Radio,
  Compass,
  ArrowRight,
  Clock,
  Heart,
  Headphones,
  Flame,
  Moon,
  Zap,
} from 'lucide-react';

interface HomeViewProps {
  onNavigate: (view: ViewType) => void;
  onOpenVoiceSearch: () => void;
  onTriggerVioraPrompt: (prompt: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  onOpenVoiceSearch,
  onTriggerVioraPrompt,
}) => {
  const { user, userProfile } = useAuth();
  const { playTrack } = usePlayer();
  const { favorites, recentlyPlayedTracks, mostPlayedTracks } = useLibrary();

  // Time-aware greeting
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  // Filter catalog by user preferred language or default
  const preferredTracks = useMemo(() => {
    const lang = userProfile?.primaryLanguage || 'Tamil';
    const matches = VERIFIED_CATALOG.filter(
      (t) => t.language.toLowerCase() === lang.toLowerCase()
    );
    return matches.length > 0 ? matches : VERIFIED_CATALOG.slice(0, 6);
  }, [userProfile]);

  // Licensed background audio tracks (Mode B)
  const licensedTracks = useMemo(() => {
    return VERIFIED_CATALOG.filter((t) => t.provider === 'licensed_audio');
  }, []);

  const quickPrompts = [
    'Find an emotional Tamil melody from early 2000s sung by a female singer',
    'Play the original version of Munbe Vaa, not a cover or remix',
    'Ambient soundscape for deep sleep and focus',
    'High energy workout synthwave and pump tracks',
  ];

  return (
    <div className="space-y-10 pb-20 max-w-7xl mx-auto">
      {/* Hero Welcome & Viora AI Prompt Box */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#131524] via-[#0d0e17] to-[#090a0f] border border-violet-500/20 p-6 sm:p-10 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-violet-600/20 via-cyan-500/10 to-transparent blur-3xl pointer-events-none"></div>

        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="flex items-center space-x-2 text-violet-400 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            <span>Viora Intelligence • Powered by Gemini</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            {greeting},{' '}
            <span className="bg-gradient-to-r from-violet-400 via-indigo-300 to-cyan-300 bg-clip-text text-transparent">
              {user?.displayName || userProfile?.displayName || 'Listener'}
            </span>
          </h1>

          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            "Find your sound. Let Viora understand." Discover music by era, lyric fragments, composer, singer gender,
            or current mood with real-time grounded music intelligence.
          </p>

          {/* Quick Voice / Text Ask Viora Trigger */}
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3">
            <button
              onClick={() => onNavigate('viora')}
              className="flex items-center justify-center space-x-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-violet-900/40 active:scale-95 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>Ask Viora Anything</span>
            </button>

            <button
              onClick={onOpenVoiceSearch}
              className="flex items-center justify-center space-x-2 px-5 py-3.5 rounded-2xl bg-white/[0.05] hover:bg-white/10 text-zinc-200 border border-white/10 text-sm font-medium transition-all"
            >
              <Headphones className="w-4 h-4 text-violet-400" />
              <span>Voice Search</span>
            </button>
          </div>

          {/* Suggestion Chips */}
          <div className="pt-3">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold mb-2">
              Try asking Viora:
            </p>
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => onTriggerVioraPrompt(prompt)}
                  className="text-left text-xs px-3 py-1.5 rounded-xl bg-white/[0.03] hover:bg-violet-950/40 hover:text-violet-300 hover:border-violet-500/30 border border-white/5 text-zinc-400 transition-colors"
                >
                  "{prompt}"
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Continue Listening / Recently Played (Calculated from real listening events) */}
      {recentlyPlayedTracks.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-violet-400" />
              <h2 className="text-xl font-bold text-white tracking-tight">Recently Played</h2>
            </div>
            <button
              onClick={() => onNavigate('recently_played')}
              className="flex items-center space-x-1 text-xs text-zinc-400 hover:text-white transition-colors"
            >
              <span>View History</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {recentlyPlayedTracks.slice(0, 6).map((track) => (
              <TrackCard key={track.id} track={track} playlistContext={recentlyPlayedTracks} />
            ))}
          </div>
        </section>
      )}

      {/* Mode B: Authorized Background Audio Showcase */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2">
              <Radio className="w-4 h-4 text-cyan-400" />
              <h2 className="text-xl font-bold text-white tracking-tight">
                Authorized Background Audio • Lock-Screen Support
              </h2>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              High-fidelity licensed audio tracks permitting continuous background playback and browser MediaSession controls.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {licensedTracks.map((track) => (
            <TrackCard key={track.id} track={track} playlistContext={licensedTracks} />
          ))}
        </div>
      </section>

      {/* Made for You / Preferred Language Collection */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              {userProfile?.primaryLanguage ? `${userProfile.primaryLanguage} Essentials` : 'Recommended For You'}
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Handpicked melody masterworks tailored to your primary language preferences.
            </p>
          </div>
          <button
            onClick={() => onNavigate('discover')}
            className="flex items-center space-x-1 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <span>Explore More</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {preferredTracks.map((track, i) => (
            <TrackItem key={track.id} track={track} index={i} playlistContext={preferredTracks} />
          ))}
        </div>
      </section>

      {/* Mood Quick Stations */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white tracking-tight">Explore by Mood</h2>
          <button
            onClick={() => onNavigate('moods')}
            className="flex items-center space-x-1 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <span>All Moods</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {[
            { name: 'Calm', gradient: 'from-blue-600/30 to-indigo-800/30', border: 'border-blue-500/30' },
            { name: 'Romantic', gradient: 'from-rose-600/30 to-pink-800/30', border: 'border-rose-500/30' },
            { name: 'Emotional', gradient: 'from-purple-600/30 to-violet-800/30', border: 'border-purple-500/30' },
            { name: 'Focus', gradient: 'from-emerald-600/30 to-teal-800/30', border: 'border-emerald-500/30' },
            { name: 'Workout', gradient: 'from-amber-600/30 to-orange-800/30', border: 'border-amber-500/30' },
            { name: 'Sleep', gradient: 'from-indigo-600/30 to-slate-900/30', border: 'border-indigo-500/30' },
          ].map((m) => (
            <button
              key={m.name}
              onClick={() => onNavigate('moods')}
              className={`p-4 rounded-2xl bg-gradient-to-br ${m.gradient} border ${m.border} text-left hover:scale-105 transition-all group`}
            >
              <h3 className="font-bold text-white text-sm group-hover:text-violet-300 transition-colors">
                {m.name}
              </h3>
              <p className="text-[11px] text-zinc-400 mt-1">Instant soundscape</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
