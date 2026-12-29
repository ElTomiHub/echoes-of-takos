// Lets the game be installed and opened offline. The network always wins, so a new release shows on the next visit.
const CACHE = 'takos-game-v3';
const SPRITES = 'takos-sprites-v1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'server/game-core.mjs', 'server/account-config.js',
  'server/account-client.js', 'server/developer-mode.mjs', 'server/theme.js', 'server/install.js', 'assets/takos-emblem.svg', 'assets/mira-home.webp',
  'assets/trailhead.css', 'assets/battle.css', 'assets/gear.css', 'assets/preview-events.css', 'assets/theme.css',
  'assets/boss.css', 'assets/paper.css', 'assets/poke.css', 'assets/arena-route.svg',
  'assets/fonts/rounded-500.woff2', 'assets/fonts/rounded-700.woff2', 'assets/fonts/rounded-800.woff2', 'assets/fonts/rounded-900.woff2'];
const SPRITE_HOSTS = ['raw.githubusercontent.com'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => Promise.allSettled(CORE.map(file => cache.add(new Request(file, { cache: 'reload' }))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(names => Promise.all(names.filter(name => name.startsWith('takos-') && ![CACHE, SPRITES].includes(name)).map(name => caches.delete(name))))
    .then(() => self.clients.claim()));
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    // Check with the server every time, so a release never mixes with files the browser saved earlier.
    const response = await fetch(request.url, { cache: 'no-cache' });
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const saved = await cache.match(request, { ignoreSearch: true });
    if (saved) return saved;
    throw error;
  }
}
async function cacheFirst(request) {
  const cache = await caches.open(SPRITES);
  const saved = await cache.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') await cache.put(request, response.clone());
  return response;
}
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Account and co-op calls go to another host and are never stored.
  if (url.origin === self.location.origin) event.respondWith(networkFirst(request));
  else if (SPRITE_HOSTS.includes(url.hostname)) event.respondWith(cacheFirst(request));
});
