-- Hardop spreken bij Engels (22-12-2026, keuze Sander via thread 19).
-- Spraakherkenning in de browser stuurt het geluid naar Google of Apple. Daarom staat het thuis standaard UIT
-- en zet alleen de ouder het per kind aan in het portaal. We bewaren alleen aan of uit. De Engels-app krijgt de
-- stand mee als steun.spreken bij het koppelen en bij elke opslag, net als de dyslexiemodus.
alter table public.kinderen add column if not exists spreken boolean not null default false;
grant update (spreken) on public.kinderen to authenticated;   -- de ouder zelf, via de bestaande policy "wijzigen" (alleen eigen kinderen)
