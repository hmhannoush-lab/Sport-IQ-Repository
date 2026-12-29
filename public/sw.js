// Sport IQ offline support.
// - App pages: network first, falling back to the cached app shell when offline.
// - Built assets (/assets/*, hashed filenames): cache first, since they never change.
// - Exercise videos (/exercises/*.mp4): cached as whole files once played, so they
//   still play offline. Browsers ask for videos in byte ranges; those partial
//   responses can't be stored, so the worker fetches the whole file instead.
// - Fonts (Google Fonts): cached on first use so text looks the same offline.
// - AI coach, translation and other live services: always go to the network.
const CACHE = "sport-iq-v2";
const FONT_CACHE = "sport-iq-fonts-v1";
const SHELL = ["/", "/manifest.webmanifest", "/icon.svg", "/favicon.ico", "/icon-192.png"];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  const keep = new Set([CACHE, FONT_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(req, cacheName, fetchReq) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req.url);
  if (hit) return hit;
  const res = await fetch(fetchReq || req);
  if (res.ok || res.type === "opaque") cache.put(req.url, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Fonts from Google: cross-origin, so cache them as they are used.
  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(
      cacheFirst(req, FONT_CACHE).catch(() => caches.match(req.url, { ignoreVary: true }) || Response.error()),
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(CACHE).then((c) => c.put("/", res.clone()));
          return res;
        })
        .catch(() => caches.match("/")),
    );
    return;
  }

  // Exercise videos: store the whole file, and answer range requests from it.
  if (url.pathname.includes("/exercises/") && url.pathname.endsWith(".mp4")) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const hit = await cache.match(url.href);
        if (hit) return hit;
        const full = await fetch(url.href, { headers: {} });
        if (full.ok) cache.put(url.href, full.clone());
        return full;
      })().catch(() => Response.error()),
    );
    return;
  }

  // Built assets and app icons.
  if (url.pathname.includes("/assets/") || SHELL.includes(url.pathname)) {
    event.respondWith(
      cacheFirst(req, CACHE).catch(() => caches.match(req.url) || Response.error()),
    );
    return;
  }
  // Everything else (AI coach, translation, other requests) goes to the network.
});
