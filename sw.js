const CACHE = 'suiwind-calendar-v442';
const FONT_CACHE = 'suiwind-fonts-v414';
const CORE = [
  './',
  './index.html',
  './styles.css?v=441',
  './rpg.css?v=432',
  './aesthetic-polish.css?v=441',
  './app-data.js?v=432',
  './rpg-data.js?v=432',
  './rpg-engine.js?v=436',
  './app.js?v=441',
  './assets/jiqimao-idle.png',
  './assets/jiqimao-focus.png',
  './assets/jiqimao-happy.png',
  './assets/jiqimao-cheer.png',
  './wealth-core.js?v=432',
  './wealth-book.js?v=432',
  './wealth-book.css?v=432',
  './supabase-local.js?v=432',
  './bazi-hepan.js?v=432',
  './bazi-hepan-v5.html?v=432',
  './xiaoliuren.js?v=432',
  './matrix-page.js?v=432',
  './ncre-page.js?v=433',
  './ncre2/index.html',
  './ncre2/icon.svg',
  './ncre2/styles/app.css?v=433',
  './ncre2/js/app.js?v=433',
  './ncre2/js/store.js',
  './ncre2/js/data/roadmap.js',
  './ncre2/js/data/mcq-bank.js',
  './ncre2/js/data/practice-sets.js',
  './ncre2/js/data/cheatsheets.js',
  './matrix-workbench.html',
  './matrix-workbench.css?v=414',
  './matrix-workbench.js?v=414',
  './manifest.json',
  './favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  const keep = new Set([CACHE, FONT_CACHE]);
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => !keep.has(key)).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  if (url.origin === 'https://cdn.jsdelivr.net') {
    event.respondWith(
      caches.open(FONT_CACHE).then(cache =>
        cache.match(event.request).then(hit => hit || fetch(event.request).then(response => {
          if (response && (response.ok || response.type === 'opaque')) {
            cache.put(event.request, response.clone()).catch(() => {});
          }
          return response;
        }))
      )
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  const isCoreAsset = event.request.mode === 'navigate' || /\.(html|css|js|json)$/i.test(url.pathname);
  if (isCoreAsset) {
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' })
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(event.request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match(event.request).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(hit => hit || fetch(event.request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, copy)).catch(() => {});
      }
      return response;
    }))
  );
});
