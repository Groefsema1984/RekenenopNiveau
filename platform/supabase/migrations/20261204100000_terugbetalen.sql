-- Automatisch terugbetalen (herroeping binnen 14 dagen, opzeggen na een jaarverlenging, dubbel betaald):
-- per betaling bijhouden hoeveel er al via Mollie is teruggestort, zodat er nooit twee keer wordt terugbetaald.
alter table public.betalingen add column if not exists terugbetaald numeric(8,2) not null default 0 check (terugbetaald >= 0);
