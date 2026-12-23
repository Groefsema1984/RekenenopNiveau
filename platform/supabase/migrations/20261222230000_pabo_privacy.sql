-- Pabo op Niveau: privacyherstel na de keuring van 22-12-2026 (G1-G6).
-- * Het groepsoverzicht wordt hooguit één keer per dag ververst, en alleen als er minstens 3 studenten veranderd zijn.
--   De momentopname staat hier: alleen afgeronde totalen (data) en per student een vingerafdruk van de scores (vingers),
--   onder dezelfde HMAC als in pabo_groepstand. Zo verraadt een verschil tussen twee keer kijken niet wat één student deed.
-- * Een uitgezette groep onthoudt de datum (uit). Uitzetten wist meteen alle standen; de groep zelf gaat na 1 jaar weg.
-- * Wissen na 180 dagen gebeurt elke nacht (pg_cron), niet meer toevallig bij een verzoek.
-- Er stonden nog geen echte groepen in de database: de codes met de oude sha256 hoeven niet omgezet te worden.
alter table prive.pabo_groepen add column if not exists uit date;

create table if not exists prive.pabo_groepoverzicht (
  groep_id integer primary key references prive.pabo_groepen(id) on delete cascade,
  dag      date not null,
  data     jsonb not null,
  vingers  jsonb not null
);
alter table prive.pabo_groepoverzicht enable row level security;
revoke all on prive.pabo_groepoverzicht from anon, authenticated;

create or replace function prive.pabo_opruimen() returns void
language sql security definer set search_path = '' as $$
  delete from prive.pabo_groepstand where dag < current_date - 180;
  delete from prive.pabo_groepoverzicht where dag < current_date - 180;
  delete from prive.pabo_groepen where not actief and uit < current_date - 365;
$$;
revoke all on function prive.pabo_opruimen() from anon, authenticated, public;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('opniveau-pabo-opruimen', '37 3 * * *', 'select prive.pabo_opruimen()');
  end if;
end $$;
