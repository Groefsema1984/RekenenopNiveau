-- Op Niveau · scholen: schoolaccounts, klassen, leerkrachten en leerlingen op hetzelfde EU-platform als de ouderomgeving.
-- © 2026 Op Niveau. Alle rechten voorbehouden.
--
-- Uitgangspunten (zelfde als de ouderomgeving, aangescherpt voor scholen)
-- * De school is verwerkingsverantwoordelijke, Op Niveau verwerker. Alles per school bij elkaar, zodat
--   een school in één keer volledig te exporteren en te wissen is (on delete cascade).
-- * Leerlingen: GEEN naam nodig. Op de server staat een nummer binnen de klas. Een naam mag de school
--   zelf toevoegen (veld naam, leeg = "Nr 7"); de naamlijst kan ook gewoon op papier bij de leerkracht blijven.
-- * Inlogcodes en apparaattokens staan alleen als SHA-256-hash in de database.
-- * Alle tabellen hebben Row Level Security aan ZONDER policies voor anon/authenticated: niemand leest of
--   schrijft ze rechtstreeks via de API. Alleen de serverfunctie `school` (zie _shared/school.js) komt erbij,
--   en die controleert per verzoek wie het is en welke klassen diegene mag zien.
-- * Wissen: scholen.wissen_op (einddatum + bewaartermijn uit de verwerkersovereenkomst). Daarna verdwijnt de
--   school met alles erin automatisch (prive.scholen_opruimen, dagelijks via pg_cron).

create table public.scholen (
  id         uuid primary key default gen_random_uuid(),
  naam       text not null check (char_length(btrim(naam)) between 2 and 80 and naam !~ '[<>"&]'),
  apps       text[] not null default '{}' check (apps <@ array['rekenen','taal','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap']::text[]),
  eind       date,                -- licentie of pilot loopt tot en met deze datum; leeg = doorlopend
  wissen_op  date,                -- vanaf deze datum wordt alles van deze school gewist; leeg = niet automatisch
  aangemaakt timestamptz not null default now()
);

-- leerkrachten en schoolbeheerders: een gewoon Supabase-account (inloggen met e-mail en een code)
create table public.school_docenten (
  user_id    uuid not null references auth.users(id) on delete cascade,
  school_id  uuid not null references public.scholen(id) on delete cascade,
  rol        text not null default 'docent' check (rol in ('docent','beheerder')),
  aangemaakt timestamptz not null default now(),
  primary key (user_id, school_id)
);
create index on public.school_docenten(school_id);

-- uitnodiging: wie met dit e-mailadres inlogt, komt bij de school (14 dagen geldig)
create table prive.school_uitnodigingen (
  email      text not null check (email = lower(btrim(email)) and char_length(email) between 5 and 200),
  school_id  uuid not null references public.scholen(id) on delete cascade,
  rol        text not null default 'docent' check (rol in ('docent','beheerder')),
  klassen    uuid[] not null default '{}',
  verloopt   timestamptz not null default now() + interval '14 days',
  primary key (email, school_id)
);

create table public.klassen (
  id         uuid primary key default gen_random_uuid(),
  school_id  uuid not null references public.scholen(id) on delete cascade,
  naam       text not null check (char_length(btrim(naam)) between 1 and 40 and naam !~ '[<>"&''`\\]'),
  -- leerjaar: bepaalt het startniveau van de instaptoets (zelfde lijst als de apps)
  groep      text not null check (groep ~ '^(groep [3-8]|klas [1-6] (vmbo|vmbo-bb|vmbo-kb|mavo|havo|vwo))$'),
  aangemaakt timestamptz not null default now(),
  unique (school_id, naam)
);

create table public.klas_docenten (
  klas_id uuid not null references public.klassen(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (klas_id, user_id)
);
create index on public.klas_docenten(user_id);

-- instellingen per klas per app (startniveau, hoogste niveau, toets vrij, microfoon, opdracht)
create table public.klas_instellingen (
  klas_id uuid not null references public.klassen(id) on delete cascade,
  app     text not null check (app in ('rekenen','taal','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap')),
  inst    jsonb not null default '{}'::jsonb,
  primary key (klas_id, app)
);

create table public.leerlingen (
  id         uuid primary key default gen_random_uuid(),
  school_id  uuid not null references public.scholen(id) on delete cascade,
  klas_id    uuid not null references public.klassen(id) on delete cascade,
  nummer     int  not null check (nummer between 1 and 999),
  naam       text check (naam is null or (char_length(btrim(naam)) between 1 and 30 and naam !~ '[<>"&''`\\]')),
  code_hash  text not null unique,
  mislukt    int  not null default 0,
  aangemaakt timestamptz not null default now(),
  unique (klas_id, nummer)
);
create index on public.leerlingen(school_id);

create table prive.leerling_apparaten (
  token_hash    text primary key,
  leerling_id   uuid not null references public.leerlingen(id) on delete cascade,
  app           text not null,
  aangemaakt    timestamptz not null default now(),
  laatst_gezien timestamptz,
  ingetrokken   timestamptz
);
create index on prive.leerling_apparaten(leerling_id);

create table public.leerling_voortgang (
  leerling_id  uuid not null references public.leerlingen(id) on delete cascade,
  app          text not null check (app in ('rekenen','taal','woordjes','engels','geschiedenis','topo','verkeer','typen','natuur','burgerschap')),
  staat        jsonb not null,
  samenvatting jsonb not null default '{}'::jsonb,   -- kleine rij voor het klassenoverzicht (de app rekent die uit)
  upd          bigint not null default 0,
  bijgewerkt   timestamptz not null default now(),
  primary key (leerling_id, app)
);

create table public.leerling_events (
  id          bigserial primary key,
  leerling_id uuid not null references public.leerlingen(id) on delete cascade,
  app         text not null,
  eid         text not null,
  soort       text not null default '',
  data        jsonb not null,
  tijd        timestamptz not null default now(),
  unique (leerling_id, app, eid)
);
create index on public.leerling_events(leerling_id, app, tijd desc);

-- wie deed wat (inloggen leerkracht, codes gemaakt, instellingen, export, wissen); 2 jaar bewaard
create table public.school_logboek (
  id        bigserial primary key,
  tijd      timestamptz not null default now(),
  school_id uuid,
  user_id   uuid,
  soort     text not null,
  details   jsonb not null default '{}'::jsonb
);
create index on public.school_logboek(school_id, tijd desc);

-- ---------------------------------------------------------------------------
-- Opruimen: scholen voorbij wissen_op, oude events, verlopen uitnodigingen
-- ---------------------------------------------------------------------------
create or replace function prive.scholen_opruimen() returns void
language plpgsql security definer set search_path = '' as $$
declare s record;
begin
  for s in select id, naam from public.scholen where wissen_op is not null and wissen_op <= current_date loop
    delete from public.scholen where id = s.id;
    insert into public.school_logboek(school_id, soort, details) values (s.id, 'school_gewist_automatisch', jsonb_build_object('naam', s.naam));
  end loop;
  delete from prive.school_uitnodigingen where verloopt < now();
  delete from public.leerling_events where tijd < now() - interval '2 years';
  delete from public.school_logboek where tijd < now() - interval '2 years';
  update prive.leerling_apparaten set ingetrokken = now() where ingetrokken is null and coalesce(laatst_gezien, aangemaakt) < now() - interval '1 year';
end $$;

-- ---------------------------------------------------------------------------
-- Rechten: alles dicht voor de API
-- ---------------------------------------------------------------------------
alter table public.scholen            enable row level security;
alter table public.school_docenten    enable row level security;
alter table public.klassen            enable row level security;
alter table public.klas_docenten      enable row level security;
alter table public.klas_instellingen  enable row level security;
alter table public.leerlingen         enable row level security;
alter table public.leerling_voortgang enable row level security;
alter table public.leerling_events    enable row level security;
alter table public.school_logboek     enable row level security;
alter table prive.school_uitnodigingen enable row level security;
alter table prive.leerling_apparaten   enable row level security;

revoke all on public.scholen, public.school_docenten, public.klassen, public.klas_docenten, public.klas_instellingen,
  public.leerlingen, public.leerling_voortgang, public.leerling_events, public.school_logboek from anon, authenticated;
revoke all on sequence public.leerling_events_id_seq, public.school_logboek_id_seq from anon, authenticated;
revoke all on function prive.scholen_opruimen() from anon, authenticated, public;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('opniveau-scholen-opruimen', '27 3 * * *', 'select prive.scholen_opruimen()');
  end if;
end $$;
