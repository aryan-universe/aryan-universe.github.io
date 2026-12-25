/* Bead Bag web app (v2.3.4) — lightweight offline service worker.
   HTML: network-first (updates arrive as soon as you're online, cached copy used offline).
   Other same-folder files: cache-first, refreshed in the background.
   Remote config (../config.json) is never cached here, so ad settings always come from the live file. */
const CACHE = "beadbag-web-v2.3.4-1";
const PRECACHE = ["./", "./index.html", "./manifest.webmanifest", "./capacitor.js", "./fonts/fonts.css", "./fonts/inter-latin-0.woff2", "./fonts/outfit-latin-1.woff2", "../assets/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PRECACHE.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("beadbag-web-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const scope = new URL("./", self.location.href).pathname;
  const icon = new URL("../assets/icon-512.png", self.location.href).pathname;
  if (!url.pathname.startsWith(scope) && url.pathname !== icon) return; // leave config.json etc. to the network

  const isHTML = req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html");
  if (isHTML) {
    e.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put("./index.html", copy)); }
        return res;
      }).catch(() => caches.match("./index.html").then((r) => r || caches.match("./")))
    );
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
