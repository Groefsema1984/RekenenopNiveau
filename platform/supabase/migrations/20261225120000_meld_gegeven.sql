-- Getypt antwoord bij een melding "Er zijn meer goede antwoorden" (Sander 25-12-2026: "kort en gefilterd";
-- keuring 16 en privacy 19). Alleen in prive.meldingen, zonder koppeling: geen account, kind, IP of browser.
-- De app en de server (meldGegeven in _shared/regels.js) laten het weg bij een cijfer, @, url of een woord met een
-- hoofdletter dat niet in de vraag of de opties staat; hier staat de harde grens erbij. Na 90 dagen wordt het gewist.
-- bij = aanvulling op een melding die al met een gekoppeld account binnenkwam (telt niet dubbel in het maandrapport).
alter table prive.meldingen add column if not exists gegeven text
  check (gegeven is null or (char_length(gegeven) between 1 and 30 and gegeven !~ '[0-9@]' and gegeven !~* '(https?:|www\.)'));
alter table prive.meldingen add column if not exists bij boolean not null default false;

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
  update prive.meldingen set gegeven = null where gegeven is not null and tijd < now() - interval '90 days';
  delete from prive.meldingen where bij and tijd < now() - interval '90 days';
$$;
revoke all on function prive.opruimen() from anon, authenticated, public;
