-- Herstel: postgres.js zette JSON-tekst nog eens om, waardoor jsonb-kolommen een tekst ("{...}") bevatten in plaats van
-- een object. Daardoor kwam voortgang niet terug op een ander apparaat en zag het portaal geen niveau.
-- Zet in alle jsonb-kolommen van public en prive zo'n tekst terug naar het echte object of de echte lijst.
do $$
declare r record;
begin
  for r in select table_schema s, table_name t, column_name c from information_schema.columns
           where data_type = 'jsonb' and table_schema in ('public', 'prive')
             and table_name in (select table_name from information_schema.tables where table_type = 'BASE TABLE' and table_schema in ('public', 'prive'))
  loop
    execute format($f$update %I.%I set %I = (%I #>> '{}')::jsonb
                      where jsonb_typeof(%I) = 'string' and left(ltrim(%I #>> '{}'), 1) in ('{', '[')$f$,
                   r.s, r.t, r.c, r.c, r.c, r.c);
  end loop;
end $$;
