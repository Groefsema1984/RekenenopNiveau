# Werkafspraken voor Claude

Kwaliteit staat op één. Lees en volg [KWALITEIT.md](KWALITEIT.md) bij elke wijziging aan vragen, uitleg of andere teksten:

- Draai `node tools/taalcheck/taalcheck.mjs` (spelling en grammatica met LanguageTool) en los nieuwe meldingen op voordat je commit. Zet alleen meldingen die je hebt nagekeken en die echt geen fout zijn met `--akkoord` op de lijst.
- Loop de nakijklijst uit KWALITEIT.md na voor elke nieuwe of gewijzigde vraag: één goed antwoord, feiten gecontroleerd, spelling volgens Woordenlijst.org, twijfelgevallen volgens Taaladvies.net, leesniveau passend bij de groep.
- Een nieuwe Op Niveau-app krijgt vanaf de eerste versie `tools/taalcheck/`, `taalcheck.json`, `KWALITEIT.md`, dit bestand en de taalcheck-stap in de automatische controle.

## Geen persoonsgegevens (vaste regel)

Op Niveau slaat geen persoonsgegevens op en koppelt niets aan personen. Een datalek moet dus niets bruikbaars opleveren. Zie [KWALITEIT.md](KWALITEIT.md), punt 7.

- Geen velden of kolommen voor naam, e-mailadres, telefoon, adres, geboortedatum, BSN, IBAN, IP-adres of foto. Een leerling is een nummer in de groep, een leerkracht logt in met een docentcode, een kind kiest een voornaam die alleen op het eigen apparaat blijft.
- Geen Google Sheets of andere opslag buiten het platform van Op Niveau (Supabase, EU). Contact gaat per gewone mail naar info@, niet via een formulier dat iets bewaart.
- `platform/tests/geenpersoonsgegevens.mjs` houdt in de automatische controle elke nieuwe kolom tegen die op een persoonsgegeven lijkt. Voeg daar geen uitzondering aan toe zonder akkoord van Sander.
