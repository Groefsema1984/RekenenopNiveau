-- Getypte tekst ('gegeven') hoort niet letterlijk op de server (keuring 16 GV-06, GV2 en GV3, 24-12-2026, Rek PR 294).
-- Letterlijk dezelfde witte lijst als gegevenSchoon in _shared/regels.js en in de app (adaptief.js). Op de lijst staan: een getal
-- of som met hooguit 6 cijfers, eventueel met een gewone eenheid (geen datum); "zin N" of "stap N" met daarachter zo'n waarde;
-- één letter A-F; een rijtje korte tekens ("A-2, B-1", "1 → 3 → 2"; hooguit 8 cijfers, geen voorloopnul); ja, nee, waar,
-- niet waar, goed, fout; "Eigen aanpak: goed|bijna|nog niet"; en precies één woord (alleen letters, hooguit één koppelteken,
-- geen hoofdletter midden in het woord, hooguit 20 letters) dat op het goede antwoord ('juist' naast 'gegeven') lijkt:
-- het hele goede antwoord of een woord daaruit van minstens 3 letters, lengteverschil ≤ 1 (≤ 2 bij 8+ letters), Levenshtein
-- 0 (3 letters), ≤ 1 (4), ≤ 2 (5-7) of ≤ 3 (8+). Zonder 'juist' nooit; een woord van de stoplijst nooit (GV4-01/04).
-- Al het andere wordt "[eigen antwoord, N tekens]".
-- Alleen maskeren, nooit verwijderen: goed/fout, leerdoel, tijd, scores en alle andere velden blijven zoals ze zijn.
-- Bewust (GV3-06): oude keuzeteksten van meer dan één woord worden ook gemaskeerd; die oude diagnoses gaan verloren.
-- De migratie maakt alles wat er al staat meteen schoon. De eerste nacht daarna nog één keer alles (GV3-07: een event dat
-- tussen migratie en uitrol van de serverfuncties binnenkwam); daarna elke nacht alleen wat de laatste 2 dagen veranderde.

drop function if exists prive.gegeven_veilig(text, text, text);
drop function if exists prive.gegeven_maskeer(text);
drop function if exists prive.woord_afstand(text, text);
drop function if exists prive.gegeven_op_lijst(text);
drop function if exists prive.gegeven_veilig(text);
drop function if exists prive.gegeven_json(jsonb);

-- Kleine letters zonder afhankelijkheid van de taalinstelling van de database (zelfde tabel als gegevenKlein in de app).
create or replace function prive.gegeven_klein(t text) returns text
language sql immutable set search_path = '' as $$
  select translate(t, 'ABCDEFGHIJKLMNOPQRSTUVWXYZÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝÞ', 'abcdefghijklmnopqrstuvwxyzàáâãäåæçèéêëìíîïðñòóôõöøùúûüýþ')
$$;

-- Levenshtein-afstand (per teken).
create or replace function prive.gegeven_afstand(a text, b text) returns int
language plpgsql immutable set search_path = '' as $$
declare la int := char_length(a); lb int := char_length(b); v int[]; w int[]; i int; j int;
begin
  if la = 0 then return lb; end if;
  if lb = 0 then return la; end if;
  v := array(select generate_series(0, lb));
  for i in 1..la loop
    w := array[i];
    for j in 1..lb loop
      w := w || least(v[j + 1] + 1, w[j] + 1, v[j] + case when substr(a, i, 1) = substr(b, j, 1) then 0 else 1 end);
    end loop;
    v := w;
  end loop;
  return v[lb + 1];
end $$;

-- 'juist' uit de json naast 'gegeven' als tekst (zelfde als gegevenJuist).
create or replace function prive.gegeven_juist(j jsonb) returns text
language sql immutable set search_path = '' as $$
  select case
    when j is null or jsonb_typeof(j) in ('null', 'object') then ''
    when jsonb_typeof(j) = 'string' then j #>> '{}'
    when jsonb_typeof(j) = 'array' then coalesce((select string_agg(case when jsonb_typeof(x.e) in ('object', 'array', 'null') then ''
                                                                         when jsonb_typeof(x.e) = 'string' then x.e #>> '{}'
                                                                         else x.e::text end, ' ' order by x.i)
                                                  from jsonb_array_elements(j) with ordinality x(e, i)), '')
    else j::text end
$$;

-- Lijkt één woord op het goede antwoord of op een woord daaruit?
create or replace function prive.gegeven_lijkt(w text, juist text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare j text; x text; n int; tol int;
begin
  j := btrim(regexp_replace(prive.gegeven_klein(regexp_replace(coalesce(juist, ''), '<[^>]+>', ' ', 'g')), '\s+', ' ', 'g'));
  if j = '' then return false; end if;
  x := prive.gegeven_klein(w); n := char_length(w);
  tol := case when n <= 3 then 0 when n <= 4 then 1 when n <= 7 then 2 else 3 end;
  if x = any (array['gepest', 'geslagen', 'mishandeld', 'misbruikt', 'geschopt', 'bedreigd']) then return false; end if;
  return exists (select 1 from (select j as c union all select regexp_split_to_table(j, '[^a-zß-öø-ÿĀ-ž-]+')) s
                 where char_length(s.c) >= 3 and abs(char_length(s.c) - n) <= case when n >= 8 then 2 else 1 end
                   and prive.gegeven_afstand(x, s.c) <= tol);
end $$;

create or replace function prive.gegeven_op_lijst(t text, juist text default null) returns text
language plpgsql immutable set search_path = '' as $$
declare k text := t; e text := ''; u text; v3 text[]; cijfers int;
begin
  if t ~ '\d{1,2}\s*[-/.]\s*\d{1,2}\s*[-/.]\s*\d{2,4}' then return null; end if;
  if t ~ '^[A-Fa-f]$' then return upper(t); end if;
  if t ~* '^(ja|nee|waar|niet waar|goed|fout)$' then return lower(t); end if;
  v3 := regexp_match(t, '^Eigen aanpak: (goed|bijna|nog niet)( · .*)?$');
  if v3 is not null then return 'Eigen aanpak: ' || v3[1]; end if;
  foreach u in array array['millimeter','centimeter','kilometer','milliliter','kilogram','seconden','procent','minuten','seconde','graden','meter','liter','gram','kilo','euro','cent','minuut','dagen','weken','jaar','keer','stuks','g/cm³','km/u','km/h','m/s','mm²','cm²','dm²','km²','mm³','cm³','dm³','kWh','ton','sec','min','uur','dag','°C','m²','m³','mm','cm','dm','km','ha','ml','cl','dl','mg','kg','kW','kN','Pa','Hz','dB','m','l','g','s','u','h','N','W','V','J','€','%'] loop
    if right(k, char_length(u) + 1) = ' ' || u then e := ' ' || u; k := left(k, char_length(k) - char_length(e)); exit; end if;
    if char_length(k) > char_length(u) and right(k, char_length(u)) = u and left(k, char_length(k) - char_length(u)) ~ '\d$' then
      e := u; k := left(k, char_length(k) - char_length(u)); exit;
    end if;
  end loop;
  k := btrim(k); cijfers := char_length(regexp_replace(k, '\D', '', 'g'));
  if k <> '' and k ~ '^[-+]?[\d\s.,:/%€()=x×·-]+$' and cijfers between 1 and 6 then return left(k || e, 40); end if;
  if t ~ '^([A-Ha-h]|[1-9]\d?|0)(\s*[,;→>–-]\s*([A-Ha-h]|[1-9]\d?|0))+$' and char_length(regexp_replace(t, '\D', '', 'g')) <= 8 then return left(t, 40); end if;
  if char_length(t) <= 20 and t ~ '^[A-Za-zÀ-ÖØ-öø-ÿĀ-ž][a-zß-öø-ÿĀ-ž]*(-[A-Za-zÀ-ÖØ-öø-ÿĀ-ž][a-zß-öø-ÿĀ-ž]*)?$' and prive.gegeven_lijkt(t, juist) then return t; end if;
  return null;
end $$;

create or replace function prive.gegeven_veilig(g0 text, juist text default null) returns text
language plpgsql immutable set search_path = '' as $$
declare g text; z text[]; r text; w text;
begin
  if g0 is null then return null; end if;
  g := btrim(regexp_replace(g0, '\s+', ' ', 'g'));
  if g = '' then return ''; end if;
  if g ~ '^((zin|stap) \d{1,2}: )?(\[eigen antwoord(, \d+ tekens)?\]|\[weggelaten\])$' or g = '(niet gemaakt)' then return g; end if;
  z := regexp_match(g, '^(zin|stap) (\d{1,2}):? ?(.*)$');
  if z is not null then
    r := btrim(z[3]);
    if r = '' then return z[1] || ' ' || z[2]; end if;
    w := prive.gegeven_op_lijst(r, juist);
    return z[1] || ' ' || z[2] || ': ' || coalesce(w, '[eigen antwoord, ' || char_length(r) || ' tekens]');
  end if;
  w := prive.gegeven_op_lijst(g, juist);
  return coalesce(w, '[eigen antwoord, ' || char_length(g) || ' tekens]');
end $$;

-- 'gegeven' als json: een string door de witte lijst; een rijtje getallen of korte tekens blijft; iets anders wordt een plek.
create or replace function prive.gegeven_json(v jsonb, juist text default null) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare t text;
begin
  if v is null or jsonb_typeof(v) in ('null', 'number', 'boolean') then return v; end if;
  if jsonb_typeof(v) = 'string' then return to_jsonb(prive.gegeven_veilig(v #>> '{}', juist)); end if;
  if jsonb_typeof(v) = 'array' then
    if not exists (select 1 from jsonb_array_elements(v) x(e)
                   where not (jsonb_typeof(x.e) = 'number' or (jsonb_typeof(x.e) = 'string' and (x.e #>> '{}') ~ '^([A-Ha-h]|[1-9]\d?|0)$'))) then
      return v;
    end if;
    t := (select string_agg(case when jsonb_typeof(x.e) = 'string' then x.e #>> '{}' else x.e::text end, ', ' order by x.i)
          from jsonb_array_elements(v) with ordinality x(e, i));
    return to_jsonb('[eigen antwoord, ' || char_length(coalesce(t, '')) || ' tekens]');
  end if;
  return to_jsonb('[eigen antwoord]'::text);
end $$;

-- Overal waar 'gegeven' staat, ook genest. Dieper dan 12 lagen: de waarde gaat weg (net als op de server).
create or replace function prive.gegeven_schoon(j jsonb, diepte int default 0) returns jsonb
language plpgsql immutable set search_path = '' as $$
begin
  if j is null or jsonb_typeof(j) not in ('object', 'array') then return j; end if;
  if jsonb_typeof(j) = 'array' then
    return (select coalesce(jsonb_agg(case when jsonb_typeof(a.v) in ('object', 'array')
                                            then case when diepte > 12 then 'null'::jsonb else prive.gegeven_schoon(a.v, diepte + 1) end
                                            else a.v end order by a.i), '[]'::jsonb)
            from jsonb_array_elements(j) with ordinality a(v, i));
  end if;
  return (select coalesce(jsonb_object_agg(e.key,
            case when e.key = 'gegeven' then prive.gegeven_json(e.value, prive.gegeven_juist(j -> 'juist'))
                 else prive.gegeven_schoon(e.value, diepte + 1) end), '{}'::jsonb)
          from jsonb_each(j) e
          where not (diepte > 12 and e.key <> 'gegeven' and jsonb_typeof(e.value) in ('object', 'array')));
end $$;

-- alles = true: alle rijen (eenmalig, bij deze migratie). Anders alleen rijen die de laatste 2 dagen veranderden.
create or replace function prive.gegeven_wissen(alles boolean default false) returns void
language sql security definer set search_path = '' as $$
  update public.voortgang t set staat = s.n
    from (select kind_id, app, prive.gegeven_schoon(staat) n from public.voortgang
          where staat::text like '%"gegeven"%' and (alles or bijgewerkt > now() - interval '2 days')) s
   where t.kind_id = s.kind_id and t.app = s.app and t.staat is distinct from s.n;
  update public.leerling_voortgang t set staat = s.n
    from (select leerling_id, app, prive.gegeven_schoon(staat) n from public.leerling_voortgang
          where staat::text like '%"gegeven"%' and (alles or bijgewerkt > now() - interval '2 days')) s
   where t.leerling_id = s.leerling_id and t.app = s.app and t.staat is distinct from s.n;
  update public.leer_events t set data = s.n
    from (select id, prive.gegeven_schoon(data) n from public.leer_events
          where data::text like '%"gegeven"%' and (alles or tijd > now() - interval '2 days')) s
   where t.id = s.id and t.data is distinct from s.n;
  update public.leerling_events t set data = s.n
    from (select id, prive.gegeven_schoon(data) n from public.leerling_events
          where data::text like '%"gegeven"%' and (alles or tijd > now() - interval '2 days')) s
   where t.id = s.id and t.data is distinct from s.n;
$$;

revoke all on function prive.gegeven_klein(text) from anon, authenticated, public;
revoke all on function prive.gegeven_afstand(text, text) from anon, authenticated, public;
revoke all on function prive.gegeven_juist(jsonb) from anon, authenticated, public;
revoke all on function prive.gegeven_lijkt(text, text) from anon, authenticated, public;
revoke all on function prive.gegeven_op_lijst(text, text) from anon, authenticated, public;
revoke all on function prive.gegeven_veilig(text, text) from anon, authenticated, public;
revoke all on function prive.gegeven_json(jsonb, text) from anon, authenticated, public;
revoke all on function prive.gegeven_schoon(jsonb, int) from anon, authenticated, public;
revoke all on function prive.gegeven_wissen(boolean) from anon, authenticated, public;

create table if not exists prive.eenmalig (sleutel text primary key, op timestamptz not null default now());
revoke all on table prive.eenmalig from anon, authenticated, public;

-- De nachtelijke opruiming roept prive.namen_wissen() aan; die wist nu ook getypte tekst (opruimen zelf blijft ongewijzigd).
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
  -- GV3-07: de eerste nacht na de uitrol nog één keer alles, daarna alleen de laatste 2 dagen.
  select prive.gegeven_wissen(not exists (select 1 from prive.eenmalig where sleutel = 'gegeven_na_uitrol'));
  insert into prive.eenmalig (sleutel) values ('gegeven_na_uitrol') on conflict (sleutel) do nothing;
$$;
revoke all on function prive.namen_wissen() from anon, authenticated, public;

-- Meteen alles wat er al staat (GV2-08), niet pas vannacht.
select prive.gegeven_wissen(true);
