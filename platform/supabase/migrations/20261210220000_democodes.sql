-- Op Niveau · democode per school (promotiepakket, keuze Sander 10-12-2026).
-- © 2026 Op Niveau. Alle rechten voorbehouden.
--
-- Een school die Op Niveau wil bekijken krijgt een eigen democode, 30 dagen geldig. Die code werkt in elke app
-- als koppelcode, op elk apparaat en meer dan één keer. Achter de code staat een gratis account zonder betaling;
-- elk apparaat krijgt daarin een eigen proefleerling "Demo". Als de code verloopt, wordt het account met alles
-- erin gewist. Geen persoonsgegevens: alleen de hash van de code, een korte omschrijving en een teller.

create table prive.democodes (
  code_hash    text primary key,
  ouder_id     uuid not null references public.ouders(id) on delete cascade,
  omschrijving text not null default '' check (char_length(omschrijving) <= 40 and omschrijving !~ '[<>"&]'),
  verloopt     timestamptz not null,
  gebruikt     integer not null default 0,
  aangemaakt   timestamptz not null default now()
);
create index on prive.democodes(verloopt);
alter table prive.democodes enable row level security;
revoke all on prive.democodes from anon, authenticated;

-- Een gewoon account heeft hooguit 4 kinderen; het demo-account van een democode heeft een proefleerling per apparaat.
create or replace function prive.kind_controle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.ouder_id <> old.ouder_id then
    raise exception 'Een kind kan niet naar een ander account.';
  end if;
  if tg_op = 'INSERT' and (select count(*) from public.kinderen k where k.ouder_id = new.ouder_id) >= 4
     and not exists (select 1 from prive.democodes d where d.ouder_id = new.ouder_id) then
    raise exception 'Je kunt hooguit 4 kinderen toevoegen.';
  end if;
  new.bijnaam := btrim(new.bijnaam);
  return new;
end $$;
