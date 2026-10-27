import React, { useState, useMemo } from 'react';
import { usePlayer } from '../context/PlayerContext';
import { TrackItem } from '../components/TrackItem';
import { VERIFIED_CATALOG } from '../../server/musicCatalog';
import { Smile, Play, Sparkles, Music2, Heart, Moon, Zap, Coffee, Compass } from 'lucide-react';

interface MoodsViewProps {
  onNavigateToViora: (prompt: string) => void;
}

export const MoodsView: React.FC<MoodsViewProps> = ({ onNavigateToViora }) => {
  const { playTrack } = usePlayer();
  const [selectedMood, setSelectedMood] = useState('Romantic');

  const moodsList = [
    { name: 'Romantic', icon: Heart, color: 'from-rose-500/30 to-pink-900/30', border: 'border-rose-500/30', textColor: 'text-rose-400' },
    { name: 'Calm', icon: Coffee, color: 'from-blue-500/30 to-indigo-900/30', border: 'border-blue-500/30', textColor: 'text-blue-400' },
    { name: 'Emotional', icon: Smile, color: 'from-purple-500/30 to-violet-900/30', border: 'border-purple-500/30', textColor: 'text-purple-400' },
    { name: 'Focus', icon: Sparkles, color: 'from-emerald-500/30 to-teal-900/30', border: 'border-emerald-500/30', textColor: 'text-emerald-400' },
    { name: 'Workout', icon: Zap, color: 'from-amber-500/30 to-orange-900/30', border: 'border-amber-500/30', textColor: 'text-amber-400' },
    { name: 'Sleep', icon: Moon, color: 'from-indigo-500/30 to-slate-900/30', border: 'border-indigo-500/30', textColor: 'text-indigo-400' },
    { name: 'Travel', icon: Compass, color: 'from-cyan-500/30 to-blue-900/30', border: 'border-cyan-500/30', textColor: 'text-cyan-400' },
    { name: 'Nostalgia', icon: Music2, color: 'from-violet-500/30 to-fuchsia-900/30', border: 'border-violet-500/30', textColor: 'text-violet-400' },
  ];

  const filteredTracks = useMemo(() => {
    return VERIFIED_CATALOG.filter((t) =>
      t.moods.some((m) => m.toLowerCase() === selectedMood.toLowerCase())
    );
  }, [selectedMood]);

  const handlePlayAllMood = () => {
    if (filteredTracks.length > 0) {
      playTrack(filteredTracks[0], filteredTracks);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-24">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Mood Stations & Sonic Atmospheres
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Select an emotional or functional state to tune Viora into your frequency.
        </p>
      </div>

      {/* Mood Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {moodsList.map((m) => {
          const Icon = m.icon;
          const isSelected = selectedMood === m.name;
          return (
            <button
              key={m.name}
              onClick={() => setSelectedMood(m.name)}
              className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition-all text-center ${
                isSelected
                  ? `bg-gradient-to-br ${m.color} ${m.border} scale-105 shadow-lg shadow-violet-950/40 text-white font-bold`
                  : 'bg-[#10121a] border-white/5 hover:border-white/20 text-zinc-400 hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 mb-2 ${isSelected ? m.textColor : 'text-zinc-500'}`} />
              <span className="text-xs truncate">{m.name}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Mood Station Info & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between p-6 rounded-3xl bg-[#12141e] border border-white/10 gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-violet-400 font-mono">
            Active Station
          </span>
          <h2 className="text-2xl font-black text-white mt-0.5">{selectedMood} Resonance</h2>
          <p className="text-xs text-zinc-400 mt-1">
            {filteredTracks.length} hand-curated tracks matching {selectedMood.toLowerCase()} acoustics.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handlePlayAllMood}
            disabled={filteredTracks.length === 0}
            className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold shadow-lg shadow-violet-900/40 transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Play Station</span>
          </button>

          <button
            onClick={() => onNavigateToViora(`Find more songs matching my ${selectedMood} mood`)}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 text-xs font-medium border border-white/10 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-violet-400" />
            <span>Ask Viora for More</span>
          </button>
        </div>
      </div>

      {/* Tracklist */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
          Tracks in {selectedMood}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {filteredTracks.map((track, i) => (
            <TrackItem key={`mood-${track.id}-${i}`} track={track} index={i} playlistContext={filteredTracks} />
          ))}
        </div>
      </div>
    </div>
  );
};
