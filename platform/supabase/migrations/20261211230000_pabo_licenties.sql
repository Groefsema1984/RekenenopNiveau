-- Op Niveau · Pabo op Niveau: losse licentie voor studenten (Sander 11-12-2026: €39, 12 maanden).
-- © 2026 Op Niveau. Alle rechten voorbehouden.
--
-- De student heeft geen account. Hij betaalt eenmalig met iDEAL en krijgt een licentiecode (XXXX-XXXX).
-- Geen persoonsgegevens: alleen hashes (van het kopersgeheim, de code en de apparaat-id's), het Mollie-betaalnummer,
-- het bedrag, de stand en data. Wie de licentie kocht weten we niet.
create table prive.pabo_licenties (
  id          uuid primary key default gen_random_uuid(),
  koper_hash  text not null unique,                 -- sha256 van het geheim dat alleen de browser van de koper kent
  code_hash   text not null unique,                 -- sha256 van de licentiecode
  mollie_id   text unique,
  bedrag      numeric(8,2) not null,
  status      text not null default 'open' check (status in ('open','betaald','teruggeboekt','mislukt')),
  aangemaakt  timestamptz not null default now(),
  betaald_op  timestamptz,
  loopt_tot   timestamptz,                          -- einde van de 12 maanden
  apparaten   text[] not null default '{}'          -- sha256 van de apparaat-id's (maximaal 2)
);
alter table prive.pabo_licenties enable row level security;
revoke all on prive.pabo_licenties from anon, authenticated;
