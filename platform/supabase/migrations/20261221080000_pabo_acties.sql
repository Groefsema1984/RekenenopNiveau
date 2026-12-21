-- Op Niveau · Pabo op Niveau: actiecodes voor studieverenigingen (Sander 21-12-2026).
-- © 2026 Op Niveau. Alle rechten voorbehouden.
--
-- Elke pabo-studievereniging krijgt een eigen actiecode. Leden betalen met die code de ledenprijs (€39 i.p.v. €49)
-- en per betaalde toegang gaat een vast bedrag (€5) naar de verenigingskas, per kwartaal uitbetaald.
-- Geen persoonsgegevens: we bewaren alleen welke code bij een aankoop is gebruikt, nooit wie het lid is.
create table prive.pabo_acties (
  code        text primary key check (code ~ '^[A-Z0-9]{3,16}$'),
  vereniging  text not null check (char_length(vereniging) between 2 and 60),   -- naam van de studievereniging (een organisatie)
  bedrag      numeric(8,2) not null check (bedrag > 0),                          -- ledenprijs
  kas         numeric(8,2) not null default 0 check (kas >= 0),                  -- bijdrage per betaalde toegang
  tot         timestamptz not null,                                              -- laatste dag waarop de code werkt
  actief      boolean not null default true,
  aangemaakt  timestamptz not null default now()
);
alter table prive.pabo_acties enable row level security;
revoke all on prive.pabo_acties from anon, authenticated;

alter table prive.pabo_licenties add column actie text references prive.pabo_acties(code);

-- de elf studieverenigingen uit het draaiboek van 21-12-2026; de actie loopt t/m 31-8-2027
insert into prive.pabo_acties(code, vereniging, bedrag, kas, tot) values
  ('PABLO',       'S.V. Pablo (HvA)',                '39.00', '5.00', '2027-08-31T21:59:59Z'),
  ('PERSONALIA',  'Personalia (Inholland Haarlem)',  '39.00', '5.00', '2027-08-31T21:59:59Z'),
  ('NOVANEXUS',   'Nova Nexus (Inholland Alkmaar)',  '39.00', '5.00', '2027-08-31T21:59:59Z'),
  ('MEESTERLIJK', 'Meesterlijk (HAN Nijmegen)',      '39.00', '5.00', '2027-08-31T21:59:59Z'),
  ('LEERKRACHT',  'LeerKRACHT! (HAN Arnhem)',        '39.00', '5.00', '2027-08-31T21:59:59Z'),
  ('RSVABC',      'R.S.V. ABC (Hogeschool Rotterdam)', '39.00', '5.00', '2027-08-31T21:59:59Z'),
  ('DASKALOS',    'Dáskalos (NHL Stenden Groningen)', '39.00', '5.00', '2027-08-31T21:59:59Z'),
  ('COMENIUS',    'Comenius (UvA)',                  '39.00', '5.00', '2027-08-31T21:59:59Z'),
  ('EMILE',       'Emile (Universiteit Leiden)',     '39.00', '5.00', '2027-08-31T21:59:59Z'),
  ('VOCUS',       'VOCUS (Universiteit Utrecht)',    '39.00', '5.00', '2027-08-31T21:59:59Z'),
  ('ODIOM',       'ODIOM (RUG Groningen)',           '39.00', '5.00', '2027-08-31T21:59:59Z');
