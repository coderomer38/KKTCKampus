-- 28_uzunluk_kisitlari.sql
-- feedback ve click_events tablolarına sunucu tarafı uzunluk sınırı ekler.
-- Tablolardaki kayıtları silmez ve değiştirmez. Birden çok kez çalıştırılabilir.
-- "not valid": kural yeni kayıtlara hemen uygulanır, eski kayıtlar taranmaz.
-- ::text dönüşümü, sütun tipi uuid ya da enum olsa da çalışması içindir.

begin;

alter table public.feedback drop constraint if exists feedback_uzunluk;
alter table public.feedback add constraint feedback_uzunluk check (
      char_length(message::text) between 1 and 1000
  and char_length(kind::text) <= 40
  and (contact is null or char_length(contact::text) <= 200)
  and (page    is null or char_length(page::text)    <= 200)
) not valid;

alter table public.click_events drop constraint if exists click_events_uzunluk;
alter table public.click_events add constraint click_events_uzunluk check (
      char_length(ref_type::text) <= 40
  and char_length(ref_id::text)   <= 100
  and char_length(kind::text)     <= 40
) not valid;

commit;

-- Kontrol: tek tabloda sonuç. Hiçbir şeyi değiştirmez, mesaj içeriği göstermez.
--   kisit: iki satır görünmeli
--   tur:   r = tablo, v = görünüm (view). View ise ayar sütununda security_invoker aranır.
--   eski kayıt: sınırı aşan eski kayıt sayısı (0 beklenir)
select 'kisit' as kontrol, conname::text as ad, pg_get_constraintdef(oid) as sonuc
  from pg_constraint
 where conname in ('feedback_uzunluk', 'click_events_uzunluk')
union all
select 'tur', relname::text, relkind::text || ' / ayar: ' || coalesce(reloptions::text, 'yok')
  from pg_class
 where relnamespace = 'public'::regnamespace
   and relname in ('emergency_and_pharmacies', 'sponsors_and_deals')
union all
select 'eski kayıt', 'feedback', count(*)::text from public.feedback
 where char_length(message::text) not between 1 and 1000 or char_length(kind::text) > 40
    or char_length(contact::text) > 200 or char_length(page::text) > 200
union all
select 'eski kayıt', 'click_events', count(*)::text from public.click_events
 where char_length(ref_type::text) > 40 or char_length(ref_id::text) > 100 or char_length(kind::text) > 40
union all
select 'etkinlik', 'events', count(*)::text from public.events
union all
select 'sağlık yeri', case when is_published then 'yayında' else 'taslak' end, count(*)::text || ': ' || string_agg(name::text, ', ' order by name)
  from public.places where type::text = 'health' group by is_published;
