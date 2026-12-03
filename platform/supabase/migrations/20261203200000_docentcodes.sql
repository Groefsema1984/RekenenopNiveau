-- Op Niveau · scholen zonder persoonsgegevens (3-12-2026)
-- © 2026 Op Niveau. Alle rechten voorbehouden.
--
-- 1. Leerlingen hebben geen naam meer op de server: alleen een nummer in de klas. Welk nummer bij welk kind hoort,
--    staat op een papieren lijst bij de leerkracht. De kolom verdwijnt, zodat er ook per ongeluk geen naam in kan komen.
-- 2. Een leerkracht kan inloggen met een docentcode per klas (lang en willekeurig, alleen de hash staat hier),
--    zonder e-mailadres of naam. Inloggen geeft een sessie van hooguit 12 uur (alleen de hash van het token staat hier).

alter table public.leerlingen drop column if exists naam;

alter table public.klassen add column if not exists docentcode_hash text unique;

create table if not exists prive.docent_sessies (
  token_hash text primary key,
  klas_id    uuid not null references public.klassen(id) on delete cascade,
  aangemaakt timestamptz not null default now(),
  verloopt   timestamptz not null
);
create index if not exists docent_sessies_klas on prive.docent_sessies(klas_id);
alter table prive.docent_sessies enable row level security;
revoke all on prive.docent_sessies from anon, authenticated;

-- opruimen: ook verlopen docentsessies (draait dagelijks mee met de scholen)
create or replace function prive.scholen_opruimen() returns void
language plpgsql security definer set search_path = '' as $$
declare s record;
begin
  for s in select id, naam from public.scholen where wissen_op is not null and wissen_op <= current_date loop
    delete from public.scholen where id = s.id;
    insert into public.school_logboek(school_id, soort, details) values (s.id, 'school_gewist_automatisch', jsonb_build_object('naam', s.naam));
  end loop;
  delete from prive.school_uitnodigingen where verloopt < now();
  delete from prive.docent_sessies where verloopt < now();
  delete from public.leerling_events where tijd < now() - interval '2 years';
  delete from public.school_logboek where tijd < now() - interval '2 years';
  update prive.leerling_apparaten set ingetrokken = now() where ingetrokken is null and coalesce(laatst_gezien, aangemaakt) < now() - interval '1 year';
end $$;
revoke all on function prive.scholen_opruimen() from anon, authenticated, public;

-- 3. IEP-resultaten die de leerkracht overneemt (alleen bij het leerling-ID, geen naam): niveau en ontwikkelscore per toetsmoment
create table if not exists public.leerling_iep (
  leerling_id uuid not null references public.leerlingen(id) on delete cascade,
  moment      text not null check (moment ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$'),
  onderdeel   text not null default 'Rekenen' check (onderdeel in ('Rekenen','Taalverzorging','Lezen')),
  niveau      text check (niveau is null or niveau ~ '^(op weg naar )?([3-8][ab]|[12][FS])$'),
  score       numeric(5,1) check (score is null or (score >= 0 and score <= 150)),
  bijgewerkt  timestamptz not null default now(),
  primary key (leerling_id, moment, onderdeel)
);
alter table public.leerling_iep enable row level security;
revoke all on public.leerling_iep from anon, authenticated;
