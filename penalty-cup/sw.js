// =====================================================
// sw.js  -  LETS THE GAME WORK WITHOUT INTERNET
// It keeps a copy of all files on the phone.
// With internet it always takes the newest files.
// If you add a new file to the game, add its name to this list.
// =====================================================
const CACHE = 'penalty-cup-2';
const FILES = [
  './', 'index.html', 'about.html', 'style.css', 'manifest.webmanifest', 'models/player.glb',
  'lib/three.module.min.js', 'lib/GLTFLoader.js', 'lib/BufferGeometryUtils.js',
  'js/main.js', 'js/teams.js', 'js/shootout.js', 'js/tournament.js', 'js/storage.js', 'js/sound.js',
  'js/stadium.js', 'js/player.js', 'js/input.js', 'js/controllers.js', 'js/match.js', 'js/camera.js', 'js/ui.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((n) => n.startsWith('penalty-cup-') && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then((r) => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (!saved) return fresh;
    // Slow or no internet: after 3 seconds use the saved copy
    const wait = new Promise((done) => setTimeout(() => done(saved), 3000));
    return Promise.race([fresh.catch(() => saved), wait]);
  })());
});
