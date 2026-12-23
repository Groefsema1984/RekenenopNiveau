-- Op Niveau · maandcodes (Sander 23-12-2026): één code die veel gezinnen kunnen gebruiken (vrienden, of de ouders van een school).
-- © 2026 Op Niveau. Alle rechten voorbehouden.
--
-- Met een maandcode krijgt een nieuw account een maand Compleet op Niveau (alle vakken, alle kinderen).
-- Geen iDEAL, geen incasso: na de maand stopt het vanzelf. Elk account kan maar één maandcode gebruiken.
-- Geen persoonsgegevens: we bewaren alleen welk account welke code gebruikte (het account zelf is anoniem).
create table prive.maandcodes (
  code         text primary key check (code ~ '^[A-Z0-9]{4,16}$'),
  omschrijving text not null default '' check (char_length(omschrijving) <= 40),   -- bijvoorbeeld "vrienden" of de naam van een school
  dagen        int  not null default 30 check (dagen between 1 and 92),
  max          int  not null check (max between 1 and 5000),
  gebruikt     int  not null default 0 check (gebruikt >= 0),
  tot          timestamptz not null,                                                -- laatste moment waarop de code in te wisselen is
  actief       boolean not null default true,
  aangemaakt   timestamptz not null default now()
);
alter table prive.maandcodes enable row level security;
revoke all on prive.maandcodes from anon, authenticated;

create table prive.maandcode_gebruik (
  ouder_id  uuid primary key references public.ouders(id) on delete cascade,
  code      text not null references prive.maandcodes(code),
  op        timestamptz not null default now()
);
alter table prive.maandcode_gebruik enable row level security;
revoke all on prive.maandcode_gebruik from anon, authenticated;
