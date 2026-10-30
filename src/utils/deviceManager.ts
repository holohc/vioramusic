/**
 * Device Manager & Session State Memory
 * 
 * Remembers currently playing song, playback position, and volume per device name
 * and syncs across Firebase Firestore and local device storage.
 */

import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Track } from '../types';

export interface DeviceSessionState {
  id: string;
  deviceName: string;
  lastPlayedTrackId: string;
  lastPlayedTitle: string;
  lastPlayedArtist: string;
  lastPlayedCoverUrl: string;
  lastPlayedProviderId: string;
  lastPlayedLanguage: string;
  playbackPosition: number;
  updatedAt?: any;
}

/**
 * Detects a human-readable device name based on platform, screen, and user agent
 */
export function getAutoDetectedDeviceName(): string {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'Web Player';
  }

  // Check if user set a custom name
  const savedName = localStorage.getItem('viora_device_name');
  if (savedName && savedName.trim()) {
    return savedName.trim();
  }

  const ua = navigator.userAgent;
  let deviceType = 'Desktop';
  let os = 'Web';

  if (/iPhone/i.test(ua)) {
    deviceType = 'iPhone';
    os = 'iOS';
  } else if (/iPad/i.test(ua)) {
    deviceType = 'iPad';
    os = 'iPadOS';
  } else if (/Android/i.test(ua)) {
    deviceType = 'Mobile Phone';
    os = 'Android';
  } else if (/Macintosh|Mac OS X/i.test(ua)) {
    deviceType = 'Mac';
    os = 'macOS';
  } else if (/Windows NT/i.test(ua)) {
    deviceType = 'PC';
    os = 'Windows';
  } else if (/Linux/i.test(ua)) {
    deviceType = 'Computer';
    os = 'Linux';
  }

  const browser = /Edg/i.test(ua)
    ? 'Edge'
    : /Chrome/i.test(ua)
    ? 'Chrome'
    : /Safari/i.test(ua)
    ? 'Safari'
    : /Firefox/i.test(ua)
    ? 'Firefox'
    : 'Browser';

  return `${deviceType} (${browser} on ${os})`;
}

/**
 * Gets or creates a unique persistent Device ID
 */
export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'device-default';

  let deviceId = localStorage.getItem('viora_device_id');
  if (!deviceId) {
    const randomHex = Math.random().toString(36).substring(2, 10);
    deviceId = `dev-${Date.now().toString(36)}-${randomHex}`;
    localStorage.setItem('viora_device_id', deviceId);
  }
  return deviceId;
}

/**
 * Remembers currently played track and position on this device and stores in Firebase
 */
export async function saveDevicePlaybackSession(
  track: Track,
  position: number,
  customDeviceName?: string
): Promise<void> {
  if (!track) return;

  const deviceId = getOrCreateDeviceId();
  const deviceName = customDeviceName || getAutoDetectedDeviceName();

  const sessionPayload: DeviceSessionState = {
    id: deviceId,
    deviceName,
    lastPlayedTrackId: track.id,
    lastPlayedTitle: track.title,
    lastPlayedArtist: track.artist,
    lastPlayedCoverUrl: track.coverUrl || '',
    lastPlayedProviderId: track.providerId || '',
    lastPlayedLanguage: track.language || 'Music',
    playbackPosition: Math.floor(position || 0),
  };

  // 1. Instant local persistence (0ms)
  try {
    localStorage.setItem('viora_last_device_session', JSON.stringify(sessionPayload));
    localStorage.setItem('viora_device_name', deviceName);
  } catch {
    // ignore
  }

  // 2. Synchronize with Firebase Firestore if user is authenticated
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const sessionDocRef = doc(db, 'users', currentUser.uid, 'deviceSessions', deviceId);
      await setDoc(
        sessionDocRef,
        {
          ...sessionPayload,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Firebase device session sync error:', err);
    }
  }
}

/**
 * Loads the last remembered playback session on this device
 */
export async function loadDevicePlaybackSession(): Promise<DeviceSessionState | null> {
  const deviceId = getOrCreateDeviceId();

  // 1. Try Firebase if signed in
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const sessionDocRef = doc(db, 'users', currentUser.uid, 'deviceSessions', deviceId);
      const snap = await getDoc(sessionDocRef);
      if (snap.exists()) {
        return snap.data() as DeviceSessionState;
      }
    } catch (err) {
      console.warn('Could not fetch remote device session, using local cache:', err);
    }
  }

  // 2. Fallback to local device memory
  try {
    const raw = localStorage.getItem('viora_last_device_session');
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // ignore
  }

  return null;
}
