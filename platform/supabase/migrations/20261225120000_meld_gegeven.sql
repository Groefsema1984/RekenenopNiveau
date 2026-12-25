-- Getypt antwoord bij een melding "Er zijn meer goede antwoorden" (Sander 25-12-2026: "kort en gefilterd";
-- keuring 16 MG-01 t/m MG-14 en privacy 19). Alleen in prive.meldingen, zonder koppeling: geen account, kind, IP of browser,
-- en alleen de datum (geen tijdstip, ronde 3: bij elke melding). De app en de server (meldGegeven in
-- _shared/regels.js) laten alleen woorden van de witte lijst door; hier staat de harde grens erbij: alleen kleine letters
-- (a-z en letters met accent), spatie, ' en -, 2 tot 30 tekens. Nooit in het openbare maandrapport, alleen in beheer
-- (tweestapsverificatie). Na 90 dagen wordt het gewist.
alter table prive.meldingen add column if not exists gegeven text
  check (gegeven is null or gegeven ~ '^[a-zà-öø-ÿ'' -]{2,30}$');

-- Ronde 3 (keuring 16 + privacy 19): geen volgnummer en geen tijdstip meer bij een melding. Een volgnummer of tijdstip
-- kan een losse melding (met getypt antwoord) toch aan een gekoppelde gebeurtenis van hetzelfde moment koppelen.
-- id wordt een willekeurige uuid, tijd wordt alleen de datum (voor alle rijen). gekoppeld: de melding kwam van een
-- gekoppeld kind (zonder welk kind), telt mee voor het uitzetten van een vraag (R2-07).
alter table prive.meldingen drop constraint if exists meldingen_pkey;
alter table prive.meldingen alter column id drop default;
alter table prive.meldingen alter column id type uuid using gen_random_uuid();
alter table prive.meldingen alter column id set default gen_random_uuid();
alter table prive.meldingen add primary key (id);
drop sequence if exists prive.meldingen_id_seq;
alter table prive.meldingen alter column tijd drop default;
alter table prive.meldingen alter column tijd type date using tijd::date;
alter table prive.meldingen alter column tijd set default current_date;
alter table prive.meldingen add column if not exists gekoppeld boolean not null default false;
alter table prive.meldingen add constraint meldingen_gekoppeld_gegeven check (not gekoppeld or gegeven is not null);

-- Dagsleutel voor de rem tegen misbruik (dagRem in handlers.js): elke dag een nieuwe willekeurige sleutel, de dag erna
-- weggegooid. Zonder die sleutel is een rem-code niet terug te rekenen naar een IP-adres, ook niet met de vaste geheimen.
create table if not exists prive.dagsleutels (
  dag     date primary key,
  sleutel text not null check (sleutel ~ '^[0-9a-f]{64}$')
);
alter table prive.dagsleutels enable row level security;
revoke all on prive.dagsleutels from anon, authenticated;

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
  update prive.meldingen set gegeven = null, gekoppeld = false where gegeven is not null and tijd < current_date - 90;
  delete from prive.dagsleutels where dag < current_date;
$$;
revoke all on function prive.opruimen() from anon, authenticated, public;
