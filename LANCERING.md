# Lancering eigen domeinen

Eerst de domeinen kopen, dan deze stappen volgen. Oude links (groefsema1984.github.io/…) blijven werken: GitHub stuurt ze vanzelf door naar het nieuwe adres.

| Domein | Rol | Hoe |
| --- | --- | --- |
| rekenenopniveau.nl | Rekenen op Niveau (scholen: /dekerkuil) | GitHub Pages van repo RekenenopNiveau |
| taal-op-niveau.nl | Taal op Niveau | GitHub Pages van repo TaalopNiveau |
| taalenrekenenopniveau.nl | Basissite voor ouders en scholen | GitHub Pages van een nieuwe repo (zie stap 4), of tijdelijk doorsturen naar rekenenopniveau.nl/start/ |
| rekenen-op-niveau.nl | Doorsturen | Doorsturen (301) bij de registrar naar https://rekenenopniveau.nl |
| taal-en-rekenen-op-niveau.nl | Doorsturen | Doorsturen (301) naar https://taalenrekenenopniveau.nl |
| rekenenentaalopniveau.nl | Doorsturen | Doorsturen (301) naar https://taalenrekenenopniveau.nl |

## 1. DNS-regels (bij de registrar, voor elk van de drie hoofddomeinen)

| Type | Naam | Waarde |
| --- | --- | --- |
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| AAAA | @ | 2606:50c0:8000::153 |
| AAAA | @ | 2606:50c0:8001::153 |
| AAAA | @ | 2606:50c0:8002::153 |
| AAAA | @ | 2606:50c0:8003::153 |
| CNAME | www | groefsema1984.github.io. |

Verwijder eventuele standaard-A-records van de registrar (parkeerpagina).

## 2. Domein koppelen in GitHub (per repo)

1. Repo › Settings › Pages › Custom domain: vul het domein in (bijv. `rekenenopniveau.nl`) en klik Save.
2. Wacht tot de DNS-controle groen is (minuten tot een paar uur).
3. Zet **Enforce HTTPS** aan zodra dat kan.
4. Aanrader: GitHub › Settings (account) › Pages › Verified domains: verifieer elk domein (voorkomt kaping).

## 3. Doorsturen en e-mail (bij de registrar)

- De drie extra domeinen: "Doorsturen / URL forwarding", permanent (301), naar het hoofddomein.
- E-mail: maak `info@rekenenopniveau.nl` aan als doorstuuradres naar je eigen mailbox (staat op de basissite).

## 4. Basissite taalenrekenenopniveau.nl

De basissite voor ouders staat in deze repo onder `platform/site/` (met ouderportaal `account.html`). De oude `start/index.html` is alleen nog een tijdelijke voorpagina.

- **Snelle route (nu):** stuur taalenrekenenopniveau.nl bij de registrar door (301) naar https://rekenenopniveau.nl/start/.
- **Bij de lancering van de ouderomgeving:** maak op GitHub een lege repo `TaalEnRekenenOpNiveau` en voeg die toe aan het project. Claude zet de inhoud van `platform/site/` erin, daarna stap 1 en 2 voor dat domein.
- Zet dan bij de Supabase-functies het secret `TOEGESTANE_ORIGINS` op `https://taalenrekenenopniveau.nl,https://rekenenopniveau.nl,https://taal-op-niveau.nl` (de functies lezen dit in `platform/supabase/functions/_shared/deps.ts`).

## Belangrijk: wissel vóór de start van de pilot

Een ander adres is voor de browser een andere website. Wat op het apparaat staat (ingelogd zijn, de voornaam, een app op het beginscherm) gaat dus niet mee van groefsema1984.github.io naar rekenenopniveau.nl. De voortgang zelf staat op de server en komt terug zodra een leerling opnieuw inlogt met het kaartje.

- Koppel de domeinen dus **vóórdat** de leerkrachten de codekaartjes printen: de kaartjes tonen het adres waarop ze geprint zijn.
- Gebeurt het tijdens de pilot: laat leerlingen één keer opnieuw inloggen met hun kaartje en een app op het beginscherm opnieuw toevoegen.

## 5. Na het koppelen

- Laat Claude de links in de brieven en het document controleren (die gaan al uit van de nieuwe adressen).
- Codekaartjes tonen vanzelf het adres waarop de leerkracht ze print (dus rekenenopniveau.nl/dekerkuil/).
- Test op een Chromebook van school: rekenenopniveau.nl/dekerkuil/ moet het inlogscherm met kaartje tonen.
