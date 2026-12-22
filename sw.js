// On each release bump CACHE here and ?v= in index.html together, so old and new files never mix.
// Offline cache. Network-first so updates show up on next open; cache is the fallback.
const CACHE = 'chagok-v9';
const FILES = [
  './', './index.html', './manifest.webmanifest',
  './css/tokens.css', './css/components.css',
  './js/dates.js', './js/store.js',
  './js/logic/weight.js', './js/logic/meal.js', './js/logic/mood.js', './js/logic/cheer.js',
  './js/logic/money.js', './js/logic/goals.js', './js/logic/books.js', './js/logic/ics.js', './js/logic/todos.js', './js/logic/sleep.js', './js/logic/habits.js', './js/logic/plants.js', './js/logic/keypad.js',
  './js/ui/kit.js', './js/ui/plantart.js', './js/screens/setup.js', './js/screens/settings.js', './js/screens/home.js',
  './js/screens/calendar.js', './js/screens/books.js', './js/screens/routine.js', './js/screens/body.js', './js/screens/money.js', './js/screens/goals.js',
  './js/app.js', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png',
];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // book search etc. go straight to network
  e.respondWith(fetch(e.request).then(res => {
    const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
