-- Geschiedenis op Niveau: vijfde app, los pakket (zelfde prijs als Rekenen of Taal) of extra bij een ander pakket. © 2026 Op Niveau
alter table public.abonnementen drop constraint abonnementen_pakket_check;
alter table public.abonnementen add constraint abonnementen_pakket_check check (pakket in ('rekenen','taal','combi','woordjes','engels','geschiedenis'));
alter table public.betalingen drop constraint betalingen_pakket_check;
alter table public.betalingen add constraint betalingen_pakket_check check (pakket in ('rekenen','taal','combi','woordjes','engels','geschiedenis'));

-- extra modules: nu ook 'geschiedenis'
alter table public.abonnementen drop constraint if exists abonnementen_extra_check;
alter table public.abonnementen add constraint abonnementen_extra_check check (extra <@ array['woordjes','engels','geschiedenis']::text[]);

alter table public.voortgang drop constraint voortgang_app_check;
alter table public.voortgang add constraint voortgang_app_check check (app in ('rekenen','taal','woordjes','engels','geschiedenis'));
alter table public.leer_events drop constraint leer_events_app_check;
alter table public.leer_events add constraint leer_events_app_check check (app in ('rekenen','taal','woordjes','engels','geschiedenis'));
alter table prive.koppelcodes drop constraint koppelcodes_app_check;
alter table prive.koppelcodes add constraint koppelcodes_app_check check (app in ('rekenen','taal','woordjes','engels','geschiedenis'));
