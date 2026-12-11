-- Op Niveau · cadeau-abonnement (keuze Sander 11-12-2026): een jaar Compleet voor één kind als cadeau.
-- © 2026 Op Niveau. Alle rechten voorbehouden.
--
-- De koper heeft geen account nodig. Hij betaalt eenmalig met iDEAL en krijgt een cadeaucode.
-- De ontvanger maakt een account (accountcode, geen e-mailadres) en vult de code in.
-- Geen persoonsgegevens: we bewaren alleen hashes (van het kopersgeheim en van de code), het Mollie-betaalnummer,
-- het bedrag, de stand en data. Wie het cadeau gaf of kreeg weten we niet.
create table prive.cadeaus (
  id            uuid primary key default gen_random_uuid(),
  koper_hash    text not null unique,                  -- sha256 van het geheim dat alleen de browser van de koper kent
  code_hash     text not null unique,                  -- sha256 van de cadeaucode
  mollie_id     text unique,
  bedrag        numeric(8,2) not null,
  status        text not null default 'open' check (status in ('open','betaald','ingewisseld','herroepen','teruggeboekt','mislukt')),
  aangemaakt    timestamptz not null default now(),
  betaald_op    timestamptz,
  geldig_tot    timestamptz,                           -- tot wanneer de code in te wisselen is
  ouder_id      uuid references public.ouders(id) on delete set null,   -- het account waarin de code is ingewisseld
  ingewisseld_op timestamptz,
  loopt_tot     timestamptz                            -- einde van het cadeaujaar
);
create index on prive.cadeaus(ouder_id);
alter table prive.cadeaus enable row level security;
revoke all on prive.cadeaus from anon, authenticated;
