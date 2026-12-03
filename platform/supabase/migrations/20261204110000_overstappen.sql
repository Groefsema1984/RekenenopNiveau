-- Overstappen en apps wijzigen bij een lopend abonnement:
-- * abonnementen.wijziging: hoe de volgende periode eruitziet ({pakket, extra, plan}) als dat anders is dan nu.
--   Van maand naar jaar (of terug) en een app eraf gaan in bij de volgende afschrijving; tot dan blijft alles zoals het is.
-- * betalingen.soort 'bijbetaling': een app erbij midden in een betaald jaar; de rest van het jaar wordt via de incasso bijbetaald.
alter table public.abonnementen add column if not exists wijziging jsonb;
alter table public.betalingen drop constraint if exists betalingen_soort_check;
alter table public.betalingen add constraint betalingen_soort_check check (soort in ('proef','eerste','termijn','bijbetaling'));
