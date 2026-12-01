-- Taal en Rekenen op Niveau · ouderomgeving
-- © 2026 S. Groefsema. Alle rechten voorbehouden.
--
-- Uitgangspunten
-- * Elke tabel heeft Row Level Security aan. Een ouder ziet alleen de eigen rijen.
-- * Betalingen, abonnementen, apparaten en koppelcodes schrijft alleen de server (edge functions).
--   Een ouder kan via de API alleen eigen kinderen toevoegen, wijzigen en verwijderen.
-- * Geheimen (koppelcodes, apparaattokens) staan alleen als SHA-256-hash in de database.
-- * Beheer (Sander) leest alles, maar alleen met tweestapsverificatie (aal2).
-- * Gegevens van kinderen: alleen een voornaam of bijnaam, de groep/klas en de leervoortgang.


create schema if not exists prive;               -- niet bereikbaar via de API
revoke all on schema prive from public;

-- ---------------------------------------------------------------------------
-- Tabellen
-- ---------------------------------------------------------------------------
create table public.ouders (
  id                  uuid primary key references auth.users(id) on delete cascade,
  aangemaakt          timestamptz not null default now(),
  mollie_klant        text unique,
  voorwaarden_versie  text,
  voorwaarden_akkoord timestamptz,
  proef_gebruikt      boolean not null default false
);

create table public.abonnementen (
  ouder_id          uuid primary key references public.ouders(id) on delete cascade,
  pakket            text not null default 'combi' check (pakket in ('rekenen','taal','combi')),
  plan              text not null check (plan in ('maand','jaar')),
  status            text not null check (status in ('wacht_op_betaling','proef','actief','achterstand','opgezegd','beeindigd')),
  proef_eind        timestamptz,
  betaald_tot       timestamptz,                  -- tot wanneer er toegang is (proef of betaalde periode)
  mandaat           text,
  mollie_abonnement text unique,
  opgezegd_op       timestamptz,
  bijgewerkt        timestamptz not null default now()
);

create table public.betalingen (
  mollie_id   text primary key,
  ouder_id    uuid references public.ouders(id) on delete set null,   -- blijft 7 jaar bewaard (fiscale bewaarplicht), zonder koppeling
  soort       text not null check (soort in ('proef','eerste','termijn')),
  pakket      text check (pakket in ('rekenen','taal','combi')),
  plan        text check (plan in ('maand','jaar')),
  bedrag      numeric(8,2) not null check (bedrag > 0),
  status      text not null,
  aangemaakt  timestamptz not null default now(),
  betaald_op  timestamptz,
  verwerkt    boolean not null default false
);

create table public.kinderen (
  id         uuid primary key default gen_random_uuid(),
  ouder_id   uuid not null default auth.uid() references public.ouders(id) on delete cascade,
  naam       text not null check (char_length(btrim(naam)) between 1 and 30 and naam !~ '[<>"&]'),
  groep      text not null check (groep in (
               'groep 3','groep 4','groep 5','groep 6','groep 7','groep 8',
               'klas 1 vmbo','klas 2 vmbo','klas 3 vmbo','klas 4 vmbo',
               'klas 1 havo','klas 2 havo','klas 3 havo','klas 4 havo','klas 5 havo',
               'klas 1 vwo','klas 2 vwo','klas 3 vwo','klas 4 vwo','klas 5 vwo','klas 6 vwo')),
  aangemaakt timestamptz not null default now()
);
create index on public.kinderen(ouder_id);

create table public.apparaten (
  id            uuid primary key default gen_random_uuid(),
  kind_id       uuid not null references public.kinderen(id) on delete cascade,
  token_hash    text not null unique,
  omschrijving  text,
  aangemaakt    timestamptz not null default now(),
  laatst_gezien timestamptz,
  ingetrokken   timestamptz
);
create index on public.apparaten(kind_id);

create table public.voortgang (
  kind_id    uuid not null references public.kinderen(id) on delete cascade,
  app        text not null check (app in ('rekenen','taal')),
  staat      jsonb not null,
  upd        bigint not null default 0,
  bijgewerkt timestamptz not null default now(),
  primary key (kind_id, app)
);

create table public.leer_events (
  id      bigserial primary key,
  kind_id uuid not null references public.kinderen(id) on delete cascade,
  app     text not null check (app in ('rekenen','taal')),
  eid     text not null,
  data    jsonb not null,
  tijd    timestamptz not null default now(),
  unique (kind_id, app, eid)
);

create table public.beheerders (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.logboek (
  id       bigserial primary key,
  tijd     timestamptz not null default now(),
  ouder_id uuid,
  soort    text not null,
  details  jsonb not null default '{}'::jsonb
);
create index on public.logboek(tijd desc);

create table prive.koppelcodes (
  hash     text primary key,
  kind_id  uuid not null references public.kinderen(id) on delete cascade,
  app      text not null check (app in ('rekenen','taal')),
  verloopt timestamptz not null,
  gebruikt timestamptz
);

create table prive.pogingen (
  sleutel text not null,
  tijd    timestamptz not null default now()
);
create index on prive.pogingen(sleutel, tijd);

-- hash (HMAC) van e-mailadressen die al een proefperiode hadden; voorkomt steeds opnieuw een proef na verwijderen
create table prive.proef_gebruikt (
  email_hash text primary key,
  tijd       timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Hulpfuncties
-- ---------------------------------------------------------------------------
create or replace function public.is_beheerder() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.beheerders b where b.user_id = auth.uid())
     and coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;

-- toegang: proef of betaalde periode loopt nog, plus 7 dagen coulance (een incasso duurt een paar dagen;
-- na een mislukte incasso krijgt de ouder tijd). Na opzeggen stopt de toegang precies op de einddatum.
create or replace function public.heeft_toegang(o uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.abonnementen a
    where a.ouder_id = o
      and a.status in ('proef','actief','achterstand','opgezegd')
      and a.betaald_tot is not null
      and now() < a.betaald_tot + case when a.status = 'opgezegd' then interval '0' else interval '7 days' end);
$$;

-- nieuwe gebruiker in Supabase Auth → rij in ouders
create or replace function prive.nieuwe_ouder() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.ouders(id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger nieuwe_ouder after insert on auth.users for each row execute function prive.nieuwe_ouder();

-- hooguit 4 kinderen per gezin; een kind verhuist nooit naar een ander gezin
create or replace function prive.kind_controle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.ouder_id <> old.ouder_id then
    raise exception 'Een kind kan niet naar een ander account.';
  end if;
  if tg_op = 'INSERT' and (select count(*) from public.kinderen k where k.ouder_id = new.ouder_id) >= 4 then
    raise exception 'Je kunt hooguit 4 kinderen toevoegen.';
  end if;
  new.naam := btrim(new.naam);
  return new;
end $$;
create trigger kind_controle before insert or update on public.kinderen for each row execute function prive.kind_controle();

-- akkoord met voorwaarden vastleggen (ouder zelf)
create or replace function public.akkoord_voorwaarden(versie text) returns void
language sql security definer set search_path = '' as $$
  update public.ouders set voorwaarden_versie = left(versie, 20), voorwaarden_akkoord = now() where id = auth.uid();
$$;

-- apparaat intrekken (ouder zelf, alleen eigen kinderen)
create or replace function public.trek_apparaat_in(apparaat uuid) returns void
language sql security definer set search_path = '' as $$
  update public.apparaten a set ingetrokken = now()
  where a.id = apparaat and a.ingetrokken is null
    and exists (select 1 from public.kinderen k where k.id = a.kind_id and k.ouder_id = auth.uid());
$$;

-- beheerscherm: kerncijfers en recente aanmeldingen (alleen beheerder met 2FA)
create or replace function public.beheer_overzicht() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare r jsonb;
begin
  if not public.is_beheerder() then raise exception 'Geen toegang'; end if;
  select jsonb_build_object(
    'ouders',        (select count(*) from public.ouders),
    'kinderen',      (select count(*) from public.kinderen),
    'per_status',    (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) from (select status, count(*) n from public.abonnementen group by status) s),
    'per_plan',      (select coalesce(jsonb_object_agg(plan, n), '{}'::jsonb) from (select plan, count(*) n from public.abonnementen where status in ('actief','achterstand','proef') group by plan) s),
    'per_pakket',    (select coalesce(jsonb_object_agg(pakket, n), '{}'::jsonb) from (select pakket, count(*) n from public.abonnementen where status in ('actief','achterstand','proef') group by pakket) s),
    -- terugkerende omzet per maand (jaarbedragen gedeeld door 12); bedragen gelijk aan PRIJZEN in regels.js
    'mrr',           (select coalesce(round(sum(case when plan = 'maand' then (case when pakket = 'combi' then 4.00 else 2.50 end) else (case when pakket = 'combi' then 30.00 else 20.00 end) / 12 end), 2), 0) from public.abonnementen where status in ('actief','achterstand')),
    'omzet_30d',     (select coalesce(sum(bedrag), 0) from public.betalingen where status = 'paid' and betaald_op > now() - interval '30 days'),
    'omzet_totaal',  (select coalesce(sum(bedrag), 0) from public.betalingen where status = 'paid'),
    'actief_7d',     (select count(distinct kind_id) from public.voortgang where bijgewerkt > now() - interval '7 days'),
    'per_app',       (select coalesce(jsonb_object_agg(app, n), '{}'::jsonb) from (select app, count(*) n from public.voortgang group by app) s),
    'recent',        (select coalesce(jsonb_agg(x order by x->>'aangemaakt' desc), '[]'::jsonb) from (
                        select jsonb_build_object('id', o.id, 'email', u.email, 'aangemaakt', o.aangemaakt,
                          'status', a.status, 'pakket', a.pakket, 'plan', a.plan, 'betaald_tot', a.betaald_tot,
                          'kinderen', (select count(*) from public.kinderen k where k.ouder_id = o.id)) x
                        from public.ouders o join auth.users u on u.id = o.id
                        left join public.abonnementen a on a.ouder_id = o.id
                        order by o.aangemaakt desc limit 200) t),
    'logboek',       (select coalesce(jsonb_agg(l order by l.tijd desc), '[]'::jsonb) from (select tijd, ouder_id, soort, details from public.logboek order by tijd desc limit 100) l)
  ) into r;
  insert into public.logboek(ouder_id, soort, details) values (auth.uid(), 'beheer_bekeken', '{}'::jsonb);
  return r;
end $$;

-- opruimen: verlopen koppelcodes en oude pogingen (draait dagelijks via pg_cron, zie README)
create or replace function prive.opruimen() returns void
language sql security definer set search_path = '' as $$
  delete from prive.koppelcodes where verloopt < now() - interval '1 day';
  delete from prive.pogingen where tijd < now() - interval '1 day';
  delete from public.logboek where tijd < now() - interval '2 years';
  delete from public.leer_events where tijd < now() - interval '2 years';
$$;

-- ---------------------------------------------------------------------------
-- Rechten en Row Level Security
-- ---------------------------------------------------------------------------
alter table public.ouders       enable row level security;
alter table public.abonnementen enable row level security;
alter table public.betalingen   enable row level security;
alter table public.kinderen     enable row level security;
alter table public.apparaten    enable row level security;
alter table public.voortgang    enable row level security;
alter table public.leer_events  enable row level security;
alter table public.beheerders   enable row level security;
alter table public.logboek      enable row level security;
alter table prive.koppelcodes     enable row level security;
alter table prive.pogingen        enable row level security;
alter table prive.proef_gebruikt  enable row level security;

-- eerst alles dicht, dan alleen wat nodig is open
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;
revoke all on all functions in schema prive from anon, authenticated, public;
revoke all on all sequences in schema public from anon, authenticated;

grant select on public.ouders, public.abonnementen, public.betalingen, public.voortgang, public.logboek to authenticated;
grant select, delete on public.kinderen to authenticated;
grant insert (naam, groep), update (naam, groep) on public.kinderen to authenticated;   -- id en ouder_id bepaalt de database
grant select (id, kind_id, omschrijving, aangemaakt, laatst_gezien, ingetrokken) on public.apparaten to authenticated;   -- nooit token_hash
grant select on public.leer_events, public.beheerders to authenticated;
grant execute on function public.is_beheerder(), public.akkoord_voorwaarden(text),
  public.trek_apparaat_in(uuid), public.beheer_overzicht() to authenticated;

create policy eigen on public.ouders       for select to authenticated using (id = auth.uid() or public.is_beheerder());
create policy eigen on public.abonnementen for select to authenticated using (ouder_id = auth.uid() or public.is_beheerder());
create policy eigen on public.betalingen   for select to authenticated using (ouder_id = auth.uid() or public.is_beheerder());

create policy lezen     on public.kinderen for select to authenticated using (ouder_id = auth.uid() or public.is_beheerder());
create policy toevoegen on public.kinderen for insert to authenticated with check (ouder_id = auth.uid());
create policy wijzigen  on public.kinderen for update to authenticated using (ouder_id = auth.uid()) with check (ouder_id = auth.uid());
create policy wissen    on public.kinderen for delete to authenticated using (ouder_id = auth.uid());

create policy eigen on public.apparaten for select to authenticated
  using (public.is_beheerder() or exists (select 1 from public.kinderen k where k.id = kind_id and k.ouder_id = auth.uid()));
create policy eigen on public.voortgang for select to authenticated
  using (public.is_beheerder() or exists (select 1 from public.kinderen k where k.id = kind_id and k.ouder_id = auth.uid()));

-- alleen beheer
create policy beheer on public.leer_events for select to authenticated using (public.is_beheerder());
create policy beheer on public.beheerders  for select to authenticated using (public.is_beheerder());
create policy beheer on public.logboek     for select to authenticated using (public.is_beheerder());
-- tabellen in prive: geen policies = niemand via de API

-- dagelijks opruimen (pg_cron staat standaard klaar in Supabase; elders wordt dit overgeslagen)
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('opniveau-opruimen', '17 3 * * *', 'select prive.opruimen()');
  end if;
end $$;
