-- 30_sehirleri_ac.sql  (isteğe bağlı; önce 29'u çalıştır)
-- Tüm üniversiteleri ve üniversitesi olan tüm şehirleri seçilebilir yapar.
-- İskele'de listede üniversite olmadığı için "Yakında" kalır.
-- Geri almak için admin panelinden ilgili kaydın "aktif" işaretini kaldır.

begin;

update public.universities set is_active = true where not is_active;

update public.cities c set is_active = true
where not c.is_active and exists (select 1 from public.universities u where u.city_id = c.id);

commit;
