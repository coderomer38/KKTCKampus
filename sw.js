// Uygulama dosyaları önbellekten açılır (hızlı açılış). Güncelleme: V artınca yeni sürüm arkada iner,
// bir sonraki açılışta görünür. Supabase ve döviz verisi burada ÖNBELLEĞE ALINMAZ.
const V = 'kk-v27';
const SHELL = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/yorum.js', 'js/butce.js', 'js/config.js', 'manifest.json', 'gizlilik.html', 'sartlar.html'];
const CDN = ['cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];  // tailwind yalnız admin.html için
// cache:'reload': tarayıcının HTTP önbelleğindeki eski dosya yeni sürüme karışmasın
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.pathname.endsWith('admin.html')) return;
  if (u.origin !== location.origin && !CDN.includes(u.hostname)) return;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(r, { ignoreSearch: r.mode === 'navigate' });
    if (hit) return hit;
    try {
      const res = await fetch(r);
      if (res.ok || res.type === 'opaque') c.put(r, res.clone());
      return res;
    } catch (err) {
      if (r.mode === 'navigate') { const home = await c.match('index.html'); if (home) return home; }
      throw err;
    }
  }));
});
