-- Meldknop voor iedereen (Sander 14-12-2026): ook kinderen en ouders zonder gekoppelde app kunnen een vraag melden
-- ("Klopt deze vraag niet?"). Anoniem door ontwerp: geen account, geen IP-adres, geen browsergegevens en geen tekstveld.
-- Alleen de vraag zoals de app hem toonde, de gekozen reden en de tijd. Na 400 dagen gewist.
create table if not exists prive.meldingen (
  id     bigserial primary key,
  app    text not null check (app ~ '^[a-z-]{3,20}$'),
  vc     text not null check (vc ~ '^[a-z]{2}:[0-9a-z._:-]{1,40}$'),
  sj     text check (length(sj) <= 120),
  ld     text check (length(ld) <= 60),
  niv    text check (length(niv) <= 10),
  reden  text not null check (reden in ('antwoord', 'meer', 'taal', 'onduidelijk', 'werkt', 'teken', 'uitleg', 'anders')),
  vraag  text check (length(vraag) <= 400),
  opties text check (length(opties) <= 400),
  tijd   timestamptz not null default now()
);
create index if not exists meldingen_app_tijd on prive.meldingen (app, tijd);
alter table prive.meldingen enable row level security;
revoke all on prive.meldingen from anon, authenticated;
