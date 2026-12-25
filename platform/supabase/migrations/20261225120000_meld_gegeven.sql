-- Getypt antwoord bij een melding "Er zijn meer goede antwoorden" (Sander 25-12-2026: "kort en gefilterd";
-- keuring 16 MG-01 t/m MG-14 en privacy 19). Alleen in prive.meldingen, zonder koppeling: geen account, kind, IP of browser,
-- en alleen de datum (geen tijdstip) bij een rij met een getypt antwoord. De app en de server (meldGegeven in
-- _shared/regels.js) laten alleen woorden van de witte lijst door; hier staat de harde grens erbij: alleen kleine letters
-- (a-z en letters met accent), spatie, ' en -, 2 tot 30 tekens. Nooit in het openbare maandrapport, alleen in beheer
-- (tweestapsverificatie). Na 90 dagen wordt het gewist.
alter table prive.meldingen add column if not exists gegeven text
  check (gegeven is null or gegeven ~ '^[a-zà-öø-ÿ'' -]{2,30}$');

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
$$;
revoke all on function prive.opruimen() from anon, authenticated, public;
