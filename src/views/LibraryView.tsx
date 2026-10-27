import React, { useState } from 'react';
import { Track, Playlist } from '../types';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { TrackItem } from '../components/TrackItem';
import {
  Library,
  ListMusic,
  Heart,
  Clock,
  Flame,
  Plus,
  Trash2,
  Sparkles,
  Play,
  Search,
  Music,
  Check,
} from 'lucide-react';

interface LibraryViewProps {
  initialTab?: 'playlists' | 'favorites' | 'recently_played' | 'most_played';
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
  } = useLibrary();

  const { playTrack } = usePlayer();

  const [activeTab, setActiveTab] = useState<'playlists' | 'favorites' | 'recently_played' | 'most_played'>(
    initialTab
  );
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(
    playlists.length > 0 ? playlists[0].id : null
  );

  // New playlist modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlName, setNewPlName] = useState('');
  const [newPlDesc, setNewPlDesc] = useState('');
  const [newPlMood, setNewPlMood] = useState('Chill');
  const [filterQuery, setFilterQuery] = useState('');

  const selectedPlaylist = playlists.find((p) => p.id === selectedPlaylistId);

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

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            My Sound Library
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Personal playlists, favorited recordings, and calculated listening statistics.
          </p>
        </div>

        {/* Tab Pills */}
        <div className="flex items-center space-x-1 p-1 rounded-2xl bg-[#12141f] border border-white/5 text-xs">
          <button
            onClick={() => setActiveTab('playlists')}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition-colors ${
              activeTab === 'playlists' ? 'bg-violet-600 text-white font-semibold' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <ListMusic className="w-3.5 h-3.5" />
            <span>Playlists ({playlists.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('favorites')}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition-colors ${
              activeTab === 'favorites' ? 'bg-violet-600 text-white font-semibold' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Favorites ({favorites.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('recently_played')}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition-colors ${
              activeTab === 'recently_played' ? 'bg-violet-600 text-white font-semibold' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Recently Played</span>
          </button>

          <button
            onClick={() => setActiveTab('most_played')}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition-colors ${
              activeTab === 'most_played' ? 'bg-violet-600 text-white font-semibold' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Most Played</span>
          </button>
        </div>
      </div>

      {/* Playlists Tab */}
      {activeTab === 'playlists' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Left: Playlists List & Actions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-semibold text-zinc-400">
                Playlists
              </span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-violet-600/30 hover:bg-violet-600/50 text-violet-300 border border-violet-500/40 text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New</span>
                </button>
                <button
                  onClick={() => onNavigateToViora('Create an intelligent themed playlist for studying with peaceful melodies')}
                  className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-medium border border-white/5 transition-colors"
                  title="Ask Viora to curate a playlist"
                >
                  <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                  <span>AI Curate</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {playlists.map((pl) => {
                const isSelected = selectedPlaylistId === pl.id;
                return (
                  <div
                    key={pl.id}
                    onClick={() => setSelectedPlaylistId(pl.id)}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-violet-950/30 border-violet-500/40 text-white shadow-lg shadow-violet-950/20'
                        : 'bg-[#10121b] border-white/5 text-zinc-400 hover:text-white hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center space-x-3 truncate">
                      <div className="w-10 h-10 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center flex-shrink-0 text-violet-300">
                        <Music className="w-5 h-5" />
                      </div>
                      <div className="truncate">
                        <h4 className="text-sm font-semibold truncate text-zinc-100">{pl.name}</h4>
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
                <div className="flex flex-col sm:flex-row sm:items-center justify-between p-6 rounded-3xl bg-[#10121b] border border-white/5 gap-4">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-violet-400 font-mono">
                      Playlist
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
                    <button
                      onClick={() => handlePlayEntirePlaylist(selectedPlaylist)}
                      className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-lg shadow-violet-900/40 transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Play Playlist</span>
                    </button>
                  )}
                </div>

                {/* Tracks list */}
                {selectedPlaylist.tracks && selectedPlaylist.tracks.length > 0 ? (
                  <div className="space-y-2">
                    {selectedPlaylist.tracks.map((track, i) => (
                      <div key={`${track.id}-${i}`} className="group relative flex items-center justify-between">
                        <div className="flex-1">
                          <TrackItem track={track} index={i} playlistContext={selectedPlaylist.tracks} />
                        </div>
                        <button
                          onClick={() => removeTrackFromPlaylist(selectedPlaylist.id, track.id)}
                          className="opacity-0 group-hover:opacity-100 p-2 text-zinc-500 hover:text-rose-400 transition-all ml-2"
                          title="Remove from playlist"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-16 text-center rounded-2xl bg-[#0f1118] border border-white/5 p-6">
                    <ListMusic className="w-10 h-10 text-zinc-600 mx-auto mb-2" />
                    <h4 className="text-sm font-semibold text-white">This playlist is empty</h4>
                    <p className="text-xs text-zinc-400 mt-1">
                      Search any track or browse the home catalog and click "Add to Playlist".
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-20 text-center text-zinc-500 text-xs">
                Select a playlist to view tracks.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Favorites Tab */}
      {activeTab === 'favorites' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">
              Favorited Songs ({favorites.length})
            </h2>
            {favoriteTracks.length > 0 && (
              <button
                onClick={() => playTrack(favoriteTracks[0], favoriteTracks)}
                className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-md shadow-violet-900/40 transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play All Favorites</span>
              </button>
            )}
          </div>

          {favoriteTracks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {favoriteTracks.map((track, i) => (
                <TrackItem key={`lib-fav-${track.id}-${i}`} track={track} index={i} playlistContext={favoriteTracks} />
              ))}
            </div>
          ) : (
            <div className="py-20 text-center rounded-3xl bg-[#0f1118] border border-white/5 p-8 max-w-md mx-auto">
              <Heart className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">No Favorites Yet</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Click the heart icon on any track to save it to your permanent private collection.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Recently Played Tab */}
      {activeTab === 'recently_played' && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white">Listening History</h2>
          {recentlyPlayedTracks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {recentlyPlayedTracks.map((track, i) => (
                <TrackItem key={`lib-recent-${track.id}-${i}`} track={track} index={i} playlistContext={recentlyPlayedTracks} />
              ))}
            </div>
          ) : (
            <div className="py-20 text-center rounded-3xl bg-[#0f1118] border border-white/5 p-8 max-w-md mx-auto">
              <Clock className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">No History Yet</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Listening history records real playback events to calculate your personalized recommendations.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Most Played Tab */}
      {activeTab === 'most_played' && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white">Most Replayed Songs</h2>
          {mostPlayedTracks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {mostPlayedTracks.map((item, i) => {
                const trackObj: Track = {
                  id: item.trackKey,
                  title: item.title,
                  artist: item.artist,
                  coverUrl: item.coverUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80',
                  duration: 220,
                  provider: 'youtube',
                  providerId: 'e83VfF_v04U',
                  language: 'Mixed',
                  genre: 'Most Played',
                  moods: ['Comfort Music'],
                };
                return (
                  <div key={`lib-most-${item.trackKey}-${i}`} className="relative">
                    <TrackItem track={trackObj} index={i} />
                    <span className="absolute top-2 right-12 text-[10px] px-2 py-0.5 rounded-full bg-violet-950/80 border border-violet-500/30 text-violet-300 font-mono">
                      {item.count} play{item.count === 1 ? '' : 's'}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-20 text-center rounded-3xl bg-[#0f1118] border border-white/5 p-8 max-w-md mx-auto">
              <Flame className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">No Replay Statistics Yet</h3>
              <p className="text-xs text-zinc-400 mt-1">
                As you enjoy tracks multiple times, Viora automatically aggregates your most replayed comfort songs.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Create Playlist Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-md bg-[#10121d] border border-white/10 rounded-3xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-1">Create New Playlist</h3>
            <p className="text-xs text-zinc-400 mb-4">Give your playlist an identity and optional mood tag.</p>

            <form onSubmit={handleCreatePlaylist} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={newPlName}
                  onChange={(e) => setNewPlName(e.target.value)}
                  placeholder="e.g. Tamil Monsoon Melodies"
                  className="w-full bg-[#181a26] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-violet-500/50"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">Description (Optional)</label>
                <textarea
                  value={newPlDesc}
                  onChange={(e) => setNewPlDesc(e.target.value)}
                  placeholder="e.g. Soulful acoustic and violin melodies for evening study."
                  rows={2}
                  className="w-full bg-[#181a26] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-600 outline-none focus:border-violet-500/50"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1">Mood Tag</label>
                <select
                  value={newPlMood}
                  onChange={(e) => setNewPlMood(e.target.value)}
                  className="w-full bg-[#181a26] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none cursor-pointer"
                >
                  <option value="Chill">Chill & Relax</option>
                  <option value="Romantic">Romantic</option>
                  <option value="Emotional">Emotional Melody</option>
                  <option value="Focus">Focus & Study</option>
                  <option value="Workout">Workout Energy</option>
                  <option value="Sleep">Night & Sleep</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-zinc-400 hover:text-white text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-md shadow-violet-900/40"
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
