-- Tijd per apparaat (staat.tpa, sinds 23-12-2026) niet langer bewaren dan 62 dagen, ook bij kinderen die niet meer
-- synchroniseren (afspraak privacy 23-12-2026); thuis (voortgang) en op school (leerling_voortgang). De rest van de nachtelijke opruiming blijft zoals in 20261204120000_accountcode.sql.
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

create or replace function prive.opruimen() returns void
language sql security definer set search_path = '' as $$
  delete from prive.koppelcodes where verloopt < now() - interval '1 day';
  delete from prive.pogingen where tijd < now() - interval '1 day';
  delete from public.logboek where tijd < now() - interval '2 years';
  delete from public.leer_events where tijd < now() - interval '2 years';
  delete from prive.proef_gebruikt where tijd < now() - interval '2 years';
  delete from prive.proef_rekeningen where tijd < now() - interval '2 years';
  select prive.tpa_snoeien();
$$;
revoke all on function prive.opruimen() from anon, authenticated, public;
