-- İş ortakları (gelir takibi). Yalnız yönetici okur/yazar.
create table public.partnerships (
  id uuid primary key default gen_random_uuid(),
  business_name text not null check (length(business_name) between 2 and 200),
  contact text,
  city_id uuid references public.cities(id),
  place_id uuid references public.places(id) on delete set null,
  product text not null check (product in ('indirim','one_cikan','etkinlik')),
  status text not null default 'gorusme' check (status in ('gorusme','aktif','bitti','vazgecti')),
  price_usd numeric not null default 0 check (price_usd >= 0),
  paid boolean not null default false,
  start_date date,
  end_date date,
  note text,
  created_at timestamptz not null default now(),
  check (not (product = 'one_cikan' and status = 'aktif') or (place_id is not null and end_date is not null))
);
alter table public.partnerships enable row level security;
revoke all on public.partnerships from anon;
grant select, insert, update, delete on public.partnerships to authenticated;
create policy "admin all partnerships" on public.partnerships for all using (private.is_admin()) with check (private.is_admin());

-- Aktif "öne çıkan" anlaşması mekânı otomatik öne çıkarır; biterse ya da silinirse geri alır
create function public.sync_featured() returns trigger language plpgsql security invoker set search_path = '' as $f$
declare pid uuid;
begin
  foreach pid in array array[case when tg_op <> 'INSERT' and old.product = 'one_cikan' and old.status = 'aktif' then old.place_id end,
                             case when tg_op <> 'DELETE' and new.product = 'one_cikan' then new.place_id end] loop
    continue when pid is null;
    if exists (select 1 from public.partnerships p where p.place_id = pid and p.product = 'one_cikan' and p.status = 'aktif') then
      update public.places set is_featured = true, featured_until = (select max(p.end_date) from public.partnerships p where p.place_id = pid and p.product = 'one_cikan' and p.status = 'aktif') where id = pid;
    elsif tg_op <> 'INSERT' and old.product = 'one_cikan' and old.status = 'aktif' and old.place_id = pid then
      update public.places set is_featured = false, featured_until = null where id = pid;
    end if;
  end loop;
  return null;
end $f$;
create trigger partnerships_featured after insert or update or delete on public.partnerships for each row execute function public.sync_featured();
