-- Ouderaccount zonder persoonsgegevens (besluit Sander 3-12-2026)
-- 1. De ouder logt in met een accountcode in plaats van een e-mailadres. In Supabase Auth staat alleen een
--    kunstmatig adres dat uit de code is afgeleid (o<hash>@ouder.op-niveau.nl); daar gaat nooit mail naartoe.
-- 2. Een reservecode (alleen als hash) laat de ouder zelf een nieuwe accountcode maken als de oude kwijt is.
-- 3. Een kind heeft alleen een bijnaam (geen echte naam), hooguit 20 tekens.
-- 4. De wekelijkse e-mail stopt: het weekoverzicht staat in het portaal.

create table if not exists prive.herstelcodes (
  hash       text primary key,
  ouder_id   uuid not null unique references public.ouders(id) on delete cascade,
  aangemaakt timestamptz not null default now()
);
alter table prive.herstelcodes enable row level security;
revoke all on prive.herstelcodes from anon, authenticated;

alter table public.kinderen rename column naam to bijnaam;
update public.kinderen set bijnaam = left(btrim(bijnaam), 20) where char_length(btrim(bijnaam)) > 20;
alter table public.kinderen drop constraint if exists kinderen_naam_check;
alter table public.kinderen add constraint kinderen_bijnaam_check check (char_length(btrim(bijnaam)) between 1 and 20 and bijnaam !~ '[<>"&]');

create or replace function prive.kind_controle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.ouder_id <> old.ouder_id then
    raise exception 'Een kind kan niet naar een ander account.';
  end if;
  if tg_op = 'INSERT' and (select count(*) from public.kinderen k where k.ouder_id = new.ouder_id) >= 4 then
    raise exception 'Je kunt hooguit 4 kinderen toevoegen.';
  end if;
  new.bijnaam := btrim(new.bijnaam);
  return new;
end $$;

alter table public.ouders drop column if exists weekmail, drop column if exists weekmail_laatst;

-- beheer: geen e-mailadressen meer in het overzicht; een ouder is herkenbaar aan het Mollie-klantnummer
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
    -- terugkerende omzet per maand: het echte incassobedrag (met gezinskorting), jaarbedragen gedeeld door 12
    'mrr',           (select coalesce(round(sum(coalesce(bedrag, 0) / case when plan = 'maand' then 1 else 12 end), 2), 0) from public.abonnementen where status in ('actief','achterstand')),
    'omzet_30d',     (select coalesce(sum(bedrag), 0) from public.betalingen where status = 'paid' and betaald_op > now() - interval '30 days'),
    'omzet_totaal',  (select coalesce(sum(bedrag), 0) from public.betalingen where status = 'paid'),
    'actief_7d',     (select count(distinct kind_id) from public.voortgang where bijgewerkt > now() - interval '7 days'),
    'per_app',       (select coalesce(jsonb_object_agg(app, n), '{}'::jsonb) from (select app, count(*) n from public.voortgang group by app) s),
    'recent',        (select coalesce(jsonb_agg(x order by x->>'aangemaakt' desc), '[]'::jsonb) from (
                        select jsonb_build_object('id', o.id, 'mollie_klant', o.mollie_klant, 'oud_account', u.email not like '%@ouder.op-niveau.nl', 'aangemaakt', o.aangemaakt,
                          'status', a.status, 'pakket', a.pakket, 'plan', a.plan, 'bedrag', a.bedrag, 'betaald_tot', a.betaald_tot,
                          'kinderen', (select count(*) from public.kinderen k where k.ouder_id = o.id)) x
                        from public.ouders o join auth.users u on u.id = o.id
                        left join public.abonnementen a on a.ouder_id = o.id
                        order by o.aangemaakt desc limit 200) t),
    'logboek',       (select coalesce(jsonb_agg(l order by l.tijd desc), '[]'::jsonb) from (select tijd, ouder_id, soort, details from public.logboek order by tijd desc limit 100) l)
  ) into r;
  insert into public.logboek(ouder_id, soort, details) values (auth.uid(), 'beheer_bekeken', '{}'::jsonb);
  return r;
end $$;

-- Proefweek één keer per bankrekening (Sander 3-12): alleen een HMAC van het rekeningnummer uit de iDEAL-cent,
-- met een geheime sleutel die niet in de database staat. Na 2 jaar weg. Het rekeningnummer zelf bewaren we niet.
create table prive.proef_rekeningen (
  hash text primary key,
  tijd timestamptz not null default now()
);
alter table prive.proef_rekeningen enable row level security;
revoke all on prive.proef_rekeningen from anon, authenticated, public;

create or replace function prive.opruimen() returns void
language sql security definer set search_path = '' as $$
  delete from prive.koppelcodes where verloopt < now() - interval '1 day';
  delete from prive.pogingen where tijd < now() - interval '1 day';
  delete from public.logboek where tijd < now() - interval '2 years';
  delete from public.leer_events where tijd < now() - interval '2 years';
  delete from prive.proef_gebruikt where tijd < now() - interval '2 years';
  delete from prive.proef_rekeningen where tijd < now() - interval '2 years';
$$;
revoke all on function prive.opruimen() from anon, authenticated, public;
