/* ============================================================
   Cluster — Service Worker
   - Pré-cache le shell (install)
   - Pages et scripts : réseau d'abord → toujours la dernière version, cache en secours hors-ligne
   - Images/icônes : cache d'abord
   - L'API (/api/*) n'est JAMAIS mise en cache (données privées par utilisateur)
   ============================================================ */
const CACHE = "cluster-v2.1.0";

const SHELL = [
  "./", "./index.html", "./auth.html", "./style.css",
  "./llm.js", "./api.js", "./app.js", "./auth.js", "./charts.js",
  "./manifest.webmanifest", "./assets/logo.png",
  "./assets/icons/icon-192.png", "./assets/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(SHELL.map((u) => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("cluster-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname === "/healthz" || url.pathname === "/readyz") return;

  const isImage = /\.(png|jpe?g|webp|svg|ico)$/i.test(url.pathname);
  if (isImage) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }))
    );
    return;
  }

  // HTML / JS / CSS / manifest : réseau d'abord
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === "navigate" ? caches.match("./index.html") : Response.error())))
  );
});

self.addEventListener("message", (event) => { if (event.data === "SKIP_WAITING") self.skipWaiting(); });
