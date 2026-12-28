-- Op Niveau · testvakken (Sander 28-12-2026): Digitaal en Economie alvast open voor een paar kinderen van één account, vóór de livegang.
-- © 2026 Op Niveau. Alle rechten voorbehouden.
-- Per kind aan of uit te zetten in beheer (tweestapsverificatie). Voor alle andere accounts verandert er niets.
-- Geen persoonsgegevens: alleen welk (anoniem) kind welk testvak heeft.
create table prive.testvakken (
  kind_id    uuid not null references public.kinderen(id) on delete cascade,
  app        text not null check (app in ('digitaal','economie')),
  aangemaakt timestamptz not null default now(),
  primary key (kind_id, app)
);
alter table prive.testvakken enable row level security;
revoke all on prive.testvakken from anon, authenticated;

-- Economie mag voortgang, antwoorden en een koppelcode bewaren. Het zit nog in geen enkel pakket en is dus nergens te koop.
alter table public.voortgang drop constraint voortgang_app_check;
alter table public.voortgang add constraint voortgang_app_check check (app in ('rekenen','taal','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen','digitaal','economie'));
alter table public.leer_events drop constraint leer_events_app_check;
alter table public.leer_events add constraint leer_events_app_check check (app in ('rekenen','taal','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen','digitaal','economie'));
alter table prive.koppelcodes drop constraint koppelcodes_app_check;
alter table prive.koppelcodes add constraint koppelcodes_app_check check (app in ('rekenen','taal','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap','lezen','digitaal','economie','alle'));
