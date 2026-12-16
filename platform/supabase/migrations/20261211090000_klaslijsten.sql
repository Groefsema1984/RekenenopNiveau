-- Klaslijst delen met een klascode (Topo op Niveau, 11-12-2026).
-- Een leerkracht kiest de plekken van een overhoring en krijgt een korte klascode; leerlingen typen die code in de app
-- en krijgen dezelfde lijst. Er is geen inlog en er staat niets van een persoon in: alleen plek-id's, een titel en een datum.
-- De code zelf bewaren we niet, alleen een vingerafdruk (hash). Na 30 dagen verloopt de lijst en ruimt de server hem op.
create table if not exists prive.klaslijsten (
  hash       text primary key,
  app        text not null default 'topo' check (app in ('topo')),
  titel      text not null check (char_length(titel) between 1 and 60),
  datum      text not null default '' check (datum = '' or datum ~ '^20\d\d-\d\d-\d\d$'),
  gebied     text not null check (gebied in ('nl','eu','wereld')),
  items      text[] not null check (cardinality(items) between 1 and 400),
  aangemaakt timestamptz not null default now(),
  verloopt   timestamptz not null
);
create index if not exists klaslijsten_verloopt on prive.klaslijsten(verloopt);
alter table prive.klaslijsten enable row level security;
revoke all on prive.klaslijsten from anon, authenticated;
