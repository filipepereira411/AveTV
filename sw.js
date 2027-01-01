/* Ave TV service worker simples */
const CACHE = "avetv-v1";
const ASSETS = [
  "/",
  "/index.html",
  "/login.html",
  "/registo.html",
  "/recuperar.html",
  "/painel.html",
  "/ramal.html",
  "/estudio.html",
  "/audio-video.html",
  "/js/studio.js",
  "/css/style.css",
  "/js/auth.js",
  "/js/app.js",
  "/img/logo.jpg",
  "/img/criador.jpg",
  "/audio/AveTV.m4a",
  "/manifest.webmanifest"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
      return res;
    }).catch(() => cached))
  );
});