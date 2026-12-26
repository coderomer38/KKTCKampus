-- Mekân puan ve yorum sistemi. Yorumlar admin onayından geçmeden görünmez.
-- Üyelik yok: cihazın ürettiği rastgele numaranın yalnızca özeti (hash) saklanır.
create table public.place_reviews (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text not null check (length(comment) between 10 and 300),
  status text not null default 'bekliyor' check (status in ('bekliyor','onayli','red')),
  device_hash text not null,
  author_key text not null,   -- "bu yazarı gizle" için; cihaz numarası bundan bulunamaz
  created_at timestamptz not null default now(),
  unique (place_id, device_hash)
);
create table public.review_reports (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.place_reviews(id) on delete cascade,
  target text not null default 'yorum' check (target in ('yorum','yazar')),
  reason text not null check (reason in ('hakaret','sahte','kisisel','diger')),
  device_hash text not null,
  created_at timestamptz not null default now(),
  unique (review_id, device_hash)
);
create index place_reviews_status_idx on public.place_reviews (status, created_at);
create index place_reviews_device_idx on public.place_reviews (device_hash, created_at);

alter table public.place_reviews enable row level security;
alter table public.review_reports enable row level security;
revoke all on public.place_reviews, public.review_reports from anon, authenticated;
-- Ziyaretçi yalnız okur, o da onaylı yorumların cihaz özeti dışındaki sütunlarını
grant select (id, place_id, rating, comment, status, author_key, created_at) on public.place_reviews to anon;
grant select, update, delete on public.place_reviews to authenticated;
grant select, delete on public.review_reports to authenticated;
create policy "public read approved reviews" on public.place_reviews for select to anon, authenticated using (status = 'onayli');
create policy "admin all reviews" on public.place_reviews for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "admin all reports" on public.review_reports for all to authenticated using (private.is_admin()) with check (private.is_admin());

-- Ortalama puan 3 onaylı yorumdan sonra verilir
create view public.review_summary with (security_invoker = true) as
  select r.place_id, count(*)::int as n,
         case when count(*) >= 3 then round(avg(r.rating), 1) end as avg
  from public.place_reviews r join public.places p on p.id = r.place_id
  where r.status = 'onayli'
  group by r.place_id;
revoke all on public.review_summary from anon, authenticated;
grant select on public.review_summary to anon, authenticated;

-- Yazma işlemleri yalnız aşağıdaki fonksiyonlardan geçer
create function public.submit_review(p_place uuid, p_rating int, p_comment text, p_device uuid)
returns void language plpgsql security definer set search_path = '' as $f$
declare
  dev text := encode(sha256(convert_to('cihaz:' || p_device::text, 'UTF8')), 'hex');
  txt text := btrim(coalesce(p_comment, ''), E' \t\r\n');
begin
  if p_device is null then raise exception 'Cihaz numarası eksik.'; end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'Puan 1 ile 5 arasında olmalı.'; end if;
  if length(txt) not between 10 and 300 then raise exception 'Yorum 10 ile 300 karakter arasında olmalı.'; end if;
  if not exists (select 1 from public.places where id = p_place and is_published and type in ('food','shopping')) then
    raise exception 'Bu mekân için yorum kapalı.';
  end if;
  -- aynı anda gelen istekler sınırı aşamasın
  perform pg_advisory_xact_lock(hashtext('submit_review'));
  delete from public.place_reviews where status = 'red' and created_at < now() - interval '30 days';
  if (select count(*) from public.place_reviews where device_hash = dev and place_id <> p_place and created_at > now() - interval '1 day') >= 3 then
    raise exception 'Günde en fazla 3 yorum gönderebilirsin. Yarın tekrar dene.';
  end if;
  if (select count(*) from public.place_reviews where status = 'bekliyor') >= 200 then
    raise exception 'Şu an çok sayıda yorum onay bekliyor. Daha sonra tekrar dene.';
  end if;
  insert into public.place_reviews (place_id, rating, comment, device_hash, author_key)
  values (p_place, p_rating, txt, dev, left(encode(sha256(convert_to('yazar:' || p_device::text, 'UTF8')), 'hex'), 16))
  on conflict (place_id, device_hash) do update
    set rating = excluded.rating, comment = excluded.comment, status = 'bekliyor', created_at = now();
  delete from public.review_reports where review_id in (select id from public.place_reviews where place_id = p_place and device_hash = dev);
end $f$;

create function public.my_reviews(p_device uuid)
returns table (id uuid, place_id uuid, rating smallint, comment text, status text)
language sql stable security definer set search_path = '' as $f$
  select r.id, r.place_id, r.rating, r.comment, r.status from public.place_reviews r
  where r.device_hash = encode(sha256(convert_to('cihaz:' || p_device::text, 'UTF8')), 'hex');
$f$;

create function public.delete_review(p_review uuid, p_device uuid)
returns void language sql security definer set search_path = '' as $f$
  delete from public.place_reviews
  where id = p_review and device_hash = encode(sha256(convert_to('cihaz:' || p_device::text, 'UTF8')), 'hex');
$f$;

create function public.report_review(p_review uuid, p_target text, p_reason text, p_device uuid)
returns void language plpgsql security definer set search_path = '' as $f$
declare dev text := encode(sha256(convert_to('cihaz:' || p_device::text, 'UTF8')), 'hex');
begin
  if p_device is null then raise exception 'Cihaz numarası eksik.'; end if;
  if not exists (select 1 from public.place_reviews where id = p_review and status = 'onayli') then return; end if;
  if (select count(*) from public.review_reports where device_hash = dev and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Bugün çok fazla şikâyet gönderdin.';
  end if;
  insert into public.review_reports (review_id, target, reason, device_hash)
  values (p_review, p_target, p_reason, dev) on conflict (review_id, device_hash) do nothing;
end $f$;

revoke all on function public.submit_review(uuid,int,text,uuid), public.my_reviews(uuid), public.delete_review(uuid,uuid), public.report_review(uuid,text,text,uuid) from public;
grant execute on function public.submit_review(uuid,int,text,uuid), public.my_reviews(uuid), public.delete_review(uuid,uuid), public.report_review(uuid,text,text,uuid) to anon, authenticated;
