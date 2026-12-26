// ---------- Bütçem: kayıtlar yalnızca bu cihazda (localStorage) durur, sunucuya gitmez ----------
const B_KEY = 'kk_budget';
const B_CATS = { kira: ['🏠', 'Kira / yurt'], yemek: ['🍽️', 'Yemek'], market: ['🛒', 'Market'], ulasim: ['🚌', 'Ulaşım'],
  fatura: ['📱', 'Fatura / hat'], okul: ['📚', 'Okul'], eglence: ['🎉', 'Eğlence'], diger: ['📦', 'Diğer'] };
const B_CUR = { TRY: '₺', GBP: '£', USD: '$', EUR: '€' };

const bEmpty = () => ({ v: 1, budgets: {}, items: [], fixed: [] });
const bMonthOk = m => typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);
const bNum = n => typeof n === 'number' && isFinite(n) && n > 0 && n < 1e10;
const bEntryOk = x => !!x && typeof x.id === 'string' && bNum(x.amount) && Object.hasOwn(B_CUR, x.cur) && Object.hasOwn(B_CATS, x.cat) && typeof x.note === 'string';
// Depodan ya da yedek dosyasından gelen veriyi süzer; biçim tanınmıyorsa null
function bClean(d) {
  if (!d || d.v !== 1 || !Array.isArray(d.items) || !Array.isArray(d.fixed) || !d.budgets) return null;
  return { v: 1,
    budgets: Object.fromEntries(Object.entries(d.budgets).filter(([m, v]) => bMonthOk(m) && bNum(v))),
    items: d.items.filter(x => bEntryOk(x) && bNum(x.tl) && /^\d{4}-\d{2}-\d{2}$/.test(x.date)),
    fixed: d.fixed.filter(x => bEntryOk(x) && bMonthOk(x.last)) };
}
function bLoad() { try { return bClean(JSON.parse(localStorage.getItem(B_KEY))) || bEmpty(); } catch { return bEmpty(); } }
function bSave(d) { try { localStorage.setItem(B_KEY, JSON.stringify(d)); return true; } catch { state.bMsg = 'Kaydedilemedi. Tarayıcı depolaması dolu ya da kapalı olabilir.'; return false; } }

// “1.250,50”, “1,250.50”, “1250.5” ve “1.250” yazımlarını kabul eder
function bParse(s) {
  let t = String(s || '').replace(/\s/g, '');
  if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(t)) t = t.replace(/,/g, '');
  else if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = /^\d+(\.\d+)?$/.test(t) ? Math.round(parseFloat(t) * 100) / 100 : 0;
  return bNum(n) ? n : 0;
}
// 1 birim = kaç ₺. Güncel kur yoksa cihazda kalan son kur kullanılır.
function bRate(cur) {
  if (cur === 'TRY') return 1;
  if (state.fx && state.fx[cur]) return state.fx[cur];
  try { return JSON.parse(localStorage.getItem('kk_fx'))[cur] || 0; } catch { return 0; }
}
const bMoney = (n, cur = 'TRY') => n.toLocaleString('tr-TR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }) + ' ' + B_CUR[cur];
const bId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const bNow = () => today().slice(0, 7);
const bShift = (m, k) => { const [y, mo] = m.split('-').map(Number), t = y * 12 + mo - 1 + k; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`; };
const bMonthName = m => new Date(m + '-01T12:00').toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });

// Sabit giderleri, henüz işlenmemiş aylara ayın 1'inde harcama olarak ekler (o anki kurla)
function bApplyFixed(d) {
  const now = bNow(); let changed = false;
  d.fixed.forEach(f => {
    // Dövizde eski önbellek kuru kullanılmaz; güncel kur gelince eklenir
    const rate = f.cur === 'TRY' ? 1 : state.fx && state.fx[f.cur];
    if (!rate) return;
    while (f.last < now) {
      f.last = bShift(f.last, 1); changed = true;
      d.items.push({ id: bId(), date: f.last + '-01', amount: f.amount, cur: f.cur, tl: Math.round(f.amount * rate * 100) / 100, cat: f.cat, note: f.note, fixed: true });
    }
  });
  if (changed) bSave(d);
  return d;
}
const bData = () => bApplyFixed(bLoad());
// O ay için bütçe girilmediyse önceki son bütçe geçerlidir
const bBudget = (d, m) => { const k = Object.keys(d.budgets).filter(x => x <= m).sort().pop(); return k ? d.budgets[k] : 0; };
function bSummary(d, m) {
  const items = d.items.filter(x => x.date.startsWith(m)).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const spent = items.reduce((s, x) => s + x.tl, 0), budget = bBudget(d, m), left = Math.round((budget - spent) * 100) / 100;
  const t = today(), days = new Date(+t.slice(0, 4), +t.slice(5, 7), 0).getDate() - +t.slice(8) + 1;
  return { items, spent, budget, left, days, daily: m === bNow() && left > 0 ? Math.floor(left / days) : 0 };
}

function budgetCard() {
  const s = bSummary(bData(), bNow());
  const sub = s.budget
    ? (s.left >= 0 ? `Bu ay <b data-money="${s.left}">${bMoney(s.left)}</b> kaldı · günde ${bMoney(s.daily)}` : `Bu ay bütçeni <b>${bMoney(-s.left)}</b> aştın`)
    : s.items.length ? `Bu ay ${bMoney(s.spent)} harcadın` : 'Paranı takip et: bu ay ne kaldı, günde ne harcayabilirsin?';
  // Bütçe girildiyse kalan oranı halka olarak göster
  const part = s.budget ? Math.max(0, Math.min(1, s.left / s.budget)) : 0;
  const mark = s.budget
    ? `<svg class="b-ring" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="42"/>${part ? `<circle class="fg" cx="48" cy="48" r="42" style="stroke-dashoffset:${(264 * (1 - part)).toFixed(1)}"/>` : ''}</svg>`
    : '<span class="text-2xl" aria-hidden="true">👛</span>';
  return `<button data-act="tab" data-id="butce" class="w-full card p-4 text-left flex items-center justify-between gap-3">
    <span class="flex items-center gap-3">${mark}<span><b class="font-display text-lg">Bütçem</b><br><span class="text-sm text-ink/70">${sub}</span></span></span><i data-lucide="chevron-right"></i></button>`;
}

const bInput = 'w-full border border-ink/20 rounded-xl p-2.5 bg-white';
const bBtn = 'bg-ink text-white rounded-xl px-5 py-2 font-semibold';
function budgetView() {
  const d = bData(), m = state.bMonth && state.bMonth < bNow() ? state.bMonth : bNow(), s = bSummary(d, m), cur = m === bNow();
  const f = state.bForm || (state.bForm = { amount: '', cur: 'TRY', cat: 'yemek', date: today(), note: '', fixed: false });
  const nav = (k, icon, label, off) => `<button data-bact="month" data-id="${k}" ${off ? 'disabled' : ''} class="${off ? 'opacity-30' : 'text-sea'} flex items-center justify-center" aria-label="${label}"><i data-lucide="${icon}"></i></button>`;
  const editing = state.bEdit || !s.budget;
  const budgetForm = `<div class="mt-3"><label class="block text-sm font-semibold mb-1" for="b_budget">${esc(bMonthName(m))} için eline geçecek para (₺)</label>
    <div class="flex gap-2"><input id="b_budget" inputmode="decimal" autocomplete="off" value="${esc(state.bBudgetDraft ?? (s.budget ? String(s.budget).replace('.', ',') : ''))}" placeholder="Tutar" class="${bInput} min-w-0">
    <button data-bact="budget" class="${bBtn}">Kaydet</button></div></div>`;
  const summary = `<section class="card p-4 mb-3">
    ${s.budget ? `<p class="text-sm text-ink/60">${s.left >= 0 ? 'Kalan' : 'Bütçeyi aştın'}</p>
      <p class="font-display font-extrabold text-3xl">${bMoney(Math.abs(s.left))}</p>
      ${cur && s.left > 0 ? `<p class="text-sea font-semibold">Günde ${bMoney(s.daily)} harcayabilirsin <span class="text-ink/50 font-normal">(${s.days} gün kaldı)</span></p>` : ''}
      <div class="h-2 rounded-full bg-foam overflow-hidden mt-3"><div class="h-full bg-sea" style="width:${Math.min(100, s.spent / s.budget * 100)}%"></div></div>
      <div class="flex items-center justify-between text-sm text-ink/60"><span>${bMoney(s.spent)} / ${bMoney(s.budget)}</span><button data-bact="edit" class="text-sea font-semibold">Bütçeyi değiştir</button></div>`
    : `<p class="text-sm text-ink/60">Harcanan</p><p class="font-display font-extrabold text-3xl">${bMoney(s.spent)}</p>`}
    ${editing ? budgetForm : ''}</section>`;

  const opt = (v, l, sel) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${l}</option>`;
  const form = `<section class="card p-4 mb-3"><b class="font-display text-lg">Harcama ekle</b>
    <div class="flex gap-2 mt-2 mb-2"><input id="b_amount" data-b="amount" inputmode="decimal" autocomplete="off" placeholder="Tutar" aria-label="Tutar" enterkeyhint="done" value="${esc(f.amount)}" class="${bInput} min-w-0">
      <select data-b="cur" aria-label="Para birimi" class="border border-ink/20 rounded-xl p-2.5 bg-white">${Object.entries(B_CUR).map(([k, v]) => opt(k, v + (k === 'TRY' ? ' TL' : ' ' + k), f.cur)).join('')}</select></div>
    <div class="flex gap-2 mb-2"><select data-b="cat" aria-label="Kategori" class="${bInput} min-w-0">${Object.entries(B_CATS).map(([k, [ic, l]]) => opt(k, ic + ' ' + l, f.cat)).join('')}</select>
      <input type="date" data-b="date" aria-label="Tarih" max="${today()}" value="${esc(f.date)}" class="${bInput} min-w-0"></div>
    <input id="b_note" data-b="note" enterkeyhint="done" maxlength="60" autocomplete="off" placeholder="Not (isteğe bağlı)" aria-label="Not" value="${esc(f.note)}" class="${bInput} mb-2">
    <label class="flex items-center gap-2 text-sm mb-2"><input type="checkbox" data-b="fixed" ${f.fixed ? 'checked' : ''} class="w-5 h-5" style="min-height:0"> Her ay tekrarlansın (kira, telefon gibi)</label>
    <button data-bact="add" class="${bBtn}">Ekle</button></section>`;

  const byCat = Object.entries(s.items.reduce((a, x) => (a[x.cat] = (a[x.cat] || 0) + x.tl, a), {})).sort((a, b) => b[1] - a[1]);
  const cats = byCat.length ? `<section class="card p-4 mb-3"><b class="font-display text-lg">Nereye gitti?</b>${byCat.map(([k, v]) => `<div class="mt-2">
    <div class="flex justify-between text-sm"><span>${B_CATS[k][0]} ${B_CATS[k][1]}</span><span class="font-semibold">${bMoney(Math.round(v * 100) / 100)}</span></div>
    <div class="h-2 rounded-full bg-foam overflow-hidden"><div class="h-full bg-sea" style="width:${v / byCat[0][1] * 100}%"></div></div></div>`).join('')}</section>` : '';

  // Silme iki dokunuşla: yanlışlıkla silinmesin
  const del = (act, id) => `<button data-bact="${act}" data-id="${esc(id)}" class="shrink-0 text-sm font-semibold ${state.bDel === id ? 'bg-lemon rounded-lg px-2' : 'text-sea'}">${state.bDel === id ? 'Emin misin?' : 'Sil'}</button>`;
  const line = (x, sub, act) => `<div class="flex items-center gap-3 py-2 border-t border-ink/10 first:border-0"><span class="text-xl" aria-hidden="true">${B_CATS[x.cat][0]}</span>
    <span class="flex-1 min-w-0"><b class="block truncate">${esc(x.note || B_CATS[x.cat][1])}</b><span class="text-xs text-ink/50">${sub}</span></span>
    <span class="text-right font-semibold">${bMoney(x.amount, x.cur)}${x.cur !== 'TRY' && x.tl ? `<span class="block text-xs font-normal text-ink/50">${bMoney(x.tl)}</span>` : ''}</span>${del(act, x.id)}</div>`;
  const list = `<h2 class="font-display font-extrabold text-xl mb-2 mt-4">Harcamalar</h2>` + (s.items.length
    ? `<div class="card px-4 py-1">${s.items.map(x => line(x, trDate(x.date) + (x.fixed ? ' · her ay' : ''), 'del')).join('')}</div>`
    : `<p class="text-sm text-ink/50">${cur ? 'Bu ay henüz harcama eklemedin.' : 'Bu ayda kayıt yok.'}</p>`);
  const fixed = d.fixed.length ? `<h2 class="font-display font-extrabold text-xl mb-1 mt-4">Sabit giderler</h2>
    <p class="text-sm text-ink/60 mb-2">Her ayın 1’inde kendiliğinden eklenir. Silersen geçmiş kayıtlar durur.</p>
    <div class="card px-4 py-1">${d.fixed.map(x => line(x, 'her ay', 'delfixed')).join('')}</div>` : '';

  return `<button data-act="tab" data-id="home" class="flex items-center gap-1 text-sea font-semibold mt-2 mb-3"><i data-lucide="chevron-left"></i>Ana sayfa</button>
    <h1 class="font-display font-extrabold text-3xl mb-1">Bütçem</h1><p class="text-ink/60 mb-3">Kayıtların yalnızca bu telefonda durur.</p>
    ${state.bMsg ? `<p role="status" class="bg-lemon/60 rounded-lg p-2 text-sm mb-3">${esc(state.bMsg)}</p>` : ''}
    <div class="flex items-center justify-between mb-2">${nav(-1, 'chevron-left', 'Önceki ay')}<b class="font-display text-lg">${esc(bMonthName(m))}</b>${nav(1, 'chevron-right', 'Sonraki ay', cur)}</div>
    ${summary}${cur ? form : ''}${cats}${list}${fixed}
    <h2 class="font-display font-extrabold text-xl mb-1 mt-5">Yedek</h2>
    <p class="text-sm text-ink/60 mb-2">Telefon değişirse ya da tarayıcı verisi silinirse kayıtlar gider. Ara sıra yedek al.</p>
    <div class="flex gap-2"><button data-bact="export" class="${bBtn}">Yedek al</button>
      <label class="${bBtn} cursor-pointer inline-flex items-center">Geri yükle<input id="b_file" type="file" accept=".json,application/json" class="sr-only"></label></div>`;
}

function bAdd() {
  const f = state.bForm, amount = bParse(f.amount), rate = bRate(f.cur), t = today();
  if (!amount) return 'Geçerli bir tutar yaz.';
  if (!rate) return 'Döviz kuru şu an alınamadı. İnternete bağlanıp tekrar dene ya da TL olarak gir.';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(f.date) && f.date <= t ? f.date : t;
  const d = bData(), x = { id: bId(), amount, cur: f.cur, cat: f.cat, note: f.note.trim() };
  d.items.push({ ...x, date, tl: Math.round(amount * rate * 100) / 100, fixed: f.fixed });
  if (f.fixed) { d.fixed.push({ ...x, id: bId(), last: date.slice(0, 7) }); bApplyFixed(d); }
  if (!bSave(d)) return state.bMsg;
  state.bForm = { ...f, amount: '', note: '', fixed: false };
  return date.slice(0, 7) === bNow() ? 'Eklendi.' : `Eklendi: ${bMonthName(date.slice(0, 7))} ayına yazıldı. Ay oklarıyla bakabilirsin.`;
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-bact]'); if (!b) return;
  const id = b.dataset.id, act = b.dataset.bact, month = state.bMonth && state.bMonth < bNow() ? state.bMonth : bNow();
  const wasDel = state.bDel;
  state.bDel = null; state.bMsg = '';
  if (act === 'month') { state.bMonth = bShift(month, +id); state.bEdit = false; state.bBudgetDraft = null; }
  if (act === 'edit') state.bEdit = !state.bEdit;
  if (act === 'budget') {
    const v = bParse(document.getElementById('b_budget').value), d = bData();
    if (!v) state.bMsg = 'Geçerli bir tutar yaz.';
    else { d.budgets[month] = v; if (bSave(d)) { state.bEdit = false; state.bBudgetDraft = null; } }
  }
  if (act === 'add') state.bMsg = bAdd();
  if (act === 'del' || act === 'delfixed') {
    if (wasDel !== id) state.bDel = id;
    else { const d = bData(), k = act === 'del' ? 'items' : 'fixed'; d[k] = d[k].filter(x => x.id !== id); bSave(d); }
  }
  if (act === 'export') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(bData())], { type: 'application/json' }));
    a.download = `kampus-butce-${today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    state.bMsg = 'Yedek dosyası indirildi.';
  }
  state.keep = true; render();
  if (act === 'add' || act === 'budget') window.scrollTo({ top: 0 });   // sonuç ve kalan para görünsün
});

// Klavyedeki Enter / Bitti tuşu da kaydeder
document.addEventListener('keydown', e => {
  const act = e.key !== 'Enter' ? '' : e.target.id === 'b_budget' ? 'budget' : ['b_amount', 'b_note'].includes(e.target.id) ? 'add' : '';
  if (act) { e.preventDefault(); document.querySelector(`[data-bact="${act}"]`).click(); }
});

// Yazılanlar state'te tutulur; ekran yeniden çizilince kaybolmaz
document.addEventListener('input', e => {
  if (e.target.id === 'b_budget') state.bBudgetDraft = e.target.value;
  const k = e.target.dataset && e.target.dataset.b;
  if (k && state.bForm) state.bForm[k] = k === 'fixed' ? e.target.checked : e.target.value;
});

document.addEventListener('change', async e => {
  if (e.target.id !== 'b_file' || !e.target.files[0]) return;
  let d = null;
  try { const f = e.target.files[0]; if (f.size < 2e6) d = bClean(JSON.parse(await f.text())); } catch {}
  if (!d) state.bMsg = 'Bu dosya bir bütçe yedeği değil.';
  else if (confirm(`Yedekte ${d.items.length} harcama var. Bu telefondaki bütçe kayıtlarının yerine geçsin mi?`)) state.bMsg = bSave(d) ? 'Yedek geri yüklendi.' : state.bMsg;
  state.keep = true; render();
});
