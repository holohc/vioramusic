// Viora+Music Advanced Progressive Web App Service Worker
// Enables offline app shell, lock screen media notifications, and background keepalive

const CACHE_NAME = 'viora-music-v2';
const AUDIO_CACHE_NAME = 'viora-audio-cache-v1';
const METADATA_CACHE_NAME = 'viora-metadata-cache-v1';
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/icon.svg',
  '/favicon.ico'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(APP_SHELL).catch((err) => {
        console.warn('PWA app shell cache warning:', err);
      });
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then((keys) => {
        return Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME && key !== AUDIO_CACHE_NAME && key !== METADATA_CACHE_NAME)
            .map((key) => caches.delete(key))
        );
      }),
    ])
  );
});

// Fetch interception strategy
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // 1. Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // 2. Track Metadata & Recommendations caching (Catalog, Collections, Recommendations)
  if (
    url.pathname.startsWith('/api/music/collection') ||
    url.pathname.startsWith('/api/music/next-recommendation') ||
    url.pathname.startsWith('/api/radio/next') ||
    url.pathname.startsWith('/api/soundcloud/discover')
  ) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(METADATA_CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return new Response(JSON.stringify({ tracks: [], recommendations: [], offline: true }), {
            headers: { 'Content-Type': 'application/json' },
          });
        })
    );
    return;
  }

  // 3. Audio Chunks caching for licensed audio and engine_b tracks (non-Range requests or direct audio chunks)
  const isAudioUrl =
    url.pathname.endsWith('.mp3') ||
    url.pathname.endsWith('.m4a') ||
    url.pathname.endsWith('.ogg') ||
    url.pathname.startsWith('/api/engine-b/download') ||
    url.pathname.startsWith('/api/stream/audio');

  if (isAudioUrl && !request.headers.get('range')) {
    event.respondWith(
      caches.open(AUDIO_CACHE_NAME).then(async (cache) => {
        const cachedResponse = await cache.match(request);
        if (cachedResponse) {
          return cachedResponse;
        }
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.status === 200) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          return cachedResponse || new Response('Offline audio unavailable', { status: 503 });
        }
      })
    );
    return;
  }

  // Skip YouTube iframe media, Range audio requests, or live video feeds
  if (
    url.hostname.includes('googlevideo.com') ||
    url.hostname.includes('youtube.com') ||
    request.headers.get('range')
  ) {
    return;
  }

  // 3. Navigation requests (HTML pages) -> Network first, fallback to cached /index.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(async () => {
          const cachedResponse = await caches.match(request);
          if (cachedResponse) return cachedResponse;
          const indexFallback = await caches.match('/index.html');
          if (indexFallback) return indexFallback;
          return new Response('Viora+Music is currently offline. Your saved music and UI shell will reload once connected.', {
            headers: { 'Content-Type': 'text/plain' },
          });
        })
    );
    return;
  }

  // 4. Static assets (JS, CSS, fonts, icons) -> Stale While Revalidate
  if (
    url.origin === self.location.origin ||
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com')
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        const fetchPromise = fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const clone = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        return cachedResponse || fetchPromise;
      })
    );
  }
});

// Handle Media Notification Action clicks from Android notification shade
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const action = event.action;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          if (action === 'playpause' || action === 'next' || action === 'prev') {
            client.postMessage({ type: 'VIORA_MEDIA_ACTION', action });
            return client;
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
    })
  );
});

// Keepalive message listener for background audio persistence
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'PING_BACKGROUND') {
    event.ports?.[0]?.postMessage({ type: 'PONG_BACKGROUND', time: Date.now() });
  }
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
