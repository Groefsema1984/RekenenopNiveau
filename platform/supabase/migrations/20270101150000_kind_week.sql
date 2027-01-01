-- Voortgang per week voor het ouderplatform (Sander 1-1-2027: per week, maand en jaar; privacy 19 groen).
-- Per thuiskind, vak en week (maandag, Nederlandse tijd) alleen het niveau en het percentage op weg uit de samenvatting
-- die de app al meestuurt (voortgang.vak). Geen naam, geen tekst. Bijgewerkt bij elke sync, dus de laatste stand van die week.
-- Wordt gewist met het kind (cascade) en na 2 jaar (prive.opruimen). Alleen thuisaccounts: scholen hebben leerling_week.
create table if not exists public.kind_week (
  kind_id  uuid not null references public.kinderen(id) on delete cascade,
  app      text not null check (app ~ '^[a-z]{2,16}$'),
  week     date not null check (extract(isodow from week) = 1),
  n        smallint not null check (n between 1 and 12),
  p        smallint not null default 0 check (p between 0 and 100),
  primary key (kind_id, app, week)
);
alter table public.kind_week enable row level security;
revoke all on public.kind_week from anon, authenticated;
grant select on public.kind_week to authenticated;
create policy eigen on public.kind_week for select to authenticated
  using (public.is_beheerder() or exists (select 1 from public.kinderen k where k.id = kind_id and k.ouder_id = auth.uid()));

create or replace function prive.opruimen() returns void
language sql security definer set search_path = '' as $$
  delete from prive.koppelcodes where verloopt < now() - interval '1 day';
  delete from prive.pogingen where tijd < now() - interval '1 day';
  delete from public.logboek where tijd < now() - interval '2 years';
  delete from public.leer_events where tijd < now() - interval '2 years';
  delete from public.kind_week where week < current_date - interval '2 years';
  delete from prive.proef_gebruikt where tijd < now() - interval '2 years';
  delete from prive.proef_rekeningen where tijd < now() - interval '2 years';
  select prive.tpa_snoeien();
  select prive.namen_wissen();
  delete from prive.examencodes where verloopt < now() - interval '1 day';
  update prive.meldingen set gegeven = null where gegeven is not null and tijd < current_date - 90;
  delete from prive.dagsleutels where dag < current_date;
$$;
revoke all on function prive.opruimen() from anon, authenticated, public;
