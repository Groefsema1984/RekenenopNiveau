-- Namen horen nooit op de server (anoniem door ontwerp), ook niet genest (keuring 23-12-2026, Rek PR 289).
-- Zelfde regel als zonderNamen in _shared/regels.js: bijnaam/voornaam/achternaam/eigenNaam (en Engelse varianten) overal weg,
-- 'naam'/'name' bovenaan en overal onder diplomas/diploma; sleutels eerst gelijkgetrokken (NFKC, onzichtbare tekens weg,
-- kleine letters); dieper dan 12 wordt weggegooid. Daarna eenmalig alle bewaarde staten en gebeurtenissen schoonmaken.
create or replace function prive.zonder_namen(j jsonb, diepte int default 0, met_naam boolean default true) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare r jsonb; k text; v jsonb; kv text; y jsonb;
begin
  if j is null or jsonb_typeof(j) not in ('object', 'array') then return j; end if;
  if diepte > 12 then return null; end if;
  if jsonb_typeof(j) = 'array' then
    r := '[]'::jsonb;
    for v in select a.value from jsonb_array_elements(j) a loop
      y := prive.zonder_namen(v, diepte + 1, met_naam and diepte > 0);
      if y is not null then r := r || jsonb_build_array(y); end if;
    end loop;
    return r;
  end if;
  r := '{}'::jsonb;
  for k, v in select e.key, e.value from jsonb_each(j) e loop
    kv := lower(regexp_replace(normalize(k, NFKC), '[\s\u00ad\u180e\u200b-\u200f\u2028-\u202f\u205f-\u206f\ufeff]', '', 'g'));
    continue when kv in ('eigennaam', 'bijnaam', 'voornaam', 'achternaam', 'roepnaam', 'nickname', 'firstname', 'lastname', 'fullname', '__proto__', 'constructor', 'prototype')
               or (met_naam and kv in ('naam', 'name'));
    y := prive.zonder_namen(v, diepte + 1, kv in ('diplomas', 'diploma') or (met_naam and diepte > 0));
    if y is not null then r := r || jsonb_build_object(k, y); end if;
  end loop;
  return r;
end $$;

update public.voortgang set staat = prive.zonder_namen(staat) where staat is distinct from prive.zonder_namen(staat);
update public.leerling_voortgang set staat = prive.zonder_namen(staat) where staat is distinct from prive.zonder_namen(staat);
update public.leer_events set data = prive.zonder_namen(data) where data is distinct from prive.zonder_namen(data);
update public.leerling_events set data = prive.zonder_namen(data) where data is distinct from prive.zonder_namen(data);
