# Rekenen op Niveau: handleiding voor de docent

Eén adaptieve leerlijn zonder klasgrenzen, van de basisschool tot vwo-eindniveau. Twaalf niveaus.
Niveau 1–4 = groep 3–6, niveau 5 = groep 7 (oefent op 1F-niveau), niveau 6 = groep 8 (1S-niveau), niveau 7–12 = klas 1–6 vwo. Niveau 8 oefent op 2F-niveau, niveau 12 op 3F-niveau. De niveaus zijn nog niet statistisch geijkt: een gehaald niveau is een indicatie, geen officieel referentieniveau. Zie [VERANTWOORDING.md](VERANTWOORDING.md).
Het doel hangt af van het schooltype: vmbo tot niveau 8, havo tot niveau 11, vwo tot niveau 12.

De vormgeving past zich aan het niveau aan: op niveau 1–4 grotere tekst en knoppen, korte zinnen en plaatjes (rekenrek, klok, munten, blokjes, beeldgrafieken). De rekenmachine is uit op niveau 1–6 en wordt vanaf niveau 7 per opgave bepaald.

## Voor leerlingen
1. Open de app op de iPad. Tip: Deel › Zet op beginscherm.
2. Kies "Nieuw account": vul je naam in en kies je groep of klas (vanaf klas 1 met vmbo, havo of vwo). Je krijgt een **leerling-ID** en een **6-cijferige herstelcode**. Schrijf die op.
3. Daarna maak je de **instaptoets** (20 opgaven, waar mogelijk open vragen; een goed antwoord met *Twijfel* telt half). Die begint op het niveau van je groep of klas (groep 3 op niveau 1, groep 8 op niveau 6, klas 2 havo op niveau 7, …) en past zich per vraag aan: na een fout een niveau lager, na twee goed achter elkaar een niveau hoger.
4. Oefen met "Verder oefenen". Bij elk antwoord kies je **Zeker!** of **Twijfel?**. Een fout antwoord geeft uitleg, een uitwerking en daarna een spiegelvraag.
5. Staan alle vier domeinen op 80%, dan gaat de **rekentoets** open (6 opgaven per domein). Per domein is 80% goed gehaald. Zit je in een domein net onder de grens (4 van 6), dan krijg je daar 4 extra opgaven en haal je het met 70% over alle opgaven van dat domein. Haal je alle domeinen, dan ga je naar het volgende niveau.
6. Van groep of klas gewisseld? Via het account-scherm › *groep of klas wijzigen*.
7. Op een ander apparaat: kies "Ik heb al een account" en vul je ID en herstelcode in.

## Extra's voor leerlingen
- **Rekenfit (2 minuten):** kale sommen op niveau (tafels, ×10, breuk–komma–procent, …). Goed als warming-up aan het begin van de les.
- **Eerst schatten:** bij opgaven met rekenmachine kiest de leerling eerst de ordegrootte. Zit een antwoord er een factor 5 of meer naast, dan krijgt hij een controletip.
- **Toetsopgaven in rekentoetsstijl:** contextopgaven met een bron (webshop, dienstregeling, tarieven) en overbodige informatie. Elke rekentoets bevat er minstens 3.
- **Lees voor** en **woordenlijst:** tik op een onderstreept rekenwoord voor uitleg.
- **Modellen:** bij uitgewerkte voorbeelden een dubbele getallenlijn of strook.
- **Model-knop (✏️):** bij elke oefenopgave kan de leerling zelf een strook verdelen en inkleuren, of een wijzer over een dubbele getallenlijn schuiven (bv. bedrag boven, 0–100% onder).
- **Schema bij verhaalsommen:** bij verhoudingsopgaven zet de leerling eerst de getallen uit de tekst in een verhoudingstabel (het ? is wat je zoekt). Daarna gaat het antwoordvak open.
- **Herhaalplanning (menu Planning):** beheerste onderdelen komen terug na 2 dagen, 1 week, 2 weken, 1 maand en 2 maanden. De leerling ziet per dag wat er terugkomt en kan met *Herhaal nu* direct de herhaalmomenten van vandaag doen.

## Hoe het adaptief werkt
- Elk leerdoel begint met een gewone opgave. Gaat die fout, dan krijgt de leerling een uitgewerkt voorbeeld (trede 1) en daarna een voorbeeld met één open stap (trede 2).
- Fouten komen in de **foutenbank** en keren terug (na een paar opgaven, na 1 dag en na 3 dagen). *Zeker én fout* komt het vaakst terug.
- **Hintladder:** bij een fout op een open vraag krijgt de leerling eerst een hint (de denkfout die bij zijn antwoord past, of de eerste stap) en nog één poging. Pas daarna komen de andere uitleg en de uitwerking. Goed na een hint telt minder zwaar en de opgave komt terug in de foutenbank.
- **Model bij vastlopen:** na een fout staat bij de volgende opgave van dat leerdoel het model (strook, getallenlijn, verhoudingstabel) er meteen bij.
- **Beheersing:** een goed antwoord bij meerkeuze telt voor 60% (gokkans). Een leerdoel met een open vorm geldt pas als beheerst na minstens één goed open antwoord. Eén fout gooit een beheerst leerdoel niet meer meteen ver terug.
- **Vastgelopen:** zijn 7 of meer van de laatste 10 zelfstandige opgaven fout, dan komen bij de zwakste leerdoelen de uitgewerkte voorbeelden terug en krijgt de docent een signaal.
- Is een leerling na 24 opgaven op een niveau onder de 40% goed, dan gaat het niveau één omlaag.
- **Profiel per domein:** de instaptoets geeft per domein een indicatie. Zit een domein lager dan het startniveau, dan krijgt de leerling daar in het begin vaker opgaven van dat lagere niveau.
- De rekenmachine verschijnt alleen bij opgaven waarbij hij in de rekentoets ook mag.

## Docentenscherm
Klik rechtsboven op **Docent** en vul je docentcode in (Apps Script › Projectinstellingen › Scripteigenschappen › `DOCENT_CODE`). Je ziet dan:
- **Terugblik van vandaag**: de drie denkfouten die vandaag het vaakst voorkwamen, met een tip. Met **Op het bord** zet je een uitlegopgave groot op het scherm; leerlingen rekenen eerst zelf, daarna toon je de uitwerking met de denkfout ernaast. **Andere getallen** geeft een nieuwe versie van dezelfde opgave;
- per klas alle leerlingen met niveau, domeinscores, oefentijd en open fouten;
- de hardnekkigste fouten van de klas (zeker én fout weegt zwaarder);
- per leerling alle fouten en toetsen;
- een schakelaar om de rekentoets per klas vrij te geven of dicht te zetten;
- **Denkfouten**: fouten gegroepeerd per misconceptie (bijvoorbeeld "delen door het verkeerde geheel"), met een tip voor een mini-instructie;
- **Analyse van de vragen**: per leerdoel het percentage goed bij de eerste poging en het percentage zeker-fout, met een signaal (te makkelijk / te moeilijk);
- **Signalen** per leerling: een week niet geoefend, vastgelopen, of snel klikken zonder te lezen (5 van de laatste 10 antwoorden binnen 3 seconden én fout);
- **Opdracht voor de klas:** kies bij een klas een niveau, domein of leerdoel, een aantal opgaven en een einddatum. Leerlingen zien de opdracht bovenaan hun dashboard. Tip: zet een opdracht klaar bij het blok dat de klas nu in de methode heeft;
- per leerling ook het profiel per domein uit de instaptoets, het tempo bij automatiseren (tafels, sommen tot 20), hulpmiddelen en opdrachten;
- export naar CSV.

## Werkbladen, toetsresultaten en voortgangsgrafiek (update 30-11-2026)
- **Werkbladen** (knop in het klassenoverzicht, of *Werkblad* bij een leerling): printbare A4-bladen met de onderdelen waar een leerling op vastloopt. Volgorde: eerst fouten waarbij de leerling *zeker* was (hardnekkige denkfout), dan andere open fouten, dan leerdoelen onder 60%. Te weinig? Dan vult de app aan met leerdoelen van het niveau (of van het toetsniveau, als je dat aanvinkt). Per onderdeel een uitgewerkt voorbeeld en 2 tot 8 opgaven; achteraan een antwoordblad voor de leerkracht. Kies *Eén werkblad voor de groep* voor één blad met de fouten die in de groep het meest voorkomen. Het scherm toont ook per leerling *Waar lopen ze vast?*.
- **Toetsresultaten** (knop in het klassenoverzicht): er is geen koppeling met het leerlingvolgsysteem. Neem per toetsmoment het rekenniveau (3a … 8b, 1F, 1S, 2F, of "op weg naar 5b") en de ontwikkelscore over, of plak ze uit Excel (nummer, niveau, score per regel). Alleen het leerling-nummer gaat naar de server, geen naam (tabblad IEP in de Sheet). Omrekening: groep g hoort bij Niveau g−2; 5a = halverwege groep 5, 5b = eind groep 5 = eind Niveau 3; 1F = eind Niveau 5. In het overzicht staat *app lager* als een leerling in de app lager oefent dan IEP aangeeft.
- **Voortgangsgrafiek** (bij een leerling): het niveau in de app over de tijd (met hoeveel van het niveau af is), met de toetsresultaten erbij op dezelfde schaal. De app bewaart daarvoor elke week een meetpunt (`gr` in de staat).
- Server: `SERVER_VERSIE = 8` (acties `iep` en `werkbladdata`). Plak de nieuwe Code.gs en kies *Nieuwe versie*. Met een oudere server werken werkbladen ook (langzamer), toetsresultaten opslaan niet.

## Google Sheet
- **Leerlingen**: één rij per leerling, met de herstelcode (handig als iemand die kwijt is).
- **Voortgang**: beheersing per niveau en domein.
- **Foutenlog**: elke fout, met zeker/twijfel en fouttype.
- **Toetsen**: instaptoetsen en rekentoetsen.
- **Logboek**: nieuwe accounts, herstelpogingen, niveauwissels en signalen.

Na een wijziging in Code.gs: Implementeren › Implementaties beheren › bewerken › Nieuwe versie (de URL blijft dan hetzelfde).

## Automatische kwaliteitscontrole van de opgaven
Na elke gemaakte opgave stuurt de app een klein gegeven naar de Sheet: welk opgavesjabloon (leerdoel + vraagvorm), goed of fout, Zeker of Twijfel, hoe lang het duurde, of de leerling afhaakte, en of de leerling op dat onderdeel sterk is. In het tabblad **Sjablonen** telt Code.gs dit op.

Vanaf 30 pogingen beoordeelt het systeem elk sjabloon. Automatisch blokkeren staat uit (`CFG.ITEM_AUTOBLOK: false`): een sjabloon dat slecht lijkt te werken krijgt de status **Verdacht** en wordt nog wel aangeboden. Bekijk hem zelf of laat een vakgenoot kijken, en kies **Blokkeer** als hij echt niet deugt. Reden: in een pilot zijn de aantallen klein, en 'sterk' wordt gemeten met de app zelf.
- **Verdacht** als bijna iedereen hem fout maakt (minder dan 15% goed), als meer dan 25% afhaakt, als het gemiddeld langer dan 5 minuten duurt, als ook sterke leerlingen hem vaak fout maken, of als sterke leerlingen het slechter doen dan zwakke. De app biedt een geblokkeerd sjabloon dan niet meer aan (een leerdoel blijft altijd bereikbaar via de andere vormen).
- **Werkt goed** als hij duidelijk onderscheid maakt tussen sterke en zwakke leerlingen. Die vorm komt vaker aan bod.

In het docentscherm › *Analyse van de vragen* zie je de lijst met reden. Met **Herstel** geef je een sjabloon weer vrij, met **Blokkeer** zet je hem zelf uit. De grenzen staan bovenaan in Code.gs (CFG.ITEM_…) en kun je daar aanpassen.

Ook nieuw: Enter in het antwoordvak telt niet meer als "Zeker". De leerling kiest altijd zelf Zeker of Twijfel, zodat "Zeker én fout" betrouwbaar is.

## Ontwikkelaarsmodus
Voor de maker en docent: alle 12 niveaus open en elke opgave direct bekijken.
1. Klik op **Docent** en log in met de docentcode.
2. Klik op **🛠 Ontwikkelaarsmodus**. De app herlaadt met een paars label *Ontwikkelaar*.
3. Via het menu **🛠 Ontwikkelaar** kies je een niveau. Je kunt dan de rekentoets of instaptoets van dat niveau starten, of per leerdoel elk vraagtype openen (Zelf doen, Meerkeuze, Voorbeeld, Invulsom, Saboteur, Koppel, …).

Het ontwikkelaarsprofiel staat apart opgeslagen. Een leerlingaccount op hetzelfde apparaat blijft gewoon staan en komt terug zodra je *Ontwikkelaarsmodus verlaten* kiest. In de ontwikkelaarsmodus gaat er niets naar de Google Sheet: geen voortgang, geen foutenlog en niets in de vraagcontrole.

### Master-ontwikkelaarsinlog (alleen voor de maker)

Eén persoonlijke code opent al je apps tegelijk. Typ hem in het veld **Docentcode** (zonder server: **Ontwikkelaarscode**) van het docentscherm. De app zet dan de ontwikkelaarsmodus aan en opent, als de server de code kent, ook het docentendashboard. Daarna blijft dit apparaat ontgrendeld, ook in de Dock-app en in je andere apps op groefsema1984.github.io. *Master-inlog uitzetten op dit apparaat* (menu 🛠 Ontwikkelaar) vergrendelt alles weer.

- In de app staat alleen een hash van de code (`src/master.js`), nooit de code zelf. Hoofdletters en spaties maken niet uit.
- Voor het docentendashboard zet je in Apps Script bij Scripteigenschappen: `MASTER_CODE` = je code.
- Nieuwe code: `node tools/masterhash.js "nieuwe code"`, vervang het blok `GS_MASTER` in `src/master.js` van elke app en pas `MASTER_CODE` aan op elke server.

## Groep 3 tot en met 6 (niveau 1–4)
- Per onderwerp bouwt de invoer op: de eerste 3 opgaven zijn grote antwoordtegels om op te tikken, daarna een open vraag met grote cijfertoetsen in beeld (typen mag ook), en als het onderwerp goed gaat (75% of 12 opgaven) gewoon typen. De cijfertoetsen zijn met één tik terug te halen.
- Op niveau 1–2 wordt elke vraag vanzelf voorgelezen (knop *Voorlezen: aan/uit*).

## Uitgewerkte voorbeelden
Bij elk uitgewerkt voorbeeld staat naast de goede aanpak ook de meest gemaakte denkfout ("Zo gaat het vaak mis"). Goed en fout vergelijken helpt leerlingen de kern te zien.

## Voor ouders (menu Ouders)
Een weekoverzicht: oefentijd, per domein in woorden (stevig, op weg, in opbouw) in plaats van percentages, wat goed gaat, wat nog moeite kost, een concrete tip voor thuis en wat ouders beter niet doen (bijvoorbeeld meteen cijferen als de school nog hoofdrekenen oefent). Te printen, als pdf te bewaren of als tekst te kopiëren. Er worden geen extra persoonsgegevens gevraagd.

## Instructiegroepjes (docentendashboard)
Onder *Denkfouten* staat een voorstel voor instructiegroepjes: leerlingen met dezelfde denkfout bij elkaar, met een tip voor de mini-instructie. Daaronder per leerling de eigen denkfouten.

## Oefentoetsen (menu Oefentoets)
Doorstroomtoets groep 8 (1F/1S, 24 opgaven, 45 min, zonder rekenmachine), oefentoets op 2F-niveau (30 opgaven, 60 min) en op 3F-niveau (30 opgaven, 75 min). De verplichte rekentoets in het vo bestaat niet meer; deze toetsen zijn oefening op dat niveau. Met vaste tijd (de klok is verborgen tot de leerling hem aanzet, de laatste 5 minuten altijd zichtbaar) en zonder uitleg tussendoor; daarna score per domein en de fouten nabespreken. Een oefentoets verandert het niveau niet.

## Offline en rustige modus
- Zet de app op het beginscherm: hij werkt dan ook zonder internet. Antwoorden worden bewaard en later verstuurd. Een nieuwe versie komt vanzelf door zodra er weer internet is.
- Rechtsboven staat of het werk verstuurd is. Zonder internet staat er *Offline · je werk is veilig*. Is werk na een dag nog steeds niet verstuurd, dan staat er een waarschuwing: laat de leerling dan even verbinding maken.
- Op een traag schoolnetwerk start de app na hooguit 4 seconden met de bewaarde versie en haalt de nieuwe op de achtergrond op.
- *Account › Tafelkaart als hulpmiddel*: bij het oefenen (niet bij toetsen) een tafelkaart op niveaus zonder rekenmachine, zoals het Protocol ERWD voor leerlingen met dyscalculie toestaat. De docent ziet dat hij aan staat.
- *Account › Rustige modus*: meer ruimte tussen regels en woorden, geen bewegingen of foto's, en 50% extra tijd bij oefentoetsen en metingen. Bedoeld voor leerlingen met dyscalculie, dyslexie of die snel overprikkeld raken.

## Effectmeting (voor de pilot)
- Leerling: *Oefentoets › Voor- en nameting*. De voormeting meet op het huidige niveau (20 opgaven, 30 min). De nameting gebruikt precies dezelfde soorten opgaven met andere getallen, liefst na minstens 4 weken.
- Docent: knop **Effectmeting** in het dashboard. Per leerling voor, na en verschil; voor de groep de gemiddelde winst en de effectgrootte d (winst gedeeld door de spreiding van de voormeting). Een jaar gewoon rekenonderwijs geeft vaak al rond 0,4. Export naar CSV.
- Tip: laat een vergelijkingsklas dezelfde metingen maken zonder de app; dan zie je het effect van de app los van de gewone groei.

## Voorleesstem Roos (ElevenLabs)
De app kan voorlezen met de stem Roos van ElevenLabs in plaats van de stem van het apparaat. Alleen de opgavetekst gaat naar ElevenLabs, nooit gegevens van leerlingen. De sleutel staat alleen in Apps Script (Scripteigenschappen), nooit in de app of op GitHub.
- Instellen: Scripteigenschappen `ELEVENLABS_KEY` en `ELEVENLABS_VOICE` (optioneel `STEM_MAX_TEKENS`, standaard 9500 per maand), daarna een nieuwe versie implementeren.
- Docentendashboard › **Voorleesstem**: aan/uit, verbruik deze maand en de laatste foutmelding van ElevenLabs.
- Is de stem uit, het maximum bereikt of ElevenLabs onbereikbaar, dan leest de app voor met de stem van het apparaat.
- Een zin die al eens is voorgelezen, wordt op het apparaat bewaard en kost geen tekens meer.
- Gratis versie van ElevenLabs: niet voor commercieel gebruik en met bronvermelding. Die staat onderaan de app zolang de stem actief is.

## Vragenbank en kwaliteit (uitbreiding 29-11-2026)
De vragenbank telt nu 251 leerdoelen (was 196). Niveau 1–5 hebben elk minstens 18 leerdoelen en dekken nu ook vormen en hoeken, symmetrie, inhoud, kalender, kommagetallen, negatieve getallen (thermometer), schaal en het gemiddelde. Niveau 6–12 zijn aangevuld waar onderdelen ontbraken. Bij meerkeuzevragen is elk fout antwoord nu een herkenbare denkfout met uitleg. Op niveau 2–5 staan "vind de fout"-opgaven (saboteurs), en op niveau 5–7 toetsopgaven met een bron, zoals in de doorstroomtoets.

Voor leerlingen die al bezig waren, tellen de nieuwe leerdoelen pas mee in hun percentage zodra ze die geoefend hebben. Hun voortgang zakt dus niet door de uitbreiding.

**Oefentoets doorstroomtoets.** Deze volgt de toetswijzer van de doorstroomtoets (Staatscourant 2023, nr. 33376). Getallen telt voor ongeveer 35%, verhoudingen voor 25%, meten en meetkunde voor 25% en verbanden voor 15%. De helft van de opgaven is op 1F-niveau en de helft op 1S-niveau. Ongeveer een kwart zijn kale sommen, de rest contextopgaven. Een rekenmachine mag niet, kladpapier wel. De uitslag toont naast de domeinen een score voor 1F en voor 1S. De echte toets maakt geen grens bekend, dus de app geeft een indicatie bij 70% goed.


## Kwaliteit en vakexpertise (update 29-11-2026)
Uitgevoerd naar aanleiding van het kwaliteitsadvies. De onderbouwing (slaagkansen, plaatsing, wat de app wel en niet kan) staat in [VERANTWOORDING.md](VERANTWOORDING.md).
- Rekentoets met doortoetsen, instaptoets van 20 vragen met profiel per domein, hintladder, model bij vastlopen, signalen, opdrachten, tafelkaart, verborgen klok.
- Vier nieuwe strategieopgaven (handig rekenen): compenseren (niveau 2), keer met splitsen en aanvullen bij aftrekken (niveau 3), procenten met een ankerbreuk (niveau 5).
- Handelingsniveau (concreet, model, formeel) per leerdoel, af te stellen in `src/didactiek.js` (lijst HANDELING).
- Betere kleurcontrast (knoppen voldoen aan WCAG AA), tekstalternatief bij figuren, schermlezer leest feedback voor.
- **Code.gs is gewijzigd** (signalen, opdrachten, effectgrootte, 'Verdacht' in plaats van automatisch blokkeren): implementeer een nieuwe versie en zet je eigen DOCENT_CODE terug.

## Optimalisaties voor de pilot (update 29-11-2026)
- **Een hele klas tegelijk.** De app slaat tijdens het oefenen hooguit eens per 45 seconden op (direct na een toets, aan het eind van een ronde en als de iPad dichtgaat). Alleen wat veranderd is gaat mee. De server laat leerlingen niet meer op elkaar wachten: alleen het toevoegen van nieuwe rijen gebeurt nog één voor één, en de itemanalyse wordt eens per 10 minuten bijgewerkt. Controleren kan met de functie `belastingTest` in Apps Script; ruim daarna op met `ruimTestOp`.
- **Docentcode in de scripteigenschappen.** Zet `DOCENT_CODE` bij Projectinstellingen › Scripteigenschappen. Dan blijft hij staan als je een nieuwe versie van Code.gs plakt. Zolang er geen code is ingesteld, kan niemand het docentenscherm openen.
- **Versie van de server.** Is Code.gs ouder dan de app, dan zie je bovenaan het docentenscherm een melding met wat je moet doen.
- **Weekdoel en reeks.** Op het dashboard zien leerlingen hun minuten deze week tegenover hun weekdoel (30, 45, 60 of 90 minuten, zelf te kiezen) en hoeveel oefendagen op rij ze bezig zijn (vanaf 5 minuten; het weekend breekt de reeks niet). Na een ronde staat erbij welke onderdelen ze nu beheersen en welke flink vooruit gingen.
- **Sneller starten.** Het lettertype zit in de app zelf, de foto's in de paginakoppen zijn kleiner.
- **Automatische controle.** Bij elke wijziging op GitHub draaien de controles op de opgaven, een test van de server met een nagebootste Sheet en een test van de app in de browser (zie het tabblad Actions).
- **Generale repetitie.** Loop vóór de pilot [TESTLIJST.md](TESTLIJST.md) door op een echte iPad.
- **Code.gs is gewijzigd:** plak de nieuwe versie, zet `DOCENT_CODE` in de scripteigenschappen en implementeer een nieuwe versie.
