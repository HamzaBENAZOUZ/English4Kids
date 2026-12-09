// Service worker : l'app s'ouvre même sans connexion (la vérification de prononciation, elle, a besoin d'Internet).
const CACHE = "e4k-v4";
const ASSETS = ["./", "index.html", "css/style.css", "js/app.js", "js/content.js", "js/speech.js", "js/db.js", "js/fx.js", "js/phoneme.js", "js/phonedict.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.hostname.endsWith("supabase.co")) return;
  // Réseau d'abord (pour recevoir les mises à jour), cache en secours.
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && (url.origin === location.origin || url.hostname.includes("fonts.g") || url.hostname === "cdn.jsdelivr.net")) { const c = r.clone(); caches.open(CACHE).then(ca => ca.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
