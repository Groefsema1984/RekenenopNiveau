-- Gezinskorting en gratis proef (1 december 2026)
-- * abonnementen.bedrag: het bedrag dat Mollie nu per termijn afschrijft (met gezinskorting: 2e kind 40%, 3e 50%, 4e 60% korting).
-- * Kinderen toevoegen en verwijderen gaat voortaan alleen via de serverfunctie "ouder", zodat de server de prijs
--   bij Mollie meteen aanpast. Naam en groep wijzigen mag de ouder nog wel zelf (dat verandert de prijs niet).

alter table public.abonnementen add column if not exists bedrag numeric(8,2) check (bedrag is null or bedrag > 0);

revoke insert (naam, groep) on public.kinderen from authenticated;
revoke insert, delete on public.kinderen from authenticated;
drop policy if exists toevoegen on public.kinderen;
drop policy if exists wissen on public.kinderen;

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
                        select jsonb_build_object('id', o.id, 'email', u.email, 'aangemaakt', o.aangemaakt,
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
