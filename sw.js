// Bump version when publishing changed UI assets.
const scopeURL = self.registration.scope;
const prefix = 'taraz:' + scopeURL + ':';
const version = prefix + 'v3';
const shell = [
  'index.html', 'css/style.css', 'manifest.json',
  'js/accounting.js', 'js/api.js', 'js/bank.js', 'js/app.js', 'js/pdf-export.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'
].map(path => new URL(path, scopeURL).href);
const origins = new Set([
  'https://cdn.jsdelivr.net', 'https://cdnjs.cloudflare.com', 'https://cdn.sheetjs.com',
  'https://fonts.googleapis.com', 'https://fonts.gstatic.com', 'https://unpkg.com'
]);

async function cacheFirst(cache, request) {
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.status === 200 && !response.redirected) {
    await cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

// Best effort on first install, even before this worker controls the page.
async function preload(cache, text, depth = 0) {
  const matches = new Set(text.match(/https:\/\/[^"'\s()<>{}]+/g) || []);
  await Promise.allSettled([...matches].map(async src => {
    const url = new URL(src.replaceAll('&amp;', '&'));
    if (!origins.has(url.origin)) return;
    const request = new Request(url, { credentials: 'omit', signal: AbortSignal.timeout(8000) });
    const response = await cacheFirst(cache, request);
    if (!depth && response.headers.get('content-type')?.includes('text/css')) {
      await preload(cache, await response.text(), depth + 1);
    }
  }));
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll(shell.map(url => new Request(url, { cache: 'reload' })));
    await Promise.allSettled(shell.slice(0, 2).map(async url => {
      await preload(cache, await (await cache.match(url)).text());
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(prefix) && k !== version).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range') || req.headers.has('authorization')) return;
  const url = new URL(req.url);
  if (origins.has(url.origin) && ['font', 'style', 'script'].includes(req.destination)) {
    event.respondWith(caches.open(version).then(cache => cacheFirst(cache, req)));
    return;
  }
  url.search = '';
  url.hash = '';
  const key = url.href === scopeURL ? shell[0] : url.href;
  if (shell.includes(key)) {
    event.respondWith(caches.open(version).then(async cache => (await cache.match(key)) || fetch(req)));
  }
});
