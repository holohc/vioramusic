import React, { createContext, useContext, useState, useEffect } from 'react';
import { Track, DownloadItem, DownloadQuality, OfflineStoredTrack } from '../types';
import {
  saveOfflineTrack,
  deleteOfflineTrack,
  getAllOfflineTracks,
  calculateStorageUsage,
  togglePinOfflineTrack,
  evictStaleTracks,
  clearEntireVault,
} from '../utils/offlineStorage';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';

interface DownloadContextType {
  downloads: DownloadItem[];
  activeDownloadsCount: number;
  offlineTracks: OfflineStoredTrack[];
  storageUsage: { trackCount: number; totalBytes: number; formattedSize: string; pinnedCount: number };
  startDownload: (track: Track, quality?: DownloadQuality) => Promise<void>;
  cancelDownload: (trackId: string) => void;
  deleteDownloadedTrack: (trackId: string) => Promise<void>;
  togglePinTrack: (trackId: string) => Promise<boolean>;
  isDownloaded: (trackId: string) => boolean;
  isDownloading: (trackId: string) => boolean;
  getDownloadItem: (trackId: string) => DownloadItem | undefined;
  refreshStorageUsage: () => Promise<void>;
  runAutomatedLruEviction: () => Promise<{ evictedCount: number; freedBytes: number }>;
  clearAllOfflineStorage: () => Promise<void>;
}

const DownloadContext = createContext<DownloadContextType | undefined>(undefined);

export const DownloadProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [offlineTracks, setOfflineTracks] = useState<OfflineStoredTrack[]>([]);
  const [storageUsage, setStorageUsage] = useState({
    trackCount: 0,
    totalBytes: 0,
    formattedSize: '0 MB',
    pinnedCount: 0,
  });

  const abortControllersRef = React.useRef<Map<string, AbortController>>(new Map());

  // Load existing offline tracks on startup
  const refreshStorageUsage = async () => {
    try {
      const tracks = await getAllOfflineTracks();
      setOfflineTracks(tracks);
      const usage = await calculateStorageUsage();
      setStorageUsage(usage);
    } catch (err) {
      console.warn('[DownloadContext] Error loading storage:', err);
    }
  };

  useEffect(() => {
    refreshStorageUsage();

    // Check automated 14-day LRU eviction once every 24 hours (Confirmed Decision 3)
    const runLruCheck = async () => {
      try {
        const lastSweep = localStorage.getItem('viora_last_lru_sweep');
        const now = Date.now();
        if (!lastSweep || now - new Date(lastSweep).getTime() > 24 * 60 * 60 * 1000) {
          const res = await evictStaleTracks(14);
          if (res.evictedCount > 0) {
            console.info(`[Viora LRU] Evicted ${res.evictedCount} audio tracks older than 14 days.`);
            refreshStorageUsage();
          }
        }
      } catch (err) {
        console.warn('[Viora LRU] Auto-eviction error:', err);
      }
    };

    runLruCheck();
  }, []);

  const isDownloaded = (trackId: string) => {
    return offlineTracks.some((t) => t.id === trackId);
  };

  const isDownloading = (trackId: string) => {
    return downloads.some((d) => d.trackId === trackId && (d.status === 'downloading' || d.status === 'pending'));
  };

  const getDownloadItem = (trackId: string) => {
    return downloads.find((d) => d.trackId === trackId);
  };

  const startDownload = async (track: Track, quality: DownloadQuality = '128k') => {
    if (isDownloaded(track.id)) {
      return;
    }

    const existing = downloads.find((d) => d.trackId === track.id);
    if (existing && existing.status === 'downloading') {
      return;
    }

    const downloadId = `dl-${track.id}-${Date.now()}`;
    const newItem: DownloadItem = {
      id: downloadId,
      trackId: track.id,
      title: track.title,
      artist: track.artist,
      movie: track.movie,
      album: track.album,
      coverUrl: track.coverUrl,
      quality,
      status: 'downloading',
      progress: 5,
      downloadedBytes: 0,
      totalBytes: quality === '320k' ? 9 * 1024 * 1024 : 3.5 * 1024 * 1024,
      downloadedAt: new Date().toISOString(),
    };

    setDownloads((prev) => [newItem, ...prev.filter((d) => d.trackId !== track.id)]);

    const controller = new AbortController();
    abortControllersRef.current.set(track.id, controller);

    try {
      // Determine download stream URL
      let downloadUrl = `/api/engine-b/download?sourceId=${encodeURIComponent(track.providerId || track.id)}&q=${quality}`;
      if (track.audioUrl && !track.audioUrl.startsWith('/api') && track.provider === 'licensed_audio') {
        downloadUrl = track.audioUrl;
      }

      const startTime = Date.now();
      const response = await fetch(downloadUrl, {
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Download HTTP error ${response.status}: ${response.statusText}`);
      }

      const contentLength = response.headers.get('content-length');
      const totalBytes = contentLength ? parseInt(contentLength, 10) : newItem.totalBytes;

      if (!response.body) {
        throw new Error('Readable stream not supported');
      }

      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let receivedBytes = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        chunks.push(value);
        receivedBytes += value.length;

        const percent = Math.min(99, Math.round((receivedBytes / totalBytes) * 100));
        const elapsedSec = (Date.now() - startTime) / 1000;
        const speedBps = elapsedSec > 0 ? Math.round(receivedBytes / elapsedSec) : 0;

        setDownloads((prev) =>
          prev.map((d) =>
            d.id === downloadId
              ? {
                  ...d,
                  progress: percent,
                  downloadedBytes: receivedBytes,
                  totalBytes: Math.max(totalBytes, receivedBytes),
                  speedBps,
                }
              : d
          )
        );
      }

      // Merge Uint8Array chunks into single Blob
      const audioBlob = new Blob(chunks as BlobPart[], { type: 'audio/mpeg' });

      // Save to IndexedDB
      const offlineItem: OfflineStoredTrack = {
        id: track.id,
        title: track.title,
        artist: track.artist,
        movie: track.movie,
        album: track.album,
        coverUrl: track.coverUrl,
        duration: track.duration || 240,
        quality,
        mimeType: 'audio/mpeg',
        sizeBytes: audioBlob.size,
        downloadedAt: new Date().toISOString(),
        lastPlayedAt: new Date().toISOString(),
        isPinned: false,
        blob: audioBlob,
      };

      await saveOfflineTrack(offlineItem);

      // Sync metadata to Cloud Firestore if logged in
      if (user && !user.isAnonymous) {
        try {
          const docRef = doc(db, 'users', user.uid, 'download_metadata', track.id.replace(/[^a-zA-Z0-9_-]/g, '_'));
          await setDoc(
            docRef,
            {
              id: track.id,
              title: track.title,
              artist: track.artist,
              album: track.album || track.movie || '',
              quality,
              sizeBytes: audioBlob.size,
              downloadedAt: new Date(),
              lastPlayedAt: new Date(),
              isPinned: false,
            },
            { merge: true }
          );
        } catch (fsErr) {
          console.warn('[DownloadContext] Firestore sync warning:', fsErr);
        }
      }

      // Mark completed
      setDownloads((prev) =>
        prev.map((d) =>
          d.id === downloadId
            ? {
                ...d,
                status: 'completed',
                progress: 100,
                downloadedBytes: receivedBytes,
                totalBytes: receivedBytes,
              }
            : d
        )
      );

      await refreshStorageUsage();
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setDownloads((prev) =>
          prev.map((d) => (d.id === downloadId ? { ...d, status: 'cancelled' } : d))
        );
      } else {
        console.error('[DownloadContext] Download failed:', err);
        setDownloads((prev) =>
          prev.map((d) =>
            d.id === downloadId ? { ...d, status: 'failed', error: err.message || 'Download error' } : d
          )
        );
      }
    } finally {
      abortControllersRef.current.delete(track.id);
    }
  };

  const cancelDownload = (trackId: string) => {
    const controller = abortControllersRef.current.get(trackId);
    if (controller) {
      controller.abort();
      abortControllersRef.current.delete(trackId);
    }
    setDownloads((prev) =>
      prev.map((d) => (d.trackId === trackId ? { ...d, status: 'cancelled' } : d))
    );
  };

  const deleteDownloadedTrack = async (trackId: string) => {
    try {
      await deleteOfflineTrack(trackId);

      if (user && !user.isAnonymous) {
        try {
          const docRef = doc(db, 'users', user.uid, 'download_metadata', trackId.replace(/[^a-zA-Z0-9_-]/g, '_'));
          await deleteDoc(docRef);
        } catch {}
      }

      setDownloads((prev) => prev.filter((d) => d.trackId !== trackId));
      await refreshStorageUsage();
    } catch (err) {
      console.warn('[DownloadContext] Delete error:', err);
    }
  };

  const togglePinTrack = async (trackId: string): Promise<boolean> => {
    const pinned = await togglePinOfflineTrack(trackId);
    await refreshStorageUsage();
    return pinned;
  };

  const runAutomatedLruEviction = async () => {
    const res = await evictStaleTracks(14);
    await refreshStorageUsage();
    return res;
  };

  const clearAllOfflineStorage = async () => {
    await clearEntireVault();
    setDownloads([]);
    await refreshStorageUsage();
  };

  const activeDownloadsCount = downloads.filter(
    (d) => d.status === 'downloading' || d.status === 'pending'
  ).length;

  return (
    <DownloadContext.Provider
      value={{
        downloads,
        activeDownloadsCount,
        offlineTracks,
        storageUsage,
        startDownload,
        cancelDownload,
        deleteDownloadedTrack,
        togglePinTrack,
        isDownloaded,
        isDownloading,
        getDownloadItem,
        refreshStorageUsage,
        runAutomatedLruEviction,
        clearAllOfflineStorage,
      }}
    >
      {children}
    </DownloadContext.Provider>
  );
};

export const useDownloads = () => {
  const context = useContext(DownloadContext);
  if (!context) {
    throw new Error('useDownloads must be used within a DownloadProvider');
  }
  return context;
};
