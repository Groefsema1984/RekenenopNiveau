-- Voorlezen zonder bewaren (thread 19, 1-1-2027): alleen het aantal tekens per dag, voor de dagrem van de stem.
-- Geen tekst, geen sleutel, geen IP en niets over het kind.
create table if not exists prive.stem_vluchtig (
  dag date primary key,
  tekens integer not null default 0
);
alter table prive.stem_vluchtig enable row level security;
