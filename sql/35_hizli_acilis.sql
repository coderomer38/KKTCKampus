-- 35_hizli_acilis.sql  (RLS politikalarına ve kayıtlara dokunmaz)
-- 1) Uygulamanın açılış verisi 9 ayrı istek yerine tek istekle gelir.
--    Uygulama elindeki sürümü (p_v) gönderir; veri değişmediyse yalnızca sürüm döner, liste tekrar inmez.
--    security invoker: tablolardaki RLS aynen geçerlidir, taslak kayıtlar dönmez.
create or replace function public.app_data(p_day date, p_v text default null)
returns json language plpgsql stable security invoker set search_path = '' as $f$
declare d json; v text;
begin
  d := json_strip_nulls(json_build_object(
    'cities', (select coalesce(json_agg(json_build_object('id', id, 'name', name, 'slug', slug, 'is_active', is_active) order by display_order, name), '[]') from public.cities),
    'universities', (select coalesce(json_agg(json_build_object('id', id, 'city_id', city_id, 'name', name, 'short_name', short_name, 'is_active', is_active) order by short_name), '[]') from public.universities),
    'emergency_and_pharmacies', (select coalesce(json_agg(json_build_object('id', id, 'city_id', city_id, 'type', type, 'name', name, 'phone', phone) order by created_at, phone, id), '[]')
      from public.emergency_and_pharmacies where type = 'emergency'),
    'guides', (select coalesce(json_agg(json_build_object('id', id, 'city_id', city_id, 'university_id', university_id, 'category', category, 'title', title, 'summary', summary,
        'content', content, 'checklist_json', checklist_json, 'places_type', places_type) order by display_order, id), '[]') from public.guides where is_published),
    'sponsors_and_deals', (select coalesce(json_agg(json_build_object('id', id, 'city_id', city_id, 'university_id', university_id, 'business_name', business_name, 'offer_text', offer_text,
        'category', category, 'contact_link', contact_link, 'is_featured', is_featured, 'expires_at', expires_at) order by is_featured desc, created_at desc, id), '[]')
      from public.sponsors_and_deals where expires_at is null or expires_at >= p_day),
    'places', (select coalesce(json_agg(json_build_object('id', id, 'city_id', city_id, 'university_id', university_id, 'type', type, 'brand', brand, 'name', name, 'address', address,
        'phone', phone, 'map_url', map_url, 'lat', lat, 'lng', lng, 'description', description, 'hours', hours, 'last_checked', last_checked,
        'is_featured', nullif(is_featured, false), 'featured_until', featured_until) order by brand, name, id), '[]') from public.places where is_published),
    'pharmacy_duty', (select coalesce(json_agg(json_build_object('duty_date', x.duty_date, 'pharmacy', json_build_object('id', p.id, 'city_id', p.city_id, 'name', p.name, 'phone', p.phone,
        'address', p.address, 'map_url', p.map_url)) order by p.name, p.id), '[]')
      from public.pharmacy_duty x join public.pharmacy_directory p on p.id = x.pharmacy_id where x.duty_date = p_day and p.is_active),
    'events', (select coalesce(json_agg(json_build_object('id', id, 'city_id', city_id, 'university_id', university_id, 'title', title, 'category', category, 'organizer', organizer,
        'description', description, 'starts_at', starts_at, 'start_time', start_time, 'venue', venue, 'link', link) order by starts_at, id), '[]')
      from public.events where is_published and starts_at >= p_day),
    'review_summary', (select coalesce(json_agg(json_build_object('place_id', place_id, 'n', n, 'avg', avg) order by place_id), '[]') from public.review_summary)
  ));
  v := md5(d::text);
  if v = p_v then return json_build_object('v', v); end if;
  return json_build_object('v', v, 'data', d);
end $f$;
revoke all on function public.app_data(date, text) from public;
grant execute on function public.app_data(date, text) to anon, authenticated;

-- 2) Tıklama raporu veritabanında toplanır. API bir istekte en çok 1000 satır verdiği için
--    panel, 1000 tıklamadan sonra eksik sayıyordu. Yalnız yönetici sonuç görür (click_events RLS'i).
create or replace function public.click_report(p_since date)
returns table (ref_type text, ref_id uuid, kind text, n bigint)
language sql stable security invoker set search_path = '' as $f$
  select c.ref_type, c.ref_id, c.kind, count(*) from public.click_events c where c.created_at >= p_since group by 1, 2, 3;
$f$;
revoke all on function public.click_report(date) from public, anon;
grant execute on function public.click_report(date) to authenticated;

-- 3) Yığılma sınırı: bir saatte tablo genelinde kabul edilen en çok kayıt. IP ya da cihaz bilgisi tutulmaz.
create index if not exists click_events_created_idx on public.click_events (created_at);
create index if not exists feedback_created_idx on public.feedback (created_at);
create or replace function private.hourly_cap()
returns trigger language plpgsql security definer set search_path = '' as $f$
declare n int; lim int := tg_argv[0]::int;
begin
  execute format('select count(*) from (select 1 from %I.%I where created_at > now() - interval ''1 hour'' limit %s) x', tg_table_schema, tg_table_name, lim + 1) into n;
  if n > lim then raise exception 'Şu an çok fazla gönderim var. Biraz sonra tekrar dene.'; end if;
  return null;
end $f$;
revoke all on function private.hourly_cap() from public, anon, authenticated;
create or replace trigger feedback_cap after insert on public.feedback for each statement execute function private.hourly_cap('100');
create or replace trigger click_events_cap after insert on public.click_events for each statement execute function private.hourly_cap('5000');
-- Tarihi istemci belirleyemesin; yoksa eski tarihli kayıtlar sınırı aşar
create or replace function private.stamp_now()
returns trigger language plpgsql set search_path = '' as $f$ begin new.created_at := now(); return new; end $f$;
create or replace trigger feedback_stamp before insert on public.feedback for each row execute function private.stamp_now();
create or replace trigger click_events_stamp before insert on public.click_events for each row execute function private.stamp_now();

-- 4) Gizlilik metnindeki süreler (IP özeti 1 gün, reddedilen yorum 30 gün) yeni yorum gelmese de tutulsun
create extension if not exists pg_cron;
select cron.schedule('saatlik-temizlik', '17 * * * *', $job$
  delete from private.review_hits where created_at < now() - interval '1 day';
  delete from public.place_reviews where status = 'red' and created_at < now() - interval '30 days';
  delete from cron.job_run_details where end_time < now() - interval '7 days';
$job$);
