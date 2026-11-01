// Viora+Music Background Audio & Service Worker
// Enables native Android background playback, lock screen control and media actions

const CACHE_NAME = 'viora-music-v1';
const STATIC_ASSETS = ['/', '/index.html'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch(() => {});
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then((keys) => {
        return Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        );
      }),
    ])
  );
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
});
