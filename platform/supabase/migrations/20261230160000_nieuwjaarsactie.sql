-- Op Niveau · nieuwjaarsactie (Sander 30-12-2026): elk nieuw gezin dat zich tot en met 31 januari 2027 aanmeldt,
-- krijgt 30 dagen Compleet op Niveau gratis, zonder betaalgegevens. Werkt als een gewone maandcode (zie 20261223070000):
-- de site (config.js actie) vult de code zelf in, de ouder ziet hem niet. Na de maand stopt het vanzelf.
-- Aparte code, zodat we in het beheer zien hoeveel gezinnen via de actie kwamen (los van VRIENDEN en SAMEN2027).
insert into prive.maandcodes (code, omschrijving, dagen, max, tot)
values ('NIEUWJAAR', 'nieuwjaarsactie januari 2027', 30, 5000, '2027-01-31T22:59:59Z')
on conflict (code) do nothing;
