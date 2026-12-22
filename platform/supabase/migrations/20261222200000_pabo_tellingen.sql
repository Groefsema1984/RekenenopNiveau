-- Pabo op Niveau: anonieme tellingen per vraag en ijking met echte uitslagen (grote ronde 22-12-2026, akkoord Sander).
-- Anoniem door ontwerp: geen account, geen apparaat-id, geen datum of tijdstip. Het IP-adres staat nergens; de rem tegen
-- misbruik bewaart alleen een HMAC van netwerk en datum, hooguit 2 dagen (prive.pogingen). Per vraag alleen hoe vaak
-- hij goed en fout is beantwoord; bij de ijking alleen per toets en scoreband (per 5%) hoeveel studenten slaagden.
create table if not exists prive.pabo_vraagtellingen (
  toets text not null check (toets in ('rwt', 'ak', 'gs', 'nt')),
  vraag text not null check (vraag ~ '^[0-9A-D](\.[0-9]{1,2}){1,2}:[a-z0-9]{1,12}$'),
  goed  integer not null default 0 check (goed >= 0),
  fout  integer not null default 0 check (fout >= 0),
  primary key (toets, vraag)
);
alter table prive.pabo_vraagtellingen enable row level security;
revoke all on prive.pabo_vraagtellingen from anon, authenticated;

create table if not exists prive.pabo_ijking (
  toets   text not null check (toets in ('rwt', 'ak', 'gs', 'nt')),
  band    smallint not null check (band between 0 and 100 and band % 5 = 0),
  uitslag text not null check (uitslag in ('geslaagd', 'niet')),
  aantal  integer not null default 0 check (aantal >= 0),
  primary key (toets, band, uitslag)
);
alter table prive.pabo_ijking enable row level security;
revoke all on prive.pabo_ijking from anon, authenticated;
