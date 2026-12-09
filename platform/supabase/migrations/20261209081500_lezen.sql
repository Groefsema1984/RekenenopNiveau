-- Begrijpend Lezen op Niveau (op-niveau.nl/begrijpend-lezen/): los pakket, extra bij een ander pakket, in de staffel en in Compleet. © 2026 Op Niveau
alter table public.abonnementen drop constraint abonnementen_pakket_check;
alter table public.abonnementen add constraint abonnementen_pakket_check check (pakket in ('rekenen','taal','combi','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen','compleet'));
alter table public.betalingen drop constraint betalingen_pakket_check;
alter table public.betalingen add constraint betalingen_pakket_check check (pakket in ('rekenen','taal','combi','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen','compleet'));

-- extra modules: nu ook 'lezen'
alter table public.abonnementen drop constraint if exists abonnementen_extra_check;
alter table public.abonnementen add constraint abonnementen_extra_check check (extra <@ array['woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen']::text[]);

alter table public.voortgang drop constraint voortgang_app_check;
alter table public.voortgang add constraint voortgang_app_check check (app in ('rekenen','taal','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen'));
alter table public.leer_events drop constraint leer_events_app_check;
alter table public.leer_events add constraint leer_events_app_check check (app in ('rekenen','taal','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen'));
alter table prive.koppelcodes drop constraint koppelcodes_app_check;
alter table prive.koppelcodes add constraint koppelcodes_app_check check (app in ('rekenen','taal','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen'));
