-- Groep gaat elk schooljaar vanzelf een groep hoger (Sander 25-12): op 1 augustus (Nederlandse tijd) schuift elk kind één groep of klas op.
-- Heeft de ouder de groep in het nieuwe schooljaar al zelf aangepast, dan telt er niets meer bij (groep_schooljaar is dan al het nieuwe jaar).
-- Van groep 8 naar de middelbare school kiest de ouder zelf de klas (vmbo, havo of vwo): groep 8 blijft staan tot de ouder kiest.
-- Na het laatste leerjaar (klas 4 vmbo, klas 5 havo, klas 6 vwo) blijft de groep staan.

-- Schooljaar als jaartal van 1 augustus: 1-8-2026 t/m 31-7-2027 = 2026.
create or replace function prive.schooljaar(t timestamptz) returns int
language sql immutable set search_path = '' as $$
  select extract(year from ((t at time zone 'Europe/Amsterdam') - interval '7 months'))::int
$$;

create or replace function prive.groep_volgende(g text) returns text
language sql immutable set search_path = '' as $$
  select case
    when g ~ '^groep [3-7]$' then 'groep ' || (substr(g, 7)::int + 1)
    when g = 'groep 8' then g
    when g ~ '^klas [1-3] vmbo$' or g ~ '^klas [1-4] havo$' or g ~ '^klas [1-5] vwo$'
      then 'klas ' || (substr(g, 6, 1)::int + 1) || substr(g, 7)
    else g
  end
$$;

alter table public.kinderen add column if not exists groep_schooljaar int not null default prive.schooljaar(now());

-- Past de ouder de groep aan (of komt er een kind bij), dan geldt die groep voor het huidige schooljaar.
create or replace function prive.groep_schooljaar_zet() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.groep_schooljaar is not distinct from old.groep_schooljaar then
    new.groep_schooljaar := prive.schooljaar(now());
  end if;
  return new;
end $$;
drop trigger if exists kinderen_groep_schooljaar on public.kinderen;
create trigger kinderen_groep_schooljaar before insert or update of groep on public.kinderen
  for each row execute function prive.groep_schooljaar_zet();

-- Dagelijks (pg_cron): alle kinderen uit een vorig schooljaar één stap per verstreken jaar hoger.
create or replace function prive.groepen_ophogen(nu timestamptz default now()) returns int
language plpgsql security definer set search_path = '' as $$
declare n int := 0; stap int;
begin
  loop
    update public.kinderen
       set groep = prive.groep_volgende(groep), groep_schooljaar = groep_schooljaar + 1
     where groep_schooljaar < prive.schooljaar(nu) and groep <> 'groep 8';
    get diagnostics stap = row_count;
    exit when stap = 0;
    n := n + stap;
  end loop;
  return n;
end $$;
revoke all on function prive.groepen_ophogen(timestamptz) from public, anon, authenticated;
revoke all on function prive.groep_schooljaar_zet() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('opniveau-groepen-ophogen', '7 1 * * *', 'select prive.groepen_ophogen()');
  elsif exists (select 1 from pg_roles where rolname = 'supabase_admin') then
    -- op de echte Supabase moet de dagelijkse taak er zijn; anders gaat niemand op 1 augustus een groep hoger (keuring 16)
    raise exception 'pg_cron ontbreekt: de groepen gaan dan niet vanzelf omhoog. Zet pg_cron aan in Supabase en draai de migratie opnieuw.';
  else
    raise notice 'pg_cron ontbreekt (testdatabase): geen dagelijkse taak voor het ophogen van de groepen.';
  end if;
end $$;
