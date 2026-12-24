-- Getypte tekst ('gegeven') hoort niet letterlijk op de server (keuring 16 GV-06, 24-12-2026, Rek PR 294).
-- Zelfde witte lijst als gegevenVeiligServer in _shared/regels.js en gegevenVeilig in de app:
-- keuzevorm (mc, koppel, volgorde, tik, twee): onze eigen keuzetekst, kort en zonder contactgegevens;
-- elke andere vorm: alleen een kaal getal (max 6 cijfers, eventueel met een gewone eenheid), tekst die bijna gelijk is aan
-- 'juist' (spelfout), het eigen oordeel bij v3, of "zin N: " plus zo'n deel. De rest wordt "[eigen antwoord, N tekens]".
-- Wat er al staat, wordt in de nachtelijke prive.opruimen() (via prive.namen_wissen) schoongemaakt (alleen rijen waarin "gegeven" voorkomt).

create or replace function prive.woord_afstand(a text, b text) returns int
language plpgsql immutable set search_path = '' as $$
declare v int[]; p int; t int; i int; j int; la int := char_length(a); lb int := char_length(b);
begin
  if abs(la - lb) > 3 then return 99; end if;
  v := array(select generate_series(0, lb));
  for i in 1..la loop
    p := v[1]; v[1] := i;
    for j in 1..lb loop
      t := v[j + 1];
      v[j + 1] := least(v[j + 1] + 1, v[j] + 1, p + case when substr(a, i, 1) = substr(b, j, 1) then 0 else 1 end);
      p := t;
    end loop;
  end loop;
  return v[lb + 1];
end $$;

create or replace function prive.gegeven_maskeer(g text) returns text
language plpgsql immutable set search_path = '' as $$
declare t text := g; m text[];
begin
  t := regexp_replace(t, '[^\s@]*@[^\s@]*', '[weggelaten]', 'g');
  t := regexp_replace(t, '(https?://|www\.)\S+', '[weggelaten]', 'gi');
  t := regexp_replace(t, '\y[\w-]+\.[a-z]{2,}\y\S*', '[weggelaten]', 'gi');
  t := regexp_replace(t, '\y\d{4}\s?[A-Za-z]{2}\y', '[weggelaten]', 'g');
  t := regexp_replace(t, '\y\d{1,2}\s*[-/.]\s*\d{1,2}\s*[-/.]\s*\d{2,4}\y', '[weggelaten]', 'g');
  t := regexp_replace(t, '\y\d{1,2}\s+(jan|feb|maa|mrt|apr|mei|jun|jul|aug|sep|okt|nov|dec)\w*\s+\d{2,4}\y', '[weggelaten]', 'gi');
  for m in select regexp_matches(t, '(\+?\d[\d\s-]{6,}\d)', 'g') loop
    if char_length(regexp_replace(m[1], '\D', '', 'g')) >= 8 then t := replace(t, m[1], '[weggelaten]'); end if;
  end loop;
  return left(t, 40);
end $$;

create or replace function prive.gegeven_veilig(g0 text, vorm text, juist text) returns text
language plpgsql immutable set search_path = '' as $$
declare g text; pre text := ''; t text; eenh text := ''; u text; j text; zm text[]; o text;
begin
  if g0 is null then return null; end if;
  g := btrim(regexp_replace(g0, '\s+', ' ', 'g'));
  if g = '' then return ''; end if;
  if g ~ '^\[eigen antwoord(, \d+ tekens)?\]$' then return g; end if;
  if vorm in ('mc', 'koppel', 'volgorde', 'tik', 'twee') then return prive.gegeven_maskeer(g); end if;
  if vorm = 'v3' then
    o := split_part(g, ' · ', 1);
    return case when o ~ '^Eigen aanpak: (goed|bijna|nog niet)$' then o else '[eigen antwoord, ' || char_length(g) || ' tekens]' end;
  end if;
  t := g;
  zm := regexp_match(g, '^(zin \d{1,2}: ?)(.*)$');
  if zm is not null then pre := zm[1]; t := btrim(zm[2]); end if;
  foreach u in array array['mm','cm','dm','m','km','mm²','cm²','dm²','m²','km²','ha','mm³','cm³','dm³','m³','ml','cl','dl','l','mg','g','kg','ton','s','sec','min','uur','u','h','°C','€','%','km/u','km/h','m/s'] loop
    if right(t, char_length(u) + 1) = ' ' || u then eenh := ' ' || u; t := btrim(left(t, char_length(t) - char_length(eenh))); exit; end if;
  end loop;
  if t <> '' and t ~ '^[-+]?[\d\s.,:/%€()=x×·-]+$' and char_length(regexp_replace(t, '\D', '', 'g')) <= 6 then
    return prive.gegeven_maskeer(pre || t || eenh);
  end if;
  j := lower(btrim(regexp_replace(regexp_replace(coalesce(juist, ''), '<[^>]+>', ' ', 'g'), '\s+', ' ', 'g')));
  if t <> '' and char_length(t) <= 60 and j <> ''
     and prive.woord_afstand(lower(t), j) <= least(3, greatest(1, char_length(j) / 2)) then
    return prive.gegeven_maskeer(pre || t);
  end if;
  return pre || '[eigen antwoord, ' || char_length(t) || ' tekens]';
end $$;

create or replace function prive.gegeven_schoon(j jsonb, diepte int default 0) returns jsonb
language plpgsql immutable set search_path = '' as $$
begin
  if j is null or jsonb_typeof(j) not in ('object', 'array') or diepte > 12 then return j; end if;
  if jsonb_typeof(j) = 'array' then
    return (select coalesce(jsonb_agg(prive.gegeven_schoon(a.v, diepte + 1) order by a.i), '[]'::jsonb)
            from jsonb_array_elements(j) with ordinality a(v, i));
  end if;
  return (select coalesce(jsonb_object_agg(e.key,
            case when e.key = 'gegeven' and jsonb_typeof(e.value) = 'string'
                   then to_jsonb(prive.gegeven_veilig(e.value #>> '{}', j ->> 'vorm', j ->> 'juist'))
                 when jsonb_typeof(e.value) in ('object', 'array') then prive.gegeven_schoon(e.value, diepte + 1)
                 else e.value end), '{}'::jsonb)
          from jsonb_each(j) e);
end $$;

create or replace function prive.gegeven_wissen() returns void
language sql security definer set search_path = '' as $$
  update public.voortgang t set staat = s.n
    from (select kind_id, app, prive.gegeven_schoon(staat) n from public.voortgang where staat::text like '%"gegeven"%') s
   where t.kind_id = s.kind_id and t.app = s.app and t.staat is distinct from s.n;
  update public.leerling_voortgang t set staat = s.n
    from (select leerling_id, app, prive.gegeven_schoon(staat) n from public.leerling_voortgang where staat::text like '%"gegeven"%') s
   where t.leerling_id = s.leerling_id and t.app = s.app and t.staat is distinct from s.n;
  update public.leer_events t set data = s.n
    from (select id, prive.gegeven_schoon(data) n from public.leer_events where data::text like '%"gegeven"%') s
   where t.id = s.id and t.data is distinct from s.n;
  update public.leerling_events t set data = s.n
    from (select id, prive.gegeven_schoon(data) n from public.leerling_events where data::text like '%"gegeven"%') s
   where t.id = s.id and t.data is distinct from s.n;
$$;

revoke all on function prive.woord_afstand(text, text) from anon, authenticated, public;
revoke all on function prive.gegeven_maskeer(text) from anon, authenticated, public;
revoke all on function prive.gegeven_veilig(text, text, text) from anon, authenticated, public;
revoke all on function prive.gegeven_schoon(jsonb, int) from anon, authenticated, public;
revoke all on function prive.gegeven_wissen() from anon, authenticated, public;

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
  select prive.gegeven_wissen();
$$;
revoke all on function prive.namen_wissen() from anon, authenticated, public;
