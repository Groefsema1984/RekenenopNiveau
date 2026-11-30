# Rekenen op Niveau

Eén adaptieve leerlijn zonder klasgrenzen, van de basisschool tot vwo-eindniveau.
Twaalf niveaus, voor de iPad:

| Niveau | Doelgroep | Referentie |
|---|---|---|
| 1–4 | groep 3 t/m 6 | kerndoelen groep 3–6 (geen referentieniveau) |
| 5 | groep 7 | 1F |
| 6 | groep 8 | 1S |
| 7–12 | klas 1 t/m 6 (vmbo tot niveau 8, havo tot 11, vwo tot 12) | 2F (niveau 8) tot 3F (niveau 12) |

- **App:** `index.html` met de app-code in `app.<bouwcode>.js`, allebei gebouwd uit `src/` met `python3 src/build.py` (commit ze samen; de bouw ruimt oude app-bestanden op)
- **Server:** `server/Code.gs` (Google Apps Script + Google Sheet)
- **Controle van alle opgaven:** `node tools/controleer.js` (vorm) en `node tools/orakel.js` (inhoud, realisme en taal)
- **Test van de server zonder Google:** `node tools/servertest.js` (nagebootste Sheet in `tools/gs-mock.js`)
- **Test van de app in de browser:** `python3 -m http.server 8765` en dan `node tools/apptest.js`
- **Automatisch:** al deze controles draaien bij elke wijziging op GitHub (`.github/workflows/controle.yml`)
- **Vóór de pilot:** [TESTLIJST.md](TESTLIJST.md), de generale repetitie op een echte iPad
- **Dekking referentiekader:** [DEKKING.md](DEKKING.md) (`node tools/dekking.js`)

Leerlingen maken een account met naam en groep of klas (met schooltype vanaf klas 1), doen een instaptoets en oefenen daarna adaptief.
Docenten openen het docentenscherm via "Docent" met de docentcode uit `Code.gs`.

## Eigen huisstijl per school

Elke schoolomgeving (zoals rekenenopniveau.nl/dekerkuil) kan een eigen huisstijl krijgen: kleuren, logo, koplettertype en welkomsttekst. Dat staat per school in één blok in `src/schoolthema.js`; het logo staat in de map van de schoolpagina (`dekerkuil/logo.webp`). De hoofdsite houdt altijd de gewone huisstijl. Het thema is actief op de schoolpagina en bij leerlingen die met een kaartje van die school zijn ingelogd. Tekstkleuren moeten minstens 4,5:1 contrast op wit halen; `node tools/thematest.js` controleert dat. Gebruik een schoollogo pas definitief als de school daar toestemming voor heeft gegeven.

## Eigendom
© 2026 S. Groefsema. Alle rechten voorbehouden. Dit is géén open-source software: zie [LICENSE](LICENSE).
De broncode is openbaar zichtbaar omdat GitHub Pages dat (gratis) vereist; dat geeft niemand het recht om hem te hergebruiken.
