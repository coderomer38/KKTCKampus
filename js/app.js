// ---------- Veri katmanı (Supabase REST, SDK gerekmez) ----------
const C = window.CONFIG || {};
const LIVE = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY);
const SAMPLE = {
  cities: [
    {id:'c1',name:'Lefkoşa',slug:'lefkosa',is_active:true,display_order:1},
    {id:'c2',name:'Gazimağusa',slug:'gazimagusa',is_active:true,display_order:2},
    {id:'c3',name:'Girne',slug:'girne',is_active:false,display_order:3},
    {id:'c4',name:'Lefke',slug:'lefke',is_active:false,display_order:4},
    {id:'c5',name:'Güzelyurt',slug:'guzelyurt',is_active:false,display_order:5}],
  universities: [
    {id:'u1',city_id:'c1',name:'Yakın Doğu Üniversitesi',short_name:'YDÜ',is_active:true},
    {id:'u2',city_id:'c1',name:'Uluslararası Kıbrıs Üniversitesi',short_name:'UKÜ',is_active:true},
    {id:'u3',city_id:'c2',name:'Doğu Akdeniz Üniversitesi',short_name:'DAÜ',is_active:true}],
  emergency_and_pharmacies: [
    {id:'e1',city_id:null,type:'emergency',name:'Ambulans',phone:'112'},
    {id:'e2',city_id:null,type:'emergency',name:'Polis',phone:'155'},
    {id:'e3',city_id:null,type:'emergency',name:'İtfaiye',phone:'199'}],
  guides: [
    {id:'g1',city_id:null,university_id:null,category:'hat_banka',title:'Hat açtırma',summary:'Örnek rehber (Supabase bağlanınca gerçek içerik gelir).',
     content:'## Başlamadan önce\n- Belgelerini yanına al\n- **Resmî kaynaktan** güncel şartları kontrol et',
     checklist_json:[{id:1,text:'Kimlik / pasaport hazırla'},{id:2,text:'Öğrenci belgesi al'},{id:3,text:'Bayiye git'}],display_order:1}]
};
const net = { failed: [], cachedAt: 0 };
// Son başarılı veriler cihazda saklanır; internet yokken örnek veri yerine bunlar gösterilir
const cache = {
  set(k, d) { try { localStorage.setItem('kk_c:' + k, JSON.stringify({ t: Date.now(), d })); return true; } catch { return false; } },
  get(k) { try { return JSON.parse(localStorage.getItem('kk_c:' + k)); } catch { return null; } }
};
// Cihazdaki kopyanın sürümü ve sunucuyla en son ne zaman doğrulandığı
const ver = {
  get() { try { return JSON.parse(localStorage.getItem('kk_v')) || {}; } catch { return {}; } },
  set(v) { try { v ? localStorage.setItem('kk_v', JSON.stringify({ v, t: Date.now() })) : localStorage.removeItem('kk_v'); } catch {} }
};
const limit = ms => (window.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);  // takılan bağlantı ekranı bekletmesin
async function api(table, query = '') {
  if (!LIVE) return SAMPLE[table] || [];
  try {
    const r = await fetch(`${C.SUPABASE_URL.trim().replace(/\/+$/, '')}/rest/v1/${table}?${query}`, { signal: limit(12000),
      headers: C.SUPABASE_ANON_KEY.trim().startsWith('eyJ')
        ? { apikey: C.SUPABASE_ANON_KEY.trim(), Authorization: 'Bearer ' + C.SUPABASE_ANON_KEY.trim() }
        : { apikey: C.SUPABASE_ANON_KEY.trim() }
    });
    if (!r.ok) { let m = ''; try { m = (await r.json()).message; } catch {} throw new Error('HTTP ' + r.status + (m ? ': ' + m : '')); }
    const data = await r.json(); cache.set(table, data); ver.set(null); return data;
  } catch (e) {
    console.warn('Veri alınamadı:', table, e); net.failed.push(table);
    const c = cache.get(table);
    if (c && Array.isArray(c.d)) { const t = Math.max(c.t, ver.get().t || 0); net.cachedAt = net.cachedAt ? Math.min(net.cachedAt, t) : t; return c.d; }
    return table === 'emergency_and_pharmacies' ? SAMPLE[table] : [];  // acil numaralar her zaman görünsün
  }
}

// ---------- İkonlar (Lucide yolları, dışarıdan yükleme yok) ----------
const P = {
  'chevron-right':'<path d="m9 18 6-6-6-6"/>','chevron-left':'<path d="m15 18-6-6 6-6"/>',
  'chevrons-up-down':'<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>',
  'phone':'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  'pill':'<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
  'banknote':'<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  'home':'<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  'book-open-check':'<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  'tag':'<path d="M12 2H2v10l9.29 9.29a2 2 0 0 0 2.82 0l6.18-6.18a2 2 0 0 0 0-2.82z"/><path d="M7 7h.01"/>',
  'siren':'<path d="M7 18v-6a5 5 0 1 1 10 0v6"/><path d="M5 21h14a1 1 0 0 0 1-1v-1a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1z"/><path d="M12 2v1M2 12h1M21 12h1M4.9 4.9l.7.7M19.1 4.9l-.7.7"/>',
  'shopping-bag':'<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  'check-circle-2':'<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>','circle':'<circle cx="12" cy="12" r="10"/>'
};
P['settings'] = '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>';
P['moon'] = '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>';
P['sun'] = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>';
P['map-pin'] = '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>';
P['phone-call'] = P.phone + '<path d="M14.05 2a9 9 0 0 1 8 7.94M14.05 6A5 5 0 0 1 18 10"/>';
function icons() {
  document.querySelectorAll('i[data-lucide]').forEach(el => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', '24'); svg.setAttribute('height', '24');
    svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor'); svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('class', el.className + ' shrink-0'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = P[el.dataset.lucide] || ''; el.replaceWith(svg);
  });
}

// ---------- Durum ----------
const store = {
  get() { try { return JSON.parse(localStorage.getItem('kk_sel')); } catch { return null; } },
  set(v) { try { localStorage.setItem('kk_sel', JSON.stringify(v)); } catch {} }
};
const state = { sel: store.get(), tab: 'home', pickCity: null, onboard: false,
                cities: [], unis: [], emergency: [], guides: [], deals: [], events: [], gq: '', uq: '', places: [], duty: [], mekFilter: 'all', mekCat: '', mq: '', fbPrefill: null, fbDraft: null, fbMsg: '', fx: null, openGuide: null, keep: false, ready: false };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Alanda iki numara varsa ("A - B") ilkini ara
const telHref = s => 'tel:' + String(s).split(/\s[-–/]\s|[,;/]/)[0].replace(/[^\d+]/g, '');

// ---------- Görünümler ----------
function row(label, sub, active, act, id) {
  return `<button ${active ? `data-act="${act}" data-id="${esc(id)}"` : 'disabled'}
    class="w-full flex items-center justify-between text-left rounded-2xl px-5 py-4 mb-3 transition
    ${active ? 'bg-white shadow-sm active:scale-[.98] hover:bg-lemon' : 'bg-white/50 text-ink/40'}">
    <span><span class="block font-display font-extrabold text-xl">${esc(label)}</span>
    ${sub ? `<span class="block text-sm opacity-70">${esc(sub)}</span>` : ''}</span>
    ${active ? '<i data-lucide="chevron-right"></i>' : '<span class="text-xs font-semibold">Yakında</span>'}
  </button>`;
}

// Şehirdeki üniversiteler; arama kısa ve tam adda, Türkçe karaktersiz de çalışır
const cityUnis = () => state.unis.filter(u => u.city_id === state.pickCity.id);
function uniItems() {
  const q = fold(state.uq).trim();
  const us = cityUnis().filter(u => !q || fold(u.short_name + ' ' + u.name).includes(q));
  return us.length ? us.map(u => row(u.short_name, u.name, u.is_active, 'uni', u.id)).join('')
    : `<p class="text-white/70 text-center py-6">“${esc(state.uq)}” için üniversite bulunamadı.</p>`;
}
function onboardView() {
  if (!state.ready) return `<main class="min-h-screen bg-ink px-6 safe-top"><div class="skel h-5 w-28 mb-4" style="opacity:.2"></div><div class="skel h-24 mb-6" style="opacity:.2"></div><div class="skel h-16 mb-3" style="opacity:.2"></div><div class="skel h-16 mb-3" style="opacity:.2"></div></main>`;
  const step2 = !!state.pickCity;
  const list = step2 ? uniItems() : state.cities.map(c => row(c.name, '', c.is_active, 'city', c.id)).join('');
  // Kısa listede arama kutusu gereksiz
  const offline = !step2 && !state.cities.length ? '<p class="bg-white rounded-2xl p-4 text-sm">Bilgiler alınamadı. İnternet bağlantını kontrol edip uygulamayı tekrar aç.</p>' : '';
  const search = step2 && cityUnis().length > 4
    ? `<input id="uq" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="Üniversite ara" value="${esc(state.uq)}" class="w-full rounded-2xl px-5 py-3 mb-3 bg-white text-ink" aria-label="Üniversite ara">` : '';
  return `<main class="min-h-screen bg-ink text-white px-6 safe-top pb-10 ${state._anim ? 'ob-in' : ''}">
    <div class="rounded-3xl overflow-hidden mb-5 h-44"><img src="img/onboarding.webp" alt="" class="ob-img w-full h-44 object-cover" style="object-position:50% 42%" decoding="async" onerror="this.parentNode.remove()"></div>
    <p class="text-lemon font-semibold mb-2">Kıbrıs Kampüs</p>
    <h1 class="font-display font-extrabold text-4xl leading-tight mb-2">${words((step2 ? esc(state.pickCity.name) + '’da hangi üniversitedesin?' : 'Hangi şehirde okuyorsun?').split(' '), .1)}</h1>
    <p class="text-white/60 mb-8">${step2 ? 'Rehber ve fırsatları üniversitene göre göstereceğiz.' : 'Seçimini istediğin zaman değiştirebilirsin.'}</p>
    ${search}<div id="ulist" class="text-ink">${offline}${list}</div>
    ${step2 ? `<button data-act="back" class="mt-2 text-white/70 underline">Şehri değiştir</button>` : ''}
  </main>`;
}

const TABS = [
  {id:'home', label:'Ana sayfa', icon:'home'}, {id:'guide', label:'Rehber', icon:'book-open-check'},
  {id:'mekan', label:'Mekanlar', icon:'shopping-bag'}, {id:'deals', label:'Fırsatlar', icon:'tag'}, {id:'sos', label:'Acil', icon:'siren'}
];

// Açık/koyu temaya göre iki sürüm; CSS hangisinin görüneceğini seçer
const themed = (n, cls, fb = '') => ['', 'dark/'].map((d, i) => `<img src="img/${d}${n}.webp" alt="" class="${i ? 'img-dark' : 'img-light'} ${cls}" loading="lazy" decoding="async" onerror="this.closest('.art-tile').innerHTML='${fb}'">`).join('');
const art = (n, cls = 'w-36 h-36 object-contain') => `<span class="art-tile float inline-block mb-3">${themed(n, cls)}</span>`;
function soon(title, text, img) {
  return `<div class="card p-6 text-center mt-4">${img ? art(img) + '<br>' : ''}<h2 class="font-display font-extrabold text-xl mb-1">${title}</h2>
  <p class="text-ink/60">${text}</p></div>`;
}

const today = () => new Date().toLocaleDateString('sv-SE');  // yerel tarih, YYYY-MM-DD
const safeUrl = u => /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';
const trDate = d => String(d).split('-').reverse().join('.');
const DEAL_CATS = {kafe:'Kafe',kirtasiye:'Kırtasiye',berber:'Berber',yurt:'Yurt',diger:'Diğer'};
const pill = 'inline-flex items-center gap-1 rounded-full bg-foam px-3 py-1.5 text-sm font-semibold text-sea';

async function loadFx() {
  try { const c = JSON.parse(localStorage.getItem('kk_fx')); if (c && Date.now() - c.t < 6 * 36e5) { state.fx = c; return; } } catch {}
  try {
    const d = await (await fetch('https://open.er-api.com/v6/latest/TRY')).json();
    if (d.result !== 'success') throw new Error('fx');
    const v = { t: Date.now(), GBP: 1 / d.rates.GBP, EUR: 1 / d.rates.EUR, USD: 1 / d.rates.USD };
    state.fx = v; try { localStorage.setItem('kk_fx', JSON.stringify(v)); } catch {}
  } catch { state.fx = state.fx || { failed: true }; }
}
function fxCard() {
  const f = state.fx;
  if (!f) return `<section class="card p-4 text-sm text-ink/50">Döviz kurları yükleniyor…</section>`;
  if (f.failed) return `<section class="card p-4 text-sm text-ink/50">Döviz kurları şu an alınamadı.</section>`;
  const c = (sym, n, v) => `<div class="text-center"><p class="text-xs text-ink/50">${n}</p><p class="font-display font-extrabold text-xl">${sym}1</p><p class="text-sea font-semibold"><span data-count="${v.toFixed(2)}">${v.toFixed(2)}</span> ₺</p></div>`;
  return `<section class="card p-4"><div class="flex items-center gap-2 mb-3"><i data-lucide="banknote" class="text-sea"></i><b>Döviz kuru</b></div>
    <div class="grid grid-cols-3 gap-2">${c('£', 'Sterlin', f.GBP)}${c('€', 'Euro', f.EUR)}${c('$', 'Dolar', f.USD)}</div>
    <p class="text-xs text-ink/40 mt-3">Yaklaşık değerdir, günlük güncellenir. Banka ve döviz bürosu kuru farklı olabilir.</p></section>`;
}
function pharmFoot() {
  const l = safeUrl(C.PHARMACY_LINK);
  return `<p class="text-xs text-ink/40 mt-3 border-t border-ink/10 pt-2">Liste elle güncellenir, gitmeden önce ara. Resmî liste için Kıbrıs Türk Eczacılar Birliği’nin “KTEB – Pharmacies On Duty” uygulamasına bak.${l ? ` <a href="${esc(l)}" target="_blank" rel="noopener" class="text-sea underline">Resmî liste</a>` : ''}</p>`;
}
function pharmacyCard() {
  const s = state.sel, t = today();
  const list = state.duty.map(x => x.pharmacy).filter(p => p && (!p.city_id || p.city_id === s.cityId)).sort((a, b) => a.name.localeCompare(b.name, 'tr')).slice(0, 6);
  return `<section class="card p-4"><div class="flex items-center justify-between mb-2"><span class="flex items-center gap-2"><span class="w-8 h-8 rounded-full bg-sea/15 flex items-center justify-center"><i data-lucide="pill" class="w-4 h-4 text-sea"></i></span><b>Nöbetçi eczane</b></span><span class="text-xs font-semibold bg-lemon rounded-full px-2 py-0.5">Bugün · ${list.length}</span></div>` +
    (list.length ? list.map(p => { const m = safeUrl(p.map_url);
      return `<div class="py-3 border-t border-ink/10 first:border-0"><b>${esc(p.name)}</b><p class="text-sm text-ink/60">${esc(p.address || '')}</p>
        <div class="flex gap-2 mt-2">${p.phone ? `<a href="${telHref(p.phone)}" class="${pill}"><i data-lucide="phone" class="w-4 h-4"></i>Ara</a>` : ''}
        ${m ? `<a href="${esc(m)}" target="_blank" rel="noopener" class="${pill}"><i data-lucide="map-pin" class="w-4 h-4"></i>Harita</a>` : ''}</div></div>`; }).join('')
    : `<p class="text-sm text-ink/50">${net.failed.includes('pharmacy_duty') ? 'Bugünün listesi alınamadı. İnternete bağlanınca görünür.' : 'Bugün için henüz liste eklenmedi.'}</p>`) + pharmFoot() + `</section>`;
}
function myDeals() {
  const s = state.sel;
  return state.deals.filter(d => (!d.city_id || d.city_id === s.cityId) && (!d.university_id || d.university_id === s.uniId));
}
function dealCard(d) {
  const u = safeUrl(d.contact_link);
  return `<div class="card p-4 mb-3 ${d.is_featured ? 'ring-2 ring-lemon glow' : ''}">
    ${d.is_featured ? '<span class="text-xs font-semibold bg-lemon rounded-full px-2 py-0.5">Öne çıkan</span>' : ''}
    <b class="block font-display text-lg mt-1">${esc(d.business_name)}</b><p>${esc(d.offer_text)}</p>
    <div class="flex items-center justify-between mt-2"><span class="text-xs text-ink/50">${DEAL_CATS[d.category] || ''}${d.expires_at ? ' · ' + trDate(d.expires_at) + ' tarihine kadar' : ''}</span>
    ${u ? `<a href="${esc(u)}" data-track="deal:${esc(d.id)}:contact" target="_blank" rel="noopener" class="inline-flex items-center text-sea font-semibold">İletişim</a>` : ''}</div></div>`;
}
function dealsHome() {
  const ds = myDeals().slice(0, 2); if (!ds.length) return '';
  return `<section><div class="flex justify-between items-center mb-1 mt-2"><h2 class="font-display font-extrabold text-xl">Öğrenci fırsatları</h2>
    <button data-act="tab" data-id="deals" class="text-sea font-semibold text-sm">Tümü</button></div>${ds.map(dealCard).join('')}</section>`;
}
function myPlaces(types) {
  const s = state.sel;
  return state.places.filter(p => types.includes(p.type) && (!p.city_id || p.city_id === s.cityId) && (!p.university_id || p.university_id === s.uniId));
}
// Seçili şehir ya da üniversiteye özel hiçbir içerik yoksa boş ekran yerine durumu söyle
function localSoonCard() {
  const s = state.sel;
  const local = x => x && (x.city_id === s.cityId || x.university_id === s.uniId);
  if ([state.guides, state.places, state.deals, state.events, state.duty.map(x => x.pharmacy)].some(list => list.some(local))) return '';
  return `<section class="card p-4"><b>${esc(s.cityName)} için içerik hazırlanıyor</b>
    <p class="text-sm text-ink/60 mb-2">Genel bilgiler ve acil numaralar hazır. Bildiğin bir mekân ya da bilgi varsa bize gönder.</p>
    <button data-act="suggest" class="${pill}">Öneri gönder</button></section>`;
}
function featuredHome() {
  const f = myPlaces(['food', 'shopping', 'housing', 'other']).filter(isFeat).sort((a, b) => a._r - b._r).slice(0, 3);
  if (!f.length) return '';
  return `<section><div class="flex justify-between items-center mb-1 mt-2"><h2 class="font-display font-extrabold text-xl">Öne çıkan mekânlar</h2>
    <button data-act="tab" data-id="mekan" class="text-sea font-semibold text-sm">Tümü</button></div>${f.map(p => placeCard(p, PLACE_LABELS[p.type])).join('')}</section>`;
}
// Alt kategori, mekânın açıklamasından çıkarılır (desenler fold() sonrası metne uygulanır)
const MEK_CATS = [
  ['kafe', 'Kafe & kahve', 'food', /(?<!internet )kafe|kahve/],
  ['yemek', 'Yemek', 'food', /restoran|lokanta|yemek|pizza|hamburger|doner|kebap|tavuk|sandvic|lahmacun|kofte|pide/],
  ['tatli', 'Pastane & tatlı', 'food', /pastane|firin|simit|tatli|cikolata|dondurma|baklava|unlu/],
  ['netkafe', 'İnternet kafe', 'food', /internet kafe/],
  ['giyim', 'Giyim & ayakkabı', 'shopping', /giyim|ayakkabi/],
  ['elektronik', 'Elektronik & telefon', 'shopping', /elektronik|telefon|bilgisayar|teknoloji/],
  ['kitap', 'Kitap & kırtasiye', 'shopping', /kitap|kitabe|kirtasiye|fotokopi|baski/],
  ['ev', 'Ev & market', 'shopping', /market|mobilya|ev gerec|\bev\b.*esya|yurt.*(esya|ihtiyac)/],
  ['optik', 'Gözlükçü', 'shopping', /gozluk|optik/],
  ['hediye', 'Hediyelik', 'shopping', /hediye|cicek|oyuncak/]
];
const T2 = {food: 'Yeme-İçme & Kafe', shopping: 'Alışveriş & Hediyelik'};
const inCat = (p, c) => p.type === c[2] && c[3].test(fold(p.description));
const chip = (act, id, on, l) => `<button data-act="${act}" data-id="${id}" aria-pressed="${on}" class="shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${on ? 'bg-ink text-white' : 'bg-white text-ink/70'}">${l}</button>`;
function mekanItems() {
  const f = state.mekFilter, cat = MEK_CATS.find(c => c[0] === state.mekCat);
  const words = fold(state.mq).split(/\s+/).filter(Boolean);
  const list = myPlaces(['food', 'shopping'])
    .filter(p => (f === 'all' || p.type === f) && (!cat || inCat(p, cat)))
    .filter(p => { const t = fold([p.name, p.brand, p.description, p.address].join(' ')); return words.every(w => t.includes(w)); })
    .sort((a, b) => (isFeat(b) - isFeat(a)) || (isFeat(a) ? a._r - b._r : a.name.localeCompare(b.name, 'tr')));
  if (!list.length) return '<p class="text-sm text-ink/50 my-4">Aramana uyan mekân bulunamadı. Başka bir kelime dene ya da filtreyi kaldır.</p>';
  return `<p class="text-xs text-ink/50 mb-2">${list.length} mekân</p>` + list.map(p => placeCard(p, T2[p.type])).join('');
}
function mekanView() {
  const all = myPlaces(['food', 'shopping']);
  const head = banner('Öğrenci dostu mekânlar', `${esc(state.sel.cityName)} için seçtiğimiz yerler.`, 'bos-mekan');
  if (!all.length) return head + soon('Henüz mekân yok', 'Bu şehir için mekânlar yakında eklenecek.', 'bos-mekan') + bizApply();
  const f = state.mekFilter;
  const cats = MEK_CATS.filter(c => (f === 'all' || c[2] === f) && all.some(p => inCat(p, c)));
  return head + `<input id="mq" type="search" value="${esc(state.mq)}" placeholder="Mekân ara: ad, pizza, kitap, sokak…" aria-label="Mekân ara" class="w-full border border-ink/20 rounded-xl p-2.5 mb-3">
    <div class="flex gap-2 overflow-x-auto pb-2 mb-1">${chip('mekf', 'all', f === 'all', 'Tümü')}${chip('mekf', 'food', f === 'food', T2.food)}${chip('mekf', 'shopping', f === 'shopping', T2.shopping)}</div>
    <div class="flex flex-wrap gap-1.5 mb-3">${cats.map(c => chip('mekc', c[0], state.mekCat === c[0], c[1])).join('')}</div>
    <div id="mlist">${mekanItems()}</div>
    <p class="text-xs text-ink/40 mt-2">Öne çıkan mekânlar tanıtım amaçlı en üstte listelenir. Çalışma saatleri değişebilir, gitmeden önce ara.</p>` + bizApply();
}
const EV_REF = 'Etkinlik başvurusu';
const BIZ_REF = 'İşletme başvurusu';
const bizApply = () => `<div class="card p-4 mt-4"><b class="font-display text-lg">İşletmen burada yok mu?</b>
  <p class="text-sm text-ink/60 my-1">Başvur, uygun bulursak listeye ekleyelim. Alkol veya şans oyunu sunan işletmeler listelenmez.</p>
  <button data-act="bizapply" class="bg-ink text-white rounded-xl px-5 py-2 font-semibold mt-1">İşletmeni ekle</button></div>`;
const evApply = () => `<div class="card p-4 mt-3 mb-3"><b class="font-display text-lg">Konser, tiyatro ya da etkinlik mi düzenliyorsun?</b>
  <p class="text-sm text-ink/60 my-1">Başvur, uygun bulursak listeye ekleyelim. Alkol veya şans oyunu içeren etkinlikler listelenmez.</p>
  <button data-act="evapply" class="bg-ink text-white rounded-xl px-5 py-2 font-semibold mt-1">Etkinliğini ekle</button></div>`;
const DEAL_REF = 'Fırsat başvurusu';
const APPLY = [EV_REF, BIZ_REF, DEAL_REF];
const dealApply = () => `<div class="card p-4 mt-4"><b class="font-display text-lg">Öğrencilere indirim yapmak ister misin?</b>
  <p class="text-sm text-ink/60 my-1">İşletmeni ve teklifini yaz, uygun bulursak burada yayınlayalım. Yayın küçük bir aylık ücretle yapılır. Alkol veya şans oyunu sunan işletmeler listelenmez.</p>
  <button data-act="dealapply" class="bg-ink text-white rounded-xl px-5 py-2 font-semibold mt-1">İndirim teklif et</button></div>`;
const EV_CATS = { konser: 'Konser', tiyatro: 'Tiyatro', kulup: 'Kulüp', spor: 'Spor', diger: 'Diğer' };
function myEvents() {
  const s = state.sel, t = today();
  return state.events.filter(e => e.starts_at >= t && (!e.city_id || e.city_id === s.cityId) && (!e.university_id || e.university_id === s.uniId))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
}
function eventCard(e) {
  const u = safeUrl(e.link);
  return `<div class="card p-4 mb-3">
    <span class="text-xs font-semibold bg-sea/15 text-sea rounded-full px-2 py-0.5">${EV_CATS[e.category] || 'Etkinlik'}</span>
    <b class="block font-display text-lg mt-1">${esc(e.title)}</b>
    <p class="text-sm text-ink/70">${trDate(e.starts_at)}${e.start_time ? ' · ' + esc(e.start_time) : ''}${e.venue ? ' · ' + esc(e.venue) : ''}</p>
    ${e.organizer ? `<p class="text-xs text-ink/50">Düzenleyen: ${esc(e.organizer)}</p>` : ''}
    ${e.description ? `<p class="mt-1">${esc(e.description)}</p>` : ''}
    ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener" class="text-sea font-semibold inline-flex items-center mt-1">Detay / bilet</a>` : ''}</div>`;
}
function eventsHome() {
  const es = myEvents().slice(0, 2);
  return `<section><div class="flex justify-between items-center mb-1 mt-2"><h2 class="font-display font-extrabold text-xl">Yaklaşan etkinlikler</h2>
    <button data-act="tab" data-id="events" class="text-sea font-semibold text-sm">Tümü</button></div>${es.length ? es.map(eventCard).join('') : '<p class="text-sm text-ink/50">Şu an yaklaşan etkinlik yok.</p>'}${evApply()}</section>`;
}
function eventsView() {
  const es = myEvents();
  return `<button data-act="tab" data-id="home" class="flex items-center gap-1 text-sea font-semibold mt-2 mb-3"><i data-lucide="chevron-left"></i>Ana sayfa</button>
    ${banner('Etkinlikler', 'Konser, tiyatro ve kulüp etkinlikleri. Tarih ve saat değişebilir, katılmadan önce düzenleyiciden teyit et.', 'bos-etkinlik')}` +
    (es.length ? es.map(eventCard).join('') : soon('Yaklaşan etkinlik yok', 'Yeni etkinlikler eklendikçe burada görünecek.', 'bos-etkinlik')) +
    evApply();
}
function dealsView() {
  const ds = myDeals();
  return banner('Fırsatlar', 'Öğrenci kimliğinle yararlanabileceğin teklifler.', '', '🏷️') +
    (ds.length ? ds.map(dealCard).join('') : soon('Henüz fırsat yok', 'Anlaşmalı mekânlar yakında burada olacak.')) + dealApply();
}

// ---------- Ana ekrana ekle ----------
let installEvt = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const hideInstall = () => { try { return localStorage.getItem('kk_inst') === '1'; } catch { return false; } };
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (state.ready) { state.keep = true; render(); } });
function installCard() {
  if (standalone() || hideInstall()) return '';
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (!installEvt && !ios) return '';
  return `<section class="bg-lemon rounded-2xl p-4 flex items-start justify-between gap-3">
    <p class="text-sm"><b>Uygulamayı telefonuna ekle</b><br>${installEvt ? 'Tek dokunuşla ana ekrana eklenir, internet yokken bile açılır.'
      : 'Safari’de alttaki <b>Paylaş</b> simgesine dokun, ardından <b>Ana Ekrana Ekle</b>’yi seç.'}</p>
    <span class="flex flex-col gap-1 shrink-0">${installEvt ? '<button data-act="install" class="bg-ink text-white rounded-lg px-3 py-1.5 text-sm font-semibold">Ekle</button>' : ''}
    <button data-act="hideinstall" class="text-xs underline">Kapat</button></span></section>`;
}

const CAT_ICON = {saglik:'🩺',acil:'🚨',ulasim:'🚌',resmi_islemler:'🏛️',hat_banka:'💳',barinma:'🏠',kampus_yasam:'🎓'};
const CATS = {saglik:'Sağlık',acil:'Acil durumlar',ulasim:'Ulaşım',resmi_islemler:'Resmî işlemler',hat_banka:'Hat ve banka',barinma:'Barınma',kampus_yasam:'Kampüs yaşamı'};
const chk = {
  get(id) { try { return JSON.parse(localStorage.getItem('kk_chk_' + id)) || []; } catch { return []; } },
  set(id, v) { try { localStorage.setItem('kk_chk_' + id, JSON.stringify(v)); } catch {} }
};
function myGuides() {
  const s = state.sel;
  return state.guides.filter(g => (!g.city_id || g.city_id === s.cityId) && (!g.university_id || g.university_id === s.uniId));
}
function progress(g) {
  const items = g.checklist_json || [], done = chk.get(g.id);
  return { total: items.length, done: items.filter(x => done.includes(String(x.id))).length };
}
function bar(p) {
  return `<div class="h-2 rounded-full bg-foam overflow-hidden"><div class="h-full bg-sea fill" style="width:${p.total ? p.done / p.total * 100 : 0}%"></div></div>`;
}
function md(t) {  // küçük Markdown: ## başlık, - madde, **kalın**
  const inl = x => esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  return String(t || '').split('\n').map(l => l.startsWith('## ') ? `<h3 class="font-display font-extrabold text-lg mt-4 mb-1">${inl(l.slice(3))}</h3>`
    : l.startsWith('- ') ? `<p class="pl-4 mb-1">• ${inl(l.slice(2))}</p>` : l.trim() ? `<p class="mb-2">${inl(l)}</p>` : '').join('');
}
function mapLink(p) {
  const u = safeUrl(p.map_url); if (u) return u;
  if (p.lat != null && p.lng != null) return `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([p.brand, p.name, p.address, 'KKTC'].filter(Boolean).join(' '));
}
const isFeat = p => !!(p.is_featured && (!p.featured_until || p.featured_until >= today()));
function placeCard(p, badge) {
  return `<div class="card p-4 mb-2 ${isFeat(p) ? 'ring-2 ring-lemon glow' : ''}">
    ${isFeat(p) ? '<span class="text-xs font-semibold bg-lemon rounded-full px-2 py-0.5 mr-1">Öne çıkan</span>' : ''}${badge ? `<span class="text-xs font-semibold bg-foam text-sea rounded-full px-2 py-0.5">${esc(badge)}</span>` : ''}
    <b class="block mt-1">${esc(p.name)}</b>${p.description ? `<p class="text-sm mt-0.5">${esc(p.description)}</p>` : ''}
    <p class="text-sm text-ink/60 mt-1">${esc(p.address || '')}</p>${p.hours ? `<p class="text-sm text-ink/60">🕒 ${esc(p.hours)}</p>` : ''}${typeof Yorum === 'undefined' ? '' : Yorum.badge(p)}
    <div class="flex items-center gap-2 mt-2">${p.phone ? `<a href="${telHref(p.phone)}" data-track="place:${esc(p.id)}:call" class="${pill}"><i data-lucide="phone" class="w-4 h-4"></i>Ara</a>` : ''}
    <a href="${esc(mapLink(p))}" data-track="place:${esc(p.id)}:map" target="_blank" rel="noopener" class="${pill}"><i data-lucide="map-pin" class="w-4 h-4"></i>Haritada aç</a>
    ${p.last_checked ? `<span class="text-xs text-ink/40 ml-auto">Son kontrol: ${trDate(p.last_checked)}</span>` : ''}</div>
    <div class="text-right mt-1"><button data-act="report" data-ref="${esc('Mekan: ' + p.name)}" class="text-xs text-sea underline">Hata bildir</button></div></div>`;
}
const PLACE_LABELS = {operator_store:'Operatör bayileri',bank:'Bankalar ve ATM',government:'Resmî kurumlar',health:'Sağlık',university:'Üniversite birimleri',transport:'Ulaşım noktaları',housing:'Yurt ve emlak',shopping:'Alışveriş ve hediyelik',food:'Yeme-İçme ve kafe',other:'Diğer'};
function placesSection(g) {
  if (!g.places_type) return '';
  const s = state.sel;
  const ps = state.places.filter(p => p.type === g.places_type && (!p.city_id || p.city_id === s.cityId) && (!p.university_id || p.university_id === s.uniId));
  const gl = p => p.brand || PLACE_LABELS[p.type] || 'Diğer';
  const brands = [...new Set(ps.map(gl))];
  return `<h2 class="font-display font-extrabold text-xl mt-6 mb-2">Yakındaki noktalar · ${esc(s.cityName)}</h2>` +
    (ps.length ? brands.map(b => `<h3 class="font-semibold text-sea mt-3 mb-1">${esc(b)}</h3>` + ps.filter(p => gl(p) === b).map(placeCard).join('')).join('')
      : '<p class="text-sm text-ink/50">Bu şehir için henüz nokta eklenmedi.</p>');
}
// Arama için sadeleştirme: “ogrenci” yazınca “öğrenci”, “resmi” yazınca “resmî” bulunur
const fold = x => String(x ?? '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function guideItems() {
  const q = fold(state.gq).trim();
  const gs = myGuides().filter(g => !q || fold([g.title, g.summary, g.content].join(' ')).includes(q));
  if (!gs.length) return `<p class="text-ink/50 text-center py-8">“${esc(state.gq)}” için rehber bulunamadı. Başka bir kelime dene.</p>`;
  const cats = [...new Set(gs.map(g => g.category))];
  return cats.map(c =>
    `<h2 class="font-display font-extrabold text-lg mt-5 mb-2 flex items-center gap-2"><span class="art-tile w-11 h-11 flex items-center justify-center shrink-0 text-xl">${themed('cat-' + esc(c), 'w-10 h-10 object-contain', CAT_ICON[c] || '📌')}</span>${CATS[c] || esc(c)}</h2>` +
    gs.filter(g => g.category === c).map(g => { const p = progress(g);
      return `<button data-act="guide" data-id="${esc(g.id)}" class="w-full text-left card p-4 mb-3 active:scale-[.98]">
        <b class="font-display text-lg">${esc(g.title)}</b><p class="text-sm text-ink/60 mb-2">${esc(g.summary)}</p>
        ${p.total ? bar(p) + `<p class="text-xs text-ink/50 mt-1">${p.done}/${p.total} adım tamam</p>` : ''}</button>`; }).join('')).join('');
}
function guideList() {
  if (!myGuides().length) return soon('Rehber', 'Bu üniversite için henüz içerik eklenmedi.');
  return `${banner('Rehber', 'Adım adım, işaretleyerek ilerle.', 'cat-kampus_yasam')}
    <input id="gq" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="Rehberde ara (örn. ikamet, hat, banka)" value="${esc(state.gq || '')}"
      class="w-full border border-ink/20 rounded-xl px-4 py-3 bg-white" aria-label="Rehberde ara">
    <div id="glist">${guideItems()}</div>`;
}
function guideDetail(g) {
  const items = g.checklist_json || [], done = chk.get(g.id), p = progress(g);
  return `<button data-act="gback" class="flex items-center gap-1 text-sea font-semibold mt-2 mb-3"><i data-lucide="chevron-left"></i>Rehber</button>
    ${banner(esc(g.title), esc(g.summary), CAT_ICON[g.category] ? 'cat-' + g.category : '')}
    ${items.length ? `<section class="card p-4 mb-5"><div class="flex justify-between mb-2"><b>Yapılacaklar</b><span class="text-sm text-ink/60">${p.done}/${p.total}</span></div>${bar(p)}
      <div class="mt-3">${items.map(x => { const on = done.includes(String(x.id));
        return `<button data-act="chk" data-id="${esc(g.id)}" data-item="${esc(x.id)}" class="w-full flex items-center gap-3 text-left py-2">
          <i data-lucide="${on ? 'check-circle-2' : 'circle'}" class="${on ? 'text-sea' : 'text-ink/30'}${state._popped === String(x.id) ? ' pop' : ''}"></i>
          <span class="${on ? 'line-through text-ink/40' : ''}">${esc(x.text)}</span></button>`; }).join('')}</div></section>` : ''}
    <div class="leading-relaxed">${md(g.content)}</div>
    ${placesSection(g)}
    ${g.category === 'saglik' ? '<p class="text-sm mt-4">Güncel bilgi için resmî kaynak: <a href="https://saglik.gov.ct.tr" target="_blank" rel="noopener" class="text-sea font-semibold underline">Sağlık Bakanlığı (saglik.gov.ct.tr)</a></p>' : ''}
    <p class="text-xs text-ink/40 mt-6">Bilgilendirme amaçlıdır; kurallar, ücretler ve süreler değişebilir. İşlem öncesi resmî kaynaktan doğrula.</p>
    <button data-act="report" data-ref="${esc('Rehber: ' + g.title)}" class="${pill} mt-3"><i data-lucide="chevron-right" class="w-4 h-4"></i>Bilgi yanlış mı? Bildir</button>`;
}

async function sendFeedback() {
  const v = id => document.getElementById(id).value;
  const kind = v('fb_kind'), msg = v('fb_msg').trim(), contact = v('fb_contact').trim(), ref = state.fbPrefill ? state.fbPrefill.ref : '';
  const done = (m, keep) => { state.fbMsg = m; state.fbDraft = keep ? { kind, msg, contact } : null; if (!keep) state.fbPrefill = null; state.keep = true; render(); };
  if (v('fb_hp')) return done('Teşekkürler, bildirimin bize ulaştı.');          // bot tuzağı
  if (msg.length < 5) return done('Lütfen biraz daha ayrıntı yaz.', true);
  if (APPLY.includes(ref) && contact.length < 5) return done('Sana dönebilmemiz için telefon ya da e-posta yaz.', true);
  if (!LIVE) return done('Şu an örnek veriyle çalışıyor, gönderilemedi.', true);
  try { if (Date.now() - (+localStorage.getItem('kk_fb') || 0) < 60000) return done('Lütfen bir dakika sonra tekrar dene.', true); } catch {}
  const key = C.SUPABASE_ANON_KEY.trim();
  try {
    const r = await fetch(`${C.SUPABASE_URL.trim().replace(/\/+$/, '')}/rest/v1/feedback`, { method: 'POST',
      headers: Object.assign({ apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, key.startsWith('eyJ') ? { Authorization: 'Bearer ' + key } : {}),
      body: JSON.stringify({ kind, message: msg.slice(0, 1000), contact: contact.slice(0, 200) || null, page: ref ? ref.slice(0, 200) : null, city_id: state.sel ? state.sel.cityId : null }) });
    if (!r.ok) throw new Error(r.status);
    try { localStorage.setItem('kk_fb', String(Date.now())); } catch {}
    done(APPLY.includes(ref) ? 'Başvurun ulaştı. İnceleyip sana dönüş yapacağız.' : 'Teşekkürler, bildirimin bize ulaştı.');
  } catch { done('Gönderilemedi, lütfen biraz sonra tekrar dene.', true); }
}
// ---------- Tema ve hareket ayarları ----------
const prefStore = (k, d) => ({ get() { try { return localStorage.getItem(k) || d; } catch { return d; } }, set(v) { try { localStorage.setItem(k, v); } catch {} } });
const themeStore = prefStore('kk_theme', 'auto'), motionStore = prefStore('kk_motion', 'on');
const isDark = () => document.documentElement.classList.contains('dark');
function applyTheme() {
  const t = themeStore.get(), dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.classList.toggle('rm', motionStore.get() === 'off');
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', dark ? '#0b1a21' : '#0a2530');
}
applyTheme();
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch {}
function seg(act, cur, items) {
  return `<div class="card p-2 flex gap-2">${items.map(([id, l]) => `<button data-act="${act}" data-id="${id}" class="flex-1 rounded-xl py-2.5 font-semibold ${cur === id ? 'bg-ink text-white' : 'bg-foam text-ink/70'}" aria-pressed="${cur === id}">${l}</button>`).join('')}</div>`;
}
function settingsView() {
  const s = state.sel, h = t => `<h2 class="font-display font-extrabold text-lg mt-5 mb-2">${t}</h2>`;
  const link = (act, id, t, sub) => `<button data-act="${act}" ${id ? `data-id="${id}"` : ''} class="w-full card p-4 text-left flex items-center justify-between mb-2"><span><b>${t}</b>${sub ? `<br><span class="text-sm text-ink/60">${sub}</span>` : ''}</span><i data-lucide="chevron-right"></i></button>`;
  return `<button data-act="tab" data-id="home" class="flex items-center gap-1 text-sea font-semibold mt-2 mb-3"><i data-lucide="chevron-left"></i>Ana sayfa</button>
    ${banner('Ayarlar', '', '', '⚙️')}
    ${h('Görünüm')}${seg('theme', themeStore.get(), [['auto', 'Otomatik'], ['light', 'Açık'], ['dark', 'Koyu']])}
    ${h('Animasyonlar')}${seg('motion', motionStore.get(), [['on', 'Açık'], ['off', 'Kapalı']])}
    ${h('Seçimim')}${link('change', '', esc(s.uniShort) + ' · ' + esc(s.cityName), 'Şehri ve üniversiteyi değiştir')}
    ${h('Diğer')}${link('tab', 'about', 'Geri bildirim ve hakkında', 'Yanlış bilgi bildir, öneri gönder')}
      <a href="gizlilik.html" class="w-full card p-4 flex items-center justify-between mb-2"><b>Gizlilik politikası</b><i data-lucide="chevron-right"></i></a>
      ${link('refresh', '', 'Uygulamayı yenile', 'Eski görünüm kalırsa güncel sürümü yükler')}`;
}
function aboutView() {
  const pre = state.fbPrefill || {}, d = state.fbDraft;
  const kind = d ? d.kind : (pre.kind || 'diger'), msg = d ? d.msg : '', contact = d ? d.contact : '';
  const opt = (v, l) => `<option value="${v}" ${kind === v ? 'selected' : ''}>${l}</option>`;
  const p = t => `<p class="mb-3">${t}</p>`;
  return `<button data-act="tab" data-id="home" class="flex items-center gap-1 text-sea font-semibold mt-2 mb-3"><i data-lucide="chevron-left"></i>Ana sayfa</button>
    ${banner('Hakkında ve gizlilik', '', '', '💬')}
    <div class="leading-relaxed text-[15px]">
      ${p('<b>Kıbrıs Kampüs</b>, KKTC’de okuyan öğrenciler için hazırlanmış bağımsız bir rehberdir. Resmî bir kurum değildir.')}
      ${p('<b>Hesap yok.</b> Üye girişi istemiyoruz. Üniversite seçimin ve kontrol listesi ilerlemen bu cihazın tarayıcısında kalır. Seçtiğin şehir, anonim sayaç ve geri bildirim kayıtlarına eklenir.')}
      ${p('<b>Bütçem.</b> Bütçe ve harcama kayıtların yalnızca bu cihazda durur, bize gönderilmez.')}
      ${p('<b>Puan ve yorum.</b> Yorum yazarsan puanın, metnin ve cihazının ürettiği rastgele numaranın özeti bize ulaşır. Yorum onaylanınca herkese görünür; ad yazılmaz. Kendi yorumunu uygulamadan silebilirsin. <a href="sartlar.html" class="text-sea font-semibold underline">Kullanım şartları</a>')}
      ${p('<b>Anonim sayaç.</b> Ara, Haritada aç ve İletişim düğmelerine basıldığında hangi yere basıldığını sayan anonim bir kayıt tutarız. Bir işletmeye, kendi düğmelerine toplam kaç kez basıldığını söyleyebiliriz. Kayıtta seçili şehrin bulunur; ad, e-posta, telefon veya cihaz konumu bulunmaz. Barındırma servislerinin (GitHub, Supabase) kendi teknik kayıtları olabilir.')}
      ${p('<b>Dış servisler.</b> Döviz kuru bir dış servisten alınır. Harita ve iletişim bağlantıları Google Haritalar, WhatsApp, Instagram gibi dış sitelere gider, oradaki gizlilik kuralları o sitelere aittir.')}
      ${p('<b>Bilgi doğruluğu.</b> Rehberler ve listeler bilgilendirme amaçlıdır. Kurallar, ücretler ve saatler değişebilir. İşlem öncesi resmî kaynaktan doğrula. Yanlış bir şey görürsen aşağıdan bildir.')}
      ${p('<b>Öne çıkan</b> etiketli mekânlar tanıtım amaçlı listelenir.')}
      ${p('<b>İletişim.</b> Soru ve talepler için: <a href="mailto:omerdigital@outlook.com" class="text-sea font-semibold underline">omerdigital@outlook.com</a>')}
      ${p('<a href="gizlilik.html" class="text-sea font-semibold underline">Gizlilik politikasının tam metni</a>')}
    </div>
    <h2 class="font-display font-extrabold text-xl mt-5 mb-2">Geri bildirim</h2>
    <div class="card p-4">
      ${state.fbMsg ? `<p class="bg-lemon/60 rounded-lg p-2 text-sm mb-3">${esc(state.fbMsg)}</p>` : ''}
      ${pre.ref ? `<p class="text-xs text-ink/50 mb-2">Konu: ${esc(pre.ref)}</p>` : ''}
      <label class="block text-sm font-semibold mb-1" for="fb_kind">Tür</label>
      <select id="fb_kind" class="w-full border border-ink/20 rounded-xl p-2 mb-3 bg-white">${opt('hata', 'Yanlış bilgi bildir')}${opt('oneri', 'Öneri')}${opt('diger', 'Diğer')}</select>
      <label class="block text-sm font-semibold mb-1" for="fb_msg">Mesajın</label>
      <textarea id="fb_msg" rows="5" maxlength="1000" placeholder="${pre.ref === EV_REF ? 'Etkinliğin adı ve türü (konser, tiyatro…), tarihi, saati, yeri, düzenleyen ve bilet/detay bağlantısı' : pre.ref === BIZ_REF ? 'İşletmenin adı, adresi, telefonu, çalışma saatleri ve ne sattığı' : pre.ref === DEAL_REF ? 'İşletmenin adı, adresi ve öğrenciye teklifin (ör. kimlik gösterene %10)' : ''}" class="w-full border border-ink/20 rounded-xl p-2 mb-3">${esc(msg)}</textarea>
      <label class="block text-sm font-semibold mb-1" for="fb_contact">İletişim ${APPLY.includes(pre.ref) ? '(zorunlu)' : '(isteğe bağlı)'}</label>
      <input id="fb_contact" maxlength="200" class="w-full border border-ink/20 rounded-xl p-2 mb-1" value="${esc(contact)}" placeholder="E-posta veya telefon">
      <p class="text-xs text-ink/40 mb-3">Yazarsan yalnızca sana dönmek için kullanırız.</p>
      <input id="fb_hp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
      <button data-act="fb-send" class="bg-ink text-white rounded-xl px-5 py-2 font-semibold">Gönder</button>
    </div>`;
}

function skeleton() {
  return `<div class="skel h-44 mt-2 mb-4"></div><div class="skel h-28 mb-3"></div><div class="skel h-36 mb-3"></div><div class="skel h-20"></div>`;
}
const citySlug = n => String(n || '').toLocaleLowerCase('tr').replace(/ğ/g, 'g').replace(/ş/g, 's').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ç/g, 'c').replace(/[^a-z]/g, '');
const SILS = ['girne', 'gazimagusa', 'lefkosa'];
function heroSil() { const k = citySlug(state.sel && state.sel.cityName); return SILS.includes(k) ? `<img src="img/sil-${k}.webp" alt="" class="hero-sil" decoding="async" onerror="this.remove()">` : ''; }
// Hero manzarası: güneş, bulutlar, şehir silueti, dalgalar ve yelkenli
function wave(fill, h, dur, op) {
  let p = 'M0 20'; for (let i = 0; i < 8; i++) p += `q25 ${i % 2 ? 14 : -14} 50 0`;
  return `<svg class="wave" style="height:${h}px;animation-duration:${dur}s;animation-delay:var(--t,0s)" viewBox="0 0 400 ${h}" preserveAspectRatio="none"><path d="${p}V${h}H0Z" fill="${fill}" opacity="${op}"/></svg>`;
}
function heroScene() {
  return `<div class="sun" aria-hidden="true"></div>
    <div class="cloud" aria-hidden="true" style="width:90px;top:9.5rem;animation-duration:34s;animation-delay:calc(var(--t,0s) - 12s)"></div>
    <div class="cloud" aria-hidden="true" style="width:64px;top:1.9rem;animation-duration:47s;animation-delay:calc(var(--t,0s) - 30s)"></div>
    ${[[12, 14, 0], [58, 8, .9], [78, 24, 1.7], [44, 38, 2.2], [90, 46, .4], [30, 50, 1.3]].map(([x, y, d]) => `<span class="star" aria-hidden="true" style="left:${x}%;top:${y}px;animation-delay:calc(var(--t,0s) + ${d}s)"></span>`).join('')}
    ${[[10.2, 2, 26], [11.3, 3.4, 18]].map(([top, lag, w]) => `<div class="bird" aria-hidden="true" style="top:${top}rem;width:${w}px;animation-delay:calc(var(--t,0s) - ${16 - lag}s)"><svg viewBox="0 0 26 10" width="${w}" height="${w * 10 / 26}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M1 8Q7 0 13 7Q19 0 25 8"/></svg></div>`).join('')}
    ${heroSil()}
    <div class="sea-wrap" aria-hidden="true">${wave('#7fd0cc', 124, 11, .45)}
      <div class="boat"><svg viewBox="0 0 46 34" width="46" height="34"><path d="M22 2v22H6Z" fill="#fff"/><path d="M25 8l13 16H25Z" fill="#f3d43b"/><path d="M2 26h42l-7 7H10Z" fill="#0a2530"/></svg></div>
      ${wave('#0e6673', 106, 7, .85)}${wave('#0a2530', 88, 5, .9)}</div>`;
}
// Diğer sayfaların başlığı: aynı deniz manzarasının kısa hali, yanında sayfanın resmi
function banner(title, sub, img, emoji) {
  const badge = img ? `<span class="badge"><img src="img/${img}.webp" alt="" decoding="async" onerror="this.parentNode.remove()"></span>`
    : emoji ? `<span class="badge" aria-hidden="true">${emoji}</span>` : '';
  return `<section class="hero mini mt-2 mb-4 ${badge ? 'has-badge' : ''}">${heroScene()}${badge}
    <h1 class="font-display font-extrabold text-3xl leading-tight">${words(title.split(' '), .05)}</h1>${sub ? `<p class="text-white/80 text-sm mt-1">${sub}</p>` : ''}</section>`;
}
const words = (list, from) => list.map((w, i) => `<span class="word" style="--d:${(from + i * .09).toFixed(2)}s">${w}</span>`).join(' ');
// Rehberin kendisi alt menüde; ana sayfada ona götüren tek küçük kart yeter
function guideCard() {
  if (!myGuides().length) return '';
  return `<button data-act="tab" data-id="guide" class="w-full card shine p-3 text-left flex items-center gap-3">
    <img src="img/onboarding.webp" alt="" class="w-16 h-16 rounded-2xl object-cover shrink-0" decoding="async" onerror="this.remove()">
    <span class="flex-1 min-w-0"><b class="font-display text-lg">Rehbere git</b><br><span class="text-sm text-ink/70">Adada yeniysen ilk bakacağın yer.</span></span><i data-lucide="chevron-right"></i></button>`;
}
function tabContent() {
  const s = state.sel;
  if (!state.ready) return skeleton();
  if (state.tab === 'about') return aboutView();
  if (state.tab === 'settings') return settingsView();
  if (state.tab === 'home') return `
    <section class="hero mt-2 mb-4">${heroScene()}
      <p class="text-white/70 text-sm">${new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 class="font-display font-extrabold text-3xl leading-tight mt-1">${words(['Hoş', 'geldin,'], .15)}<br>${words([esc(s.uniShort), 'öğrencisi'], .33)}</h1>
      <p class="text-white/75 mt-1">${esc(s.uniName)} · ${esc(s.cityName)}</p>
      <div class="quick">
        <button data-act="tab" data-id="sos" style="--d:.55s">🚨 Acil</button>
        <button data-act="tab" data-id="guide" style="--d:.65s">📚 Rehber</button>
        <button data-act="tab" data-id="mekan" style="--d:.75s">📍 Mekânlar</button>
      </div>
    </section>
    <div class="space-y-3 home">
      ${installCard()}
      ${localSoonCard()}
      ${guideCard()}
      ${typeof budgetCard === 'function' ? budgetCard() : ''}
      <button data-act="tab" data-id="sos" class="w-full bg-ink text-white rounded-2xl p-5 text-left flex items-center gap-4">
        <span class="pulse"><i data-lucide="phone-call" class="sos-ic"></i></span><span><b class="font-display text-lg">Acil numaralar</b><br><span class="text-white/60 text-sm">Tek dokunuşla ara</span></span></button>
      ${fxCard()}
      ${pharmacyCard()}
      ${featuredHome()}
      ${eventsHome()}
      ${dealsHome()}
      <button data-act="tab" data-id="about" class="w-full card p-4 text-left flex items-center justify-between mt-2"><span><b>Geri bildirim ve hakkında</b><br><span class="text-sm text-ink/60">Yanlış bilgi mi gördün? Öneri mi var? Gizlilik bilgisi de burada.</span></span><i data-lucide="chevron-right"></i></button>
    </div>`;
  if (state.tab === 'guide') { const g = state.guides.find(x => x.id === state.openGuide); return g ? guideDetail(g) : guideList(); }
  if (state.tab === 'mekan') return mekanView();
  if (state.tab === 'deals') return dealsView();
  if (state.tab === 'events') return eventsView();
  if (state.tab === 'butce') return budgetView();
  const items = state.emergency.filter(e => e.type === 'emergency' && (!e.city_id || e.city_id === s.cityId));
  return banner('Acil numaralar', 'Tek dokunuşla ara.', 'cat-acil') +
    items.map(e => `<a href="${telHref(e.phone)}" class="flex items-center justify-between card px-5 py-4 mb-3 active:scale-[.98]">
      <span class="font-display font-extrabold text-xl">${esc(e.name)}</span>
      <span class="flex items-center gap-2 text-sea font-semibold">${esc(e.phone)}<i data-lucide="phone" class="sos-ic"></i></span></a>`).join('');
}

function navIndicator() {
  const to = TABS.findIndex(t => t.id === state.tab); if (to < 0) return '';
  return `<span class="nav-ind" aria-hidden="true" style="--from:${state._navFrom ?? to};--to:${to}"></span>`;
}
function shell() {
  return `<header class="app-header pad-x sticky top-0 z-20 bg-foam/90 backdrop-blur flex items-center justify-between pb-2">
      <span class="font-display font-extrabold text-lg whitespace-nowrap">Kıbrıs Kampüs</span>
      <span class="flex items-center gap-1.5">
        <button data-act="theme-toggle" class="hdr-btn" aria-label="${isDark() ? 'Açık temaya geç' : 'Koyu temaya geç'}"><i data-lucide="${isDark() ? 'sun' : 'moon'}" class="w-5 h-5"></i></button>
        <button data-act="tab" data-id="settings" class="hdr-btn" aria-label="Ayarlar"><i data-lucide="settings" class="w-5 h-5"></i></button>
        <button data-act="change" class="flex items-center gap-1 bg-ink text-white rounded-full pl-4 pr-3 py-1.5 text-sm font-semibold">${esc(state.sel.uniShort)}<i data-lucide="chevrons-up-down" class="w-4 h-4"></i></button>
      </span>
    </header>
    ${(() => { const n = !LIVE ? 'Örnek veriyle çalışıyor: js/config.js boş.' : net.failed.length ? (net.cachedAt
        ? 'İnternete ulaşılamadı. ' + new Date(net.cachedAt).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' tarihinde kaydedilen bilgiler gösteriliyor.'
        : 'Bilgiler alınamadı. İnternet bağlantını kontrol edip uygulamayı tekrar aç.') : '';
      return n ? `<p class="mx-5 mb-2 text-xs bg-lemon/60 rounded-lg px-3 py-2">${esc(n)}</p>` : ''; })()}
    <main class="pad-x pb-28 ${state._anim ? 'view-in' + (state._load ? ' load-in' : '') : ''}" style="--dx:${state._dx || 0}px">${tabContent()}</main>
    <nav class="fixed bottom-0 inset-x-0 bg-white border-t border-ink/10 nav-safe"><div class="relative max-w-md mx-auto grid grid-cols-5">${navIndicator()}
      ${TABS.map(t => `<button data-act="tab" data-id="${t.id}" class="relative flex flex-col items-center gap-0.5 pt-2 text-xs font-semibold ${state.tab === t.id ? 'text-sea' : 'text-ink/50'}">
        <span class="px-4 py-0.5"><i data-lucide="${t.icon}"></i></span>${t.label}</button>`).join('')}</div></nav>`;
}

// Sayılar 0'dan değere sayarak çıkar (bir değer için yalnızca bir kez)
const counted = new Set();
function countUp() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('[data-count]').forEach(el => {
    const to = parseFloat(el.dataset.count); if (!isFinite(to) || counted.has(to)) return; counted.add(to);
    const t0 = performance.now(), D = 700;
    const step = now => { const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
      el.textContent = (to * e).toFixed(2); if (k < 1) requestAnimationFrame(step); else el.textContent = to.toFixed(2); };
    el.textContent = '0.00'; requestAnimationFrame(step);
  });
}
// Kaydırdıkça belirme: her bölüm, sayfaya girildikten sonra yalnızca bir kez canlanır
const seen = new Set();
let watcher = null;
const still = () => document.documentElement.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
function reveal() {
  if (watcher) watcher.disconnect();
  if (still() || !('IntersectionObserver' in window)) return;
  watcher = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
    const el = e.target; seen.add(el.dataset.rv); watcher.unobserve(el);
    el.style.transitionDelay = Math.min(i, 6) * 70 + 'ms'; el.classList.add('in'); countMoney(el);
  }), { threshold: .12 });
  if (state.tab === 'sos') return;
  document.querySelectorAll('.home > *, main > *:not(.home):not(.hero):not(#glist):not(#mlist), #glist > *, #mlist > *').forEach(el => {
    el.dataset.rv = el.textContent.trim().slice(0, 40);
    if (!seen.has(el.dataset.rv)) { el.classList.add('rv'); watcher.observe(el); }
  });
}
function countMoney(root) {
  const el = root.querySelector('[data-money]'); if (!el) return;
  const to = +el.dataset.money, t0 = performance.now();
  (function step(now) {
    const k = Math.min(1, Math.max(0, (now - t0) / 1100));
    el.textContent = bMoney(k < 1 ? Math.round(to * (1 - Math.pow(1 - k, 3))) : to);
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  })(t0);
}
// Güneş ve siluet, sayfa kaydırılınca farklı hızda geride kalır
addEventListener('scroll', () => {
  if (still() || scrollY > 420) return;
  const s = document.querySelector('.sun'), c = document.querySelector('.hero-sil');
  if (s) s.style.translate = '0 ' + scrollY * .35 + 'px';
  if (c) c.style.translate = '0 ' + scrollY * .12 + 'px';
}, { passive: true });
const heroWatch = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting))) : null;
function watchHero() { if (!heroWatch) return; heroWatch.disconnect(); const h = document.querySelector('.hero'); if (h) heroWatch.observe(h); }
function render() {
  const vk = [state.ready, state.onboard, state.tab, state.openGuide, state.pickCity && state.pickCity.id, !!state.sel].join('|');
  state._anim = vk !== state._vk; state._vk = vk;
  state._load = !!state.ready && !state._wasReady; state._wasReady = !!state.ready;
  const now = performance.now();
  if (state._anim) { state._entered = now; seen.clear(); state._navFrom = state._navAt; }
  state._navAt = Math.max(0, TABS.findIndex(t => t.id === state.tab));
  const root = document.getElementById('app').style;
  root.setProperty('--t', -(now / 1000).toFixed(2) + 's');
  root.setProperty('--since', ((now - state._entered) / 1000).toFixed(2) + 's');
  const ti = TABS.findIndex(t => t.id === state.tab); state._dx = (ti >= 0 && state._ti >= 0 && ti < state._ti) ? -18 : 18; state._ti = ti;
  document.documentElement.dataset.city = state.sel ? citySlug(state.sel.cityName) : '';
  document.getElementById('app').innerHTML = (!state.sel || state.onboard) ? onboardView() : shell();
  icons(); countUp();
  if (!state.keep) window.scrollTo(0, 0);
  reveal();
  watchHero();
  state._popped = null;
  state.keep = false;
}

// ---------- İçerik değişince kısa geçiş ----------
// Filtre, kategori, arama, ay ya da ayar değişince yeni içerik "tak diye" gelmesin. Sekme değişimi zaten canlanıyor.
const LISTS = '#mlist, #glist, #ulist';
const blocks = () => [...document.querySelectorAll('main > *:not(.hero):not(#mlist):not(#glist):not(#ulist)')];
let before = null;
function enter(el, i) {
  if (el.classList.contains('rv')) { el.classList.remove('rv', 'in'); el.style.transitionDelay = ''; }
  seen.add(el.dataset.rv);
  el.animate([{ opacity: 0, translate: '0 16px', scale: .97 }, { opacity: 1, translate: '0 0', scale: 1 }],
    { duration: 340, delay: Math.min(i, 6) * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
}
function snap(e) {
  const t = e.type === 'input' ? e.target : e.target.closest('[data-act], [data-bact]');
  before = !t || still() ? null : {
    view: state._vk, act: t.dataset.act || t.dataset.bact, id: t.dataset.id, bact: !!t.dataset.bact,
    list: document.querySelector(LISTS)?.textContent, blocks: new Set(blocks().map(b => b.textContent))
  };
}
function play() {
  const b = before; before = null;
  if (!b || b.view !== state._vk) return;
  if (b.act === 'theme' || b.act === 'theme-toggle') document.getElementById('app').animate([{ opacity: .3 }, { opacity: 1 }], { duration: 350 });
  const list = document.querySelector(LISTS);
  // Liste değiştiyse (ya da filtreye dokunulduysa) kartlar sırayla gelir
  if (list && (list.textContent !== b.list || b.act === 'mekf' || b.act === 'mekc')) [...list.children].slice(0, 12).forEach(enter);
  blocks().filter(x => !b.blocks.has(x.textContent)).forEach(enter);
  // Dokunulan düğme (kategori, ayar, işaret kutusu, ay oku) küçük bir zıplama yapar
  if (b.act && b.id !== undefined) document.querySelector(`main [data-${b.bact ? 'bact' : 'act'}="${b.act}"][data-id="${CSS.escape(b.id)}"]`)
    ?.animate([{ scale: .85 }, { scale: 1.08 }, { scale: 1 }], { duration: 300, easing: 'ease-out' });
}
// Önce (capture) eski hali not edilir; window dinleyicisi, ekran yeniden çizildikten sonra çalışır
['click', 'input'].forEach(t => { document.addEventListener(t, snap, true); window.addEventListener(t, play); });

// ---------- Olaylar ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.dataset.id;
  switch (b.dataset.act) {
    case 'city': state.pickCity = state.cities.find(c => c.id === id); state.uq = ''; break;
    case 'back': state.pickCity = null; break;
    case 'uni': {
      const u = state.unis.find(x => x.id === id);
      state.sel = { cityId: state.pickCity.id, cityName: state.pickCity.name, uniId: u.id, uniShort: u.short_name, uniName: u.name };
      store.set(state.sel); state.onboard = false; state.pickCity = null; state.tab = 'home';
      state.mq = ''; state.mekCat = ''; state.mekFilter = 'all'; break;
    }
    case 'change': state.onboard = true; state.pickCity = null; state.openGuide = null; break;
    case 'tab': state.tab = id; state.openGuide = null; if (id === 'butce') { state.bMonth = null; state.bForm = null; state.bMsg = ''; state.bDel = null; state.bEdit = false; state.bBudgetDraft = null; } if (id === 'about') { state.fbPrefill = null; state.fbMsg = ''; state.fbDraft = null; } break;
    case 'theme': themeStore.set(id); applyTheme(); state.keep = true; break;
    case 'theme-toggle': themeStore.set(isDark() ? 'light' : 'dark'); applyTheme(); state.keep = true; break;
    case 'motion': motionStore.set(id); applyTheme(); state.keep = true; break;
    case 'refresh': ver.set(null); (async () => { try { const r = await navigator.serviceWorker.getRegistrations(); await Promise.all(r.map(x => x.unregister())); const k = await caches.keys(); await Promise.all(k.map(x => caches.delete(x))); } catch {} location.reload(); })(); return;
    case 'guide': state.openGuide = id; break;
    case 'gback': state.openGuide = null; break;
    case 'report': state.fbPrefill = { kind: 'hata', ref: b.dataset.ref }; state.fbDraft = null; state.fbMsg = ''; state.tab = 'about'; break;
    case 'fb-send': sendFeedback(); return;
    case 'suggest': state.fbPrefill = { kind: 'oneri', ref: 'Şehir içeriği: ' + state.sel.cityName }; state.fbDraft = null; state.fbMsg = ''; state.tab = 'about'; break;
    case 'bizapply': state.fbPrefill = { kind: 'oneri', ref: BIZ_REF }; state.fbDraft = null; state.fbMsg = ''; state.tab = 'about'; break;
    case 'dealapply': state.fbPrefill = { kind: 'oneri', ref: DEAL_REF }; state.fbDraft = null; state.fbMsg = ''; state.tab = 'about'; break;
    case 'evapply': state.fbPrefill = { kind: 'oneri', ref: EV_REF }; state.fbDraft = null; state.fbMsg = ''; state.tab = 'about';
      render(); document.getElementById('fb_kind').scrollIntoView({ block: 'center' }); return;
    case 'mekf': state.mekFilter = id; state.mekCat = ''; state.keep = true; break;
    case 'mekc': state.mekCat = state.mekCat === id ? '' : id; state.keep = true; break;
    case 'install': if (installEvt) { installEvt.prompt(); installEvt = null; } state.keep = true; break;
    case 'hideinstall': try { localStorage.setItem('kk_inst', '1'); } catch {} state.keep = true; break;
    case 'chk': {
      const k = String(b.dataset.item), cur = chk.get(id);
      chk.set(id, cur.includes(k) ? cur.filter(x => x !== k) : [...cur, k]); state._popped = cur.includes(k) ? null : k; state.keep = true; break;
    }
  }
  render();
});

// ---------- Tıklama sayacı (kişisel veri tutmaz) ----------
document.addEventListener('click', e => {
  const a = e.target.closest('[data-track]'); if (!a || !LIVE) return;
  const [t, id, k] = a.dataset.track.split(':'), key = C.SUPABASE_ANON_KEY.trim();
  fetch(`${C.SUPABASE_URL.trim().replace(/\/+$/, '')}/rest/v1/click_events`, { method: 'POST', keepalive: true,
    headers: Object.assign({ apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, key.startsWith('eyJ') ? { Authorization: 'Bearer ' + key } : {}),
    body: JSON.stringify({ ref_type: t, ref_id: id, kind: k, city_id: state.sel ? state.sel.cityId : null }) }).catch(() => {});
});

// ---------- Başlat ----------
const QUERIES = () => [
  ['cities', 'select=*&order=display_order'],
  ['universities', 'select=*&order=short_name'],
  ['emergency_and_pharmacies', 'select=*&type=eq.emergency'],
  ['guides', 'select=*&order=display_order'],
  ['sponsors_and_deals', 'select=*&order=is_featured.desc,created_at.desc'],
  ['places', 'select=*&order=brand,name'],
  ['pharmacy_duty', `select=duty_date,pharmacy:pharmacy_directory(id,city_id,name,phone,address,map_url)&duty_date=eq.${today()}`],
  ['events', `select=*&starts_at=gte.${today()}&order=starts_at`]
];
const ranks = new Map();  // öne çıkanlar arasında adil sıralama; açılış boyunca sabit kalır
function useData([cities, unis, emergency, guides, deals, places, duty, events]) {
  // Kayıtlı veri eski olabilir: başka güne ait nöbetçiyi ve süresi dolan fırsatı gösterme
  duty = duty.filter(x => x.duty_date === today());
  deals = deals.filter(d => !d.expires_at || d.expires_at >= today());
  places.forEach(p => { if (!ranks.has(p.id)) ranks.set(p.id, Math.random()); p._r = ranks.get(p.id); });
  Object.assign(state, { cities, unis, emergency, guides, deals, events, places, duty, ready: true });
}
// Yazı yazılırken ekranı yeniden çizme: odak ve yazılanlar kaybolmasın
function refreshView() {
  if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
  state.keep = true; render();
}
const savedData = () => QUERIES().map(([t]) => { const c = cache.get(t); return c && Array.isArray(c.d) ? c.d : null; });
// Açılış verisi tek istekle gelir (sql/35). Cihazdaki sürüm güncelse sunucu listeyi hiç göndermez.
// Fonksiyon yanıt vermezse tablolar eskisi gibi tek tek okunur.
async function fetchAll() {
  net.failed = []; net.cachedAt = 0;
  const saved = LIVE ? savedData() : [], v = saved.length && saved.every(Boolean) ? ver.get().v : '';
  if (LIVE) try {
    const key = C.SUPABASE_ANON_KEY.trim();
    const r = await fetch(`${C.SUPABASE_URL.trim().replace(/\/+$/, '')}/rest/v1/rpc/app_data?p_day=${today()}${v ? '&p_v=' + v : ''}`, { signal: limit(12000),
      headers: Object.assign({ apikey: key }, key.startsWith('eyJ') ? { Authorization: 'Bearer ' + key } : {}) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    if (!j.data) { ver.set(j.v); return { rows: saved, same: true }; }
    const rows = QUERIES().map(([t]) => j.data[t]);
    if (!rows.every(Array.isArray)) throw new Error('Eksik yanıt');
    const stored = QUERIES().map(([t], i) => cache.set(t, rows[i])).every(Boolean);
    ver.set(stored ? j.v : null);
    return { rows, reviews: j.data.review_summary };
  } catch (e) { console.warn('Toplu veri alınamadı, tablolar tek tek okunuyor:', e); }
  return { rows: await Promise.all(QUERIES().map(([t, q]) => api(t, q))), single: true };
}
const hasYorum = typeof Yorum !== 'undefined';
let syncing = false, syncedAt = 0, syncedDay = '';
async function sync() {
  if (syncing) return; syncing = true;
  try {
    const wasReady = state.ready, wasFailed = net.failed.length > 0, newDay = syncedDay !== today();
    const r = await fetchAll();
    useData(r.rows);
    if (hasYorum && r.reviews) Yorum.use(r.reviews);
    if (!net.failed.length) { syncedAt = Date.now(); syncedDay = today(); }
    if (!wasReady) render(); else if (!r.same || wasFailed || newDay) refreshView();
    if (hasYorum && r.single) Yorum.load().then(refreshView);
  } finally { syncing = false; }
}
(async function init() {
  // Cihazda son veriler varsa hemen onlarla açılır, güncelleri arkadan gelir
  const saved = LIVE ? savedData() : [];
  if (saved.length && saved.slice(0, 4).every(Boolean)) { useData(saved.map(d => d || [])); syncedDay = today(); }
  if (hasYorum) Yorum.use();
  render();
  loadFx().then(refreshView);
  if (hasYorum) Yorum.mine().then(ok => ok && refreshView());
  await sync();
})();
// Uygulama arkada açık kaldıysa dönünce tazele: dünün nöbetçi eczanesi "Bugün" diye görünmesin
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !state.ready) return;
  if (syncedDay !== today() || Date.now() - syncedAt > 30 * 6e4) { sync(); loadFx().then(refreshView); }
});
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

document.addEventListener('input', e => {
  if (e.target.id === 'uq') { state.uq = e.target.value; const l = document.getElementById('ulist'); if (l) { l.innerHTML = uniItems(); icons(); } return; }
  if (e.target.id === 'mq') { state.mq = e.target.value; const l = document.getElementById('mlist'); if (l) { l.innerHTML = mekanItems(); icons(); } return; }
  if (e.target.id !== 'gq') return;
  state.gq = e.target.value; const el = document.getElementById('glist'); if (el) el.innerHTML = guideItems();
});
