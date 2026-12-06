const VERSION = "__APP_VERSION__";
const PREFIX = "__CACHE_PREFIX__";
const STATIC_CACHE = `${PREFIX}static-${VERSION}`;
const CONTENT_CACHE = `${PREFIX}content-${VERSION}`;
const ROOT = new URL("./", self.registration.scope);
const STATIC = __STATIC_LIST__.map(p => new URL(p, ROOT).href);
self.addEventListener("install", e => { e.waitUntil(caches.open(STATIC_CACHE).then(c => c.addAll(STATIC))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(k => k.startsWith(PREFIX) && k !== STATIC_CACHE && k !== CONTENT_CACHE)
    .map(k => caches.delete(k)))));
  self.clients.claim();
});
async function networkFirst(req, cacheName, fallback) {
  const cache = await caches.open(cacheName);
  try { const res = await fetch(req); if (res.ok) await cache.put(req, res.clone()); return res; }
  catch { return (await cache.match(req)) || (fallback ? await cache.match(fallback) : Response.error()); }
}
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== ROOT.origin) return;
  if (e.request.mode === "navigate") { e.respondWith(networkFirst(e.request, STATIC_CACHE, new URL("./index.html", ROOT).href)); return; }
  if (url.pathname.includes("/content/")) { e.respondWith(networkFirst(e.request, CONTENT_CACHE)); return; }
  e.respondWith(caches.match(e.request).then(c => c || fetch(e.request).then(res => { if (res.ok) caches.open(STATIC_CACHE).then(k => k.put(e.request, res.clone())); return res; })));
});
