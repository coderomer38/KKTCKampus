-- Sahte yorum yığılmasına karşı: aynı internet bağlantısından gönderim sınırı.
-- IP adresi saklanmaz; gizli bir tuzla alınan özeti 1 gün tutulur.
create table private.review_salt (salt text not null);
insert into private.review_salt values (gen_random_uuid()::text || gen_random_uuid()::text);
create table private.review_hits (
  ip_hash text not null,
  kind text not null check (kind in ('yorum','sikayet')),
  created_at timestamptz not null default now()
);
create index review_hits_idx on private.review_hits (ip_hash, kind, created_at);
alter table private.review_salt enable row level security;
alter table private.review_hits enable row level security;
revoke all on private.review_salt, private.review_hits from public, anon, authenticated;

-- Kampüste çok kişi aynı bağlantıyı paylaşır, bu yüzden sınır geniş tutulur
create function private.review_hit(p_kind text, p_max int)
returns void language plpgsql security definer set search_path = '' as $f$
declare
  h json := nullif(current_setting('request.headers', true), '')::json;
  ip text := coalesce(h ->> 'cf-connecting-ip', btrim(split_part(h ->> 'x-forwarded-for', ',', 1)));
  k text;
begin
  delete from private.review_hits where created_at < now() - interval '1 day';
  if coalesce(ip, '') = '' then return; end if;  -- SQL Editor gibi web dışı çağrılar
  k := encode(sha256(convert_to((select salt from private.review_salt) || ip, 'UTF8')), 'hex');
  perform pg_advisory_xact_lock(hashtext(p_kind || k));
  if (select count(*) from private.review_hits where ip_hash = k and kind = p_kind and created_at > now() - interval '1 hour') >= p_max then
    raise exception 'Bu internet bağlantısından çok fazla gönderim yapıldı. Bir saat sonra tekrar dene.';
  end if;
  insert into private.review_hits (ip_hash, kind) values (k, p_kind);
end $f$;
revoke all on function private.review_hit(text, int) from public, anon, authenticated;

-- Fonksiyonlara sınırı ekle (gövdelerin geri kalanı 33 ile aynı)
do $do$
declare r record; d text;
begin
  for r in select * from (values
      ('public.submit_review(uuid,int,text,uuid)', 'perform pg_advisory_xact_lock(hashtext(''submit_review''));', 'yorum', 15),
      ('public.report_review(uuid,text,text,uuid)', 'if p_device is null then raise exception ''Cihaz numarası eksik.''; end if;', 'sikayet', 30)
    ) v(fn, anchor, kind, lim) loop
    d := pg_get_functiondef(r.fn::regprocedure);
    if position(r.anchor in d) = 0 then raise exception 'Beklenen satır yok: %', r.fn; end if;
    execute replace(d, r.anchor, r.anchor || format(E'\n  perform private.review_hit(%L, %s);', r.kind, r.lim));
  end loop;
end $do$;
