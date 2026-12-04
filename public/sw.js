/*
 * The site's service worker: what a static host cannot do for us.
 *
 * GitHub Pages sends every file with a ten-minute cache, so each visit
 * revalidates the page's bundles, and the browser discovers the Supabase
 * chunk only after the page script has arrived: a waterfall of half a
 * second before My health can paint. The files under /_astro/ carry a
 * content hash in their name, so they never change under one name; this
 * worker keeps them cache-first, which makes every visit after the first
 * read them from the device.
 *
 * Pages are network-first, with the cached copy only when the network
 * fails, so a deploy shows at once. My health is network-first too, since
 * 29 November 2026: it was served from the cache and refreshed behind, so the
 * first visit after a deploy showed the version before it, and the founder
 * met the old page and the new one a refresh apart. Now it waits up to
 * MY_HEALTH_WAIT_MS for the network, and only a network slower than that, or
 * none, gets the kept copy (refreshed behind, for the visit after).
 *
 * Nothing from another origin passes through here: the Supabase requests
 * are never cached.
 */
const VERSION = "verve-sw-v1";
/** How long My health waits for the network before it paints the kept copy. */
const MY_HEALTH_WAIT_MS = 2500;
const ASSETS = `${VERSION}:assets`;
const PAGES = `${VERSION}:pages`;

self.addEventListener("install", () => { self.skipWaiting(); });
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (e) {
    const hit = await cache.match(request);
    if (hit) return hit;
    throw e;
  }
}

/** Network-first within `ms`; past that, or offline, the kept copy, while the network still refreshes it behind. */
async function networkFirstWithin(event, request, cacheName, ms) {
  const cache = await caches.open(cacheName);
  const network = fetch(request).then((response) => { if (response.ok) cache.put(request, response.clone()); return response; });
  event.waitUntil(network.then(() => undefined, () => undefined));
  const late = new Promise((resolve) => setTimeout(() => resolve(null), ms));
  try {
    const first = await Promise.race([network, late]);
    if (first) return first;
  } catch (e) { /* offline: the kept copy, below */ }
  const hit = await cache.match(request);
  return hit ?? network;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  const refresh = fetch(request).then((response) => { if (response.ok) cache.put(request, response.clone()); return response; }).catch(() => null);
  return hit ?? (await refresh) ?? fetch(request);
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_astro/")) { event.respondWith(cacheFirst(request, ASSETS)); return; }
  if (request.mode === "navigate") {
    const myHealth = url.pathname === "/my-health" || url.pathname === "/my-health/";
    event.respondWith(myHealth ? networkFirstWithin(event, request, PAGES, MY_HEALTH_WAIT_MS) : networkFirst(request, PAGES));
  }
});
