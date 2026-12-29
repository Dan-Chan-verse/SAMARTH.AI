/**
 * Samarth AI - Service Worker
 * Provides offline support and caching for the PWA
 */

const CACHE_NAME = 'samarth-ai-v15';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/app.html',
  '/login.html',
  '/counsellor.html',
  '/unit-dashboard.html',
  '/privacy.html',
  '/css/variables.css',
  '/css/base.css',
  '/css/components.css',
  '/css/landing.css',
  '/css/app.css',
  '/css/counsellor.css',
  '/css/unit.css',
  '/css/privacy.css',
  '/js/main.js',
  '/js/api.js',
  '/js/scoring.js',
  '/js/charts.js',
  '/js/i18n.js',
  '/js/utils.js',
  '/js/storage.js',
  '/js/supabase-client.js',
  '/js/profile.js',
  '/js/pwa.js',
  '/js/views/landing.js',
  '/js/views/app.js',
  '/js/views/counsellor.js',
  '/js/views/unit.js',
  '/js/views/privacy.js',
  '/manifest.json'
];

// External CDN resources to cache
const CDN_RESOURCES = [
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
  'https://cdn.jsdelivr.net/npm/chart.js@4.5.0/dist/chart.umd.js',
  'https://cdn.jsdelivr.net/npm/gridjs@5.0.2/dist/gridjs.umd.js',
  'https://cdn.jsdelivr.net/npm/gridjs@5.0.2/dist/theme/mermaid.min.css',
  'https://cdn.jsdelivr.net/npm/mermaid@11.17.2/dist/mermaid.min.js'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        console.log('[SW] Static assets cached');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('[SW] Failed to cache static assets:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => {
              console.log('[SW] Deleting old cache:', name);
              return caches.delete(name);
            })
        );
      })
      .then(() => {
        console.log('[SW] Activated');
        return self.clients.claim();
      })
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip chrome-extension and other non-http(s) schemes
  if (!url.protocol.startsWith('http')) {
    return;
  }

  // For navigation requests, use network-first strategy
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cache successful responses
          if (response.ok) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone);
            });
          }
          return response;
        })
        .catch(() => {
          // Fallback to cache
          return caches.match(request)
            .then((cachedResponse) => {
              if (cachedResponse) {
                return cachedResponse;
              }
              // Fallback to index.html for SPA routing
              return caches.match('/index.html');
            });
        })
    );
    return;
  }

  // For static assets, use cache-first strategy
  if (STATIC_ASSETS.some(asset => url.pathname.endsWith(asset.replace('/', ''))) ||
      CDN_RESOURCES.some(cdn => url.href.startsWith(cdn))) {
    event.respondWith(
      caches.match(request)
        .then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }

          return fetch(request)
            .then((response) => {
              if (response.ok) {
                const responseClone = response.clone();
                caches.open(CACHE_NAME).then((cache) => {
                  cache.put(request, responseClone);
                });
              }
              return response;
            })
            .catch(() => {
              // Return offline fallback for critical assets
              if (request.destination === 'script' || request.destination === 'style') {
                return new Response('/* Offline */', {
                  headers: { 'Content-Type': 'text/javascript' }
                });
              }
              return new Response('Offline', { status: 503 });
            });
        })
    );
    return;
  }

  // For API calls, use network-only with offline queue
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .catch(() => {
          // Queue for background sync
          return new Response(JSON.stringify({ error: 'Offline - queued for sync' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' }
          });
        })
    );
    return;
  }

  // Default: network-first for everything else
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        return caches.match(request);
      })
  );
});

// Background sync for offline mutations
self.addEventListener('sync', (event) => {
  if (event.tag === 'samarth-sync') {
    event.waitUntil(syncOfflineData());
  }
});

async function syncOfflineData() {
  // This would sync IndexedDB changes to the server
  // Implementation depends on backend API
  console.log('[SW] Background sync triggered');

  // Notify clients
  const clients = await self.clients.matchAll();
  clients.forEach((client) => {
    client.postMessage({ type: 'SYNC_COMPLETE' });
  });
}

// Push notifications (future enhancement)
self.addEventListener('push', (event) => {
  if (!event.data) return;

  const data = event.data.json();
  const options = {
    body: data.body || 'New update from Samarth AI',
    icon: '/assets/icon-192.png',
    badge: '/assets/badge-72.png',
    vibrate: [200, 100, 200],
    data: data.data || {},
    actions: [
      { action: 'open', title: 'Open App' },
      { action: 'dismiss', title: 'Dismiss' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'Samarth AI', options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'open') {
    event.waitUntil(
      clients.openWindow('/app.html')
    );
  }
});

// Message handling from main thread
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data === 'GET_VERSION') {
    event.ports[0].postMessage({ version: CACHE_NAME });
  }
});

console.log('[SW] Service Worker loaded');
