-- Typcursus (Typen op Niveau) los te koop: €39 eenmalig, 2 jaar toegang voor alle kinderen van het account.
-- De aankoop is een gewone betaling (soort 'aankoop', pakket = product); toegang zolang betaald_op + 24 maanden en niet teruggeboekt.
alter table public.betalingen drop constraint if exists betalingen_soort_check;
alter table public.betalingen add constraint betalingen_soort_check check (soort in ('proef','eerste','termijn','bijbetaling','aankoop'));
