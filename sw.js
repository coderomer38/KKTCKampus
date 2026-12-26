// Önce ağ, olmazsa önbellek: güncellemeler hemen görünür, internet yokken uygulama yine açılır.
// Supabase ve döviz verisi ÖNBELLEĞE ALINMAZ (eski eczane/fırsat bilgisi göstermemek için).
const V = 'kk-v18';
const SHELL = ['./', 'index.html', 'js/app.js', 'js/yorum.js', 'js/butce.js', 'js/config.js', 'manifest.json', 'gizlilik.html', 'sartlar.html'];
const CDN = ['cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.pathname.endsWith('admin.html')) return;
  if (u.origin !== location.origin && !CDN.includes(u.hostname)) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(V).then(ch => ch.put(r, c)); }
    return res;
  }).catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
});
