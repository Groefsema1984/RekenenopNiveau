# Rekenen op Niveau: verantwoording

Voor intern begeleiders, rekencoördinatoren en schoolleiders. Dit document zegt hoe de app plaatst, beslist en meet,
en wat hij (nog) niet kan. Stand: 29 november 2026.

## Wat de app is
Een adaptieve oefenomgeving met 12 niveaus, van groep 3 tot het 3F-niveau in het vwo. De app is bedoeld om te
**oefenen** en om de leerkracht te laten zien waar leerlingen staan en welke denkfouten ze maken. Het is geen
genormeerde toets en geen vervanging van het leerlingvolgsysteem of de methodetoetsen.

## Inhoud
- 255 leerdoelen over de vier domeinen van het referentiekader (getallen, verhoudingen, meten en meetkunde, verbanden).
  Per niveau en domein staat de dekking in [DEKKING.md](DEKKING.md).
- Elke opgave wordt uit een generator gemaakt; het antwoord wordt berekend en automatisch nagerekend
  (`tools/controleer.js` en `tools/orakel.js`, 400 opgaven per leerdoel).
- Foute antwoordopties zijn echte denkfouten, met uitleg per denkfout.
- Groep 3–6 (niveau 1–4) heeft geen referentieniveau: 1F is het fundamentele niveau voor het eind van groep 8.
  Deze niveaus zijn ingedeeld op de kerndoelen voor die leerjaren.
- Per leerdoel een handelingsniveau (concreet, model, formeel). Dat is grotendeels automatisch afgeleid en kan door
  een rekencoördinator worden bijgesteld (`src/didactiek.js`).

## Plaatsen: de instaptoets
- 20 opgaven, 5 per domein, waar mogelijk open vragen. Start op het niveau van de groep of klas.
- Trap: na een fout één niveau lager, na twee goede antwoorden op rij één niveau hoger.
- Een niveau telt pas mee met minstens 3 opgaven op dat niveau en 60% goed. Een goed antwoord met *Twijfel* telt half.
  Bij twijfel kiest de app het lagere niveau: omhoog gaat vanzelf, omlaag voelt als falen.
- Per domein een indicatie van het niveau. Een zwakker domein krijgt in het begin vaker opgaven van een lager niveau.
- In een simulatie met een leerling die echt op niveau 6 zit, plaatste de oude regel (16 vragen, 2 van 2 goed was
  genoeg) in 34% van de gevallen te hoog; de nieuwe regel in 13%, en in 75% precies goed (was 61%). Dit is een
  modelberekening, nog geen meting met echte leerlingen.

## Oefenen en beheersing
- Per leerdoel een beheersingsscore (lopend gemiddelde). Goed bij meerkeuze telt voor 60% (25% gokkans).
- Een leerdoel met een open vorm geldt pas als beheerst (80%) na minstens één goed open antwoord.
- Fout → hint en nog één poging → andere uitleg, model en uitwerking → spiegelvraag. De opgave komt terug in de
  foutenbank (gespreide herhaling).
- Na 10 opgaven met minder dan 40% goed komen de uitgewerkte voorbeelden terug en krijgt de leerkracht een signaal.
  Na 24 opgaven onder 40% gaat de leerling een niveau terug.
- Automatiseren (tafels, sommen tot 20): de tijd bij goede antwoorden wordt apart bijgehouden; binnen 5 seconden
  geldt als geautomatiseerd. Dit staat los van de beheersing.

## Een niveau hoger: de rekentoets
- 6 opgaven per domein. Per domein 80% goed = gehaald. Bij 4 van 6 (twijfel) volgen 4 extra opgaven in dat domein en
  telt 70% over alle opgaven van dat domein. Alle domeinen gehaald = volgend niveau.
- Waarom: met de oude regel (5 van 6 in álle domeinen) zakte een leerling die 85% echt beheerst in ongeveer 2 van de 3
  keer door toeval. Kans om te slagen met de nieuwe regel:

| Echte beheersing | Oude regel | Nieuwe regel |
|---|---|---|
| 70% | 3% | 16% |
| 80% | 18% | 54% |
| 85% | 36% | 76% |
| 90% | 62% | 92% |

(Berekend met de binomiale verdeling, uitgaande van onafhankelijke opgaven.)

## Wat de app (nog) niet kan claimen
- **Geen officieel referentieniveau.** De app zegt "oefent op 2F-niveau", niet "heeft 2F". De niveaus zijn nog niet
  geijkt op echte leerlingdata. Na de pilot is het plan: alle opgaven op één schaal zetten (Rasch-analyse) en met
  vakexperts de grenzen bepalen (standaardbepaling).
- **Effectmeting is een indicatie.** De effectgrootte is de gemiddelde winst gedeeld door de spreiding van de
  voormeting. Zonder vergelijkingsgroep telt ook de gewone groei mee; een jaar rekenonderwijs geeft vaak al rond 0,4.
- **Toetsopgaven komen uit dezelfde generatoren als de oefenopgaven**, met andere getallen. De toets meet dus vooral of
  de leerling de oefende soorten opgaven beheerst.
- **Kwaliteitscontrole van opgaven** markeert verdachte opgaven, maar blokkeert niet automatisch: een mens beslist.

## Toegankelijkheid
- Voorlezen, woordenlijst bij rekenwoorden, rustige modus (50% extra tijd), tafelkaart als hulpmiddel (Protocol ERWD).
- Knoppen en tekst halen het contrast van WCAG AA (4,5:1). Figuren hebben een tekstalternatief, feedback wordt door
  schermlezers voorgelezen. Een volledige WCAG-audit is nog niet gedaan.
- Klok bij oefentoetsen standaard verborgen (tijdsdruk kan rekenangst versterken).

## Gegevens
Zie het privacyplan. In het kort: naam, groep of klas, antwoorden en voortgang. Geen e-mail, geen geboortedatum.

## Nog te doen met externe expertise
- Rekencoördinator: strategieën, handelingsniveau en taal van uitleg op niveau 1–5.
- Wiskundecollega vo: inhoud van niveau 6–12.
- Toetsdeskundige: slaagregel en instaptoets toetsen aan echte data, ijking na de pilot.
- Onderzoeker: pilotevaluatie met vergelijkingsgroep.
- Orthopedagoog of dyscalculiespecialist, toegankelijkheidsauditor, taalspecialist.
