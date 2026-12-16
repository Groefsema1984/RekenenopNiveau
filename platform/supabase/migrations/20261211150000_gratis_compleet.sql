-- Gratis accounts (door beheer gemaakt) krijgen pakket Compleet: daarin zitten alle vakken, ook vakken die later bijkomen.
-- Eerder kregen ze 'combi' plus de extra's van dat moment; Begrijpend Lezen (9-12) en latere vakken ontbraken dan.
-- Alleen abonnementen zonder Mollie van accounts die met beheer_vrij_account zijn gemaakt; cadeaus en betaalde abonnementen blijven zoals ze zijn.
update public.abonnementen a
   set pakket = 'compleet', extra = '{}', bijgewerkt = now()
 where a.mollie_abonnement is null
   and a.pakket <> 'compleet'
   and exists (select 1 from public.logboek l where l.ouder_id = a.ouder_id and l.soort = 'beheer_vrij_account');
