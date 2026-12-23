-- Pabo op Niveau: tweede privacyherstel na de keuringen van 22-12-2026 (G1, N4, B10, G6).
-- * Het groepsoverzicht is klein gebouwd (zie handlers.js): per toets alleen het aantal actieve studenten (keuze Sander 23-12), op tientallen,
--   vanaf 20 studenten, hooguit één keer per week opnieuw berekend. Een student telt pas mee als zijn token minstens
--   7 dagen bestaat (sinds). De momentopname bewaart geen gegevens per student meer (vingers blijft leeg) en is hooguit
--   7 dagen oud (berekend); daarna gooit de nacht hem weg.
-- * Bewaren (keuring 23-12): gegevens van het groepsoverzicht gaan na 30 dagen zonder update weg (was 180).
-- * Tellers (B10): bijgewerkt per vraag en per band. Na 5 jaar zonder nieuwe antwoorden gaan ze weg.
alter table prive.pabo_groepstand add column if not exists sinds date not null default current_date;
alter table prive.pabo_groepoverzicht add column if not exists berekend date not null default current_date;
alter table prive.pabo_vraagtellingen add column if not exists bijgewerkt date not null default current_date;
alter table prive.pabo_ijking add column if not exists bijgewerkt date not null default current_date;
-- oude vingers bevatten scores: weggooien, het overzicht wordt bij de volgende keer kijken opnieuw berekend
delete from prive.pabo_groepoverzicht;

create or replace function prive.pabo_opruimen() returns void
language sql security definer set search_path = '' as $$
  delete from prive.pabo_groepstand where dag < current_date - 30;
  delete from prive.pabo_groepoverzicht where berekend < current_date - 7;
  update prive.pabo_groepoverzicht o set vingers = (select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from jsonb_each(o.vingers) as e(k, v)
    where exists (select 1 from prive.pabo_groepstand s where s.groep_id = o.groep_id and s.student = e.k));
  delete from prive.pabo_groepen where not actief and uit < current_date - 365;
  delete from prive.pabo_vraagtellingen where bijgewerkt < current_date - interval '5 years';
  delete from prive.pabo_ijking where bijgewerkt < current_date - interval '5 years';
$$;
revoke all on function prive.pabo_opruimen() from anon, authenticated, public;

do $$
begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    raise warning 'pg_cron ontbreekt: prive.pabo_opruimen() draait niet vanzelf';
  end if;
end $$;
