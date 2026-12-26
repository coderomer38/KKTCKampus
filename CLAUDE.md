# Kıbrıs Kampüs

KKTC'de okuyan üniversite öğrencileri için şehre ve üniversiteye özel rehber (PWA, ayrıca Play'de Android paketi).
Canlı: https://coderomer38.github.io/KKTCKampus/

## Yapı
- Düz HTML + vanilla JS, Tailwind. `package.json` ve test paketi yok. `admin.html` Tailwind CDN kullanır; uygulama `css/app.css` dosyasını kullanır (elle üretilir, bkz. aşağısı).
- `index.html`, `js/app.js`: öğrenci uygulaması. `js/yorum.js`: puan ve yorumlar. `js/butce.js`: bütçe (veri yalnız cihazda).
- `admin.html`: yönetim paneli. `js/config.js`: Supabase adresi ve `anon` anahtarı.
- `sql/`: numaralı SQL dosyaları. Supabase SQL Editor'da elle çalıştırılır.
- Yayın GitHub Pages'ten yapılır; `main`'e birleşen değişiklik canlıya gider.
- Rehber içerikleri kodda değil Supabase'de durur, `admin.html` panelinden düzeltilir.

## Kurallar
- `service_role` anahtarını asla repoya koyma. Repo herkese açık, özel bilgi de yazma.
- Doğrulanmamış bilgi, ücret, saat ya da telefon numarası yazma.
- Hukuk, vergi ve resmî işlem konularında kesin tavsiye verme.
- Önce kısa plan göster, onay al, sonra yap. "Nasıl yaparız?" sorusu anlatma isteğidir, yapma isteği değil.
- `index.html`, `js/`, `sw.js` ya da uygulama kabuğundaki başka bir dosya değişince `sw.js` içindeki `V` sürümünü artır. Yeni kabuk dosyasını `SHELL` listesine ekle.
- `index.html` ya da `js/` içine yeni bir Tailwind sınıfı ekleyince `npx -y tailwindcss@3.4.17 -o css/app.css --minify` çalıştır, dosyayı birlikte gönder.
- Veritabanından gelen metni HTML'e basmadan önce `esc()` ile kaçır.
- Yeni tabloda RLS aç. Yönetici yazma politikaları `private.is_admin()` şartına bağlanır. Koruma RLS'tedir, istemcideki rol kontrolüne güvenme.
- Yeni bir veri toplanır ya da yeni bir dış servis eklenirse `gizlilik.html` dosyasını güncelle (Play veri güvenliği beyanı da etkilenebilir).
- Android doğrulama dosyası (`assetlinks.json`) bu repoda değil, `coderomer38/coderomer38.github.io` içinde. Dokunma.

## Ton ve görünüm
- Sade Türkçe, samimi ama güvenilir.
- Renkler: lacivert `#0a2530`, turkuaz `#0e7c8a`, açık zemin `#eef5f4`, sarı `#f3d43b`.
- Yazı tipleri: Bricolage Grotesque (başlık), Figtree (metin).
