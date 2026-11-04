import React, { useState } from 'react';
import { Track, Playlist } from '../types';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { useDownloads } from '../context/DownloadContext';
import { TrackItem } from '../components/TrackItem';
import {
  ListMusic,
  Heart,
  Clock,
  Flame,
  Plus,
  Trash2,
  Sparkles,
  Play,
  Music,
  Loader2,
  RotateCw,
  Compass,
  Shuffle,
  Download,
  Pin,
  HardDrive,
  CheckCircle2,
} from 'lucide-react';

interface LibraryViewProps {
  initialTab?: 'playlists' | 'favorites' | 'recently_played' | 'most_played' | 'downloads';
  onNavigateToViora: (prompt: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  initialTab = 'playlists',
  onNavigateToViora,
}) => {
  const {
    favorites,
    playlists,
    recentlyPlayedTracks,
    mostPlayedTracks,
    createPlaylist,
    deletePlaylist,
    removeTrackFromPlaylist,
    generateWeeklyDiscoveryPlaylist,
    isGeneratingWeeklyDiscovery,
  } = useLibrary();

  const { playTrack, smartShufflePlaylist, activeMoodPattern } = usePlayer();
  const { offlineTracks, storageUsage, togglePinTrack, deleteDownloadedTrack } = useDownloads();

  const [activeTab, setActiveTab] = useState<'playlists' | 'favorites' | 'recently_played' | 'most_played' | 'downloads'>(
    initialTab
  );
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(
    playlists.length > 0 ? playlists[0].id : null
  );

  // New playlist modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlName, setNewPlName] = useState('');
  const [newPlDesc, setNewPlDesc] = useState('');
  const [newPlMood, setNewPlMood] = useState('Discovery');

  const selectedPlaylist = playlists.find((p) => p.id === selectedPlaylistId) || playlists[0];

  // Find if a Weekly Discovery playlist already exists
  const existingWeeklyDiscovery = playlists.find(
    (p) => p.isVioraCurated || p.name.toLowerCase().includes('weekly discovery')
  );

  // Convert favorite records to Track objects
  const favoriteTracks: Track[] = favorites.map((f) => ({
    id: f.trackKey,
    title: f.title,
    artist: f.artist,
    album: f.album,
    coverUrl: f.coverUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80',
    duration: f.duration || 210,
    provider: (f.provider as any) || 'youtube',
    providerId: f.providerId,
    audioUrl: f.audioUrl,
    language: f.language || 'Mixed',
    genre: f.genre || 'Favorite',
    moods: ['Favorited'],
  }));

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlName.trim()) return;
    const pl = await createPlaylist(newPlName.trim(), newPlDesc.trim(), newPlMood);
    setSelectedPlaylistId(pl.id);
    setNewPlName('');
    setNewPlDesc('');
    setShowCreateModal(false);
  };

  const handlePlayEntirePlaylist = (pl: Playlist) => {
    if (pl.tracks && pl.tracks.length > 0) {
      playTrack(pl.tracks[0], pl.tracks);
    }
  };

  const handleGenerateDiscovery = async () => {
    const pl = await generateWeeklyDiscoveryPlaylist();
    if (pl) {
      setSelectedPlaylistId(pl.id);
      setActiveTab('playlists');
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto pb-10">
      {/* Header - Transparent Black & White Minimalism */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center space-x-2.5">
            <span>Sound Library</span>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white/10 text-white border border-white/20 font-mono font-medium">
              Viora Studio
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Personal playlists, favorites, repeat rotations, and Gemini weekly discovery.
          </p>
        </div>

        {/* Tab Pills - Mobile Scrollable & High Contrast */}
        <div className="flex items-center space-x-1 p-1 rounded-2xl bg-[#0a0a0c] border border-white/10 text-xs overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('playlists')}
            className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl whitespace-nowrap transition-all ${
              activeTab === 'playlists'
                ? 'bg-white text-black font-semibold shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <ListMusic className="w-3.5 h-3.5" />
            <span>Playlists ({playlists.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('favorites')}
            className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl whitespace-nowrap transition-all ${
              activeTab === 'favorites'
                ? 'bg-white text-black font-semibold shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Favorites ({favorites.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('most_played')}
            className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl whitespace-nowrap transition-all ${
              activeTab === 'most_played'
                ? 'bg-white text-black font-semibold shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Most Played</span>
          </button>

          <button
            onClick={() => setActiveTab('recently_played')}
            className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl whitespace-nowrap transition-all ${
              activeTab === 'recently_played'
                ? 'bg-white text-black font-semibold shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>History</span>
          </button>

          <button
            onClick={() => setActiveTab('downloads')}
            className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl whitespace-nowrap transition-all ${
              activeTab === 'downloads'
                ? 'bg-white text-black font-semibold shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Offline Vault ({offlineTracks.length})</span>
          </button>
        </div>
      </div>

      {/* GEMINI WEEKLY DISCOVERY HERO WIDGET */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0c0d12] via-[#090a0e] to-black border border-white/15 p-5 sm:p-7 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-white border border-white/20 text-[10px] font-mono uppercase tracking-wider">
                <Sparkles className="w-3 h-3 text-white animate-pulse" />
                <span>Gemini Acoustic AI</span>
              </span>
              <span className="text-[11px] text-zinc-400 font-mono">
                {favorites.length} Favorites • {mostPlayedTracks.length} Heavy Rotations
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Weekly Discovery Playlist
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Gemini analyzes your favorite tracks and most repeated sounds across your preferred languages to create a brand-new personalized discovery playlist every week.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start md:self-center">
            {existingWeeklyDiscovery && existingWeeklyDiscovery.tracks?.length > 0 && (
              <button
                onClick={() => handlePlayEntirePlaylist(existingWeeklyDiscovery)}
                className="flex items-center space-x-2 px-5 py-3 rounded-2xl bg-white hover:bg-zinc-200 text-black text-xs font-bold shadow-lg shadow-white/10 transition-all active:scale-95"
              >
                <Play className="w-4 h-4 fill-current text-black" />
                <span>Play Weekly Discovery</span>
              </button>
            )}

            <button
              onClick={handleGenerateDiscovery}
              disabled={isGeneratingWeeklyDiscovery}
              className={`flex items-center space-x-2 px-5 py-3 rounded-2xl text-xs font-semibold border transition-all active:scale-95 ${
                existingWeeklyDiscovery
                  ? 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                  : 'bg-white hover:bg-zinc-200 text-black border-white shadow-lg'
              }`}
            >
              {isGeneratingWeeklyDiscovery ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-current" />
                  <span>Gemini Analyzing Taste...</span>
                </>
              ) : (
                <>
                  {existingWeeklyDiscovery ? (
                    <RotateCw className="w-3.5 h-3.5" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{existingWeeklyDiscovery ? 'Refresh Discovery Mix' : 'Generate Weekly Discovery'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Playlists Tab */}
      {activeTab === 'playlists' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {/* Left: Playlists List & Actions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-semibold text-zinc-400">
                Playlists ({playlists.length})
              </span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white text-black text-xs font-semibold transition-all hover:bg-zinc-200 shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New</span>
                </button>
                <button
                  onClick={() => onNavigateToViora('Create a personalized peaceful playlist for focus and relaxation')}
                  className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium border border-white/15 transition-colors"
                  title="Ask Viora to curate a playlist"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ask AI</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {playlists.map((pl) => {
                const isSelected = selectedPlaylist?.id === pl.id;
                const isCurated = pl.isVioraCurated || pl.name.toLowerCase().includes('weekly discovery');
                return (
                  <div
                    key={pl.id}
                    onClick={() => setSelectedPlaylistId(pl.id)}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-white/15 border-white/40 text-white shadow-lg'
                        : 'bg-[#0a0a0c]/80 border-white/10 text-zinc-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center space-x-3 truncate">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                        isCurated
                          ? 'bg-white text-black border-white'
                          : 'bg-white/10 text-white border-white/15'
                      }`}>
                        {isCurated ? <Sparkles className="w-5 h-5" /> : <Music className="w-5 h-5" />}
                      </div>
                      <div className="truncate">
                        <div className="flex items-center space-x-1.5">
                          <h4 className="text-sm font-semibold truncate text-zinc-100">{pl.name}</h4>
                          {isCurated && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-white text-black font-semibold font-mono">
                              AI
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-500">
                          {pl.trackCount || pl.tracks?.length || 0} tracks {pl.moodTag ? `• ${pl.moodTag}` : ''}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deletePlaylist(pl.id);
                      }}
                      className="p-1.5 text-zinc-600 hover:text-rose-400 transition-colors"
                      title="Delete playlist"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Playlist Detail & Tracklist */}
          <div className="md:col-span-2 space-y-4">
            {selectedPlaylist ? (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between p-6 rounded-3xl bg-[#0a0a0c]/90 border border-white/10 gap-4">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400 font-mono">
                      {selectedPlaylist.isVioraCurated ? 'AI Curated Playlist' : 'Playlist'}
                    </span>
                    <h2 className="text-2xl font-black text-white">{selectedPlaylist.name}</h2>
                    <p className="text-xs text-zinc-400 mt-1 max-w-lg">
                      {selectedPlaylist.description || 'No description provided.'}
                    </p>
                    <div className="flex items-center space-x-2 text-[11px] text-zinc-500 font-mono mt-2">
                      <span>{selectedPlaylist.tracks?.length || 0} tracks</span>
                      {selectedPlaylist.moodTag && <span>• Mood: {selectedPlaylist.moodTag}</span>}
                    </div>
                  </div>

                  {selectedPlaylist.tracks && selectedPlaylist.tracks.length > 0 && (
                    <div className="flex items-center space-x-2 flex-wrap gap-y-2">
                      <button
                        onClick={() => smartShufflePlaylist(selectedPlaylist.tracks)}
                        className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/20 text-white border border-white/20 text-xs font-semibold transition-all group shadow-sm active:scale-95"
                        title="Smart Shuffle playlist prioritizing current mood pattern and listener history"
                      >
                        <Shuffle className="w-3.5 h-3.5 text-white group-hover:rotate-180 transition-transform duration-300" />
                        <span>Smart Shuffle</span>
                        <span className="font-pixel text-[8px] px-1.5 py-0.5 rounded bg-white text-black font-bold tracking-tight">
                          MOOD
                        </span>
                      </button>

                      <button
                        onClick={() => handlePlayEntirePlaylist(selectedPlaylist)}
                        className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold shadow-lg transition-colors active:scale-95"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Play All</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Tracks list */}
                {selectedPlaylist.tracks && selectedPlaylist.tracks.length > 0 ? (
                  <div className="space-y-2">
                    {selectedPlaylist.tracks.map((track, i) => (
                      <div key={`${track.id}-${i}`} className="group relative flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <TrackItem
                            track={track}
                            index={i}
                            playlistContext={selectedPlaylist.tracks}
                          />
                        </div>
                        <button
                          onClick={() => removeTrackFromPlaylist(selectedPlaylist.id, track.id)}
                          className="opacity-0 group-hover:opacity-100 p-2 text-zinc-500 hover:text-rose-400 transition-opacity ml-2"
                          title="Remove from playlist"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center rounded-3xl bg-[#0a0a0c]/60 border border-white/10 p-8 space-y-3">
                    <Music className="w-8 h-8 text-zinc-500 mx-auto" />
                    <p className="text-sm text-zinc-400">This playlist is currently empty.</p>
                    <p className="text-xs text-zinc-500">
                      Add tracks by browsing the catalog or clicking "Add to Playlist" on any song card.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-16 text-center text-zinc-500">
                Select a playlist on the left or create a new one.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Favorites Tab */}
      {activeTab === 'favorites' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <span>Favorited Tracks</span>
              <span className="text-xs font-mono text-zinc-500">({favorites.length})</span>
            </h2>
            {favoriteTracks.length > 0 && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => smartShufflePlaylist(favoriteTracks)}
                  className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/20 text-white border border-white/20 text-xs font-semibold transition-all group active:scale-95"
                  title="Smart Shuffle favorites prioritizing current mood pattern"
                >
                  <Shuffle className="w-3 h-3 text-white group-hover:rotate-180 transition-transform duration-300" />
                  <span>Smart Shuffle</span>
                  <span className="font-pixel text-[8px] px-1 py-0.5 rounded bg-white text-black font-bold">MOOD</span>
                </button>
                <button
                  onClick={() => playTrack(favoriteTracks[0], favoriteTracks)}
                  className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition-colors active:scale-95"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Play All</span>
                </button>
              </div>
            )}
          </div>

          {favoriteTracks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {favoriteTracks.map((track, i) => (
                <div key={track.id} className="relative group">
                  <TrackItem track={track} index={i} playlistContext={favoriteTracks} />
                </div>
              ))}
            </div>
          ) : (
            <div className="py-16 text-center rounded-3xl bg-[#0a0a0c]/60 border border-white/10 p-8 space-y-3">
              <Heart className="w-8 h-8 text-zinc-500 mx-auto" />
              <p className="text-sm text-zinc-400">No favorite songs yet.</p>
              <p className="text-xs text-zinc-500">
                Click the heart icon on any song to save it to your sound library.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Most Played Tab */}
      {activeTab === 'most_played' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Heavy Rotation</h2>
              <p className="text-xs text-zinc-400">Your most replayed songs calculated automatically</p>
            </div>
          </div>

          {mostPlayedTracks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {mostPlayedTracks.map((m, i) => {
                const track: Track = {
                  id: m.trackKey,
                  title: m.title,
                  artist: m.artist,
                  coverUrl: m.coverUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80',
                  duration: 240,
                  language: 'Music',
                  genre: 'Melody',
                  moods: ['Heavy Rotation'],
                  provider: 'youtube',
                  providerId: m.trackKey.replace(/^yt-/, ''),
                };
                return (
                  <div key={m.trackKey} className="relative group flex items-center justify-between p-2 rounded-2xl bg-[#0a0a0c]/80 border border-white/10 hover:border-white/20 transition-all">
                    <div className="flex-1 min-w-0">
                      <TrackItem track={track} index={i} playlistContext={[]} />
                    </div>
                    <span className="text-[11px] font-mono text-zinc-400 px-3 py-1 rounded-full bg-white/10 border border-white/10 mr-2 flex-shrink-0">
                      {m.count} plays
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-16 text-center rounded-3xl bg-[#0a0a0c]/60 border border-white/10 p-8 space-y-3">
              <Flame className="w-8 h-8 text-zinc-500 mx-auto" />
              <p className="text-sm text-zinc-400">No replay history yet.</p>
              <p className="text-xs text-zinc-500">
                Songs you listen to repeatedly will appear here automatically.
              </p>
            </div>
          )}
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'recently_played' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Listening History</h2>
            <span className="text-xs text-zinc-500 font-mono">({recentlyPlayedTracks.length} tracks)</span>
          </div>

          {recentlyPlayedTracks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {recentlyPlayedTracks.map((track, i) => (
                <div key={`${track.id}-${i}`} className="relative group">
                  <TrackItem track={track} index={i} playlistContext={recentlyPlayedTracks} />
                </div>
              ))}
            </div>
          ) : (
            <div className="py-16 text-center rounded-3xl bg-[#0a0a0c]/60 border border-white/10 p-8 space-y-3">
              <Clock className="w-8 h-8 text-zinc-500 mx-auto" />
              <p className="text-sm text-zinc-400">No listening history recorded yet.</p>
              <p className="text-xs text-zinc-500">
                Play any track and it will automatically be remembered here.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Offline Vault Tab */}
      {activeTab === 'downloads' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#0a0c13] border border-white/10">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white flex items-center space-x-2">
                  <span>Offline Music Vault</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                    {storageUsage.formattedSize}
                  </span>
                </h2>
                <p className="text-xs text-zinc-400">
                  {offlineTracks.length} tracks saved • {storageUsage.pinnedCount} pinned • Unpinned auto-evicted after 14 days
                </p>
              </div>
            </div>

            {offlineTracks.length > 0 && (
              <button
                onClick={() => {
                  const tracksToPlay: Track[] = offlineTracks.map((t) => ({
                    id: t.id,
                    title: t.title,
                    artist: t.artist,
                    album: t.album,
                    movie: t.movie,
                    coverUrl: t.coverUrl,
                    duration: t.duration,
                    provider: 'engine_b',
                    providerId: t.id,
                    language: 'Offline',
                    genre: 'Downloaded',
                    moods: ['Offline'],
                  }));
                  playTrack(tracksToPlay[0], tracksToPlay);
                }}
                className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition-all active:scale-95 shadow-md flex-shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play Offline Songs</span>
              </button>
            )}
          </div>

          {offlineTracks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {offlineTracks.map((track) => {
                const trackObj: Track = {
                  id: track.id,
                  title: track.title,
                  artist: track.artist,
                  album: track.album,
                  movie: track.movie,
                  coverUrl: track.coverUrl,
                  duration: track.duration,
                  provider: 'engine_b',
                  providerId: track.id,
                  language: 'Tamil',
                  genre: 'Offline',
                  moods: ['Downloaded'],
                };

                return (
                  <div
                    key={track.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#0a0a0c]/80 border border-white/10 hover:border-white/20 transition-all group"
                  >
                    <div
                      onClick={() => playTrack(trackObj)}
                      className="flex items-center space-x-3 truncate cursor-pointer flex-1"
                    >
                      <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-zinc-900 flex-shrink-0">
                        <img src={track.coverUrl} alt="" className="w-full h-full object-cover" />
                        <span className="absolute bottom-0 right-0 p-0.5 bg-emerald-500 text-black rounded-tl text-[8px] font-bold">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                        </span>
                      </div>
                      <div className="truncate">
                        <p className="text-xs font-semibold text-white truncate">{track.title}</p>
                        <p className="text-[11px] text-zinc-400 truncate">
                          {track.artist} {track.movie ? `• ${track.movie}` : ''}
                        </p>
                        <div className="flex items-center space-x-2 text-[10px] text-zinc-500 font-mono mt-0.5">
                          <span>{track.quality.toUpperCase()}</span>
                          <span>•</span>
                          <span>{(track.sizeBytes / (1024 * 1024)).toFixed(1)} MB</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5 flex-shrink-0 pl-2">
                      {/* Pin button */}
                      <button
                        onClick={() => togglePinTrack(track.id)}
                        className={`p-2 rounded-xl border text-xs transition-colors ${
                          track.isPinned
                            ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                            : 'bg-white/5 border-white/10 text-zinc-500 hover:text-white'
                        }`}
                        title={
                          track.isPinned
                            ? 'Pinned: Forever saved (exempt from 14-day auto-eviction)'
                            : 'Unpinned: Will auto-evict if unplayed for 14 days. Click to Pin.'
                        }
                      >
                        <Pin className="w-3.5 h-3.5 fill-current" />
                      </button>

                      {/* Delete button */}
                      <button
                        onClick={() => deleteDownloadedTrack(track.id)}
                        className="p-2 rounded-xl text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title="Delete from Offline Vault"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-16 text-center rounded-3xl bg-[#0a0a0c]/60 border border-white/10 p-8 space-y-3">
              <Download className="w-8 h-8 text-zinc-500 mx-auto" />
              <p className="text-sm text-zinc-300 font-semibold">No offline music downloaded yet</p>
              <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                Tap the Download button on any track or player bar to save songs for instant, data-free offline playback.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Create Playlist Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md p-6 rounded-3xl bg-[#0a0a0c] border border-white/15 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-white">Create New Playlist</h3>
            <form onSubmit={handleCreatePlaylist} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Playlist Name</label>
                <input
                  type="text"
                  value={newPlName}
                  onChange={(e) => setNewPlName(e.target.value)}
                  placeholder="e.g. Midnight Drive, Study Vibes"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm outline-none focus:border-white/40"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Description (Optional)</label>
                <textarea
                  value={newPlDesc}
                  onChange={(e) => setNewPlDesc(e.target.value)}
                  placeholder="Tell what kind of sounds belong here..."
                  className="w-full px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs outline-none focus:border-white/40 resize-none h-20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">Mood Tag</label>
                <select
                  value={newPlMood}
                  onChange={(e) => setNewPlMood(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#12141c] border border-white/10 text-white text-xs outline-none focus:border-white/40"
                >
                  <option value="Discovery">Discovery</option>
                  <option value="Chill">Chill & Calm</option>
                  <option value="Focus">Focus & Study</option>
                  <option value="Workout">Energy & Workout</option>
                  <option value="Romantic">Romantic Melody</option>
                  <option value="Late Night">Late Night</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-zinc-400 hover:text-white text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-bold transition-all shadow-md"
                >
                  Create Playlist
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
