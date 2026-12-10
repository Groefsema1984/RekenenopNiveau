-- Weekrapporten en ijkmomenten (10-12-2026).
-- Elke week één momentopname per leerling per vak: niveau, procent op weg en oefendagen. Alleen getallen, geen naam.
-- Daarmee kan de leerkracht een weekrapport maken en de schoolleiding een rapport per vier weken en per ijkmoment.
-- Wordt mee gewist met de leerling (on delete cascade).
create table if not exists public.leerling_week (
  leerling_id uuid not null references public.leerlingen(id) on delete cascade,
  app         text not null check (app in ('rekenen','taal','lezen','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap')),
  week        date not null,                     -- maandag van de week
  n           smallint not null check (n between 1 and 12),
  p           smallint not null default 0 check (p between 0 and 100),
  od          integer not null default 0 check (od >= 0),
  primary key (leerling_id, app, week)
);
alter table public.leerling_week enable row level security;
revoke all on public.leerling_week from anon, authenticated;

-- IJkmomenten per school: de schoolleiding kiest zelf de momenten (bijv. begin, midden en eind van het schooljaar).
-- Vorm: [{"titel":"Begin schooljaar","datum":"2026-09-14"}, ...], hooguit 8.
alter table public.scholen add column if not exists ijkmomenten jsonb not null default '[]'::jsonb;
