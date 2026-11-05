import React from 'react';
import { Track } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { Play, Pause, Heart, Radio, Youtube, Zap } from 'lucide-react';

interface TrackCardProps {
  track: Track;
  playlistContext?: Track[];
}

export const TrackCard: React.FC<TrackCardProps> = ({ track, playlistContext }) => {
  const { currentTrack, isPlaying, playTrack, togglePlayPause } = usePlayer();
  const { isFavorite, toggleFavorite } = useLibrary();

  const isCurrent = currentTrack?.id === track.id;
  const isFav = isFavorite(track.id.replace(/[^a-zA-Z0-9_-]/g, '_'));

  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCurrent) {
      togglePlayPause();
    } else {
      playTrack(track, playlistContext);
    }
  };

  return (
    <div
      onClick={handlePlay}
      className={`group relative flex flex-col p-3 rounded-2xl transition-all duration-200 cursor-pointer border gpu-accelerated fast-list-item ${
        isCurrent
          ? 'bg-white/10 border-white/30 shadow-xl'
          : 'bg-[#0a0a0c]/80 hover:bg-white/[0.06] border-white/10 hover:border-white/25 hover:shadow-xl'
      }`}
    >
      {/* Artwork container */}
      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-zinc-900 mb-3 shadow-md">
        <img
          src={track.coverUrl}
          alt={track.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />

        {/* Floating provider tag */}
        <div className="absolute top-2 left-2 z-10 flex items-center space-x-1 px-2 py-0.5 rounded-full bg-black/75 backdrop-blur-md text-[9px] font-pixel text-white border border-white/10">
          {track.provider === 'engine_b' ? (
            <>
              <Zap className="w-2.5 h-2.5 text-emerald-400 fill-emerald-400" />
              <span className="text-emerald-300 font-bold">ENGINE B</span>
            </>
          ) : track.provider === 'licensed_audio' ? (
            <>
              <Radio className="w-2.5 h-2.5 text-white" />
              <span>BKG-AUDIO</span>
            </>
          ) : (
            <>
              <Youtube className="w-2.5 h-2.5 text-red-500" />
              <span>YOUTUBE</span>
            </>
          )}
        </div>

        {/* Favorite heart on artwork */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(track);
          }}
          className={`absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-md transition-all ${
            isFav
              ? 'bg-rose-500 text-white shadow-md'
              : 'bg-black/40 text-zinc-300 opacity-0 group-hover:opacity-100 hover:text-white hover:bg-black/70'
          }`}
          title={isFav ? 'Favorited' : 'Like'}
        >
          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
        </button>

        {/* Play Button Overlay */}
        <button
          onClick={handlePlay}
          className={`absolute bottom-2.5 right-2.5 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 shadow-xl ${
            isCurrent && isPlaying
              ? 'bg-white text-black scale-100 shadow-white/20'
              : 'bg-white hover:bg-zinc-200 text-black translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 shadow-white/20 active:scale-95'
          }`}
        >
          {isCurrent && isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
        </button>
      </div>

      {/* Track Meta */}
      <div className="flex flex-col min-w-0">
        <h4
          className={`text-sm font-semibold truncate ${
            isCurrent ? 'text-white font-bold' : 'text-zinc-100 group-hover:text-white'
          }`}
        >
          {track.title}
        </h4>
        <p className="text-xs text-zinc-400 truncate mt-0.5">{track.artist}</p>

        <div className="flex items-center space-x-1.5 mt-2">
          <span className="text-[8px] px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-300 font-pixel border border-white/5 uppercase">
            {track.language}
          </span>
          <span className="text-[8px] px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-400 font-pixel truncate border border-white/5">
            {track.genre}
          </span>
        </div>
      </div>
    </div>
  );
};
