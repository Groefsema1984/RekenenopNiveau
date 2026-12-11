-- Opruimen na de wisdatum (11-12-2026): was de gewiste school de laatste school van een bestuur, dan gaat het bestuur
-- met zijn bestuurscode ook weg. Er staan bij een bestuur geen persoonsgegevens, maar een code die nergens meer
-- toegang toe geeft hoort niet te blijven bestaan. Verder ongewijzigd t.o.v. 20261203000000_scholen.sql.
create or replace function prive.scholen_opruimen() returns void
language plpgsql security definer set search_path = '' as $$
declare s record;
begin
  for s in select id, naam, bestuur_id from public.scholen where wissen_op is not null and wissen_op <= current_date loop
    delete from public.scholen where id = s.id;
    insert into public.school_logboek(school_id, soort, details) values (s.id, 'school_gewist_automatisch', jsonb_build_object('naam', s.naam));
    if s.bestuur_id is not null then
      delete from public.besturen b where b.id = s.bestuur_id and not exists (select 1 from public.scholen x where x.bestuur_id = b.id);
    end if;
  end loop;
  delete from prive.school_uitnodigingen where verloopt < now();
  delete from public.leerling_events where tijd < now() - interval '2 years';
  delete from public.school_logboek where tijd < now() - interval '2 years';
  update prive.leerling_apparaten set ingetrokken = now() where ingetrokken is null and coalesce(laatst_gezien, aangemaakt) < now() - interval '1 year';
end $$;
revoke all on function prive.scholen_opruimen() from anon, authenticated, public;
