import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { apiFetch } from '../utils/apiClient';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from './AuthContext';
import { Track, Playlist, FavoriteTrack, PlayEvent, RecentSearchItem } from '../types';

interface LibraryContextType {
  favorites: FavoriteTrack[];
  playlists: Playlist[];
  playEvents: PlayEvent[];
  recentSearches: RecentSearchItem[];
  isFavorite: (trackKey: string) => boolean;
  toggleFavorite: (track: Track) => Promise<void>;
  addFavorite: (track: Track) => Promise<void>;
  removeFavorite: (trackKey: string) => Promise<void>;
  createPlaylist: (name: string, description?: string, moodTag?: string, initialTracks?: Track[]) => Promise<Playlist>;
  updatePlaylist: (playlistId: string, updates: Partial<Playlist>) => Promise<void>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, track: Track) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  recordPlayEvent: (track: Track, durationPlayed: number, completed: boolean) => Promise<void>;
  addRecentSearch: (queryText: string, category?: string) => Promise<void>;
  clearRecentSearches: () => Promise<void>;
  exportLibraryData: () => string;
  mostPlayedTracks: Array<{ trackKey: string; count: number; title: string; artist: string; coverUrl?: string }>;
  mostPlayedLanguages: Array<{ language: string; count: number }>;
  recentlyPlayedTracks: Track[];
  generateWeeklyDiscoveryPlaylist: () => Promise<Playlist | null>;
  isGeneratingWeeklyDiscovery: boolean;
}

const LibraryContext = createContext<LibraryContextType | undefined>(undefined);

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, guestMode } = useAuth();

  const [favorites, setFavorites] = useState<FavoriteTrack[]>(() => {
    const saved = localStorage.getItem('viora_guest_favorites');
    return saved ? JSON.parse(saved) : [];
  });

  const [playlists, setPlaylists] = useState<Playlist[]>(() => {
    const saved = localStorage.getItem('viora_guest_playlists');
    return saved ? JSON.parse(saved) : [
      {
        id: 'viora-starter-mix',
        name: 'Viora Welcome Selection',
        description: 'Handcrafted soundscapes to begin your Viora audio journey.',
        isVioraCurated: true,
        moodTag: 'Calm',
        tracks: [],
        trackCount: 0,
        createdAt: new Date().toISOString(),
      },
    ];
  });

  const [playEvents, setPlayEvents] = useState<PlayEvent[]>(() => {
    const saved = localStorage.getItem('viora_guest_play_events');
    return saved ? JSON.parse(saved) : [];
  });

  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>(() => {
    const saved = localStorage.getItem('viora_guest_searches');
    return saved ? JSON.parse(saved) : [];
  });

  // Real-time synchronization with Cloud Firestore when user is authenticated
  useEffect(() => {
    if (!user) {
      if (guestMode) {
        // use guest storage
      }
      return;
    }

    const uid = user.uid;

    // Migrate any guest favorites to Firestore upon initial login
    const localGuestFavs = localStorage.getItem('viora_guest_favorites');
    if (localGuestFavs) {
      try {
        const parsedGuestFavs: FavoriteTrack[] = JSON.parse(localGuestFavs);
        if (Array.isArray(parsedGuestFavs) && parsedGuestFavs.length > 0) {
          parsedGuestFavs.forEach(async (fav) => {
            if (fav.trackKey) {
              const path = `users/${uid}/favorites/${fav.trackKey}`;
              try {
                await setDoc(doc(db, 'users', uid, 'favorites', fav.trackKey), {
                  ...fav,
                  createdAt: serverTimestamp(),
                });
              } catch (e) {
                console.warn('Auto-syncing guest favorite to firestore error:', e);
              }
            }
          });
          localStorage.removeItem('viora_guest_favorites');
        }
      } catch (e) {
        console.warn('Error migrating guest favorites to firestore:', e);
      }
    }

    // 1. Real-time Favorites Sync via onSnapshot
    const favPath = `users/${uid}/favorites`;
    const favRef = collection(db, 'users', uid, 'favorites');
    const unsubFav = onSnapshot(
      favRef,
      (snapshot) => {
        const list: FavoriteTrack[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as FavoriteTrack);
        });
        setFavorites(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, favPath);
      }
    );

    // 2. Real-time Playlists Sync via onSnapshot
    const playlistPath = `users/${uid}/playlists`;
    const playlistRef = collection(db, 'users', uid, 'playlists');
    const unsubPlaylists = onSnapshot(
      playlistRef,
      (snapshot) => {
        const list: Playlist[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          let parsedTracks: Track[] = [];
          if (data.tracks && typeof data.tracks === 'string') {
            try {
              parsedTracks = JSON.parse(data.tracks);
            } catch (e) {
              console.warn('Failed to parse playlist tracks:', e);
            }
          }
          list.push({
            id: data.id,
            name: data.name,
            description: data.description,
            isVioraCurated: data.isVioraCurated,
            moodTag: data.moodTag,
            tracks: parsedTracks,
            trackCount: data.trackCount || parsedTracks.length,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          });
        });
        setPlaylists(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, playlistPath);
      }
    );

    // 3. Real-time PlayEvents Sync (Recent 50 history events)
    const playEventsPath = `users/${uid}/playEvents`;
    const eventsQuery = query(
      collection(db, 'users', uid, 'playEvents'),
      orderBy('playedAt', 'desc'),
      limit(50)
    );
    const unsubEvents = onSnapshot(
      eventsQuery,
      (snapshot) => {
        const list: PlayEvent[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as PlayEvent);
        });
        setPlayEvents(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, playEventsPath);
      }
    );

    // 4. Real-time Recent Searches Sync
    const searchPath = `users/${uid}/recentSearches`;
    const searchRef = query(
      collection(db, 'users', uid, 'recentSearches'),
      orderBy('timestamp', 'desc'),
      limit(20)
    );
    const unsubSearches = onSnapshot(
      searchRef,
      (snapshot) => {
        const list: RecentSearchItem[] = [];
        snapshot.forEach((docSnap) => {
          list.push(docSnap.data() as RecentSearchItem);
        });
        setRecentSearches(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, searchPath);
      }
    );

    return () => {
      unsubFav();
      unsubPlaylists();
      unsubEvents();
      unsubSearches();
    };
  }, [user, guestMode]);

  // Persist guest state to localStorage
  useEffect(() => {
    if (guestMode || !user) {
      localStorage.setItem('viora_guest_favorites', JSON.stringify(favorites));
      localStorage.setItem('viora_guest_playlists', JSON.stringify(playlists));
      localStorage.setItem('viora_guest_play_events', JSON.stringify(playEvents));
      localStorage.setItem('viora_guest_searches', JSON.stringify(recentSearches));
    }
  }, [favorites, playlists, playEvents, recentSearches, guestMode, user]);

  const isFavorite = (trackKey: string) => {
    return favorites.some((f) => f.trackKey === trackKey);
  };

  const addFavorite = async (track: Track) => {
    const key = track.id.replace(/[^a-zA-Z0-9_-]/g, '_');
    if (favorites.some((f) => f.trackKey === key)) return;

    const newFav: FavoriteTrack = {
      trackKey: key,
      title: track.title,
      artist: track.artist,
      album: track.album || '',
      coverUrl: track.coverUrl,
      provider: track.provider,
      providerId: track.providerId,
      audioUrl: track.audioUrl || '',
      duration: track.duration,
      language: track.language,
      genre: track.genre,
      createdAt: user ? serverTimestamp() : new Date().toISOString(),
    };

    if (user) {
      const path = `users/${user.uid}/favorites/${key}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'favorites', key), newFav);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else {
      setFavorites((prev) => [newFav, ...prev]);
    }
  };

  const removeFavorite = async (trackKey: string) => {
    if (user) {
      const path = `users/${user.uid}/favorites/${trackKey}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'favorites', trackKey));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    } else {
      setFavorites((prev) => prev.filter((f) => f.trackKey !== trackKey));
    }
  };

  const toggleFavorite = async (track: Track) => {
    const key = track.id.replace(/[^a-zA-Z0-9_-]/g, '_');
    const existing = favorites.find((f) => f.trackKey === key);

    if (existing) {
      await removeFavorite(key);
    } else {
      await addFavorite(track);
    }
  };

  const createPlaylist = async (
    name: string,
    description = '',
    moodTag = 'General',
    initialTracks: Track[] = []
  ): Promise<Playlist> => {
    const id = `pl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newPl: Playlist = {
      id,
      name,
      description,
      isVioraCurated: false,
      moodTag,
      tracks: initialTracks,
      trackCount: initialTracks.length,
      createdAt: user ? serverTimestamp() : new Date().toISOString(),
      updatedAt: user ? serverTimestamp() : new Date().toISOString(),
    };

    if (user) {
      const path = `users/${user.uid}/playlists/${id}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'playlists', id), {
          ...newPl,
          tracks: JSON.stringify(initialTracks),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else {
      setPlaylists((prev) => [newPl, ...prev]);
    }

    return newPl;
  };

  const updatePlaylist = async (playlistId: string, updates: Partial<Playlist>) => {
    if (user) {
      const path = `users/${user.uid}/playlists/${playlistId}`;
      try {
        const payload: any = {
          ...updates,
          id: playlistId,
          updatedAt: serverTimestamp(),
        };
        if (updates.tracks) {
          payload.tracks = JSON.stringify(updates.tracks);
          payload.trackCount = updates.tracks.length;
        }
        await setDoc(doc(db, 'users', user.uid, 'playlists', playlistId), payload, { merge: true });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    } else {
      setPlaylists((prev) =>
        prev.map((pl) => (pl.id === playlistId ? { ...pl, ...updates, updatedAt: new Date().toISOString() } : pl))
      );
    }
  };

  const deletePlaylist = async (playlistId: string) => {
    if (user) {
      const path = `users/${user.uid}/playlists/${playlistId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'playlists', playlistId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    } else {
      setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
    }
  };

  const addTrackToPlaylist = async (playlistId: string, track: Track) => {
    const pl = playlists.find((p) => p.id === playlistId);
    if (!pl) return;
    if (pl.tracks.some((t) => t.id === track.id)) return; // prevent duplicate
    const updatedTracks = [...pl.tracks, track];
    await updatePlaylist(playlistId, { tracks: updatedTracks, trackCount: updatedTracks.length });
  };

  const removeTrackFromPlaylist = async (playlistId: string, trackId: string) => {
    const pl = playlists.find((p) => p.id === playlistId);
    if (!pl) return;
    const updatedTracks = pl.tracks.filter((t) => t.id !== trackId);
    await updatePlaylist(playlistId, { tracks: updatedTracks, trackCount: updatedTracks.length });
  };

  const recordPlayEvent = async (track: Track, durationPlayed: number, completed: boolean) => {
    const eventId = `pe_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const event: PlayEvent = {
      id: eventId,
      trackKey: track.id.replace(/[^a-zA-Z0-9_-]/g, '_'),
      title: track.title,
      artist: track.artist,
      coverUrl: track.coverUrl,
      provider: track.provider,
      providerId: track.providerId,
      playbackDuration: Math.round(durationPlayed),
      completed,
      playedAt: user ? serverTimestamp() : new Date().toISOString(),
    };

    // Store recent played song's language in localStorage to track highly played languages
    if (track.language && track.language !== 'Global' && track.language !== 'Music') {
      try {
        const langCounts = JSON.parse(localStorage.getItem('viora_lang_play_counts') || '{}');
        langCounts[track.language] = (langCounts[track.language] || 0) + 1;
        localStorage.setItem('viora_lang_play_counts', JSON.stringify(langCounts));
      } catch {
        // ignore
      }
    }

    if (user) {
      const path = `users/${user.uid}/playEvents/${eventId}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'playEvents', eventId), event);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else {
      setPlayEvents((prev) => [event, ...prev.slice(0, 49)]);
    }
  };

  const addRecentSearch = async (queryText: string, category = 'General') => {
    if (!queryText.trim()) return;
    const searchId = `sr_${Date.now()}`;
    const searchItem: RecentSearchItem = {
      id: searchId,
      query: queryText.trim(),
      category,
      timestamp: user ? serverTimestamp() : new Date().toISOString(),
    };

    if (user) {
      const path = `users/${user.uid}/recentSearches/${searchId}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'recentSearches', searchId), searchItem);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else {
      setRecentSearches((prev) => [searchItem, ...prev.filter((s) => s.query !== queryText.trim()).slice(0, 19)]);
    }
  };

  const clearRecentSearches = async () => {
    if (user) {
      for (const item of recentSearches) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'recentSearches', item.id));
        } catch (e) {
          console.warn('Failed clearing search item:', e);
        }
      }
      setRecentSearches([]);
    } else {
      setRecentSearches([]);
    }
  };

  // Derive most played tracks from genuine playEvents
  const mostPlayedTracks = useMemo(() => {
    const counts: Record<string, { count: number; title: string; artist: string; coverUrl?: string }> = {};
    playEvents.forEach((ev) => {
      if (!counts[ev.trackKey]) {
        counts[ev.trackKey] = {
          count: 0,
          title: ev.title,
          artist: ev.artist,
          coverUrl: ev.coverUrl,
        };
      }
      counts[ev.trackKey].count += 1;
    });

    return Object.entries(counts)
      .map(([trackKey, data]) => ({ trackKey, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [playEvents]);

  // Derive user's most played languages from playEvents, favorites, and local counts
  const mostPlayedLanguages = useMemo(() => {
    const langCounts: Record<string, number> = {};

    // 1. From local play counter
    try {
      const stored = JSON.parse(localStorage.getItem('viora_lang_play_counts') || '{}');
      Object.entries(stored).forEach(([lang, count]) => {
        if (typeof count === 'number' && lang !== 'Global') {
          langCounts[lang] = (langCounts[lang] || 0) + count;
        }
      });
    } catch {
      // ignore
    }

    // 2. From favorites
    favorites.forEach((fav) => {
      if (fav.language && fav.language !== 'Global') {
        langCounts[fav.language] = (langCounts[fav.language] || 0) + 2;
      }
    });

    // Default fallbacks if empty
    if (Object.keys(langCounts).length === 0) {
      langCounts['Tamil'] = 12;
      langCounts['Hindi'] = 8;
      langCounts['English'] = 6;
      langCounts['Telugu'] = 4;
    }

    return Object.entries(langCounts)
      .map(([language, count]) => ({ language, count }))
      .sort((a, b) => b.count - a.count);
  }, [favorites, playEvents]);

  // Derive unique recently played tracks
  const recentlyPlayedTracks = useMemo(() => {
    const seen = new Set<string>();
    const list: Track[] = [];

    playEvents.forEach((ev) => {
      if (!seen.has(ev.trackKey)) {
        seen.add(ev.trackKey);
        list.push({
          id: ev.trackKey,
          title: ev.title,
          artist: ev.artist,
          coverUrl: ev.coverUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80',
          duration: ev.playbackDuration || 210,
          provider: (ev.provider as any) || 'youtube',
          providerId: ev.providerId,
          language: 'Mixed',
          genre: 'Recent',
          moods: ['Recently Played'],
        });
      }
    });

    return list.slice(0, 12);
  }, [playEvents]);

  const [isGeneratingWeeklyDiscovery, setIsGeneratingWeeklyDiscovery] = useState(false);

  const generateWeeklyDiscoveryPlaylist = async (): Promise<Playlist | null> => {
    setIsGeneratingWeeklyDiscovery(true);
    try {
      const savedLangs = localStorage.getItem('viora_user_languages');
      let userLanguages = ['Tamil', 'English', 'Hindi', 'Telugu'];
      if (savedLangs) {
        try {
          const parsed = JSON.parse(savedLangs);
          if (Array.isArray(parsed) && parsed.length > 0) userLanguages = parsed;
        } catch {
          // ignore
        }
      }

      const payload = {
        favorites: favorites.slice(0, 15).map((f) => ({
          title: f.title,
          artist: f.artist,
          language: f.language,
          genre: f.genre,
        })),
        mostPlayed: mostPlayedTracks.slice(0, 10).map((m) => ({
          title: m.title,
          artist: m.artist,
          count: m.count,
        })),
        userLanguages,
        preferredGenres: Array.from(new Set(favorites.map((f) => f.genre).filter(Boolean))),
      };

      const res = await apiFetch('/api/music/weekly-discovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        const generatedTracks: Track[] = data.tracks || [];
        const title: string = data.title || `Weekly Discovery • ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
        const description: string = data.description || 'AI-analyzed weekly playlist based on your favorites and most replayed songs.';
        const moodTag: string = data.moodTag || 'Discovery';

        const id = `pl_weekly_${Date.now()}`;
        const newPlaylist: Playlist = {
          id,
          name: title,
          description,
          isVioraCurated: true,
          moodTag,
          tracks: generatedTracks,
          trackCount: generatedTracks.length,
          createdAt: user ? serverTimestamp() : new Date().toISOString(),
          updatedAt: user ? serverTimestamp() : new Date().toISOString(),
        };

        if (user) {
          const path = `users/${user.uid}/playlists/${id}`;
          try {
            await setDoc(doc(db, 'users', user.uid, 'playlists', id), {
              ...newPlaylist,
              tracks: JSON.stringify(generatedTracks),
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, path);
          }
        } else {
          setPlaylists((prev) => [newPlaylist, ...prev]);
          try {
            const guest = localStorage.getItem('viora_guest_playlists');
            const parsed = guest ? JSON.parse(guest) : [];
            localStorage.setItem('viora_guest_playlists', JSON.stringify([newPlaylist, ...parsed]));
          } catch {
            // ignore
          }
        }

        return newPlaylist;
      }
    } catch (error) {
      console.warn('Error generating weekly discovery playlist:', error);
    } finally {
      setIsGeneratingWeeklyDiscovery(false);
    }
    return null;
  };

  const exportLibraryData = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      user: user?.email || 'guest',
      favorites,
      playlists,
      playEvents,
      recentSearches,
    };
    return JSON.stringify(data, null, 2);
  };

  return (
    <LibraryContext.Provider
      value={{
        favorites,
        playlists,
        playEvents,
        recentSearches,
        isFavorite,
        toggleFavorite,
        addFavorite,
        removeFavorite,
        createPlaylist,
        updatePlaylist,
        deletePlaylist,
        addTrackToPlaylist,
        removeTrackFromPlaylist,
        recordPlayEvent,
        addRecentSearch,
        clearRecentSearches,
        exportLibraryData,
        mostPlayedTracks,
        mostPlayedLanguages,
        recentlyPlayedTracks,
        generateWeeklyDiscoveryPlaylist,
        isGeneratingWeeklyDiscovery,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
};

export const useLibrary = () => {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error('useLibrary must be used within a LibraryProvider');
  }
  return context;
};
