-- Op Niveau · scholen zonder e-mailadressen: docentcode per groep, kwaliteitscode per school, bestuurscode per bestuur.
-- © 2026 Op Niveau. Alle rechten voorbehouden.
--
-- Besluit Sander (3-12 en 8-12-2026): nergens persoonsgegevens. Leerkrachten, directie, intern begeleider en bestuur
-- loggen daarom niet in met een e-mailadres, maar met een code:
--   docentcode     één per groep (klas): ziet alleen die groep
--   kwaliteitscode één per school, voor directie, intern begeleider en kwaliteitsmedewerker: alle groepen, alleen lezen
--   bestuurscode   één per bestuur: alleen totalen per school, nooit groepen of leerlingen
-- Van elke code staat alleen de SHA-256-hash in de database (net als de inlogcodes van leerlingen).

create table public.besturen (
  id         uuid primary key default gen_random_uuid(),
  naam       text not null check (char_length(btrim(naam)) between 2 and 80 and naam !~ '[<>"&]'),
  code_hash  text unique,
  aangemaakt timestamptz not null default now()
);
alter table public.besturen enable row level security;

-- prefix: de twee letters op de kaartjes van de school (KU = De Kerkuil). Zo weet de app bij welke school een kaartje hoort.
alter table public.scholen
  add column bestuur_id uuid references public.besturen(id) on delete set null,
  add column prefix text unique check (prefix ~ '^[A-Z]{2}$');
create index on public.scholen(bestuur_id);

create table prive.school_codes (
  code_hash  text primary key,
  school_id  uuid not null references public.scholen(id) on delete cascade,
  soort      text not null check (soort in ('docent', 'kwaliteit')),
  klas_id    uuid references public.klassen(id) on delete cascade,
  aangemaakt timestamptz not null default now(),
  gebruikt   timestamptz,
  check ((soort = 'docent') = (klas_id is not null))
);
create index on prive.school_codes(school_id);
alter table prive.school_codes enable row level security;
revoke all on public.besturen from anon, authenticated;
revoke all on prive.school_codes from anon, authenticated;
