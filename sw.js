// Şafak Sayar servis çalışanı: çevrimdışı çalışma. Dosyaları değiştirince SURUM'u artır.
const SURUM = "safak-v3-1";
const DOSYALAR = ["./", "index.html", "app.js", "css/tailwind.css", "manifest.webmanifest", "icon-192.png", "icon-512.png",
  "apple-touch-icon.png", "temalar/kamuflaj.jpg", "temalar/anime_kirmizi.jpg",
  "temalar/anime_anahtar.jpg", "temalar/anime_itachi.jpg", "temalar/futbol_siyah_beyaz.jpg",
  "temalar/futbol_gs1.jpg", "temalar/futbol_gs2.jpg"];

self.addEventListener("install", e => {
  // Tek tek eklenir: bir görsel silinmişse kurulum bozulmaz.
  e.waitUntil(caches.open(SURUM).then(c => Promise.all(DOSYALAR.map(d => c.add(d).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== SURUM).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(SURUM).then(async c => {
    const eski = await c.match(e.request, { ignoreSearch: true });
    const ag = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => eski);
    return eski || ag;           // önce önbellek, arkada güncelle
  }));
});
