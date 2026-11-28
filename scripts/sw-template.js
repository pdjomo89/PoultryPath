/*
 * PoultryPath service worker — makes the site work on weak or no connection.
 * scripts/prerender.mjs copies this file to dist/sw.js, filling in VERSION and
 * PRECACHE (the app shell, key pages and the site's code) for each build.
 *
 * - Pages: network first (so visitors always get the latest), but if the
 *   network is slow or down, the copy saved on an earlier visit is shown.
 *   Pages never opened before fall back to the app shell (/app), which draws
 *   any page from the cached code.
 * - Code and styles (/assets/, file names change with every build): from the
 *   cache once saved.
 * - Photos, icons and fonts: from the cache, refreshed in the background.
 * - The database connection (Convex) is never touched.
 *
 * A new version waits until every tab of the old one is closed, so an open
 * tab never loses the code files it was built with.
 */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;

const SHELL = `pp-shell-${VERSION}`;
const PAGES = `pp-pages-${VERSION}`;
const MEDIA = 'pp-media';
const MEDIA_MAX = 80;
/** After this long without an answer, a saved copy of the page is shown instead. */
const PAGE_TIMEOUT_MS = 3500;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL, PAGES, MEDIA]);
    for (const name of await caches.keys()) {
      if (name.startsWith('pp-') && !keep.has(name)) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (request.mode === 'navigate') return event.respondWith(page(event, url));
    if (url.pathname.startsWith('/assets/')) return event.respondWith(cacheFirst(request));
    if (/\.(png|jpe?g|webp|svg|ico|webmanifest)$/.test(url.pathname)) return event.respondWith(staleWhileRevalidate(event, request));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    return event.respondWith(staleWhileRevalidate(event, request));
  }
});

/** Pages are saved under their path alone, so ?lang=fr and the like share one copy. */
const pageKey = (url) => url.origin + (url.pathname.replace(/\/$/, '') || '/');

async function page(event, url) {
  const key = pageKey(url);
  const network = fetch(event.request).then(async (response) => {
    if (response.ok && response.type === 'basic') {
      const cache = await caches.open(PAGES);
      await cache.put(key, response.clone());
    }
    return response;
  });
  // Keep the worker alive until the fresh copy is saved, even if a cached one was shown.
  event.waitUntil(network.catch(() => {}));

  const saved = () => caches.match(key).then((hit) => hit || caches.match('/app'));
  const timeout = new Promise((resolve) => setTimeout(resolve, PAGE_TIMEOUT_MS));
  try {
    const first = await Promise.race([network, timeout.then(saved)]);
    if (first) return first;
    return await network; // timed out but nothing saved yet: keep waiting
  } catch {
    return (await saved()) || Response.error();
  }
}

async function cacheFirst(request) {
  const hit = await caches.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) (await caches.open(SHELL)).put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(MEDIA);
  const hit = await cache.match(request);
  const network = fetch(request).then(async (response) => {
    if (response.ok || response.type === 'opaque') {
      await cache.put(request, response.clone());
      await trim(cache);
    }
    return response;
  });
  if (hit) {
    event.waitUntil(network.catch(() => {}));
    return hit;
  }
  return network;
}

/** Keeps the photo cache from growing without end (oldest saved go first). */
async function trim(cache) {
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - MEDIA_MAX))) await cache.delete(key);
}
