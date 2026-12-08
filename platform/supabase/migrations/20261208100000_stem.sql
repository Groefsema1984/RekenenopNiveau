-- Voorleesstem Aoede (Google Chirp 3 HD) voor alle Op Niveau-apps (8-12-2026).
-- De apps sturen alleen de tekst van een opgave (nooit iets over het kind). De server neemt een zin één keer op,
-- bewaart de mp3 in de openbare bucket "stem" en geeft daarna steeds hetzelfde bestand terug.
-- prive.stem onthoudt welke zinnen al zijn opgenomen en hoeveel tekens dat kostte (voor de dagelijkse kostenrem).
create table if not exists prive.stem (
  sleutel text primary key,
  taal    text not null,
  tekens  integer not null,
  gemaakt timestamptz not null default now()
);
create index if not exists stem_gemaakt on prive.stem (gemaakt);
-- openbare bucket voor de mp3's (alleen lezen; schrijven doet alleen de server met de service-sleutel)
do $$ begin
  if exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('stem', 'stem', true, 1048576, array['audio/mpeg']) on conflict (id) do nothing;
  end if;
end $$;
