const CACHE_PREFIX = 'rupaai-';
const CACHE_NAME = `${CACHE_PREFIX}shell-v4`;
const APP_SHELL = [
  '/',
  '/manifest.webmanifest',
  '/privacy.html',
  '/terms.html',
  '/images/rupaai-editorial-portrait.png',
  '/licenses.html',
  '/licenses/Apache-2.0.txt',
  '/licenses/React-MIT.txt',
  '/licenses/React-DOM-MIT.txt',
  '/licenses/Lucide-ISC.txt',
  '/licenses/DM-Sans-OFL.txt',
  '/licenses/Playfair-Display-OFL.txt',
  '/icons/rupaai-apple-touch.png',
  '/icons/rupaai-192.png',
  '/icons/rupaai-512.png',
  '/icons/rupaai-maskable.png',
  '/icons/rupaai-192.svg',
  '/icons/rupaai-512.svg',
  '/icons/rupaai-maskable.svg',
];

function isCacheableAppResource(pathname) {
  return pathname === '/'
    || pathname === '/manifest.webmanifest'
    || pathname === '/privacy.html'
    || pathname === '/terms.html'
    || pathname === '/licenses.html'
    || pathname.startsWith('/licenses/')
    || pathname.startsWith('/assets/')
    || pathname.startsWith('/icons/');
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    if (request.mode === 'navigate') {
      try {
        const response = await fetch(request);
        if (response.ok && isCacheableAppResource(url.pathname)) {
          const cacheKey = url.pathname === '/index.html' ? '/' : request;
          await cache.put(cacheKey, response.clone());
        }
        return response;
      } catch {
        return (await cache.match(request)) || (await cache.match('/'));
      }
    }

    const cached = await cache.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    // Keep the cache limited to the static app shell; never persist future API/user data.
    if (response.ok && response.type === 'basic' && isCacheableAppResource(url.pathname)) {
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
