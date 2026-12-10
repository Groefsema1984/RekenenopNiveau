-- Begrijpend Lezen op het scholenplatform (10-12-2026): een school kan 'lezen' gebruiken, leerlingen loggen in met hun kaartje.
-- Dezelfde lijst vakken als in de rest van het platform; 'lezen' stond hier nog niet bij.
alter table public.scholen drop constraint if exists scholen_apps_check;
alter table public.scholen add constraint scholen_apps_check check (apps <@ array['rekenen','taal','lezen','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap']::text[]);
alter table public.klas_instellingen drop constraint if exists klas_instellingen_app_check;
alter table public.klas_instellingen add constraint klas_instellingen_app_check check (app in ('rekenen','taal','lezen','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap'));
alter table public.leerling_voortgang drop constraint if exists leerling_voortgang_app_check;
alter table public.leerling_voortgang add constraint leerling_voortgang_app_check check (app in ('rekenen','taal','lezen','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap'));
