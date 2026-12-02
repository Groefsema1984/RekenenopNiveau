# Ouderportaal verhuizen naar op-niveau.nl

Voorbereid op 2-12-2026. Het portaal (inloggen, aanmelden, betalen) staat nu op taalenrekenenopniveau.nl.
Na de lancering gaat het naar op-niveau.nl. Ouders hoeven niets te doen: oude links sturen vanzelf door.

## Vooraf (kan nu al)
1. **Mollie:** GEEN nieuw websiteprofiel maken. Een nieuw profiel krijgt een eigen API-sleutel, en abonnementen die al lopen kun je alleen beheren met de sleutel van het profiel waarop ze zijn gemaakt. Op de dag van het overzetten pas je in Mollie bij het bestaande profiel alleen het website-adres aan naar `https://op-niveau.nl` (Instellingen → Websiteprofielen → profiel → Website). Sleutel en lopende abonnementen blijven dan gewoon werken.
2. **Server:** de workflow "Ouderomgeving live zetten" accepteert op-niveau.nl al (TOEGESTANE_ORIGINS in de workflow).
3. **Site:** de portaalpagina's staan klaar in repo `Groefsema1984/doorsturen-op-niveau`, branch `claude/project-thread-lemm2c`.

## Overzetten (na de lancering, op één avond)
1. In repo doorsturen-op-niveau de portaalpagina's van branch `claude/project-thread-lemm2c` samenvoegen in de Pages-branch.
2. Hier in `platform/site/config.js`: `const PORTAAL = 'op-niveau.nl';` en kopiëren naar repo OpNiveau (basissite). Dan stuurt taalenrekenenopniveau.nl/account.html door naar op-niveau.nl.
3. In Mollie het website-adres van het bestaande profiel op `https://op-niveau.nl` zetten. GitHub-variabele `SITE_URL` = `https://op-niveau.nl`, workflow "Ouderomgeving live zetten" draaien (typ LIVE).
4. Apps: `src/gezin.js` (portaal), `src/voorpagina.js` (basis) en `src/ui.js` (Voor ouders) naar op-niveau.nl, in alle app-repo's.
5. Testen: inloggen met mailcode, aanmelden met €0,01, koppelcode in een app.

Lopende abonnementen blijven gewoon doorlopen: de incasso's hangen aan de klant bij Mollie, niet aan de website.
