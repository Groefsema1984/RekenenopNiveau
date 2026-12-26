-- Apparaatnummer per account (privacy 19, 26-12-2026): de app geeft een schoolaccount en een thuisaccount op één apparaat
-- elk een eigen nummer ('p' + 8 tekens). Het oude gedeelde nummer van vóór 26-12 mag nergens blijven staan, ook niet in de
-- schoolstaat, anders kan de server school en thuis via S.tpa aan elkaar koppelen. De nachtelijke opruiming haalt daarom
-- elk ander nummer weg (thuis en op school), naast tijd ouder dan 62 dagen. Bij het invoeren draait hij meteen één keer.
create or replace function prive.tpa_snoeien() returns void
language sql security definer set search_path = '' as $$
  update public.voortgang v set staat = jsonb_set(v.staat, '{tpa}', coalesce((
      select jsonb_object_agg(a.key, d.t)
      from jsonb_each(v.staat -> 'tpa') a
      cross join lateral (
        select jsonb_object_agg(x.key, x.value) t
        from jsonb_each(case when jsonb_typeof(a.value) = 'object' then a.value else '{}'::jsonb end) x
        where x.key >= to_char((now() at time zone 'Europe/Amsterdam') - interval '62 days', 'YYYY-MM-DD')
      ) d
      where d.t is not null and a.key ~ '^(p[a-z0-9]{8}|x)$'), '{}'::jsonb))
  where jsonb_typeof(v.staat -> 'tpa') = 'object'
    and (exists (select 1 from jsonb_each(v.staat -> 'tpa') a where a.key !~ '^(p[a-z0-9]{8}|x)$')
      or exists (select 1 from jsonb_each(v.staat -> 'tpa') a, jsonb_each(case when jsonb_typeof(a.value) = 'object' then a.value else '{}'::jsonb end) x
                where x.key < to_char((now() at time zone 'Europe/Amsterdam') - interval '62 days', 'YYYY-MM-DD')));
  update public.leerling_voortgang v set staat = jsonb_set(v.staat, '{tpa}', coalesce((
      select jsonb_object_agg(a.key, d.t)
      from jsonb_each(v.staat -> 'tpa') a
      cross join lateral (
        select jsonb_object_agg(x.key, x.value) t
        from jsonb_each(case when jsonb_typeof(a.value) = 'object' then a.value else '{}'::jsonb end) x
        where x.key >= to_char((now() at time zone 'Europe/Amsterdam') - interval '62 days', 'YYYY-MM-DD')
      ) d
      where d.t is not null and a.key ~ '^(p[a-z0-9]{8}|x)$'), '{}'::jsonb))
  where jsonb_typeof(v.staat -> 'tpa') = 'object'
    and (exists (select 1 from jsonb_each(v.staat -> 'tpa') a where a.key !~ '^(p[a-z0-9]{8}|x)$')
      or exists (select 1 from jsonb_each(v.staat -> 'tpa') a, jsonb_each(case when jsonb_typeof(a.value) = 'object' then a.value else '{}'::jsonb end) x
                where x.key < to_char((now() at time zone 'Europe/Amsterdam') - interval '62 days', 'YYYY-MM-DD')));
$$;
revoke all on function prive.tpa_snoeien() from anon, authenticated, public;

select prive.tpa_snoeien();
