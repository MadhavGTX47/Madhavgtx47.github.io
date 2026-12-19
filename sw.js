// Offline support: the app shell is cached; the encrypted trip file is always
// fetched fresh when online and falls back to the last saved copy.
const CACHE = "trips-v60";
const PHOTOS = "seoul26-photos"; // kept across app updates
const SHELL = ["./", "index.html", "seoul.html", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== PHOTOS).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const sameOrigin = url.origin === location.origin;
  const isData = sameOrigin && url.pathname.endsWith(".enc.json");
  const isPhoto = /wikimedia\.org$/.test(url.hostname);
  if (!sameOrigin && !isPhoto) return; // weather, rates, map tiles: straight to network
  if (isPhoto) { // photos: cache first
    e.respondWith(caches.open(PHOTOS).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok || r.type === "opaque") c.put(e.request, r.clone()); return r; }))));
    return;
  }
  const key = isData ? "data/" + url.pathname.split("/").pop() : e.request;
  const live = e.request.mode === "navigate" ? fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" }) : fetch(e.request);
  e.respondWith(live.then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(key, copy)); } return r; }).catch(() => caches.match(key).then(hit => hit || (e.request.mode === "navigate" ? caches.match("index.html", { ignoreSearch: true }) : Response.error()))));
});
