'use strict';
const $ = s => document.querySelector(s);
const KEY = 'safak.v2', DAY = 864e5;
const AYLAR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const GUNLER = ['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'];

const T = (ad,bg,panel,field,ink,muted,line,track,accent,accent2,img=null,mod='cover',dim=.4,dimc='#000000',pa=110) =>
  ({ad,bg,panel,field,ink,muted,line,track,accent,accent2,img,mod,dim,dimc,pa});
const TEMALAR = {
  safak: T('Gün doğumu','#14172A','#1C2040','#171A33','#F1EEE9','#9A9DB8','#2D3358','#2F3560','#E8643C','#F4B13D'),
  acik: T('Açık','#F6F4F1','#FFFFFF','#FAF9F7','#1D2030','#6B6F85','#E4E1DC','#DCD8D2','#E8643C','#F4B13D'),
  kamuflaj: T('Asker - Kamuflaj','#161B10','#1F2716','#182011','#F2EFD8','#B7BC9A','#38452A','#3A4A2B','#A3BE4F','#E6D89B','temalar/kamuflaj.jpg','tile',.55,'#0B0F08',150),
  anime_kirmizi: T('Anime - Kırmızı düğün','#1A0508','#2A0A0F','#220810','#FBEFEA','#C79A9C','#4A1519','#4A1A1F','#E0485A','#F2B8A8','temalar/anime_kirmizi.jpg','cover',.30,'#000000',120),
  anime_anahtar: T('Anime - Anahtar kılıç','#0F1626','#18223A','#131B2E','#F2F6FF','#9FB0CC','#2B3A5C','#2C3A5A','#7FB2FF','#CFE2FF','temalar/anime_anahtar.jpg','cover',.62,'#0F1626',140),
  anime_itachi: T('Anime - Itachi','#0A0A0E','#14121C','#0F0E16','#F0EEF5','#9B97AE','#2A2738','#2B2838','#D7263D','#8E86C4','temalar/anime_itachi.jpg','cover',.15,'#000000',120),
  futbol_bjk: T('Futbol - Siyah beyaz','#0C0C0C','#161616','#101010','#FFFFFF','#A9A9A9','#2E2E2E','#333333','#F2F2F2','#9C9C9C','temalar/futbol_siyah_beyaz.jpg','cover',.42,'#000000',120),
  futbol_gs1: T('Futbol - Sarı kırmızı 1','#1A0A0C','#2A1013','#210C0F','#FFF6E8','#D2A98A','#4A2024','#4C2226','#D8232A','#FDB913','temalar/futbol_gs1.jpg','cover',.42,'#000000',120),
  futbol_gs2: T('Futbol - Sarı kırmızı 2','#1A0A0C','#2A1013','#210C0F','#FFF6E8','#D2A98A','#4A2024','#4C2226','#D8232A','#FDB913','temalar/futbol_gs2.jpg','cover',.50,'#000000',120),
};

/* ---------- renk yardımcıları ---------- */
const hexRgb = h => [1,3,5].map(i => parseInt(h.substr(i,2),16));
const toHex = (r,g,b) => '#' + [r,g,b].map(x => Math.round(Math.max(0,Math.min(255,x))).toString(16).padStart(2,'0')).join('');
const clamp01 = x => Math.max(0, Math.min(1, x));
function hsv2rgb(h,s,v){ const i=Math.floor(h*6), f=h*6-i, p=v*(1-s), q=v*(1-f*s), t=v*(1-(1-f)*s);
  return [[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][i%6].map(x=>x*255); }
function rgb2hsv(r,g,b){ r/=255;g/=255;b/=255; const mx=Math.max(r,g,b), d=mx-Math.min(r,g,b); let h=0;
  if(d){ h = mx===r ? ((g-b)/d)%6 : mx===g ? (b-r)/d+2 : (r-g)/d+4; h=((h/6)+1)%1; }
  return [h, mx?d/mx:0, mx]; }
const hsvHex = (h,s,v) => toHex(...hsv2rgb(h,clamp01(s),clamp01(v)));
const onColor = z => { const [r,g,b]=hexRgb(z); return (.299*r+.587*g+.114*b)/255 > .6 ? '#14172A' : '#FFFFFF'; };
const parlat = (c,min=.7) => { const [h,s,v]=rgb2hsv(...hexRgb(c)); return hsvHex(h,s,Math.max(v,min)); };

function temaOlustur(r){
  const acc=r.accent, h=rgb2hsv(...hexRgb(acc))[0], k=r.k ?? 1;
  const mix = toHex(...hexRgb(acc).map(a => a+(255-a)*.55));
  const L=r.l ?? .4, L90=r.l90 ?? .6, Ld=.05;
  let dim = Math.max((L-.28)/(L-Ld+1e-6), (L90-.55)/(L90-Ld+1e-6));
  dim = Math.max(.15, Math.min(.8, dim));
  return T(r.ad, hsvHex(h,.55*k,.08), hsvHex(h,.45*k,.13), hsvHex(h,.45*k,.10), '#F4F1EE',
    hsvHex(h,.12*k,.74), hsvHex(h,.35*k,.26), hsvHex(h,.35*k,.28), acc, mix, r.img, r.mod||'cover', dim, hsvHex(h,.5*k,.06), 130);
}
function analiz(im){
  const c=document.createElement('canvas'); c.width=c.height=96;
  const x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(im,0,0,96,96);
  const d=x.getImageData(0,0,96,96).data, gri=[], kova=Array.from({length:24},()=>[0,0,0]);
  for(let i=0;i<d.length;i+=4){
    const [h,s,v]=rgb2hsv(d[i],d[i+1],d[i+2]);
    gri.push(.299*d[i]+.587*d[i+1]+.114*d[i+2]);
    if(s>.176 && v>.275){ const w=s*v, b=kova[Math.min(23,Math.floor(h*24))]; b[0]+=w; b[1]+=h*w; b[2]+=s*w; }
  }
  gri.sort((a,b)=>a-b);
  const L=gri.reduce((a,b)=>a+b,0)/gri.length/255, L90=gri[Math.floor(gri.length*.9)]/255;
  const en=kova.reduce((a,b)=>b[0]>a[0]?b:a);
  if(en[0] < gri.length*.04) return ['#EDEDED',0,L,L90];
  return [hsvHex(en[1]/en[0], Math.max(.55,Math.min(.95,en[2]/en[0]*1.1)), .92), 1, L, L90];
}

/* ---------- veri ---------- */
const oto = p => p.sure==='6' ? 6 : p.sure==='12' ? 30 : p.sure==='21' ? 0 : Math.round((parseInt(p.ozel,10)||0)/30);
const NOT = {'6':'6 ay (er/erbaş): her ay için 1 gün.','12':'12 ay (yedek subay/astsubay): 30 gün. Belgende farklıysa (örn. 24) değiştir.','21':'Bedelli askerlikte izin yok.','ozel':'Özel süre: ayda 1 gün varsayıldı, değiştirebilirsin.'};
const norm = k => { const o = Object.assign({ad:'Ben',tema:'safak',start:null,sure:'6',ozel:180,yol:2,yolK:0,izin:[],ceza:[]}, k);
  if(!Number.isFinite(o.izinHak)) o.izinHak = oto(o); return o; };
function uyarla(v){   // masaüstü sürümünün veri.json biçimini çevirir
  if(v && v.kisiler){
    for(const k of Object.values(v.kisiler)) if('yol_kullanilan' in k || /ay|gün|Özel/.test(k.sure||'')){
      const t = k.sure||''; k.sure = t.startsWith('12')?'12':t.startsWith('21')?'21':t.startsWith('Özel')?'ozel':'6';
      k.yolK = k.yol_kullanilan||0; k.izinHak = 6; delete k.yol_kullanilan; }
    if(v.ozel_temalar && !v.ozel){ v.ozel = {}; for(const [i,r] of Object.entries(v.ozel_temalar)) if(r && /^data:/.test(r.img||'')) v.ozel[i]=r; delete v.ozel_temalar; }
  }
  return v;
}
function duzelt(v){
  if(!v || !v.kisiler) v = {kisiler:{}, aktif:null, ozel:{}};
  if(!Number.isFinite(v.gorunur)) v.gorunur = 65;
  v.ozel = v.ozel || {};
  for(const i in v.kisiler){ const k = v.kisiler[i] = norm(v.kisiler[i]); if(!(k.tema in TEMALAR) && !(k.tema in v.ozel)) k.tema = 'safak'; }
  if(!v.kisiler[v.aktif]) v.aktif = Object.keys(v.kisiler)[0] || null;
  return v;
}
let db; try { db = JSON.parse(localStorage.getItem(KEY)); } catch {}
db = duzelt(db);
let tt; function toast(m){ const t=$('#toast'); t.textContent=m; t.classList.add('on'); clearTimeout(tt); tt=setTimeout(()=>t.classList.remove('on'),3200); }
function kaydet(){ try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch { toast('Kaydedilemedi. Depolama dolu ya da özel gezinme açık olabilir.'); return false; } }
const P = () => db.kisiler[db.aktif], uid = () => Math.random().toString(36).slice(2,8);
function kisiEkle(ad){ const id='k'+uid(); db.kisiler[id] = norm({ad, tema: db.aktif ? P().tema : 'safak'}); db.aktif = id; kaydet(); }
function ask(o){ const d=$('#dlg'); return new Promise(res => {
  if(typeof d.showModal !== 'function'){
    if(o.input){ const v=prompt(o.title,o.value||''); res(v===null?null:{value:v.trim(),check:false}); }
    else res(confirm(o.title+(o.text?'\n'+o.text:''))?{value:'',check:false}:null); return; }
  $('#dT').textContent=o.title; $('#dP').textContent=o.text||''; $('#dP').hidden=!o.text;
  const i=$('#dI'); i.hidden=!o.input; i.value=o.value||''; $('#dCL').hidden=!o.check; $('#dC').checked=false; $('#dCS').textContent=o.check||''; $('#dOk').textContent=o.ok||'Tamam';
  d.returnValue=''; d.onclose=()=>res(d.returnValue==='ok'?{value:i.value.trim(),check:$('#dC').checked}:null);
  d.showModal(); if(o.input){ i.focus(); i.select(); } }); }

const topla = a => a.reduce((x,y)=>x+y,0);
/* ---------- hesap ---------- */
const U = (y,m,d) => Date.UTC(y,m,d);
const parse = s => { const [y,m,d]=s.split('-').map(Number); return U(y,m-1,d); };
function addMonths(ms,n){ const d=new Date(ms); let m=d.getUTCMonth()+n, y=d.getUTCFullYear()+Math.floor(m/12); m=((m%12)+12)%12;
  return U(y,m,Math.min(d.getUTCDate(), new Date(Date.UTC(y,m+1,0)).getUTCDate())); }
function todayU(){ const n=new Date(); return U(n.getFullYear(),n.getMonth(),n.getDate()); }
function calc(p,bugun){
  if(!p.start) return null; bugun = bugun===undefined ? todayU() : bugun;
  const s=parse(p.start); let temel;
  if(p.sure==='6') temel=addMonths(s,6); else if(p.sure==='12') temel=addMonths(s,12);
  else if(p.sure==='21') temel=s+21*DAY; else temel=s+Math.max(1,parseInt(p.ozel,10)||1)*DAY;
  const ceza=p.ceza.reduce((a,c)=>a+c.d,0), kIzin=Math.max(0,p.izinHak-p.izin.reduce((a,b)=>a+b,0)), kYol=Math.max(0,p.yol-p.yolK), dusen=kIzin+kYol;
  const bitis=temel+(ceza-dusen)*DAY, brut=(temel-s)/DAY, toplam=Math.max(1,(bitis-s)/DAY);
  const basladi=bugun>=s, bitti=bugun>bitis, gecen=basladi?Math.min(toplam,(bugun-s)/DAY+1):0;
  return {temel,brut,ceza,dusen,kIzin,kYol,bitis,toplam,gecen,basladi,bitti,
    yuzde:bitti?100:gecen/toplam*100, atarsa:bitti?0:toplam-gecen, safak:bitti?0:Math.max(0,(bitis-bugun)/DAY), baslamaya:(s-bugun)/DAY};
}
const fmt = ms => { const d=new Date(ms); return d.getUTCDate()+' '+AYLAR[d.getUTCMonth()]+' '+d.getUTCFullYear(); };
const wday = ms => GUNLER[(new Date(ms).getUTCDay()+6)%7];

/* ---------- tema ---------- */
const ODAK = {anime_kirmizi:'78% 40%', anime_anahtar:'58% 40%', anime_itachi:'40% 30%', futbol_bjk:'52% 30%', futbol_gs1:'50% 30%', futbol_gs2:'50% 30%'};
function temaAl(key){
  const oz = db.ozel[key];
  if(oz){ try { return temaOlustur(oz); } catch {} }
  return TEMALAR[key] || TEMALAR.safak;
}
function temaUygula(){
  const t = temaAl(P().tema), r = document.documentElement.style;
  const map = {bg:t.bg,panel:t.panel,field:t.field,ink:t.ink,muted:t.muted,line:t.line,track:t.track,accent:t.accent,accent2:t.accent2,onaccent:onColor(t.accent)};
  for(const k in map) r.setProperty('--'+k, map[k]);
  const gor = Number.isFinite(db.gorunur) ? db.gorunur : 65;   // 0 = koyu/okunaklı, 100 = görsel en net
  r.setProperty('--pa', t.img ? Math.round(60 - gor*0.5)+'%' : '100%');
  r.setProperty('--ts', t.img ? '0 1px 5px rgba(0,0,0,.8)' : 'none'); r.setProperty('--tk', t.img ? 'rgba(0,0,0,.5)' : 'none');
  const bg = $('#t-sayac');
  bg.style.backgroundImage = t.img ? `url("${t.img}")` : 'none';
  bg.style.backgroundSize = t.mod==='tile' ? '320px' : 'cover';
  bg.style.backgroundPosition = ODAK[P().tema] || 'center'; bg.style.backgroundColor = t.panel;
  bg.style.backgroundRepeat = t.mod==='tile' ? 'repeat' : 'no-repeat';
  $('#dim').style.background = t.img ? `color-mix(in srgb, ${t.dimc} ${Math.round(t.dim*(1-gor/100*0.65)*100)}%, transparent)` : 'transparent';
  document.querySelector('meta[name=theme-color]').content = t.bg;
  return t;
}

/* ---------- çizim ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function cizim(){
  const p = P(), h = calc(p), el = $('#sayac');
  const baslik = `<p class="text-center text-xl font-bold text-accent2">${esc(p.ad)}</p>`;
  if(!h){ el.innerHTML = baslik + `<p class="py-28 text-center text-lg">Başlamak için sevk başlangıç<br>tarihini seç.</p>`; return; }
  const pct = h.yuzde, a = Math.PI - Math.PI*pct/100, cx = 190, cy = 170, R = 140;
  const sx = cx + R*Math.cos(a), sy = cy - R*Math.sin(a);
  const yol = `M${cx-R} ${cy}A${R} ${R} 0 0 1 ${cx+R} ${cy}`;
  const yaz = pct.toFixed(1).replace('.', ',');
  const T = (y,size,cls,txt) => `<text x="${cx}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${size}" class="${cls}">${txt}</text>`;
  const alt = h.bitti ? T(cy+78,20,'fill-accent2 font-bold','Terhis oldun, hayırlı olsun!')
    : T(cy+70,54,'fill-ink font-bold',h.safak) +
      T(cy+122,12,'fill-muted', h.basladi ? `şafak  (atarsa ${h.atarsa})` : `şafak  (başlamaya ${h.baslamaya} gün var)`);
  const kutu = [['Biten gün',h.gecen],['Atarsa (kalan gün)',h.atarsa],['Kalan hafta',Math.floor(h.atarsa/7)]]
    .map(([ad,v]) => `<div class="card border border-line py-2 text-center"><div class="text-lg font-bold">${v}</div><div class="text-[11px] text-muted">${ad}</div></div>`).join('');
  const sat = [[`Temel süre bitişi (${h.brut} gün)`, fmt(h.temel)], ['Cezalardan eklenen', `+${h.ceza} gün`],
    [`Kullanılmayan izin (${h.kIzin} izin + ${h.kYol} yol)`, `-${h.dusen} gün`], ['Toplam (izinler düşünce)', `${h.toplam} gün`]]
    .map(([x,y]) => `<div class="flex justify-between gap-3 text-[15px]"><span class="text-muted">${x}</span><b class="whitespace-nowrap">${y}</b></div>`).join('');
  el.innerHTML = `${baslik}
    <p class="mt-3 text-center text-sm text-muted">Terhis tarihin</p>
    <p class="text-center text-3xl font-bold md:text-4xl">${fmt(h.bitis)}</p>
    <p class="text-center text-muted">${wday(h.bitis)}</p>
    <svg viewBox="0 0 380 310" class="mx-auto mt-6 w-full max-w-[460px]" role="img" aria-label="İlerleme yüzde ${yaz}">
      <defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="${cx-R}" x2="${cx+R}" y1="0" y2="0"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent2)"/></linearGradient></defs>
      <path d="${yol}" fill="none" stroke="var(--track)" stroke-width="14"/>
      ${pct>0 ? `<path d="${yol}" fill="none" stroke="url(#g)" stroke-width="14" pathLength="100" stroke-dasharray="${pct} 100"/>` : ''}
      <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="11" fill="var(--accent2)" stroke="var(--panel)" stroke-width="3"/>
      <line x1="${cx-R-20}" y1="${cy+12}" x2="${cx+R+20}" y2="${cy+12}" stroke="var(--line)" stroke-width="2"/>
      ${T(cy-32,32,'fill-ink font-bold','%'+yaz)}${alt}
    </svg>
    <div class="mx-auto mt-2 max-w-4xl">
      <div class="h-2.5 bg-track"><div class="h-full bg-accent" style="width:${pct}%"></div></div>
      <div class="mt-6 grid grid-cols-3 gap-2.5">${kutu}</div>
      <div class="mt-5 space-y-2.5">${sat}</div>
    </div>`;
}

/* ---------- arayüz ---------- */
const num = v => { const n=parseInt(v,10); return Number.isFinite(n) && n>0 ? n : null; };
function secenekler(){
  $('#kisi').innerHTML = Object.entries(db.kisiler).map(([id,k]) => `<option value="${id}">${esc(k.ad)}</option>`).join('');
  $('#kisi').value = db.aktif;
  const oz = Object.entries(db.ozel).map(([k,r]) => [k,'★ '+r.ad]);
  $('#tema').innerHTML = [...Object.entries(TEMALAR).map(([k,v])=>[k,v.ad]), ...oz].map(([k,ad]) => `<option value="${k}">${esc(ad)}</option>`).join('');
  $('#tema').value = P().tema;
  const o = P().tema in db.ozel; $('#renk-kap').classList.toggle('hidden',!o); $('#t-sil').classList.toggle('hidden',!o);
  if(o) $('#renk').value = db.ozel[P().tema].accent;
}
function listeler(){
  const p=P(), k=topla(p.izin);
  $('#izin-bas').textContent = `İzinler  (kullanılan ${k} / ${p.izinHak}, kalan ${Math.max(0,p.izinHak-k)})`;
  const li = (txt,t,i) => `<li class="flex items-center justify-between rounded-md px-2 py-1 text-sm"><span>${txt}</span><button data-sil="${t}" data-i="${i}" class="h-8 w-8 rounded-full bg-track" aria-label="Sil">×</button></li>`;
  $('#izin-liste').innerHTML = p.izin.map((g,i)=>li(`${g} gün izin`,'izin',i)).join('');
  $('#ceza-liste').innerHTML = p.ceza.map((c,i)=>li(`+${c.d} gün${c.n?' · '+esc(c.n):''}`,'ceza',i)).join('');
}
function alanlar(){
  const p=P(), x = p.start ? new Date(parse(p.start)) : null, yy = new Date().getFullYear();
  const yl = new Set([yy-2,yy-1,yy,yy+1,yy+2]); if(x) yl.add(x.getUTCFullYear());
  $('#yil').innerHTML = '<option value=""></option>' + [...yl].sort().map(v=>`<option>${v}</option>`).join('');
  $('#gun').value = x ? x.getUTCDate() : ''; $('#ay').value = x ? x.getUTCMonth() : ''; $('#yil').value = x ? x.getUTCFullYear() : '';
  $('#gor').value = db.gorunur; $('#sure').value = p.sure; $('#ozel').value = p.ozel; $('#ozel').classList.toggle('hidden', p.sure!=='ozel');
  document.querySelectorAll('#yol button').forEach(b => { const on=+b.dataset.v===p.yol;
    b.className = 'min-h-11 flex-1 px-4 ' + (on ? 'bg-accent font-bold text-onaccent' : 'bg-field'); b.setAttribute('aria-pressed',on); });
  $('#yolK').textContent = p.yolK; $('#izinH').value = p.izinHak; $('#izinNot').textContent = NOT[p.sure]||''; listeler();
}
function hepsi(){ temaUygula(); secenekler(); alanlar(); cizim(); }
function degisti(){ kaydet(); listeler(); cizim(); }

$('#sure').innerHTML = [['6','6 ay'],['12','12 ay'],['21','21 gün (bedelli)'],['ozel','Özel (gün)']].map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
$('#gun').innerHTML = '<option value=""></option>' + Array.from({length:31},(_,i)=>`<option>${i+1}</option>`).join('');
$('#ay').innerHTML = '<option value=""></option>' + AYLAR.map((a,i)=>`<option value="${i}">${a}</option>`).join('');
$('#kisi').onchange = e => { db.aktif = e.target.value; kaydet(); hepsi(); };
$('#tema').onchange = e => { P().tema = e.target.value; kaydet(); temaUygula(); secenekler(); };
['gun','ay','yil'].forEach(id => $('#'+id).onchange = () => {
  const g=+$('#gun').value, m=$('#ay').value, y=+$('#yil').value;
  if(g && m!=='' && y){ const gm=new Date(Date.UTC(y,+m+1,0)).getUTCDate();
    P().start = `${y}-${String(+m+1).padStart(2,'0')}-${String(Math.min(g,gm)).padStart(2,'0')}`; alanlar(); }
  else if(!(g || m!=='' || y)) P().start = null; else return;
  degisti();
});
$('#gor').oninput = e => { db.gorunur = +e.target.value; temaUygula(); };
$('#gor').onchange = kaydet;
$('#sure').onchange = e => { P().sure = e.target.value; P().izinHak = oto(P()); alanlar(); degisti(); };
$('#ozel').oninput = e => { const n=num(e.target.value); if(n){ P().ozel=Math.min(2000,n); if(P().sure==='ozel'){ P().izinHak=oto(P()); $('#izinH').value=P().izinHak; } degisti(); } };
$('#izinH').oninput = e => { const n=parseInt(e.target.value,10); if(Number.isFinite(n) && n>=0 && n<=90){ P().izinHak=n; $('#izinM').textContent=''; degisti(); } };
$('#yol').onclick = e => { const b=e.target.closest('button'); if(!b) return; P().yol=+b.dataset.v; P().yolK=Math.min(P().yolK,P().yol); alanlar(); degisti(); };
$('#yolM').onclick = () => { P().yolK=Math.max(0,P().yolK-1); $('#yolK').textContent=P().yolK; degisti(); };
$('#yolP').onclick = () => { P().yolK=Math.min(P().yol,P().yolK+1); $('#yolK').textContent=P().yolK; degisti(); };
function izinEkle(){
  const n=num($('#izin-n').value), kalan=P().izinHak-topla(P().izin), m=$('#izinM');
  if(!n){ m.textContent='Gün sayısı gir.'; return $('#izin-n').focus(); }
  if(n>kalan){ m.textContent=`Toplam ${P().izinHak} gün izin hakkın var. Kalan: ${Math.max(0,kalan)} gün.`; return; }
  m.textContent=''; P().izin.push(n); $('#izin-n').value=''; degisti();
}
function cezaEkle(){
  const n=num($('#ceza-n').value); if(!n) return $('#ceza-n').focus();
  P().ceza.push({d:Math.min(999,n), n:$('#ceza-not').value.trim()}); $('#ceza-n').value=$('#ceza-not').value=''; degisti();
}
$('#izin-ekle').onclick = izinEkle; $('#ceza-ekle').onclick = cezaEkle;
[['#izin-n',izinEkle],['#ceza-n',cezaEkle],['#ceza-not',cezaEkle]].forEach(([q,f]) => $(q).addEventListener('keydown', e => { if(e.key==='Enter'){ e.preventDefault(); f(); } }));
document.addEventListener('click', e => { const b=e.target.closest('[data-sil]'); if(!b) return; P()[b.dataset.sil].splice(+b.dataset.i,1); $('#izinM').textContent=''; degisti(); });

$('#k-yeni').onclick = async () => { const r=await ask({title:'Yeni kişi',text:'Adı:',input:true,ok:'Ekle'}); if(r&&r.value){ kisiEkle(r.value); hepsi(); } };
$('#k-ad').onclick = async () => { const r=await ask({title:'Adı değiştir',input:true,value:P().ad}); if(r&&r.value){ P().ad=r.value; kaydet(); hepsi(); } };
$('#k-sil').onclick = async () => {
  if(Object.keys(db.kisiler).length<2) return toast('Son kişiyi silemezsin.');
  if(await ask({title:'Kişiyi sil',text:P().ad+' ve tüm bilgileri silinsin mi?',ok:'Sil'})){ delete db.kisiler[db.aktif]; db.aktif=Object.keys(db.kisiler)[0]; kaydet(); hepsi(); }
};

$('#g-ekle').onclick = () => $('#dosya').click();
$('#dosya').onchange = async e => {
  const f=e.target.files[0]; e.target.value=''; if(!f) return;
  const r=await ask({title:'Tema ekle',text:'Tema adı:',input:true,value:f.name.replace(/\.[^.]+$/,'').slice(0,30),check:'Küçük desen olarak döşe (kamuflaj gibi)',ok:'Ekle'}); if(!r) return;
  try{
    const im=await new Promise((ok,no)=>{ const u=URL.createObjectURL(f), i=new Image(); i.onload=()=>{URL.revokeObjectURL(u);ok(i)}; i.onerror=()=>{URL.revokeObjectURL(u);no(new Error('Bu görsel türü okunamadı.'))}; i.src=u; });
    const w=Math.min(1280,im.naturalWidth), c=document.createElement('canvas'); c.width=w; c.height=Math.max(1,Math.round(im.naturalHeight*w/im.naturalWidth));
    const x=c.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,c.width,c.height); x.drawImage(im,0,0,c.width,c.height);
    const [accent,k,l,l90]=analiz(c), id='o_'+uid();
    db.ozel[id]={ad:r.value||'Tema',img:c.toDataURL('image/jpeg',.82),mod:r.check?'tile':'cover',accent,k,l,l90}; const onceki=P().tema; P().tema=id;
    if(!kaydet()){ delete db.ozel[id]; P().tema=onceki; } hepsi();
  }catch(err){ toast(err.message||'Görsel eklenemedi.'); }
};
$('#renk').onchange = e => { const r=db.ozel[P().tema]; if(r){ r.accent=parlat(e.target.value); r.k=1; kaydet(); hepsi(); } };
$('#t-sil').onclick = async () => {
  const id=P().tema, r=db.ozel[id];
  if(r && await ask({title:'Temayı sil',text:`“${r.ad}” teması silinsin mi?`,ok:'Sil'})){
    delete db.ozel[id]; Object.values(db.kisiler).forEach(k=>{ if(k.tema===id) k.tema='safak'; }); kaydet(); hepsi(); }
};

$('#disari').onclick = () => { const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'})); a.download='veri.json'; a.click(); };
$('#iceri').onclick = () => $('#iceri-dosya').click();
$('#iceri-dosya').onchange = async e => {
  const f=e.target.files[0]; e.target.value=''; if(!f) return;
  try{
    const v=duzelt(uyarla(JSON.parse(await f.text()))); if(!Object.keys(v.kisiler).length) throw 0;
    if(!await ask({title:'İçe aktar',text:'Bu cihazdaki mevcut bilgilerin yerine geçsin mi?',ok:'Aktar'})) return;
    db=v; kaydet(); hepsi(); toast('İçe aktarıldı.');
  }catch{ toast('Geçerli bir veri.json dosyası değil.'); }
};

function sekme(id){
  document.querySelectorAll('.tab').forEach(s => s.classList.toggle('hidden', s.id!==id));
  document.querySelectorAll('.nav').forEach(b => { const on=b.dataset.tab===id; b.classList.toggle('text-accent',on); b.classList.toggle('text-muted',!on); });
  scrollTo(0,0);
}
document.querySelectorAll('.nav').forEach(b => b.onclick = () => sekme(b.dataset.tab));
setInterval(cizim,60000);
document.addEventListener('visibilitychange', () => { if(!document.hidden) cizim(); });
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));

const ilk = !db.aktif; if(ilk) kisiEkle('Ben');
sekme('t-sayac'); hepsi();
if(ilk) ask({title:'Şafak Sayar’a hoş geldin',text:'Adın nedir?',input:true,ok:'Başla'}).then(r => { if(r&&r.value){ P().ad=r.value; kaydet(); hepsi(); } });
