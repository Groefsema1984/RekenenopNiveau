-- Dyslexie- en dyscalculiemodus (7-12-2026).
-- Twee neutrale schakelaars per kind die de ouder in het portaal aan- of uitzet. We bewaren alleen aan of uit:
-- geen reden, geen verklaring, geen datum. Ieder kind mag de standen gebruiken. De apps krijgen de stand mee bij
-- het koppelen en bij elke opslag, en zetten dan extra hulpmiddelen aan (voorlezen, ruimere tekst, extra tijd,
-- hulpkaarten bij rekenen).
alter table public.kinderen add column if not exists leessteun  boolean not null default false;
alter table public.kinderen add column if not exists rekensteun boolean not null default false;
grant update (leessteun, rekensteun) on public.kinderen to authenticated;   -- de ouder zelf, via de bestaande policy "wijzigen" (alleen eigen kinderen)
