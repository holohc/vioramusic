import { OfflineStoredTrack } from '../types';

const DB_NAME = 'viora_vault_v1';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      return reject(new Error('IndexedDB is not supported in this environment'));
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('downloadedAt', 'downloadedAt', { unique: false });
        store.createIndex('lastPlayedAt', 'lastPlayedAt', { unique: false });
        store.createIndex('isPinned', 'isPinned', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveOfflineTrack(track: OfflineStoredTrack): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(track);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getOfflineTrack(id: string): Promise<OfflineStoredTrack | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllOfflineTracks(): Promise<OfflineStoredTrack[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteOfflineTrack(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function togglePinOfflineTrack(id: string): Promise<boolean> {
  const track = await getOfflineTrack(id);
  if (!track) return false;

  const newPinned = !track.isPinned;
  track.isPinned = newPinned;
  await saveOfflineTrack(track);
  return newPinned;
}

export async function updateLastPlayedOfflineTrack(id: string): Promise<void> {
  try {
    const track = await getOfflineTrack(id);
    if (track) {
      track.lastPlayedAt = new Date().toISOString();
      await saveOfflineTrack(track);
    }
  } catch (err) {
    console.warn('[OfflineStorage] updateLastPlayed error:', err);
  }
}

/**
 * Automated 14-day LRU Eviction Engine (Confirmed Decision 3)
 * Evicts audio tracks that haven't been played in > 14 days, UNLESS they are pinned by the user.
 */
export async function evictStaleTracks(retentionDays = 14): Promise<{ evictedCount: number; freedBytes: number }> {
  const tracks = await getAllOfflineTracks();
  const cutoffTime = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
  let evictedCount = 0;
  let freedBytes = 0;

  for (const track of tracks) {
    if (track.isPinned) continue; // Pinned tracks are never evicted

    const lastTime = new Date(track.lastPlayedAt || track.downloadedAt).getTime();
    if (lastTime < cutoffTime) {
      await deleteOfflineTrack(track.id);
      evictedCount++;
      freedBytes += track.sizeBytes || 0;
    }
  }

  try {
    localStorage.setItem('viora_last_lru_sweep', new Date().toISOString());
  } catch {}

  return { evictedCount, freedBytes };
}

export async function calculateStorageUsage(): Promise<{
  trackCount: number;
  totalBytes: number;
  formattedSize: string;
  pinnedCount: number;
}> {
  try {
    const tracks = await getAllOfflineTracks();
    const totalBytes = tracks.reduce((acc, t) => acc + (t.sizeBytes || 0), 0);
    const pinnedCount = tracks.filter((t) => t.isPinned).length;

    const formattedSize =
      totalBytes > 1024 * 1024 * 1024
        ? (totalBytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB'
        : totalBytes > 1024 * 1024
        ? (totalBytes / (1024 * 1024)).toFixed(1) + ' MB'
        : (totalBytes / 1024).toFixed(0) + ' KB';

    return {
      trackCount: tracks.length,
      totalBytes,
      formattedSize,
      pinnedCount,
    };
  } catch {
    return { trackCount: 0, totalBytes: 0, formattedSize: '0 MB', pinnedCount: 0 };
  }
}

export async function clearEntireVault(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
