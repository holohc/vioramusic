import { Track } from '../types';

let currentNotification: Notification | null = null;

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission !== 'denied') {
    try {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    } catch {
      return false;
    }
  }
  return false;
}

export async function showTrackNotification(
  track: Track,
  isPlaying: boolean,
  onPlayPause?: () => void,
  onNext?: () => void
) {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }

  // Close previous notification if still open
  if (currentNotification) {
    try {
      currentNotification.close();
    } catch {
      // ignore
    }
  }

  const title = `${isPlaying ? '▶' : '⏸'} ${track.title}`;
  const options: any = {
    body: `${track.artist} • ${track.album || track.language || 'Viora+Music'}`,
    icon: track.coverUrl,
    tag: 'viora-music-playback',
    silent: true,
    badge: track.coverUrl,
    actions: [
      { action: 'playpause', title: isPlaying ? '⏸ Pause' : '▶ Play' },
      { action: 'next', title: '⏭ Next' },
    ],
  };

  // On Android Chrome & PWAs, ServiceWorkerRegistration.showNotification is required
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return;
      }
    } catch (swErr) {
      console.warn('ServiceWorker showNotification fallback:', swErr);
    }
  }

  // Desktop browser fallback
  try {
    currentNotification = new Notification(title, options);
    currentNotification.onclick = (event: any) => {
      if (event?.action === 'playpause' && onPlayPause) {
        onPlayPause();
      } else if (event?.action === 'next' && onNext) {
        onNext();
      } else {
        window.focus();
      }
    };
  } catch (err) {
    console.warn('Track notification error:', err);
  }
}

export async function testNotificationControls(track?: Track): Promise<boolean> {
  const granted = await requestNotificationPermission();
  if (!granted) return false;

  const testTrack: Track = track || {
    id: 'viora_test_notif',
    title: 'Viora+Music Lock-Screen Active',
    artist: 'Viora Audio Engine',
    album: 'Background Play Ready',
    coverUrl: '/pwa-512x512.png',
    duration: 240,
    language: 'Global',
    genre: 'Hi-Fi Audio',
    moods: ['Background', 'Lock Screen'],
    provider: 'licensed_audio',
    providerId: 'viora_test',
  };

  await showTrackNotification(testTrack, true);
  return true;
}


export function updateMediaSession(
  track: Track | null,
  isPlaying: boolean,
  currentTime: number,
  duration: number,
  actions: {
    onPlay: () => void;
    onPause: () => void;
    onPrevious: () => void;
    onNext: () => void;
    onSeekTo: (seconds: number) => void;
  }
) {
  if (!('mediaSession' in navigator)) return;

  if (!track) {
    navigator.mediaSession.metadata = null;
    navigator.mediaSession.playbackState = 'none';
    return;
  }

  // 1. Update Metadata (Native Lock Screen & Notification Center)
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title,
    artist: track.artist,
    album: track.album || `Viora+Music • ${track.language}`,
    artwork: [
      { src: track.coverUrl, sizes: '96x96', type: 'image/jpeg' },
      { src: track.coverUrl, sizes: '128x128', type: 'image/jpeg' },
      { src: track.coverUrl, sizes: '192x192', type: 'image/jpeg' },
      { src: track.coverUrl, sizes: '256x256', type: 'image/jpeg' },
      { src: track.coverUrl, sizes: '384x384', type: 'image/jpeg' },
      { src: track.coverUrl, sizes: '512x512', type: 'image/jpeg' },
    ],
  });

  // 2. Playback state
  navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';

  // 3. Position state (Scrubbing on lock screen)
  if (
    duration > 0 &&
    typeof currentTime === 'number' &&
    !isNaN(currentTime) &&
    typeof navigator.mediaSession.setPositionState === 'function'
  ) {
    try {
      navigator.mediaSession.setPositionState({
        duration: Math.max(1, duration),
        playbackRate: 1,
        position: Math.min(duration, Math.max(0, currentTime)),
      });
    } catch {
      // ignore
    }
  }

  // 4. Action Handlers (Notification Music Controls)
  try {
    navigator.mediaSession.setActionHandler('play', actions.onPlay);
    navigator.mediaSession.setActionHandler('pause', actions.onPause);
    navigator.mediaSession.setActionHandler('stop', actions.onPause);
    navigator.mediaSession.setActionHandler('previoustrack', actions.onPrevious);
    navigator.mediaSession.setActionHandler('nexttrack', actions.onNext);
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (details.seekTime !== undefined) {
        actions.onSeekTo(details.seekTime);
      }
    });
    navigator.mediaSession.setActionHandler('seekbackward', (details) => {
      const skipTime = details.seekOffset || 10;
      actions.onSeekTo(Math.max(0, currentTime - skipTime));
    });
    navigator.mediaSession.setActionHandler('seekforward', (details) => {
      const skipTime = details.seekOffset || 10;
      actions.onSeekTo(Math.min(duration, currentTime + skipTime));
    });
  } catch (e) {
    console.warn('MediaSession handler registration warning:', e);
  }
}
