// Each deployment owns its cache, including installations on shared GitHub Pages origins.
const app = new URL(self.registration.scope);
const cachePrefix = 'jambatan:' + app.pathname + ':';
const cacheName = cachePrefix + '0.1-2';
const core = [
  './index.html', './styles.css', './main.js', './router.js', './icons.svg',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './bridge-illustration.webp'
];
const optional = [
  '../data/jambatan.json', '../data/sample-sheets.html',
  './views/bridge/index.js', './views/bridge/bridge.css', './views/bridge/demo.html',
  './views/review/index.js', './views/review/review.css', './views/review/model.js',
  './views/review/import-catalog.js', '../../catalog.json',
  './lib/time.js', './lib/dom.js', './lib/hantar.js', './lib/formats.js'
];
const resolve = path => new URL(path, app).href;
const knownFiles = new Set([...core, ...optional].map(resolve));
const entry = resolve('./index.html');

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(core.map(path => new Request(resolve(path), { cache: 'reload' })));
    // Data and separately shipped views may be absent during development.
    await Promise.allSettled(optional.map(path => cache.add(new Request(resolve(path), { cache: 'reload' }))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(cachePrefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== app.origin) return;
  const isEntry = request.mode === 'navigate' && (url.pathname === app.pathname || url.pathname === new URL(entry).pathname);
  const key = isEntry ? entry : url.href;
  if (!knownFiles.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    let response;
    try { response = await fetch(request); }
    catch {
      return (await cache.match(key)) || Response.error();
    }
    if (response.ok) {
      try { await cache.put(key, response.clone()); } catch { /* A full cache can still serve the online response. */ }
    } else if (response.status >= 500) {
      return (await cache.match(key)) || response;
    } else if (response.status === 404 || response.status === 410) {
      await cache.delete(key);
    }
    return response;
  })());
});
