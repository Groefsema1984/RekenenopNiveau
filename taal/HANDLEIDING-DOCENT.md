# Taal op Niveau: handleiding voor de docent

Eén adaptieve leerlijn Nederlands van groep 3 tot vwo-eindniveau, in twaalf niveaus. Niveau 1–4 = groep 3–6, niveau 5 = groep 7
(1F), niveau 6 = groep 8 (2F, streefniveau), niveau 7–12 = klas 1–6 vwo. Havo start één niveau lager, vmbo twee. Niveau 8 is
eindniveau vmbo (2F), niveau 11 eindniveau havo (3F), niveau 12 eindniveau vwo (4F). De niveaus zijn nog niet statistisch geijkt.

## Domeinen
- **Lezen:** woorden lezen (groep 3–5), letterlijk begrijpen, tussen de regels lezen, hoofdzaak en opbouw, verwijs- en signaalwoorden,
  tekstdoel, feit en mening, argumentatie. Elke leesvraag hoort bij een echte tekst (verhaal, informatieve tekst, betoog, column, recensie).
- **Woordenschat:** betekenis, het goede woord in de zin (zelf schrijven), synoniemen en tegenstellingen, woordvorming, uitdrukkingen, schooltaal.
- **Spelling:** klanken en klankgroepen, spellingregels (verdubbelen, verlengen, tussen-n), werkwoordspelling (tegenwoordige tijd, d/t/dt,
  't kofschip, voltooid deelwoord, bijvoeglijk gebruikt deelwoord, Engelse werkwoorden), hoofdletters en leestekens, leenwoorden. Spellingwoorden
  worden voorgelezen (dictee) en de leerling schrijft ze zelf.
- **Grammatica en schrijven:** zinsbouw, woordsoorten, zinsdelen (aantikken in de zin), formuleren (dubbelop, verwijzingen, stijlfouten) en
  schrijven. Schrijven kan niet automatisch worden nagekeken; daarom oefent de app deelvaardigheden die wel na te kijken zijn: zinnen en alinea's
  ordenen, verbindingswoorden kiezen, de fout in een tekst vinden en herschrijven, en drie antwoorden vergelijken met een kijkwijzer.
  Laat leerlingen daarnaast echte teksten schrijven en bespreek die in de klas.

## Voor leerlingen
1. Open de app op de iPad (tip: Deel › Zet op beginscherm). Kies "Nieuw account", vul je naam in en kies je groep of klas. Schrijf je
   **leerling-ID** en **herstelcode** op.
2. Maak de **instaptoets** (20 opgaven, past zich aan). Daarna oefen je met **Verder oefenen**; bij elk antwoord kies je **Zeker** of **Gok**.
3. Staan alle vier domeinen op 80%, dan gaat de **taaltoets** voor het volgende niveau open.
4. **Taalflits (2 minuten):** snel woordbeelden en werkwoordvormen herkennen. Goed als start van de les.
5. **Regelkaart:** aan te zetten bij Account. Tijdens het oefenen staan de spellingregels dan bij de hand (handig bij dyslexie).
6. **Lees voor:** elke opgave kan worden voorgelezen; bij spelling wordt het woord gedicteerd.

## Hoe het adaptief werkt
Zoals in Rekenen op Niveau: na een fout volgen een uitgewerkt voorbeeld met checkvraag en een voorbeeld met één open stap; fouten komen in
de foutenbank en keren gespreid terug; beheerste onderdelen komen terug na 2 dagen tot 2 maanden; interleaving mengt verwarbare
leerdoelen (bijvoorbeeld tegenwoordige tijd en voltooid deelwoord). Bij meerkeuze telt een goed antwoord voor 60% (gokkans); een leerdoel met
een open vorm geldt pas als beheerst na een goed zelf geschreven antwoord.

## Docentenscherm
Klik op **Docent** en vul je docentcode in. Je ziet per klas niveau en domeinscores (Lezen, Woordenschat, Spelling, Zinnen), de
hardnekkigste fouten, denkfouten per categorie (bijv. "werkwoord tegenwoordige tijd: t vergeten", "hoofdzaak en bijzaak verwarren"),
signalen, de analyse van de vragen, opdrachten voor de klas en de terugblik van vandaag met **Op het bord**.

## De server installeren (eenmalig, ongeveer 10 minuten)
Taal op Niveau heeft een **eigen** Google Sheet en Apps Script, los van Rekenen op Niveau.
1. Maak een nieuwe Google Sheet, bijv. "Taal op Niveau – resultaten". Kies Extensies › Apps Script.
2. Plak de inhoud van `taal/server/Code.gs` in het script en sla op.
3. Projectinstellingen › Scripteigenschappen: voeg `DOCENT_CODE` toe met een eigen code.
4. Kies de functie `setup` en klik op Uitvoeren (geef toestemming). De tabbladen worden aangemaakt.
5. Implementeren › Nieuwe implementatie › Web-app: uitvoeren als **jijzelf**, toegang **iedereen**. Kopieer de URL.
6. Bouw de app met die URL: `ENDPOINT=<de URL> python3 taal/src/build.py` en zet de nieuwe `taal/index.html` op GitHub.

Na een wijziging in Code.gs: Implementeren › Implementaties beheren › bewerken › Nieuwe versie (de URL blijft dan hetzelfde).
