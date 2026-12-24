-- Examen onder toezicht (Typen, 24-12-2026): de leerkracht maakt een examencode van 6 tekens voor de eigen groep en dit vak,
-- 2 uur geldig. Bewaard: alleen een HMAC van de code (servergeheim), de groep, het vak en de tijden; geen namen. Na een dag weg (nachtelijke opruiming).
create table prive.examencodes (
  hash     text primary key,
  klas_id  uuid not null references public.klassen(id) on delete cascade,
  app      text not null,
  verloopt timestamptz not null,
  gemaakt  timestamptz not null default now()
);
create index examencodes_klas on prive.examencodes(klas_id);
alter table prive.examencodes enable row level security;
revoke all on prive.examencodes from anon, authenticated, public;

-- welk leerlingnummer welk examen met welke code al heeft ingeleverd (één keer per code); gaat weg met de code
create table prive.examencode_gebruik (
  hash        text not null references prive.examencodes(hash) on delete cascade,
  leerling_id uuid not null references public.leerlingen(id) on delete cascade,
  soort       text not null,
  primary key (hash, leerling_id, soort)
);
alter table prive.examencode_gebruik enable row level security;
revoke all on prive.examencode_gebruik from anon, authenticated, public;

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
  delete from prive.examencodes where verloopt < now() - interval '1 day';
$$;
revoke all on function prive.opruimen() from anon, authenticated, public;
