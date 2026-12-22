/* ============================================================
   Cluster — Service Worker
   ------------------------------------------------------------
   - Cache le shell au premier chargement (install)
   - Sert depuis le cache si hors-ligne (fetch)
   - Nettoie les anciens caches (activate)
   Stratégie : cache-first pour le shell, network-first pour le reste
   ============================================================ */

const CACHE_VERSION = "cluster-v1.1.0";
const CACHE_SHELL = `${CACHE_VERSION}-shell`;

/* Fichiers du shell à mettre en cache */
const SHELL_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./api.js",
  "./app.js",
  "./charts.js",
  "./manifest.webmanifest",
  "./assets/logo.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
];

/* ---------- INSTALL : pré-cache le shell ---------- */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_SHELL).then((cache) => {
      return Promise.allSettled(
        SHELL_FILES.map((url) =>
          cache.add(url).catch((e) => console.warn("[SW] skip", url, e.message))
        )
      );
    }).then(() => self.skipWaiting())
  );
});

/* ---------- ACTIVATE : nettoie les vieux caches ---------- */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith("cluster-") && k !== CACHE_SHELL)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

/* ---------- FETCH : sert depuis le cache ---------- */
self.addEventListener("fetch", (event) => {
  const req = event.request;

  // On ne gère que les GET
  if (req.method !== "GET") return;

  // On ignore les requêtes cross-origin (fonts, unsplash, etc.)
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Les réponses de l'API contiennent des données privées et ne doivent pas être mises en cache.
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(fetch(req));
    return;
  }

  // Navigation (HTML) : network-first, fallback cache
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_SHELL).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("./index.html")))
    );
    return;
  }

  // Autres ressources : cache-first, fallback network
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        // On met en cache les réponses OK du même origin
        if (res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_SHELL).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => cached);
    })
  );
});

/* ---------- Message : force le skipWaiting ---------- */
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});