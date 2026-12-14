-- Cadeaucodes zijn wettelijk minimaal 2 jaar geldig (art. 6:236 BW, cadeaubonnen).
-- Al verkochte, nog niet ingewisselde codes krijgen dezelfde termijn: 24 maanden na het betalen.
update prive.cadeaus
   set geldig_tot = betaald_op + interval '24 months'
 where status = 'betaald' and betaald_op is not null
   and (geldig_tot is null or geldig_tot < betaald_op + interval '24 months');
