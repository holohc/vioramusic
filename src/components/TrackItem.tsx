import React, { useState } from 'react';
import { Track } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { useDownloads } from '../context/DownloadContext';
import { Play, Pause, Heart, MoreHorizontal, Plus, Radio, Disc3, Check, Zap, Download, CheckCircle2, Loader2 } from 'lucide-react';

interface TrackItemProps {
  track: Track;
  index?: number;
  playlistContext?: Track[];
}

export const TrackItem: React.FC<TrackItemProps> = ({ track, index, playlistContext }) => {
  const { currentTrack, isPlaying, playTrack, togglePlayPause, addToQueue, audioQuality } = usePlayer();
  const { isFavorite, toggleFavorite, playlists, addTrackToPlaylist } = useLibrary();
  const { startDownload, isDownloaded, isDownloading } = useDownloads();
  const [showMenu, setShowMenu] = useState(false);
  const [addedNotice, setAddedNotice] = useState(false);

  const isCurrent = currentTrack?.id === track.id;
  const isFav = isFavorite(track.id.replace(/[^a-zA-Z0-9_-]/g, '_'));

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCurrent) {
      togglePlayPause();
    } else {
      playTrack(track, playlistContext);
    }
  };

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(track);
  };

  const formatDuration = (sec?: number) => {
    if (!sec || isNaN(sec)) return '3:45';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleAddToPlaylist = (playlistId: string) => {
    addTrackToPlaylist(playlistId, track);
    setAddedNotice(true);
    setTimeout(() => {
      setAddedNotice(false);
      setShowMenu(false);
    }, 800);
  };

  return (
    <div
      onClick={handlePlayClick}
      className={`group relative flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer border gpu-accelerated ${
        isCurrent
          ? 'bg-white/10 border-white/20 text-white'
          : 'hover:bg-white/[0.04] border-transparent text-zinc-300 hover:text-white'
      }`}
    >
      {/* Left: Index / Play Icon & Track Artwork & Title/Artist */}
      <div className="flex items-center space-x-3.5 min-w-0 pr-3">
        {/* Index or Equalizer indicator */}
        <div className="w-5 text-center flex-shrink-0 text-xs text-zinc-500">
          {isCurrent && isPlaying ? (
            <div className="flex items-end justify-center space-x-0.5 h-3.5">
              <span className="w-1 bg-white animate-pulse h-full"></span>
              <span className="w-1 bg-zinc-400 animate-pulse h-2"></span>
              <span className="w-1 bg-white animate-pulse h-3"></span>
            </div>
          ) : (
            <span className="group-hover:hidden font-mono">{typeof index === 'number' ? index + 1 : ''}</span>
          )}
          <button
            onClick={handlePlayClick}
            className={`hidden group-hover:inline-block text-white transition-transform transform active:scale-90 ${
              isCurrent ? 'text-white' : ''
            }`}
          >
            {isCurrent && isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          </button>
        </div>

        {/* Thumbnail */}
        <div className="relative w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-zinc-900 border border-white/5 shadow-inner">
          <img
            src={track.coverUrl}
            alt={track.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
          {track.provider === 'engine_b' ? (
            <span
              title="Viora Engine B (MassTamilan Direct Stream)"
              className="absolute bottom-0 right-0 p-0.5 bg-emerald-500 text-black font-pixel rounded-tl text-[7px]"
            >
              <Zap className="w-2.5 h-2.5 fill-black" />
            </span>
          ) : track.provider === 'licensed_audio' ? (
            <span
              title="Authorized Background Audio"
              className="absolute bottom-0 right-0 p-0.5 bg-white text-black font-pixel rounded-tl text-[7px]"
            >
              <Radio className="w-2.5 h-2.5" />
            </span>
          ) : null}
        </div>

        {/* Info */}
        <div className="min-w-0">
          <div className="flex items-center space-x-2">
            <h4
              className={`text-sm font-semibold truncate ${
                isCurrent ? 'text-white font-bold' : 'text-zinc-100 group-hover:text-white'
              }`}
            >
              {track.title}
            </h4>
            {track.language && (
              <span className="hidden sm:inline-block text-[8px] px-1.5 py-0.5 rounded bg-white/5 text-zinc-400 font-pixel uppercase tracking-wider border border-white/5">
                {track.language}
              </span>
            )}
            {track.versionType && track.versionType !== 'original' && (
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 uppercase tracking-wider font-pixel">
                {track.versionType}
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-400 truncate">
            {track.artist} {track.album ? `• ${track.album}` : ''}
          </p>
        </div>
      </div>

      {/* Right: Actions, Version & Duration */}
      <div className="flex items-center space-x-2.5 flex-shrink-0 text-xs text-zinc-400">
        {(track.provider === 'engine_b' || track.provider === 'licensed_audio' || track.audioUrl) && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (!isDownloaded(track.id) && !isDownloading(track.id)) {
                startDownload(track, audioQuality || '128k');
              }
            }}
            className={`p-2 rounded-lg transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center ${
              isDownloaded(track.id)
                ? 'text-emerald-400'
                : 'text-zinc-400 hover:text-white hover:bg-white/10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100'
            }`}
            title={isDownloaded(track.id) ? 'Saved in Offline Library' : 'Download to Offline Library'}
          >
            {isDownloading(track.id) ? (
              <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
            ) : isDownloaded(track.id) ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Download className="w-4 h-4" />
            )}
          </button>
        )}

        <button
          onClick={handleFavoriteClick}
          className={`p-1.5 rounded-lg transition-colors ${
            isFav ? 'text-rose-500' : 'text-zinc-500 hover:text-white hover:bg-white/5 opacity-0 group-hover:opacity-100'
          }`}
          title={isFav ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
        </button>

        <span className="font-mono text-[11px] text-zinc-500 w-10 text-right">
          {formatDuration(track.duration)}
        </span>

        {/* More Actions Menu */}
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Track options (Play Next, Queue, Playlist)"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {showMenu && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-8 z-40 w-48 bg-[#12141e] border border-white/10 rounded-xl p-1.5 shadow-2xl backdrop-blur-xl text-xs text-zinc-300"
            >
              <button
                onClick={() => {
                  addToQueue(track);
                  setShowMenu(false);
                }}
                className="w-full flex items-center space-x-2 px-3 py-2 rounded-lg hover:bg-white/10 hover:text-white transition-colors"
              >
                <Disc3 className="w-3.5 h-3.5 text-violet-400" />
                <span>Add to Queue</span>
              </button>

              <div className="h-px bg-white/5 my-1"></div>
              <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                Add to Playlist
              </div>

              {playlists.map((pl) => (
                <button
                  key={pl.id}
                  onClick={() => handleAddToPlaylist(pl.id)}
                  className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-white/10 hover:text-white text-left transition-colors"
                >
                  <span className="truncate pr-1">{pl.name}</span>
                  <Plus className="w-3 h-3 text-zinc-500" />
                </button>
              ))}

              {addedNotice && (
                <div className="flex items-center space-x-1.5 px-3 py-1.5 text-emerald-400 text-[11px]">
                  <Check className="w-3.5 h-3.5" />
                  <span>Added to playlist!</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
