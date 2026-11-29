# Taal op Niveau

Eén adaptieve leerlijn Nederlands zonder klasgrenzen, van groep 3 tot vwo-eindniveau. Zusje van Rekenen op Niveau: dezelfde
opbouw, dezelfde motor (adaptief oefenen, foutenbank, herhaalplanning, instaptoets, niveautoets, docentenscherm, ouders,
offline wachtrij, itemanalyse) en dezelfde huisstijl. Twaalf niveaus, vier domeinen:
**Lezen**, **Woordenschat**, **Spelling** en **Grammatica en schrijven**.

| Niveau | Doelgroep | Referentie |
|---|---|---|
| 1–4 | groep 3 t/m 6 | kerndoelen groep 3–6 |
| 5 | groep 7 | 1F |
| 6 | groep 8 | 2F (streefniveau) |
| 7–9 | vwo 1–3 (havo één, vmbo twee niveaus lager) | 2F, op weg naar 3F |
| 10–11 | vwo 4–5 | 3F (eindniveau havo = niveau 11) |
| 12 | vwo 6 | 4F |

Doel per schooltype: vmbo tot niveau 8 (2F), havo tot niveau 11 (3F), vwo tot niveau 12 (4F).

- **App:** `taal/index.html` (één bestand, gebouwd uit `taal/src/` met `python3 taal/src/build.py`)
- **Vragenbank:** `taal/src/inhoud/` (lezen, woordenschat, spelling, grammatica en schrijven; 217 leerdoelen, 39 leesteksten)
- **Server:** `taal/server/Code.gs` (eigen Google Apps Script + eigen Google Sheet; zie [HANDLEIDING-DOCENT.md](HANDLEIDING-DOCENT.md))
- **Controle van alle opgaven:** `node taal/tools/controleer.js`
- **Test van de server zonder Google:** `node taal/tools/servertest.js`
- **Test van de app in de browser:** `python3 -m http.server 8765` (in de map van de repo) en dan `node taal/tools/apptest.js`
- **Automatisch:** deze controles draaien bij elke wijziging op GitHub (`.github/workflows/controle.yml`)
- **Wetenschappelijke onderbouwing:** [VERANTWOORDING.md](VERANTWOORDING.md)

Live (na samenvoegen): `https://groefsema1984.github.io/Rekentrainer/taal/`.
Zonder server-URL draait de app in testmodus (alles blijft op het apparaat). De server-URL zet je bij het bouwen:
`ENDPOINT=https://script.google.com/macros/s/.../exec python3 taal/src/build.py`.

Taal op Niveau gebruikt eigen opslagsleutels (`taalniveau-…`) en een eigen service worker met eigen caches (`ton-…`), zodat
het naast Rekenen op Niveau op hetzelfde domein kan draaien zonder dat de apps elkaars gegevens raken.

## Eigendom
© 2026 S. Groefsema. Alle rechten voorbehouden. Zie [LICENSE](../LICENSE).
