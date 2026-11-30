# Rekenen op Niveau in Google Play

Alles om de webapp als Android-app (Trusted Web Activity) in Google Play te zetten. **Nog niet gebruiken**: dit kan pas als `rekenenopniveau.nl` live staat (zie LANCERING.md). Het volledige stappenplan en de keuzes staan in het adviesdocument in het project.

## Wat hier staat

| Bestand | Waarvoor |
| --- | --- |
| `twa-manifest.json` | Instellingen voor Bubblewrap: pakketnaam `nl.rekenenopniveau.app`, start op `https://rekenenopniveau.nl/?bron=play`, kleuren en iconen. |
| `assetlinks.json` | Bewijs dat app en website bij elkaar horen. Hoort later op `https://rekenenopniveau.nl/.well-known/assetlinks.json`. |
| `store/` | Feature graphic (1024×500) en voorlopige schermafbeeldingen voor telefoon en tablet. Vernieuwen vlak voor de inzending. |

## De app bouwen (bij de lancering)

Makkelijkst: **PWABuilder** (pwabuilder.com, in de browser, gratis).
1. Vul `https://rekenenopniveau.nl` in, kies **Package for stores › Android › Google Play**.
2. Neem de waarden uit `twa-manifest.json` over: Package ID `nl.rekenenopniveau.app`, start-URL `/?bron=play`, Display standalone, Notifications uit.
3. Kies **Signing key: Create new**. Je krijgt een zip met `.aab` (voor Google Play), `signing.keystore` + `signing-key-info.txt` en `assetlinks.json`.
4. **Bewaar de keystore en het wachtwoord op twee veilige plekken** (niet in deze repo). Zonder die sleutel kun je geen update meer uploaden.

Alternatief (Claude of een terminal): `npm i -g @bubblewrap/cli`, dan in deze map `bubblewrap update` en `bubblewrap build`. Bubblewrap installeert zelf Java en de Android SDK.

## Website koppelen (Digital Asset Links)

1. Play Console › app › **Testen en releasen › App-integriteit**: kopieer de **SHA-256** van de *App signing key* (de sleutel van Google, niet alleen je eigen uploadsleutel).
2. Zet die in `assetlinks.json` (eventueel naast de SHA-256 van je uploadsleutel) en zet het bestand op `.well-known/assetlinks.json` in de hoofdmap van deze repo.
3. GitHub Pages slaat mappen met een punt over. Zet daarom een leeg bestand `.nojekyll` in de hoofdmap.
4. Controleer: `https://rekenenopniveau.nl/.well-known/assetlinks.json` moet de JSON tonen. Klopt het niet, dan toont de app een adresbalk bovenin.

## Winkelvermelding (concept)

**Naam:** Rekenen op Niveau
**Korte beschrijving (max. 80 tekens):** Adaptief rekenen oefenen van groep 3 tot vwo, met uitleg bij elke fout.
**Categorie:** Onderwijs · **Doelgroep:** 6 t/m 12 jaar en 13 jaar en ouder (valt onder het Families-beleid)
**Contact:** info@rekenenopniveau.nl · **Privacyverklaring:** https://rekenenopniveau.nl/privacy (nog te maken)

**Volledige beschrijving:**

Rekenen op Niveau is één doorlopende rekenleerlijn van groep 3 tot vwo-eindniveau, zonder klasgrenzen.

• Start met een korte instaptoets; daarna oefen je precies op jouw niveau.
• Uitleg bij elke fout, met modellen zoals de strook, getallenlijn en verhoudingstabel.
• Herhaling op het goede moment, zodat je het ook na weken nog weet.
• Voorlezen en een rustige modus voor leerlingen die dat nodig hebben.
• Voor docenten: een overzicht van de groep, met signalen per leerling.

Werkt met een account van school of van een ouder. Geen advertenties, geen tracking.
Gemaakt door een docent; © S. Groefsema.

## In de app

- `?bron=play` zet op het apparaat de vlag `opniveau-bron=play`; `inStoreApp()` geeft dan `true`. Gebruik dat om in de Play-versie **geen betaalscherm of prijzen** te tonen (Google Play staat betalen buiten Play om voor digitale abonnementen niet toe). Ouders sluiten het abonnement af op de website en loggen in de app alleen in.
- `?bron=web` zet de vlag terug.
