-- Namen horen nooit op de server (anoniem door ontwerp), ook niet genest (keuring 23-12-2026, Rek PR 289).
-- Zelfde regel als zonderNamen in _shared/regels.js: naamsleutels (bijnaam, voornaam, achternaam, eigenNaam, Engelse varianten)
-- overal weg; 'naam'/'name' bovenaan en overal onder diploma(s), user, kind, leerling, child, student; sleutels eerst
-- gelijkgetrokken (NFKC, onzichtbare tekens, spaties, _ - . weg, kleine letters); dieper dan 12 wordt weggegooid.
-- Lineair: elk object en elke array wordt in één keer opgebouwd (jsonb_object_agg/jsonb_agg), niet sleutel voor sleutel.
-- Het schoonmaken van wat er al staat gebeurt in de nachtelijke prive.opruimen(), dus pas ná de deploy van de functies,
-- en alleen voor rijen waarin een naamachtige sleutel kan zitten.
create or replace function prive.sleutel_vorm(k text) returns text
language sql immutable set search_path = '' as $$
  select lower(regexp_replace(normalize(k, NFKC), '[\s\u00ad\u180e\u200b-\u200f\u2028-\u202f\u205f-\u206f\ufeff_.-]', '', 'g'))
$$;

create or replace function prive.zonder_namen(j jsonb, diepte int default 0, met_naam boolean default true) returns jsonb
language plpgsql immutable set search_path = '' as $$
begin
  if j is null or jsonb_typeof(j) not in ('object', 'array') then return j; end if;
  if diepte > 12 then return null; end if;
  if jsonb_typeof(j) = 'array' then
    return (select coalesce(jsonb_agg(s.y order by s.i), '[]'::jsonb)
            from (select a.i, case when jsonb_typeof(a.v) in ('object', 'array') then prive.zonder_namen(a.v, diepte + 1, met_naam and diepte > 0) else a.v end y
                  from jsonb_array_elements(j) with ordinality a(v, i)) s
            where s.y is not null);
  end if;
  return (select coalesce(jsonb_object_agg(s.key, s.y), '{}'::jsonb)
          from (select e.key, case when jsonb_typeof(e.value) in ('object', 'array') then prive.zonder_namen(e.value, diepte + 1,
                         f.kv in ('diplomas', 'diploma', 'user', 'kind', 'leerling', 'child', 'student') or (met_naam and diepte > 0)) else e.value end y
                from jsonb_each(j) e cross join lateral (select lower(regexp_replace(normalize(e.key, NFKC),
                       '[\s\u00ad\u180e\u200b-\u200f\u2028-\u202f\u205f-\u206f\ufeff_.-]', '', 'g')) kv) f
                where f.kv not in ('eigennaam', 'bijnaam', 'voornaam', 'achternaam', 'roepnaam', 'kindnaam', 'leerlingnaam',
                                   'nickname', 'firstname', 'lastname', 'fullname', 'displayname', 'username', 'childname', 'studentname')
                  and e.key not in ('__proto__', 'constructor', 'prototype')
                  and not (met_naam and f.kv in ('naam', 'name'))) s
          where s.y is not null);
end $$;
revoke all on function prive.zonder_namen(jsonb, int, boolean) from anon, authenticated, public;

-- alleen rijen waarin een naamachtige sleutel of een niet-ASCII-teken kan zitten; per rij één keer rekenen
create or replace function prive.namen_wissen() returns void
language sql security definer set search_path = '' as $$
  update public.voortgang t set staat = s.n
    from (select kind_id, app, prive.zonder_namen(staat) n from public.voortgang
          where staat::text ~* '(naam|name)' or staat::text ~ '[^\x01-\x7e]' ) s
   where t.kind_id = s.kind_id and t.app = s.app and t.staat is distinct from s.n;
  update public.leerling_voortgang t set staat = s.n
    from (select leerling_id, app, prive.zonder_namen(staat) n from public.leerling_voortgang
          where staat::text ~* '(naam|name)' or staat::text ~ '[^\x01-\x7e]' ) s
   where t.leerling_id = s.leerling_id and t.app = s.app and t.staat is distinct from s.n;
  update public.leer_events t set data = s.n
    from (select id, prive.zonder_namen(data) n from public.leer_events where data::text ~* '(naam|name)' or data::text ~ '[^\x01-\x7e]') s
   where t.id = s.id and t.data is distinct from s.n;
  update public.leerling_events t set data = s.n
    from (select id, prive.zonder_namen(data) n from public.leerling_events where data::text ~* '(naam|name)' or data::text ~ '[^\x01-\x7e]') s
   where t.id = s.id and t.data is distinct from s.n;
$$;
revoke all on function prive.namen_wissen() from anon, authenticated, public;

create or replace function prive.opruimen() returns void
language sql security definer set search_path = '' as $$
  delete from prive.koppelcodes where verloopt < now() - interval '1 day';
  delete from prive.pogingen where tijd < now() - interval '1 day';
  delete from public.logboek where tijd < now() - interval '2 years';
  delete from public.leer_events where tijd < now() - interval '2 years';
  delete from prive.proef_gebruikt where tijd < now() - interval '2 years';
  delete from prive.proef_rekeningen where tijd < now() - interval '2 years';
  select prive.tpa_snoeien();
  select prive.namen_wissen();
$$;
revoke all on function prive.opruimen() from anon, authenticated, public;
