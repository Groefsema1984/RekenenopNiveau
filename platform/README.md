# Ouderomgeving: Taal en Rekenen op Niveau thuis

Ouders sluiten via de basissite (taalenrekenenopniveau.nl) een abonnement af voor Rekenen op Niveau én Taal op Niveau.

- **Proef:** 7 dagen gratis. Bij de start een iDEAL-betaling van €0,01 (rekeningcontrole); die legt de machtiging voor automatische incasso vast.
- **Daarna:** één programma (Rekenen of Taal) €2,50 per maand of €20 per jaar; combinatie Rekenen + Taal €4 per maand of €35 per jaar. Prijs geldt per kind, met gezinskorting: 2e kind 20%, 3e 30%, 4e 40% korting (`GEZINSKORTING` in regels.js). Kind erbij of eraf past het Mollie-abonnement direct aan (vanaf de volgende afschrijving). Jaar: opzeggen kan altijd, geen terugbetaling. Via SEPA-incasso door Mollie. Opzeggen met één knop. Bedragen staan in `PRIJZEN` (regels.js) en in `beheer_overzicht` (mrr) in de migratie.
- **Gezin:** één abonnement voor hooguit 4 kinderen; kinderen toevoegen/verwijderen gaat via de functie `ouder` (kind_toevoegen, kind_verwijderen). Wisselen van pakket = opzeggen en opnieuw starten (de nieuwe periode sluit aan).
- **Ouder:** logt in met een accountcode (16 tekens). Bij het aanmelden krijgt de ouder ook een reservecode; die logt niet in, maar vervangt beide codes als de accountcode kwijt is. Geen naam, e-mailadres of wachtwoord. Supabase Auth krijgt een afgeleid adres (`o<hash>@ouder.op-niveau.nl`, zie `accountInlog` in regels.js). Oude accounts met een e-mailadres stappen bij de eerste inlog over (`nieuwe_codes`). Beheer kan nieuwe codes maken op Mollie-klantnummer (`beheer_codes`).
- **Kind:** heeft een bijnaam (hooguit 20 tekens), geen e-mail of wachtwoord. De ouder maakt een koppelcode (8 tekens, 15 minuten geldig, één keer bruikbaar) en het apparaat krijgt een eigen sleutel die de ouder kan intrekken.

**Status: gebouwd en getest, nog niet live.** In de apps staat `GEZIN.url` leeg (src/gezin.js), en in de site staat `config.js` leeg. Zolang dat zo is, ziet niemand iets van de ouderomgeving en werken de apps precies zoals nu.

## Hoe het in elkaar zit

```
ouder (browser)  ── taalenrekenenopniveau.nl (platform/site, statisch)
   │  inloggen met accountcode (Supabase Auth, afgeleid adres)
   │  eigen kinderen/voortgang lezen ── Supabase database (Ierland, EU), Row Level Security
   └─ functie "ouder": abonnement starten/opzeggen, koppelcode, export, account wissen
                           │
                           └── Mollie: iDEAL-betaling (first) → mandaat → abonnement (startdatum na de proef)
Mollie ── functie "mollie-webhook" (haalt de status zelf op bij Mollie, vertrouwt het bericht niet)
kind (app) ── functie "app": koppel (code → apparaatsleutel) en sync2 (zelfde protocol als de Google Sheet-server)
kind (Woordjes) ── functie "woordjes": foto van een woordenlijst laten lezen door Claude (alleen met Woordjes in het abonnement; foto wordt niet bewaard)
```

| Map | Inhoud |
| --- | --- |
| `supabase/migrations/` | Tabellen, Row Level Security, hulpfuncties, beheeroverzicht, dagelijks opruimen |
| `supabase/functions/_shared/regels.js` | Prijzen, proefduur, toegangsregel, codes, samenvoegen van voortgang |
| `supabase/functions/_shared/handlers.js` | Alle serverlogica (ouder, app, webhook) |
| `supabase/functions/_shared/lezen.js` | Woordjes op Niveau: vraag aan Claude, antwoordschema en controle van foto en antwoord |
| `supabase/functions/_shared/deps.ts` | Koppeling met Postgres, Mollie, Supabase Auth en Claude (Anthropic) |
| `site/` | Basissite, ouderportaal (`account.html`), beheer (`beheer.html`), concept-voorwaarden en -privacy |
| `tests/` | `platformtest.mjs` (database + serverlogica + nagebootste Mollie), `gezinapptest.mjs` (app in de browser), `portaaltest.mjs`, `sitetest.mjs` |

Prijzen en proefduur staan **alleen** in `regels.js` op de server. De website stuurt alleen pakket en `maand` of `jaar` mee. `site/js/tarieven.js` is een kopie om te tonen; platformtest controleert dat die gelijk is.

**Woordjes op Niveau** (app in repo WoordjesopNiveau) kan op twee manieren: als los pakket `woordjes` (€1,50 per maand of €12 per jaar per kind) of als extra bij Rekenen, Taal of Rekenen + Taal (kolom `abonnementen.extra`, zelfde bedragen erbovenop, met gezinskorting). De ouder zet het extra aan of uit in het portaal (actie `extra`); het is meteen te gebruiken en de incasso past zich aan vanaf de volgende afschrijving. Foto's lezen: hooguit 40 per kind per dag en 3000 in totaal per dag (kostenrem). Zonder `ANTHROPIC_API_KEY` leest de app de foto in de browser (Tesseract).

**Engels op Niveau** (app in repo EngelsopNiveau, `engelsopniveau.nl`) werkt net zo: los pakket `engels` (€2,50 per maand of €20 per jaar per kind, zelfde prijs als Rekenen of Taal) of als extra `engels` bij elk ander pakket (zelfde bedragen erbovenop, met gezinskorting). De app koppelt en bewaart de voortgang via de functie `app?app=engels`; de koppellink gaat naar `APP_ENGELS_URL` (standaard https://engelsopniveau.nl). Migratie `20261202010000_engels.sql`.

**Geschiedenis op Niveau** (app in repo GeschiedenisopNiveau, `geschiedenisopniveau.nl`) werkt precies zo: los pakket `geschiedenis` (€2,50 per maand of €20 per jaar per kind) of extra `geschiedenis` bij elk ander pakket. Geen eigen Google-server: de app koppelt en bewaart de voortgang alleen via de functie `app?app=geschiedenis`; de koppellink gaat naar `APP_GESCHIEDENIS_URL` (standaard https://geschiedenisopniveau.nl). Migratie `20261202020000_geschiedenis.sql`.

**Topo op Niveau** (app in repo TopoopNiveau, `topoopniveau.nl`) werkt net zo: los pakket `topo` (€2,50 per maand of €20 per jaar per kind) of extra `topo` bij elk ander pakket. Geen eigen Google-server: koppelen en voortgang lopen via de functie `app?app=topo`; de koppellink gaat naar `APP_TOPO_URL` (standaard https://topoopniveau.nl). Migratie `20261202030000_topo.sql`.

**Verkeer op Niveau** (app in privé-repo VerkeeropNiveau, nog geen domein) werkt net zo: los pakket `verkeer` (€2,50 per maand of €20 per jaar per kind) of extra `verkeer` bij elk ander pakket. Koppelen en voortgang via de functie `app?app=verkeer`; de koppellink gaat naar `APP_VERKEER_URL` (standaard https://verkeeropniveau.nl, nog niet geregistreerd: eerst domein kiezen en dan ook in `TOEGESTANE_ORIGINS` zetten). Migratie `20261202110000_verkeer.sql`. Het ouderportaal en de site tonen Verkeer nog niet.

**Typen op Niveau** (app in privé-repo TypenopNiveau, nog geen domein; standaard `APP_TYPEN_URL` is https://typenopniveau.nl) werkt net zo: los pakket `typen` (€2,50 per maand of €20 per jaar per kind) of extra `typen` bij elk ander pakket. Koppelen en voortgang via de functie `app?app=typen`. Migratie `20261202120000_typen.sql`. Op de site staat Typen pas als `typen` in `OPNIVEAU.toon` staat.

**Natuur & Techniek op Niveau** (app in privé-repo NatuurenTechniekopNiveau, nog geen domein; standaard `APP_NATUUR_URL` is https://natuurentechniekopniveau.nl) werkt net zo: los pakket `natuur` (€2,50 per maand of €20 per jaar per kind) of extra `natuur` bij elk ander pakket. Koppelen en voortgang via de functie `app?app=natuur`. Migratie `20261202130000_natuur.sql`. Op de site verborgen tot de lancering (`data-toon="natuur"`).

**Burgerschap op Niveau** (app in privé-repo BurgerschapopNiveau, nog geen domein en nergens live; standaard `APP_BURGERSCHAP_URL` is https://burgerschapopniveau.nl, dat domein is nog niet geregistreerd) werkt net zo: los pakket `burgerschap` (€2,50 per maand of €20 per jaar per kind) of extra `burgerschap` bij elk ander pakket. Koppelen en voortgang via de functie `app?app=burgerschap`. Migratie `20261202140000_burgerschap.sql`. Op de site staat Burgerschap pas als `burgerschap` in `OPNIVEAU.toon` staat.

## Scholen (schoolaccounts en docentendashboard)

Sinds 3-12-2026 kunnen scholen op hetzelfde EU-platform als de ouders, in plaats van een eigen Google Sheet per app. Code: migratie `20261203000000_scholen.sql`, serverlogica `_shared/school.js`, functie `school`, schoolportaal `site/school.html`, scholen aanmaken in `beheer.html`. Nog niets live: de functie staat pas op Supabase na de volgende run van de live-workflow, en in de apps staat de schoolinlog uit (`SCHOOL_AAN` in `src/school.js` van de app).

- **Wie doet wat.** Op Niveau maakt een school aan in `beheer.html` (met tweestapsverificatie): naam, apps (licentie), licentie tot, wisdatum, en het e-mailadres van de schoolbeheerder. Die logt in op `school.html` met een code per e-mail, maakt klassen, laat per klas inlogcodes maken (kaartjes om te printen) en nodigt leerkrachten uit, per klas. Een leerkracht logt in de app in via **Docent** met e-mail en code en ziet alleen de eigen klassen.
- **Leerling.** Inlogcode van 10 tekens (±49 bits, alleen als SHA-256 in de database, rem op raden: hooguit 100 foute codes per kwartier per adres en 3000 in totaal; een goede code telt ruim mee, zodat hele klassen achter één schoolnetwerk tegelijk kunnen inloggen; per code hooguit 20 keer inloggen per kwartier) → apparaattoken. Op de server staat alleen een nummer in de klas; een naam alleen als de school die zelf invult. Een naam die de leerling in de app kiest, blijft op het apparaat. Nieuwe code maken logt alle apparaten uit; de voortgang blijft.
- **Dicht voor de API.** Alle scholentabellen hebben RLS zonder policies: alleen de functie `school` komt erbij en die controleert per verzoek de rol (leerkracht van die klas, schoolbeheerder van die school, of Op Niveau met aal2).
- **Wissen.** `scholen.wissen_op` (einddatum plus bewaartermijn uit de verwerkersovereenkomst): daarna wist `prive.scholen_opruimen()` (dagelijks via pg_cron) de hele school. De schoolbeheerder kan altijd alles downloaden (export) en klassen of leerlingen wissen. Gebeurtenissen en het schoollogboek gaan na 2 jaar weg.
- **Bewaard per leerling per app:** de leerstaat (zoals thuis), een kleine samenvatting voor het klassenoverzicht, en de gebeurtenissen fout, toets, signaal en niveau. Losse antwoorden ('item') niet.
- **De Kerkuil** (Rekenen en Taal) staat nog op de Google-servers. Verhuizen pas na de demo van 8-12 en het akkoord van de school; dan per app `src/school.js` toevoegen zoals in Engels op Niveau.
- **Nog niet in de schoolversie:** itemanalyse per opgavesjabloon en de ElevenLabs-voorleesstem (stonden in Code.gs).

## Beveiliging in het kort

- Row Level Security op elke tabel. Een ouder kan alleen eigen kinderen lezen/toevoegen/wijzigen/wissen (alleen naam en groep). Abonnementen, betalingen en apparaten schrijft alleen de server.
- Geen geheimen leesbaar in de database: koppelcodes en apparaatsleutels staan er alleen als SHA-256-hash; e-mailadressen van oud-proefgebruikers (alleen oude accounts) als HMAC; reservecodes als SHA-256-hash. Geen weekmail meer: het weekoverzicht staat in het portaal.
- Webhook: Mollie stuurt alleen een id; de server haalt de betaling zelf op en controleert klant, bedrag en valuta. Herhaalde webhooks doen niets dubbel.
- Snelheidsbeperking op koppelen (10 per kwartier per adres) en op starten/koppelcodes per ouder.
- Alleen verzoeken vanaf de eigen domeinen (CORS-lijst); strenge Content-Security-Policy, geen externe scripts (supabase-js zelf gehost), geen trackers.
- Beheer (`beheer.html`) werkt alleen met tweestapsverificatie (aal2 in de database afgedwongen) en elke inzage komt in het logboek.
- Account verwijderen wist alles (cascade), stopt het Mollie-abonnement en trekt het mandaat in. Betalingen blijven 7 jaar bewaard zonder koppeling (fiscale bewaarplicht).

## Tests

```
npm install --no-save @electric-sql/pglite@0.2.17 playwright@1.49.1
node platform/tests/platformtest.mjs                 # 414 controles
python3 -m http.server 8765 --bind 127.0.0.1 &       # in de map van de app
node platform/tests/gezinapptest.mjs rekenen         # of: taal (dan taalopniveau op 8765 serveren)
python3 -m http.server 8766 --bind 127.0.0.1 --directory platform/site &
node platform/tests/sitetest.mjs && node platform/tests/portaaltest.mjs && node platform/tests/schoolportaaltest.mjs
node platform/tests/schooltest.mjs                   # scholen: rechten, codes, wissen (100 controles)
node platform/tests/schoolapptest.mjs engels         # met Engels op Niveau op 8765: leerling + leerkracht in de app
```

## Live zetten (pas bij de lancering)

1. **Supabase** – project "Op Niveau" (ref pgdnappzbdlukhtjpkhk) staat in regio *West EU (Ierland, eu-west-1)*, Pro-abonnement (dagelijkse back-ups, geen pauze). Daarna:
   - Authentication > Providers > Email: aan, "Confirm email" aan. Authentication > Emails: eigen SMTP instellen (EU-dienst, bijv. Brevo of Postmark EU) en in de mailtemplate `{{ .Token }}` opnemen (de inlogcode).
   - Authentication > URL Configuration: Site URL `https://taalenrekenenopniveau.nl`.
   - Authentication > MFA: TOTP aan.
   - Verwerkersovereenkomst (DPA) van Supabase accepteren.
2. **Mollie** – account op naam van de onderneming (KvK), iDEAL en SEPA-incasso aanzetten. Eerst testen met de `test_`-sleutel.
3. **GitHub** – bij Settings > Secrets and variables > Actions de geheimen en variabelen uit `.github/workflows/ouderomgeving-live.yml` invullen, een omgeving `productie` maken (met verplichte goedkeuring), daarna de workflow met de hand starten en `LIVE` typen.
4. **Beheerder** – zelf inloggen op het ouderportaal, dan in de SQL-editor: `insert into public.beheerders(user_id) select id from auth.users where email = '…';` en via `beheer.html` tweestapsverificatie instellen.
5. **Website** – `site/config.js` invullen (project-URL en anon/publishable key), de site op taalenrekenenopniveau.nl zetten, en in beide apps `GEZIN.url` invullen in `src/gezin.js` en opnieuw bouwen.
6. **Proefrondes met testsleutel** – hele route doorlopen: aanmelden, €1 betalen (Mollie-testbetaling), kind koppelen op iPad, oefenen, opzeggen, export, verwijderen. Daarna de `live_`-sleutel zetten.

## Nog te doen vóór de socials (checklist)

- [ ] Jurist: voorwaarden en privacyverklaring (concept in `site/`), herroeping bij directe start, verlenging jaarabonnement, bedenktijd, KvK-/adresgegevens.
- [ ] Herinneringsmail een paar dagen vóór het einde van de proef (aanbevolen; e-maildienst nodig).
- [ ] Bevestigingsmail na aanmelden en na opzeggen.
- [ ] Verwerkingsregister en korte DPIA (kinderen, leerdata).
- [ ] Datalekprocedure (zie het pilotdocument) ook voor de ouderomgeving.
- [ ] 2FA op GitHub, Supabase, Mollie en de domeinregistrar.
- [ ] Open inschrijving in de apps (naam + klas, zonder abonnement) uitzetten of beperken tot scholen, anders is thuisgebruik ook gratis mogelijk.
- [ ] Testronde met een paar ouders (proef met echte iDEAL-betaling, daarna terugbetalen).
