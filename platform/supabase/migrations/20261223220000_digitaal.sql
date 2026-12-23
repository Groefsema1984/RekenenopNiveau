-- Op Niveau · nieuw vak Digitaal op Niveau (app 'digitaal', Sander 23-12-2026): los te kiezen en in Compleet.
-- © 2026 Op Niveau. Alle rechten voorbehouden.
-- Alleen de lijsten met toegestane waarden worden langer; er verandert niets aan bestaande rijen.
alter table public.abonnementen drop constraint abonnementen_pakket_check;
alter table public.abonnementen add constraint abonnementen_pakket_check check (pakket in ('rekenen','taal','combi','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen','digitaal','compleet'));
alter table public.betalingen drop constraint betalingen_pakket_check;
alter table public.betalingen add constraint betalingen_pakket_check check (pakket in ('rekenen','taal','combi','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen','digitaal','compleet'));
alter table public.abonnementen drop constraint abonnementen_extra_check;
alter table public.abonnementen add constraint abonnementen_extra_check check (extra <@ array['woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen','digitaal']::text[]);
alter table public.voortgang drop constraint voortgang_app_check;
alter table public.voortgang add constraint voortgang_app_check check (app in ('rekenen','taal','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen','digitaal'));
alter table public.leer_events drop constraint leer_events_app_check;
alter table public.leer_events add constraint leer_events_app_check check (app in ('rekenen','taal','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen','digitaal'));
alter table prive.koppelcodes drop constraint koppelcodes_app_check;
alter table prive.koppelcodes add constraint koppelcodes_app_check check (app in ('rekenen','taal','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen','digitaal','alle'));
alter table public.scholen drop constraint scholen_apps_check;
alter table public.scholen add constraint scholen_apps_check check (apps <@ array['rekenen','taal','lezen','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','digitaal']::text[]);
alter table public.leerling_voortgang drop constraint leerling_voortgang_app_check;
alter table public.leerling_voortgang add constraint leerling_voortgang_app_check check (app in ('rekenen','taal','lezen','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','digitaal'));
alter table public.klas_instellingen drop constraint klas_instellingen_app_check;
alter table public.klas_instellingen add constraint klas_instellingen_app_check check (app in ('rekenen','taal','lezen','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','digitaal'));
