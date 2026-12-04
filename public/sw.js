// Smart Medication Adherence Platform — Service Worker
const CACHE_NAME = 'smart-med-static-v3';
const PRECACHE_URLS = [
  '/manifest.json',
  '/icon-192.svg',
  '/brand-logo.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch(() => {
        // Continue even if optional assets fail during install
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data.type === 'CLEAR_USER_CACHES') {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
    );
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

function isCacheableStaticAsset(urlString) {
  try {
    const url = new URL(urlString);
    return (
      url.pathname.startsWith('/_next/static/') ||
      url.pathname.endsWith('.svg') ||
      url.pathname.endsWith('.jpg') ||
      url.pathname.endsWith('.png') ||
      url.pathname.endsWith('.woff2') ||
      url.pathname === '/manifest.json'
    );
  } catch {
    return false;
  }
}

self.addEventListener('fetch', (event) => {
  // Never cache non-GET, API routes, or authenticated HTML page navigations
  if (
    event.request.method !== 'GET' ||
    event.request.url.includes('/api/') ||
    event.request.mode === 'navigate'
  ) {
    return;
  }

  if (!isCacheableStaticAsset(event.request.url)) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});

// Web Push Notification Event Listener
self.addEventListener('push', (event) => {
  let data = {
    title: 'Medication Due Now',
    body: 'It is time for your scheduled medication dose.',
    url: '/dashboard',
    slotId: ''
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: '/icon-192.svg',
    badge: '/icon-192.svg',
    vibrate: [200, 100, 200],
    data: {
      url: data.url || '/dashboard',
      slotId: data.slotId || ''
    },
    actions: [
      { action: 'take', title: 'Mark as Taken' },
      { action: 'view', title: 'Open Dashboard' }
    ]
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

// Notification Click Handler
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const baseUrl = event.notification.data?.url || '/dashboard';
  const slotId = event.notification.data?.slotId || '';
  const targetUrl =
    event.action === 'take' && slotId
      ? `/dashboard?takeSlot=${encodeURIComponent(slotId)}`
      : baseUrl;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes('/dashboard') && 'focus' in client) {
          if (event.action === 'take' && slotId && 'navigate' in client) {
            return client.navigate(targetUrl).then(() => client.focus());
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
