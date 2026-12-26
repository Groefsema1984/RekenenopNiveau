-- Apparaatnummer per account (privacy 19, keuring 16 r3, 26-12-2026): de app geeft een schoolaccount en een thuisaccount op één
-- apparaat elk een eigen nummer ('p' + 8 tekens). Een oud gedeeld nummer van vóór 26-12 mag niet in de thuisstaat én de
-- schoolstaat blijven staan. De server zet het daarom per account om naar 'o' + sha256(nummer|account-id) (8 tekens), net als
-- hernoemTpa in _shared/regels.js; per dag het maximum, zodat er geen oefentijd verloren gaat of dubbel telt. De nachtelijke
-- opruiming doet dit ook (naast tijd ouder dan 62 dagen). Bij het invoeren draait hij meteen één keer.
create or replace function prive.tpa_omgezet(t jsonb, id text) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(k, dagen), '{}'::jsonb) from (
    select k, jsonb_object_agg(d, m) as dagen from (
      select case when a.key ~ '^(p[a-z0-9]{8}|o[0-9a-f]{8}|x)$' then a.key
                  else 'o' || left(encode(sha256(convert_to(a.key || '|' || id, 'UTF8')), 'hex'), 8) end as k,
             x.key as d, max((x.value #>> '{}')::numeric) as m
      from jsonb_each(t) a, jsonb_each(case when jsonb_typeof(a.value) = 'object' then a.value else '{}'::jsonb end) x
      where jsonb_typeof(x.value) = 'number'
      group by 1, 2) s
    group by k) z
$$;
revoke all on function prive.tpa_omgezet(jsonb, text) from anon, authenticated, public;

create or replace function prive.tpa_snoeien() returns void
language sql security definer set search_path = '' as $$
  update public.voortgang v set staat = jsonb_set(v.staat, '{tpa}', prive.tpa_omgezet(v.staat -> 'tpa', v.kind_id::text))
  where jsonb_typeof(v.staat -> 'tpa') = 'object'
    and exists (select 1 from jsonb_each(v.staat -> 'tpa') a where a.key !~ '^(p[a-z0-9]{8}|o[0-9a-f]{8}|x)$');
  update public.leerling_voortgang v set staat = jsonb_set(v.staat, '{tpa}', prive.tpa_omgezet(v.staat -> 'tpa', v.leerling_id::text))
  where jsonb_typeof(v.staat -> 'tpa') = 'object'
    and exists (select 1 from jsonb_each(v.staat -> 'tpa') a where a.key !~ '^(p[a-z0-9]{8}|o[0-9a-f]{8}|x)$');
  update public.voortgang v set staat = jsonb_set(v.staat, '{tpa}', coalesce((
      select jsonb_object_agg(a.key, d.t)
      from jsonb_each(v.staat -> 'tpa') a
      cross join lateral (
        select jsonb_object_agg(x.key, x.value) t
        from jsonb_each(case when jsonb_typeof(a.value) = 'object' then a.value else '{}'::jsonb end) x
        where x.key >= to_char((now() at time zone 'Europe/Amsterdam') - interval '62 days', 'YYYY-MM-DD')
      ) d
      where d.t is not null), '{}'::jsonb))
  where jsonb_typeof(v.staat -> 'tpa') = 'object'
    and exists (select 1 from jsonb_each(v.staat -> 'tpa') a, jsonb_each(case when jsonb_typeof(a.value) = 'object' then a.value else '{}'::jsonb end) x
                where x.key < to_char((now() at time zone 'Europe/Amsterdam') - interval '62 days', 'YYYY-MM-DD'));
  update public.leerling_voortgang v set staat = jsonb_set(v.staat, '{tpa}', coalesce((
      select jsonb_object_agg(a.key, d.t)
      from jsonb_each(v.staat -> 'tpa') a
      cross join lateral (
        select jsonb_object_agg(x.key, x.value) t
        from jsonb_each(case when jsonb_typeof(a.value) = 'object' then a.value else '{}'::jsonb end) x
        where x.key >= to_char((now() at time zone 'Europe/Amsterdam') - interval '62 days', 'YYYY-MM-DD')
      ) d
      where d.t is not null), '{}'::jsonb))
  where jsonb_typeof(v.staat -> 'tpa') = 'object'
    and exists (select 1 from jsonb_each(v.staat -> 'tpa') a, jsonb_each(case when jsonb_typeof(a.value) = 'object' then a.value else '{}'::jsonb end) x
                where x.key < to_char((now() at time zone 'Europe/Amsterdam') - interval '62 days', 'YYYY-MM-DD'));
$$;
revoke all on function prive.tpa_snoeien() from anon, authenticated, public;

select prive.tpa_snoeien();
