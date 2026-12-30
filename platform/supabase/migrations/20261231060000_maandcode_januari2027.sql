-- Op Niveau · maandcode JANUARI2027 (thread 27, 30-12-2026): de advertenties van de nieuwjaarsactie krijgen een eigen code,
-- zodat het beheer betaald en onbetaald apart telt. Zelfde 30 dagen en einddatum als NIEUWJAAR.
insert into prive.maandcodes (code, omschrijving, dagen, max, tot)
values ('JANUARI2027', 'advertenties nieuwjaarsactie', 30, 5000, '2027-01-31T22:59:59Z')
on conflict (code) do nothing;
