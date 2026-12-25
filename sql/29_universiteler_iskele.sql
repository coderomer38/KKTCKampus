-- 29_universiteler_iskele.sql
-- İskele şehrini ve uygulamada olmayan 17 üniversiteyi ekler.
-- Hepsi "Yakında" (is_active = false) olarak gelir; açmak için 30_sehirleri_ac.sql.
-- Var olan kayıtları değiştirmez. Birden çok kez çalıştırılabilir.
-- Liste: YÖDAK "Üniversiteler" sayfası (25 Aralık 2026).

begin;

insert into public.cities (name, slug, is_active, display_order)
select 'İskele', 'iskele', false, 6
where not exists (select 1 from public.cities where slug = 'iskele');

insert into public.universities (city_id, name, short_name, is_active)
select c.id, v.name, v.short_name, false
from (values
    ('lefkosa', 'Akdeniz Karpaz Üniversitesi', 'AKÜN'),
    ('lefkosa', 'Altınbaş Kıbrıs Üniversitesi', 'Altınbaş'),
    ('lefkosa', 'Ankara Sosyal Bilimler Üniversitesi KKTC Yerleşkesi', 'ASBÜ KKTC'),
    ('lefkosa', 'Bahçeşehir Kıbrıs Üniversitesi', 'BAU Kıbrıs'),
    ('lefkosa', 'Kıbrıs Amerikan Üniversitesi', 'AUC'),
    ('lefkosa', 'Onbeş Kasım Kıbrıs Üniversitesi', '15 Kasım'),
    ('lefkosa', 'Rauf Denktaş Üniversitesi', 'RDÜ'),
    ('lefkosa', 'Uluslararası Alasya Üniversitesi', 'Alasya'),
    ('girne', 'Arkın Yaratıcı Sanatlar ve Tasarım Üniversitesi', 'ARUCAD'),
    ('girne', 'Girne Üniversitesi', 'Girne Üni'),
    ('girne', 'Kıbrıs Aydın Üniversitesi', 'KAÜN'),
    ('girne', 'Uluslararası Final Üniversitesi', 'Final'),
    ('gazimagusa', 'Ada Kent Üniversitesi', 'Ada Kent'),
    ('gazimagusa', 'Avrupa Liderlik Üniversitesi', 'ELU'),
    ('gazimagusa', 'İTÜ-KKTC Eğitim Araştırma Yerleşkeleri', 'İTÜ KKTC'),
    ('gazimagusa', 'Kıbrıs Batı Üniversitesi', 'CWU'),
    ('guzelyurt', 'Kıbrıs Sağlık ve Toplum Bilimleri Üniversitesi', 'KSTÜ')
) as v(city_slug, name, short_name)
join public.cities c on c.slug = v.city_slug
where not exists (select 1 from public.universities u where u.name = v.name);

commit;
