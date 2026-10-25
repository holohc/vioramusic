import React from 'react';
import { Track } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { Play, Pause, Heart, Radio, Youtube } from 'lucide-react';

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
      className={`group relative flex flex-col p-3 rounded-2xl transition-all duration-300 cursor-pointer border ${
        isCurrent
          ? 'bg-violet-950/20 border-violet-500/40 shadow-lg shadow-violet-950/30'
          : 'bg-[#10121a]/80 hover:bg-[#151822] border-white/5 hover:border-violet-500/20 hover:shadow-xl'
      }`}
    >
      {/* Artwork container */}
      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-zinc-900 mb-3 shadow-md">
        <img
          src={track.coverUrl}
          alt={track.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        {/* Floating provider tag */}
        <div className="absolute top-2 left-2 z-10 flex items-center space-x-1 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-[10px] font-medium text-white border border-white/10">
          {track.provider === 'licensed_audio' ? (
            <>
              <Radio className="w-2.5 h-2.5 text-cyan-400" />
              <span>Background Audio</span>
            </>
          ) : (
            <>
              <Youtube className="w-2.5 h-2.5 text-red-500" />
              <span>YouTube</span>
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
          className={`absolute bottom-2.5 right-2.5 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl ${
            isCurrent && isPlaying
              ? 'bg-violet-500 text-white scale-100 shadow-violet-600/50'
              : 'bg-violet-600 hover:bg-violet-500 text-white translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 shadow-violet-900/40 active:scale-95'
          }`}
        >
          {isCurrent && isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
        </button>
      </div>

      {/* Track Meta */}
      <div className="flex flex-col min-w-0">
        <h4
          className={`text-sm font-semibold truncate ${
            isCurrent ? 'text-violet-400' : 'text-zinc-100 group-hover:text-white'
          }`}
        >
          {track.title}
        </h4>
        <p className="text-xs text-zinc-400 truncate mt-0.5">{track.artist}</p>

        <div className="flex items-center space-x-1.5 mt-2">
          <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/[0.04] text-zinc-400 font-mono">
            {track.language}
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/[0.04] text-zinc-400 font-mono truncate">
            {track.genre}
          </span>
        </div>
      </div>
    </div>
  );
};
