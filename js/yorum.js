// ---------- Mekân puan ve yorumları ----------
// app.js'teki C, LIVE, state, esc, render değişkenlerini kullanır. Tablolar yoksa özellik hiç görünmez.
const Yorum = (() => {
  const TYPES = ['food', 'shopping'];
  const REASONS = [['yorum', 'hakaret', 'Hakaret / küfür'], ['yorum', 'sahte', 'Sahte ya da reklam'], ['yorum', 'kisisel', 'Kişisel bilgi içeriyor'], ['yazar', 'diger', 'Yazarı şikâyet et']];
  const ls = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  let summary = null, S = null;   // S: açık penceredeki durum
  let waiting = new Set();         // bu cihazın onay bekleyen yorumları (mekân id)
  const setWaiting = rows => { waiting = new Set(rows.filter(r => r.status === 'bekliyor').map(r => r.place_id)); };

  function device() {
    let d = ls.get('kk_dev');
    if (!d) {
      d = crypto.randomUUID ? crypto.randomUUID()
        : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
      ls.set('kk_dev', d);
    }
    return d;
  }
  async function call(path, body) {
    const key = C.SUPABASE_ANON_KEY.trim();
    const headers = { apikey: key, 'Content-Type': 'application/json' };
    if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key;
    const r = await fetch(`${C.SUPABASE_URL.trim().replace(/\/+$/, '')}/rest/v1/${path}`, body ? { method: 'POST', headers, body: JSON.stringify(body) } : { headers });
    const data = await r.json().catch(() => null);
    if (!r.ok) throw new Error((data && data.message) || 'HTTP ' + r.status);
    return data;
  }
  const toMap = rows => new Map(rows.map(r => [r.place_id, r]));
  async function load() {
    if (!LIVE) return;
    try { const rows = await call('review_summary?select=place_id,n,avg'); ls.set('kk_c:review_summary', rows); summary = toMap(rows); }
    catch { const c = ls.get('kk_c:review_summary'); if (c) summary = toMap(c); }
    await mine();
  }
  // Özet, açılış verisiyle birlikte gelir (app.js); verilmezse cihazdaki son özet kullanılır
  function use(rows) {
    if (rows) ls.set('kk_c:review_summary', rows); else rows = ls.get('kk_c:review_summary');
    if (rows) summary = toMap(rows);
  }
  // Hiç yorum yazmamış cihaz için numara üretme, sorgu da atma
  async function mine() {
    if (!LIVE || !ls.get('kk_dev')) return false;
    try { setWaiting(await call('rpc/my_reviews', { p_device: device() })); return true; } catch { return false; }
  }

  const num = v => Number(v).toFixed(1).replace('.', ',');
  const stars = n => `<span aria-label="${n} yıldız" style="color:#d99a00">${'★'.repeat(n)}<span style="opacity:.3">${'★'.repeat(5 - n)}</span></span>`;
  function badge(p) {
    if (!summary || !TYPES.includes(p.type)) return '';
    const s = summary.get(p.id);
    const t = waiting.has(p.id) ? '⏳ Yorumun onay bekliyor' : !s ? '☆ İlk yorumu sen yaz' : s.avg != null ? `★ ${num(s.avg)} · ${s.n} yorum` : `Yorumlar (${s.n})`;
    return `<button data-y="open" data-id="${esc(p.id)}" class="text-sm font-semibold text-sea mt-1 block text-left" style="min-height:44px">${t}</button>`;
  }

  // ----- Pencere -----
  const btn = 'rounded-full px-4 font-semibold text-sm';
  function view() {
    const s = summary && summary.get(S.place.id), hidden = ls.get('kk_hidden', []);
    const mine = S.mine, list = (S.list || []).filter(r => !hidden.includes(r.author_key) && !(mine && r.id === mine.id));
    const nHidden = (S.list || []).filter(r => hidden.includes(r.author_key)).length;
    const ST = { bekliyor: 'Onay bekliyor', onayli: 'Yayında', red: 'Yayınlanmadı' };
    const item = r => `<div class="card p-3 mb-2"><div class="flex justify-between text-sm">${stars(r.rating)}<span class="text-ink/50">Öğrenci · ${new Date(r.created_at).toLocaleDateString('tr-TR')}</span></div>
      <p class="mt-1 text-sm whitespace-pre-wrap break-words">${esc(r.comment)}</p>
      ${S.reported.includes(r.id) ? '<p class="text-xs text-ink/50 mt-2">Şikâyetin alındı.</p>'
        : S.reporting === r.id ? `<div class="flex flex-wrap gap-2 mt-2">${REASONS.map(([t, k, l]) => `<button data-y="send-report" data-id="${esc(r.id)}" data-t="${t}" data-k="${k}" class="${btn} bg-foam" style="min-height:44px">${l}</button>`).join('')}<button data-y="report" data-id="" class="${btn}" style="min-height:44px">Vazgeç</button></div>`
        : `<div class="flex justify-end gap-4 mt-1"><button data-y="report" data-id="${esc(r.id)}" class="text-xs text-sea underline" style="min-height:44px">Şikâyet et</button><button data-y="hide" data-id="${esc(r.author_key)}" class="text-xs text-sea underline" style="min-height:44px">Bu yazarı gizle</button></div>`}</div>`;
    const form = `<div class="card p-4 mb-3"><b class="block mb-1">${mine ? 'Yorumunu değiştir' : 'Yorum yaz'}</b>
      <div role="group" aria-label="Puan" class="flex mb-2">${[1, 2, 3, 4, 5].map(i => `<button data-y="star" data-id="${i}" aria-label="${i} yıldız" aria-pressed="${S.rating === i}" class="text-3xl" style="min-width:44px;min-height:44px;color:${i <= S.rating ? '#d99a00' : 'rgba(128,140,145,.6)'}">★</button>`).join('')}</div>
      <label class="block text-sm font-semibold mb-1" for="y_text">Neden bu puan?</label>
      <textarea id="y_text" rows="3" maxlength="300" placeholder="Örn. porsiyonlar doyurucu ama yoğun saatte servis yavaş" class="w-full border border-ink/20 rounded-xl p-2 mb-2">${esc(S.text)}</textarea>
      ${ls.get('kk_terms') ? '<p class="text-xs text-ink/50 mb-2"><a href="sartlar.html" target="_blank" rel="noopener" class="underline">Kullanım şartları</a> geçerlidir.</p>'
        : `<label class="flex items-center gap-2 text-sm mb-2" style="min-height:44px"><input type="checkbox" id="y_terms" ${S.terms ? 'checked' : ''}><span><a href="sartlar.html" target="_blank" rel="noopener" class="text-sea underline">Kullanım şartları</a>nı okudum, kabul ediyorum.</span></label>`}
      <button data-y="send" ${S.busy ? 'disabled' : ''} class="bg-ink text-white rounded-xl px-5 py-2 font-semibold" style="min-height:44px">${S.busy ? 'Gönderiliyor…' : 'Gönder'}</button></div>`;
    return `<div class="flex items-start justify-between gap-3 mb-3"><div><h2 class="font-display font-extrabold text-xl">${esc(S.place.name)}</h2>
        <p class="text-sm text-ink/60">${s && s.avg != null ? `★ ${num(s.avg)} · ${s.n} yorum` : 'Ortalama puan 3 onaylı yorumdan sonra görünür.'}</p></div>
        <button data-y="close" class="${btn} bg-white shadow-sm" style="min-height:44px">Kapat</button></div>
      ${S.msg ? `<p class="bg-lemon/60 rounded-lg p-2 text-sm mb-3" role="status">${esc(S.msg)}</p>` : ''}
      ${mine ? `<div class="card p-3 mb-3 ring-2 ring-lemon"><div class="flex justify-between text-sm">${stars(mine.rating)}<b>Senin yorumun · ${ST[mine.status] || ''}</b></div><p class="mt-1 text-sm whitespace-pre-wrap break-words">${esc(mine.comment)}</p><div class="text-right"><button data-y="delete" class="text-xs text-sea underline" style="min-height:44px">${S.confirmDel ? 'Emin misin? Tekrar bas' : 'Yorumumu sil'}</button></div></div>` : ''}
      ${form}
      ${S.list === null ? '<p class="text-sm text-ink/50">Yorumlar yükleniyor…</p>' : S.failed ? '<p class="text-sm text-ink/50">Yorumlar alınamadı. İnternet bağlantını kontrol et.</p>' : list.length ? list.map(item).join('') : '<p class="text-sm text-ink/50">Henüz yayında başka yorum yok.</p>'}
      ${nHidden ? `<button data-y="unhide" class="text-xs text-sea underline" style="min-height:44px">Gizlediğin ${nHidden} yorumu göster</button>` : ''}`;
  }
  function draw() {
    let el = document.getElementById('ysheet');
    if (!S) { if (el) el.remove(); document.body.style.overflow = ''; return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'ysheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
      el.className = 'bg-foam'; el.style.cssText = 'position:fixed;inset:0;z-index:50;overflow-y:auto';
      document.body.appendChild(el); document.body.style.overflow = 'hidden';
    }
    const top = el.scrollTop;
    el.innerHTML = `<div class="max-w-md mx-auto pad-x safe-top pb-10">${view()}</div>`;
    el.scrollTop = top;
  }
  async function refresh() {
    const me = S, id = me.place.id;
    try {
      const [list, mine] = await Promise.all([
        call(`place_reviews?select=id,rating,comment,author_key,created_at&place_id=eq.${encodeURIComponent(id)}&status=eq.onayli&order=created_at.desc&limit=100`),
        call('rpc/my_reviews', { p_device: device() })]);
      setWaiting(mine); me.list = list; me.mine = mine.find(r => r.place_id === id) || null; me.failed = false;
    } catch { me.list = me.list || []; me.failed = true; }
    if (S === me) draw();
  }
  function open(id) {
    const place = state.places.find(p => p.id === id); if (!place) return;
    S = { place, list: null, mine: null, rating: 0, text: '', terms: false, msg: '', reported: [], reporting: '' };
    history.pushState({ yorum: 1 }, '');  // telefonun geri tuşu pencereyi kapatsın
    draw(); refresh();
  }
  const shut = () => { if (!S) return; S = null; draw(); state.keep = true; render(); };
  async function send() {
    const me = S, text = me.text.trim();
    if (!me.rating) me.msg = 'Önce yıldız seç.';
    else if (text.length < 10) me.msg = 'Neden bu puanı verdiğini en az 10 karakterle yaz.';
    else if (!ls.get('kk_terms') && !me.terms) me.msg = 'Göndermek için kullanım şartlarını kabul et.';
    else {
      ls.set('kk_terms', 1); me.busy = true; me.msg = ''; draw();
      try {
        await call('rpc/submit_review', { p_place: me.place.id, p_rating: me.rating, p_comment: text, p_device: device() });
        me.rating = 0; me.text = ''; me.msg = 'Teşekkürler! Yorumun onaydan sonra yayınlanacak.';
        await Promise.all([refresh(), load()]);
      } catch (e) { me.msg = 'Gönderilemedi: ' + e.message; }
      me.busy = false;
    }
    if (S === me) draw();
  }

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-y]'); if (!b) return;
    const a = b.dataset.y, id = b.dataset.id;
    if (a === 'open') return open(id);
    if (!S) return;
    const me = S;
    if (a === 'close') return history.back();
    if (a === 'send') return send();
    if (a === 'star') me.rating = +id;
    if (a === 'report') me.reporting = id;
    if (a === 'hide') { ls.set('kk_hidden', [...ls.get('kk_hidden', []), id]); me.msg = 'Bu yazarın yorumları bu cihazda gizlendi.'; }
    if (a === 'unhide') { ls.set('kk_hidden', []); me.msg = ''; }
    if (a === 'send-report') {
      try { await call('rpc/report_review', { p_review: id, p_target: b.dataset.t, p_reason: b.dataset.k, p_device: device() }); me.reported.push(id); me.reporting = ''; me.msg = ''; }
      catch (err) { me.msg = 'Gönderilemedi: ' + err.message; }
    }
    if (a === 'delete') {
      if (!me.confirmDel) me.confirmDel = true;
      else try { await call('rpc/delete_review', { p_review: me.mine.id, p_device: device() }); me.confirmDel = false; me.msg = 'Yorumun silindi.'; await Promise.all([refresh(), load()]); }
      catch (err) { me.msg = 'Silinemedi: ' + err.message; }
    }
    if (S === me) draw();
  });
  document.addEventListener('input', e => {
    if (!S) return;
    if (e.target.id === 'y_text') S.text = e.target.value;
    if (e.target.id === 'y_terms') S.terms = e.target.checked;
  });
  window.addEventListener('popstate', shut);

  return { load, use, mine, badge };
})();
