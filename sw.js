const CACHE_PREFIX = 'chore-chart-';
const CACHE_NAME = 'chore-chart-v1';
const scope = self.registration.scope;
const index = new URL('index.html', scope).href;
const shell = new Set([
  index,
  ...[
    'app.mjs', 'chart.mjs', 'styles.css', 'manifest.webmanifest',
    'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
  ].map(path => new URL(path, scope).href),
]);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll([...shell].map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  const isHome = request.mode === 'navigate' && (url.href === scope || url.href === index);
  if (!isHome && !shell.has(request.url)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(isHome ? index : request.url)) ?? fetch(request);
  })());
});
