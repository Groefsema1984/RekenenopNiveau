-- Sander 25-12: een gratis account dat beheer maakte (zoals zijn eigen account met de keurder van Apple)
-- mag tot 10 kinderen. Gewone accounts (Mollie, cadeau, maandcode) blijven op 4; democodes blijven zonder grens.
create or replace function prive.kind_controle() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  n int;
  max_kinderen int := 4;
begin
  if tg_op = 'UPDATE' and new.ouder_id <> old.ouder_id then
    raise exception 'Een kind kan niet naar een ander account.';
  end if;
  if tg_op = 'INSERT' and not exists (select 1 from prive.democodes d where d.ouder_id = new.ouder_id) then
    if exists (select 1 from public.abonnementen a where a.ouder_id = new.ouder_id and a.mollie_abonnement is null and a.status = 'actief')
       and not exists (select 1 from prive.cadeaus c where c.ouder_id = new.ouder_id and c.status in ('ingewisseld', 'teruggeboekt'))
       and not exists (select 1 from prive.maandcode_gebruik m where m.ouder_id = new.ouder_id) then
      max_kinderen := 10;
    end if;
    select count(*) into n from public.kinderen k where k.ouder_id = new.ouder_id;
    if n >= max_kinderen then
      raise exception 'Je kunt hooguit % kinderen toevoegen.', max_kinderen;
    end if;
  end if;
  new.bijnaam := btrim(new.bijnaam);
  return new;
end $$;
