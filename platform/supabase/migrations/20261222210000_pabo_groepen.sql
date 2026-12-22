-- Pabo op Niveau: groepsoverzicht voor opleidingen, zonder namen (grote ronde 22-12-2026, punt 5, akkoord Sander).
-- Een opleiding krijgt per groep twee codes: een groepscode voor studenten en een docentcode voor het overzicht.
-- Beide staan alleen als HMAC met een geheime sleutel in de database. Een student meldt zich aan met een willekeurig token dat zijn eigen
-- browser maakt (geen naam, account of apparaat-id); per toets bewaren we alleen vier cirkelscores, of de
-- instaptoets gedaan is, hoeveel proefexamens en de dag van de laatste update. Het overzicht toont alleen totalen,
-- en pas vanaf 5 studenten per toets.
create table if not exists prive.pabo_groepen (
  id          serial primary key,
  opleiding   text not null check (length(opleiding) between 2 and 80),
  groep       text not null check (length(groep) between 2 and 60),
  groep_hash  text not null unique,
  docent_hash text not null unique,
  actief      boolean not null default true,
  aangemaakt  timestamptz not null default now()
);
alter table prive.pabo_groepen enable row level security;
revoke all on prive.pabo_groepen from anon, authenticated;

create table if not exists prive.pabo_groepstand (
  groep_id   integer not null references prive.pabo_groepen(id) on delete cascade,
  student    text not null check (student ~ '^[0-9a-f]{64}$'),
  toets      text not null check (toets in ('rwt', 'ak', 'gs', 'nt')),
  sc         smallint[] not null check (array_length(sc, 1) = 4 and 0 <= all(sc) and 100 >= all(sc)),
  instap     boolean not null default false,
  proef      smallint not null default 0 check (proef between 0 and 4),
  dag        date not null,
  primary key (groep_id, student, toets)
);
alter table prive.pabo_groepstand enable row level security;
revoke all on prive.pabo_groepstand from anon, authenticated;
