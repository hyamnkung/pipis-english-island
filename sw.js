// Pipi's English Island — Offline PWA Service Worker (iPad Safari + GitHub Pages ready)

const SHELL_CACHE = 'pipi-app-shell-v9';
const AUDIO_CACHE = 'pipi-audio-packs-v1';
const CACHE_PREFIX = 'pipi-';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './shell-assets.json',
  './audio/manifest.json',
  './audio/unit-packs.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then(async (cache) => {
        await cache.addAll(PRECACHE_URLS).catch(() => {});
        // Also precache all React.lazy JS/CSS chunks listed in shell-assets.json for true 100% offline launch!
        try {
          const res = await fetch('./shell-assets.json');
          if (res.ok) {
            const chunks = await res.json();
            if (Array.isArray(chunks) && chunks.length > 0) {
              await cache.addAll(chunks).catch(() => {});
            }
          }
        } catch {
          // ignore if dev server or offline during install
        }
      })
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          // Strictly scope cache deletion to this app's prefix so sibling GitHub Pages apps are NEVER touched!
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && k !== SHELL_CACHE && k !== AUDIO_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 1. Offline Audio MP3s: Cache-First from AUDIO_CACHE, fallback to network + cache
  if (url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3')) {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          cache.put(req, fresh.clone()).catch(() => {});
        }
        return fresh;
      })
    );
    return;
  }

  // 2. App Shell (HTML, JS, CSS, JSON, SVG): Network-first for HTML, Cache-first for hashed assets, with full offline fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html') || caches.match('./'))
    );
    return;
  }

  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const cached = await cache.match(req);
      if (cached) return cached;
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          cache.put(req, fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch {
        return new Response('', { status: 503, statusText: 'Offline' });
      }
    })
  );
});
