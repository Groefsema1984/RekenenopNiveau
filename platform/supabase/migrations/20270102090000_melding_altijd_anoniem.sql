-- Melding altijd anoniem (kwaliteitscontrole 31, expert-ict:4; privacy 19): ook een gekoppeld kind meldt
-- "Klopt deze vraag niet?" voortaan via prive.meldingen, zonder account, kind of tijdstip. Om een vraag toch vanzelf
-- uit te zetten als meer mensen hem melden, zonder kindnummer:
--   net    = onleesbare code van het netwerk van die dag (HMAC met de dagsleutel, die de volgende dag weg is).
--            Na hooguit 2 dagen gewist (hieronder en bij elke melding), dus niet aan latere meldingen te koppelen.
--   eerste = waar als dit netwerk deze vraag die dag nog niet meldde. Zo telt drukken op meer apparaten of
--            steeds opnieuw van één netwerk maar één keer per dag.
--   juist  = het goede antwoord zoals de app het toonde (vraaginhoud, geen kindgegeven), voor de maandcontrole.
alter table prive.meldingen add column if not exists net text check (net ~ '^[0-9a-f]{16}$');
alter table prive.meldingen add column if not exists eerste boolean not null default true;
alter table prive.meldingen add column if not exists juist text check (length(juist) <= 120);

create or replace function prive.opruimen() returns void
language sql security definer set search_path = '' as $$
  delete from prive.koppelcodes where verloopt < now() - interval '1 day';
  delete from prive.pogingen where tijd < now() - interval '1 day';
  delete from public.logboek where tijd < now() - interval '2 years';
  delete from public.leer_events where tijd < now() - interval '2 years';
  delete from public.kind_week where week < current_date - interval '2 years';
  delete from prive.proef_gebruikt where tijd < now() - interval '2 years';
  delete from prive.proef_rekeningen where tijd < now() - interval '2 years';
  select prive.tpa_snoeien();
  select prive.namen_wissen();
  delete from prive.examencodes where verloopt < now() - interval '1 day';
  update prive.meldingen set gegeven = null where gegeven is not null and tijd < current_date - 90;
  update prive.meldingen set net = null where net is not null and tijd < current_date - 1;
  delete from prive.dagsleutels where dag < current_date;
$$;
revoke all on function prive.opruimen() from anon, authenticated, public;
