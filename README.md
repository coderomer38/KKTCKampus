# Şafak Sayar

Askerlik şafak sayar. Sevk tarihi, izin ve ceza günlerini gir; terhis tarihini, kalan günü ve yüzde ilerlemeyi gör.
Telefonda ve bilgisayarda çalışır, ana ekrana eklenince uygulama gibi açılır, internetsiz de çalışır.
Bilgiler yalnızca kullanıcının kendi cihazında (tarayıcı belleğinde) saklanır, sunucuya gönderilmez.

## GitHub Pages ile yayınlama
1. Dosyaları repoya yükle (`index.html`, `app.js`, `sw.js`, `manifest.webmanifest`, `css/`, ikonlar, `temalar/`, `.nojekyll`).
2. **Settings → Pages → Build and deployment**: Source = *Deploy from a branch*, Branch = `main`, klasör = `/ (root)`.
3. Adres: `https://KULLANICI_ADIN.github.io/REPO_ADI/`

## Tailwind CSS
Arayüz Tailwind ile yazıldı. Sayfa `css/tailwind.css` dosyasını kullanır, bu dosya **repoda hazır durmalı**, çünkü Pages derleme yapmaz.
`index.html`, `app.js` veya `src/input.css` içinde sınıf eklersen/değiştirirsen bilgisayarında bir kez:
```
npm install
npm run build
```
çalıştırıp çıkan `css/tailwind.css` dosyasını da yükle. (`node_modules/` yüklenmez.)

## Güncelleme
Dosyaları değiştirip yükledikten sonra `sw.js` içindeki `SURUM` değerini artır (örn. `safak-v3-2`), böylece kullanıcılarda yeni sürüm yüklenir.

## Veri
- Ayarlardaki **Dışa aktar / İçe aktar** ile `veri.json` yedeği alınır. Masaüstü sürümünün `veri.json` dosyası da içe aktarılabilir.
- Arka plan görseli ne kadar net görünsün: sol paneldeki **Arka plan görseli netliği** kaydırıcısı.
