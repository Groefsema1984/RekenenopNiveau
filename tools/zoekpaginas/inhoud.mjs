// Zoekpagina's voor ouders van Rekenen op Niveau. Bouwen: node tools/zoekpaginas/bouw.mjs
// Elke pagina beantwoordt één zoekvraag van ouders. Feiten volgen DEKKING.md en src/voorpagina.js.
// Geen prijzen (vaste regel), ouder = "u", schrijf "onthouden" (vaste regel 7-12).
const B = 'https://op-niveau.nl/';
export const SITE = {
  vak: 'rekenen', app: 'Rekenen op Niveau', kort: 'Rekenen',
  url: 'https://rekenenopniveau.nl/', datum: '2026-12-07',
  kleur: '#B4570F', licht: '#F7C948',
  woordmerk: 'woordmerk-rekenen-licht.svg',
  ogAfbeelding: 'https://rekenenopniveau.nl/og-afbeelding.jpg',
  demo: B + 'demo/?vak=rekenen',
  knoppen: (p, onder) => `<a class="knop oranje" href="${B}account.html?aanmelden=1">Probeer 7 dagen gratis</a><a class="knop demo" href="${B}demo/?vak=rekenen">Probeer een paar vragen</a>${onder ? '' : '<a class="knop rand" href="../#filmpje">Bekijk het filmpje</a>'}`,
  helptKop: 'Zo helpt Rekenen op Niveau',
  helpt: [
    ['Op het eigen niveau', 'Een korte instaptoets laat zien waar uw kind staat. Daarna oefent het precies wat nog lastig is: uitdagend, maar niet te moeilijk.'],
    ['Leren van fouten', 'Bij een fout krijgt uw kind eerst een hint, vaak bij de denkfout die erachter zit. Daarna volgt uitleg stap voor stap en meteen een vergelijkbare opgave.'],
    ['Blijvend onthouden', 'Wat uw kind beheerst, komt terug na 2 dagen, 1 week, 2 weken, 1 maand en 2 maanden. Zo zakt het niet weg.'],
    ['U kijkt mee', 'U ziet hoeveel uw kind oefent, wat goed gaat en wat nog moeite kost, met een tip voor thuis.']
  ],
  ctaKop: 'Laat uw kind het zelf proberen',
  ctaTekst: 'Probeer eerst zonder account een paar vragen. Bevalt het? Dan oefent uw kind 7 dagen gratis met de hele app, van groep 3 tot en met 6 vwo. U regelt alles op op-niveau.nl.'
};

export const PAGINAS = [
  {
    slug: 'tafels-oefenen', kruimel: 'Tafels oefenen', kort: 'Groep 4 en 5: de tafels van 1 tot en met 10',
    titel: 'Tafels oefenen met uw kind, groep 4 en 5',
    omschrijving: 'Tafels oefenen op het eigen niveau: de tafels van 1 tot en met 10, met uitleg bij elke fout en slim herhalen. Met tips voor thuis. Probeer gratis een paar vragen.',
    eyebrow: 'Tafels oefenen · groep 4 en 5',
    kop: 'Tafels oefenen: zo onthoudt uw kind ze echt',
    intro: 'De tafels zijn de basis voor bijna alles wat daarna komt: delen, breuken, procenten en verhoudingen. Kinderen leren ze meestal in groep 4 en 5. Dat gaat het best met elke dag een paar minuten, en met herhaling op het juiste moment.',
    blokken: [
      {
        kop: 'Waarom de tafels zo belangrijk zijn',
        tekst: [
          'Een kind dat de tafels snel weet, houdt ruimte in het hoofd over voor de rest van de som. Bij **36 : 4** of **een kwart van 28** moet uw kind eigenlijk meteen weten dat 4 × 9 = 36 en 4 × 7 = 28. Moet het eerst gaan tellen, dan raakt het de draad van de som kwijt.',
          'Daarom is het doel niet alleen dat uw kind het antwoord weet, maar ook dat het dat vlot weet. Dat lukt niet in één keer. Het lukt wel met kort en vaak oefenen.'
        ]
      },
      {
        kop: 'In welke volgorde leert een kind de tafels?',
        tekst: ['De meeste scholen beginnen met de makkelijke tafels en bouwen dan uit. Een gangbare volgorde:'],
        lijst: [
          '**De tafels van 1, 2, 5 en 10.** Die hebben een duidelijk patroon: verdubbelen, de helft van tien keer, een nul erachter.',
          '**De tafels van 3 en 4.** De tafel van 4 is het dubbele van de tafel van 2.',
          '**De tafels van 6, 7, 8 en 9.** Hier helpen handige trucs: 6 × 7 is 5 × 7 plus nog één keer 7.',
          '**Alles door elkaar, en ook delen.** Wie 7 × 8 = 56 kent, weet ook 56 : 8 = 7.'
        ],
        na: 'Volgt de school van uw kind een andere volgorde? Dat is geen probleem. In Rekenen op Niveau oefent uw kind wat het nog niet beheerst, niet wat op een vast lijstje staat.'
      }
    ],
    voorbeeldNa: 2,
    voorbeelden: {
      kop: 'Zo ziet een tafelopgave eruit',
      tekst: 'In de app wisselen kale sommen en kleine verhaaltjes elkaar af. Zo leert uw kind de tafels ook gebruiken.',
      lijst: [
        ['Groep 4', '6 × 4 = …', '**24.** Handig: 6 × 4 is het dubbele van 3 × 4 = 12.'],
        ['Groep 4', 'Er zitten 5 eieren in een doosje. Hoeveel eieren zitten er in 3 doosjes?', '**15 eieren**, want 3 × 5 = 15.'],
        ['Groep 5', '42 : 7 = …', '**6**, want 6 × 7 = 42. Delen is de tafel andersom.']
      ]
    },
    vragen: [
      ['In welke groep leert een kind de tafels?', 'Meestal in groep 4 en 5. In groep 4 beginnen kinderen met de makkelijke tafels, in groep 5 komen alle tafels tot en met 10 en het delen erbij. In groep 6 moeten ze de tafels vlot kunnen.'],
      ['Hoe lang moet mijn kind per dag oefenen?', 'Een paar minuten per dag werkt beter dan één keer per week een half uur. Een ronde in Rekenen op Niveau is tien opgaven, dus dat past er makkelijk in.'],
      ['Mijn kind kent de tafels, maar vergeet ze weer. Wat nu?', 'Dat is heel gewoon. Wat niet terugkomt, zakt weg. Rekenen op Niveau laat de tafels daarom terugkomen na 2 dagen, 1 week, 2 weken, 1 maand en 2 maanden. Zo blijven ze zitten.'],
      ['Moet mijn kind ook de tafels boven de 10 leren?', 'Op de basisschool is de tafel van 1 tot en met 10 het doel. Grotere keersommen leert uw kind later met handig rekenen en cijferen, ook in de app.']
    ]
  },
  {
    slug: 'breuken-oefenen', kruimel: 'Breuken oefenen', kort: 'Groep 5 tot en met 8: van de helft tot rekenen met breuken',
    titel: 'Breuken oefenen voor groep 5 tot en met 8',
    omschrijving: 'Breuken oefenen op het eigen niveau, van de helft en een kwart tot breuken optellen. Met een hint bij de denkfout en uitleg stap voor stap. Probeer gratis een paar vragen.',
    eyebrow: 'Breuken oefenen · groep 5 tot en met 8',
    kop: 'Breuken oefenen zonder dat het een raadsel blijft',
    intro: 'Breuken vinden veel kinderen lastig. Dat komt vaak door één of twee denkfouten die steeds terugkomen. Wie die fout ziet en snapt, komt een stuk verder. Daar is Rekenen op Niveau op gebouwd.',
    blokken: [
      {
        kop: 'Wat leert uw kind over breuken, en wanneer?',
        tekst: ['Breuken komen stap voor stap. Een richtlijn:'],
        lijst: [
          '**Groep 4 en 5:** de helft, een kwart en een derde. Welk stuk is groter?',
          '**Groep 6:** een breuk van een aantal, zoals een kwart van 20 knikkers. Ook kommagetallen met geld.',
          '**Groep 7 en 8:** breuken, kommagetallen en procenten aan elkaar koppelen. Een half is 0,5 en ook 50%.',
          '**Brugklas en verder:** breuken optellen en aftrekken, een deel van een deel en delen door een breuk.'
        ]
      },
      {
        kop: 'De denkfouten die het vaakst voorkomen',
        kaarten: [
          ['"Een groter getal onder de streep is een groter stuk"', 'Veel kinderen denken dat 1/8 groter is dan 1/4, omdat 8 groter is dan 4. Maar hoe meer stukken, hoe kleiner elk stuk.'],
          ['"Gewoon boven en onder optellen"', '1/2 + 1/4 is niet 2/6. Eerst maak je de stukken even groot: 2/4 + 1/4 = 3/4.'],
          ['"Een breuk is geen getal"', 'Een breuk is een getal op de getallenlijn, net als 0,75 of 75%. Wie dat ziet, kan ook breuken vergelijken.']
        ],
        na: 'Maakt uw kind in de app zo\'n fout, dan krijgt het eerst een hint die bij die denkfout past. Pas daarna volgt de volledige uitleg, en meteen een vergelijkbare opgave.'
      }
    ],
    voorbeeldNa: 2,
    voorbeelden: {
      lijst: [
        ['Groep 5', 'Wat is groter: 1/3 of 1/4 van dezelfde pizza?', '**1/3.** De pizza is in minder stukken verdeeld, dus elk stuk is groter.'],
        ['Groep 6', 'Een kwart van 20 knikkers is …', '**5 knikkers.** Verdeel 20 in 4 gelijke delen: 20 : 4 = 5.'],
        ['Groep 8', 'Wat is het grootst: 0,7, 3/4 of 72%?', '**3/4.** Maak er drie kommagetallen van: 0,70, 0,75 en 0,72.']
      ]
    },
    vragen: [
      ['In welke groep beginnen kinderen met breuken?', 'De eerste breuken, zoals de helft en een kwart, komen al in groep 4 en 5. In groep 6 tot en met 8 wordt het steeds meer: een breuk van een aantal, breuken vergelijken en de koppeling met kommagetallen en procenten.'],
      ['Hoe leg ik mijn kind breuken uit?', 'Gebruik iets wat u kunt verdelen: een pizza, een reep chocola of een rij knikkers. Laat uw kind zelf verdelen en vraag: hoeveel stukken zijn er, en hoe groot is één stuk?'],
      ['Oefent de app ook kommagetallen en procenten?', 'Ja. Rekenen op Niveau behandelt breuken, kommagetallen en procenten samen, want ze horen bij elkaar. Zo ziet uw kind dat 1/4, 0,25 en 25% hetzelfde zijn.']
    ]
  },
  {
    slug: 'doorstroomtoets-rekenen-oefenen', kruimel: 'Doorstroomtoets rekenen oefenen', kort: 'Groep 7 en 8: oefentoetsen op 1F en 1S',
    titel: 'Doorstroomtoets rekenen oefenen in groep 8',
    omschrijving: 'Rekenen oefenen voor de doorstroomtoets in groep 8: oefentoetsen op de niveaus 1F en 1S, uitleg bij elke fout en slim herhalen. Probeer gratis een paar vragen.',
    eyebrow: 'Doorstroomtoets · groep 7 en 8',
    kop: 'De doorstroomtoets rekenen: rustig en goed voorbereid',
    intro: 'In groep 8 maakt uw kind de doorstroomtoets. Het rekendeel gaat over de basis van de hele basisschool. Goed voorbereiden betekent vooral: de basis stevig maken en weten wat voor soort opgaven er komen.',
    blokken: [
      {
        kop: 'Wat is de doorstroomtoets?',
        tekst: [
          'De doorstroomtoets is de verplichte toets aan het eind van de basisschool. Sinds het schooljaar 2023-2024 vervangt hij de eindtoets. Hij wordt eerder in het jaar gemaakt: in 2027 tussen 25 januari en 12 februari. De school kiest de dag.',
          'De toets meet lezen, taalverzorging en rekenen. Voor rekenen ziet u in de uitslag of uw kind het niveau **1F** heeft gehaald, en of het al op weg is naar **1S**. 1F is wat elk kind aan het eind van de basisschool zou moeten kunnen. 1S is het streefniveau.',
          'De uitslag kan het schooladvies nog omhoog bijstellen, nooit omlaag. Een goede voorbereiding is dus nooit weggegooid.'
        ]
      },
      {
        kop: 'Wat kun je thuis het best oefenen?',
        lijst: [
          '**De basis vlot maken:** tafels, delen, kommagetallen en breuken. Dat scheelt tijd bij elke opgave.',
          '**Verhaaltjessommen lezen:** veel opgaven zijn kleine verhaaltjes met geld, tijd of een kaart. Leer uw kind eerst te zoeken wat er gevraagd wordt.',
          '**Procenten en verhoudingen:** korting, de helft, een kwart en 10% komen vaak voor.',
          '**Tabellen en grafieken aflezen:** goed kijken naar de assen en de eenheden.',
          '**Een oefentoets maken:** zo weet uw kind wat het kan verwachten, en ziet u wat nog aandacht nodig heeft.'
        ]
      }
    ],
    voorbeeldNa: 2,
    voorbeelden: {
      kop: 'Zo ziet een toetsopgave eruit',
      tekst: 'In de oefentoetsen staan opgaven zoals op een echte toets: korte verhaaltjes uit het dagelijks leven.',
      lijst: [
        ['1F', 'Een jas kost € 60. Je krijgt 25% korting. Hoeveel betaal je?', '**€ 45.** 25% is een kwart. Een kwart van € 60 is € 15, en € 60 − € 15 = € 45.'],
        ['1F', 'De film begint om 19.45 uur en duurt 1 uur en 35 minuten. Hoe laat is hij afgelopen?', '**21.20 uur.** 19.45 + 1 uur = 20.45. Nog 35 minuten erbij: 15 minuten naar 21.00 en dan nog 20 minuten.'],
        ['1S', 'Wat is 0,25 × 48?', '**12.** 0,25 is een kwart, en een kwart van 48 is 12.']
      ]
    },
    vragen: [
      ['Wanneer is de doorstroomtoets in 2027?', 'Alle leerlingen van groep 8 maken de toets tussen 25 januari en 12 februari 2027. De school kiest binnen die periode de dag. De papieren toets is op 26 en 27 januari 2027.'],
      ['Moet mijn kind oefenen voor de doorstroomtoets?', 'De toets meet wat uw kind in acht jaar heeft geleerd, dus stampen vlak ervoor helpt weinig. Wel helpt het om de basis vlot te maken en een paar oefentoetsen te doen. Dan weet uw kind wat het kan verwachten.'],
      ['Wat betekenen 1F en 1S?', '1F is het fundamentele niveau: wat elk kind aan het eind van de basisschool zou moeten kunnen. 1S is het streefniveau voor groep 8, het niveau van de sterkere rekenaars. In de app ziet uw kind bij elk niveau welke groep of klas erbij hoort.'],
      ['Kan mijn kind in de app een oefentoets maken?', 'Ja. Voor groep 7 en 8 zijn er oefentoetsen voor de doorstroomtoets. Na afloop ziet uw kind per onderdeel wat goed ging, en de fouten komen later terug om opnieuw te oefenen.']
    ]
  },
  {
    slug: 'rekenen-oefenen-thuis', kruimel: 'Rekenen oefenen thuis', kort: 'Groep 3 tot en met 8: wat leert uw kind wanneer?',
    titel: 'Rekenen oefenen thuis, groep 3 tot en met 8',
    omschrijving: 'Heeft uw kind moeite met rekenen? Zo oefent u thuis op het eigen niveau. Per groep: wat leert uw kind, en hoe helpt u het? Probeer gratis een paar vragen.',
    eyebrow: 'Rekenen oefenen thuis · groep 3 tot en met 8',
    kop: 'Moeite met rekenen? Zo oefent uw kind thuis op het eigen niveau',
    intro: 'Bijna elk kind loopt bij rekenen wel eens vast. Vaak zit het probleem een stapje terug: een tafel die nog niet vlot gaat, of een breuk die nooit echt duidelijk werd. Thuis oefenen helpt het meest als uw kind begint waar het echt staat, niet waar de klas is.',
    blokken: [
      {
        kop: 'Wat leert uw kind in welke groep?',
        tekst: ['Een richtlijn. Elke school en elk kind heeft een eigen tempo.'],
        kaarten: [
          ['Groep 3', 'Tellen en rekenen tot 20, splitsen, plus en min. Klokkijken met hele en halve uren.'],
          ['Groep 4', 'De tafels, plus en min tot 100, getallen tot 1000. Klokkijken met kwartieren, betalen en wisselgeld.'],
          ['Groep 5', 'Optellen en aftrekken onder elkaar, delen met rest, de eerste breuken en geld met een komma.'],
          ['Groep 6', 'Kommagetallen, een breuk van een aantal, rekenen met de klok, omtrek en oppervlakte.'],
          ['Groep 7', 'Breuken, kommagetallen en procenten, verhoudingen, schaal en grafieken.'],
          ['Groep 8', 'Alles samen in verhaaltjessommen. De doorstroomtoets meet of uw kind 1F of 1S beheerst.']
        ]
      },
      {
        kop: 'Vijf tips om thuis te oefenen',
        lijst: [
          '**Kort en vaak.** Tien minuten per dag werkt beter dan een uur in het weekend.',
          '**Begin bij wat lukt.** Een kind dat succes heeft, wil verder. Een kind dat alleen fouten maakt, haakt af.',
          '**Praat over hoe, niet alleen over het antwoord.** Vraag: hoe heb je dat uitgerekend?',
          '**Reken in het echt.** Bij de boodschappen, met een recept, met de klok of met zakgeld.',
          '**Herhaal wat al goed ging.** Wat niet terugkomt, zakt weg. Kom er na een paar dagen en weken nog eens op terug.'
        ]
      }
    ],
    voorbeeldNa: 2,
    voorbeelden: {
      kop: 'Zo ziet oefenen in de app eruit',
      lijst: [
        ['Groep 3', '8 + 5 = …', '**13.** Handig: eerst naar 10 (8 + 2), dan nog 3 erbij.'],
        ['Groep 5', 'Lotte heeft € 20. Ze koopt een boek van € 12,50. Hoeveel krijgt ze terug?', '**€ 7,50.** Van € 12,50 naar € 13 is € 0,50, en van € 13 naar € 20 is € 7.'],
        ['Groep 7', 'Op een kaart is 1 cm in het echt 5 km. Hoeveel km is 4 cm?', '**20 km**, want 4 × 5 = 20.']
      ]
    },
    vragen: [
      ['Hoe weet ik op welk niveau mijn kind zit?', 'Rekenen op Niveau begint met een korte instaptoets. Gaat een opgave goed, dan wordt de volgende moeilijker; gaat het mis, dan makkelijker. Zo ziet u per onderdeel waar uw kind staat.'],
      ['Is thuis oefenen niet te veel naast school?', 'Tien minuten per dag is genoeg. De app laat vooral oefenen wat nog lastig is, dus uw kind besteedt die tijd aan wat het echt nodig heeft.'],
      ['Wat als mijn kind een fout maakt?', 'Dan krijgt het eerst een hint, vaak bij de denkfout die erachter zit, en daarna uitleg stap voor stap. Meteen daarna volgt een vergelijkbare opgave, zodat uw kind ziet dat het nu wel lukt.'],
      ['Werkt het ook na de basisschool?', 'Ja. Rekenen op Niveau loopt van groep 3 tot en met 6 vwo, in twaalf niveaus. Uw kind kan dus gewoon doorgaan op de middelbare school.']
    ]
  },
  {
    slug: 'rekenen-oefenen-middelbare-school', kruimel: 'Rekenen oefenen op de middelbare school', kort: 'Brugklas tot eindexamen: 2F en 3F',
    titel: 'Rekenen oefenen op de middelbare school, 2F en 3F',
    omschrijving: 'Rekenen oefenen in de brugklas en daarna: procenten, verhoudingen, kommagetallen en grafieken op het niveau 2F en 3F. Met uitleg bij elke fout. Probeer gratis een paar vragen.',
    eyebrow: 'Rekenen · brugklas tot en met 6 vwo',
    kop: 'Rekenen op de middelbare school: de basis die je overal nodig hebt',
    intro: 'Op de middelbare school is rekenen geen apart vak meer op het rooster, maar je hebt het overal nodig: bij economie, aardrijkskunde, biologie en natuurkunde. Wie de basis mist, loopt in al die vakken vast. Rekenen op Niveau oefent precies die basis, op het niveau 2F en 3F.',
    blokken: [
      {
        kop: 'Wat zijn 2F en 3F?',
        tekst: [
          'In Nederland zijn er vaste rekenniveaus. **1F** hoort bij het eind van de basisschool. **2F** is het niveau voor het vmbo en de onderbouw van havo en vwo. **3F** is het niveau voor havo en vwo.',
          'Op 2F rekent uw kind met procenten, verhoudingen en grafieken in situaties uit het dagelijks leven. Op 3F komen daar onder andere indexcijfers, de stelling van Pythagoras en de wetenschappelijke notatie bij.'
        ]
      },
      {
        kop: 'Waar lopen leerlingen het vaakst op vast?',
        kaarten: [
          ['Procenten', 'Korting, btw en "hoeveel procent meer?" Het verschil tussen procent van iets en procentuele verandering is lastig.'],
          ['Kommagetallen', 'Vermenigvuldigen en delen met kommagetallen, en schatten of een antwoord kan kloppen.'],
          ['Verhoudingen', 'Een verhoudingstabel opzetten, schaal op een kaart, snelheid en prijs per stuk.'],
          ['Grafieken en formules', 'Een grafiek goed aflezen, en een formule gebruiken om iets uit te rekenen.']
        ]
      }
    ],
    voorbeeldNa: 2,
    voorbeelden: {
      lijst: [
        ['2F', 'Een fiets kost zonder btw € 500. Er komt 21% btw bij. Wat is de prijs met btw?', '**€ 605.** 21% van € 500 is € 105, en € 500 + € 105 = € 605.'],
        ['2F', 'Een auto rijdt 150 km in 2 uur. Wat is de gemiddelde snelheid?', '**75 km per uur**, want 150 : 2 = 75.'],
        ['2F', 'Een prijs stijgt van € 80 naar € 92. Met hoeveel procent is de prijs gestegen?', '**15%.** De prijs stijgt € 12, en 12 : 80 = 0,15. Dat is 15%.'],
        ['3F', 'In 2015 was het indexcijfer van de huurprijs 100. Nu is het 118. Hoeveel procent is de huur gestegen?', '**18%.** Het indexcijfer is 18 hoger dan 100, het basisjaar. Dat is 18%.']
      ]
    },
    vragen: [
      ['Is er op de middelbare school nog een rekentoets?', 'Dat verschilt per school en per opleiding. Veel scholen toetsen rekenen nog wel, vaak binnen wiskunde of met een eigen rekentoets. Vraag de school van uw kind hoe het daar gaat. Op Rekenen op Niveau zijn er oefentoetsen voor 1F, 2F en 3F.'],
      ['Mijn kind zit in de brugklas, maar heeft gaten van de basisschool. Kan dat ook?', 'Ja. De instaptoets zoekt uit waar uw kind echt staat. Ontbreekt er iets van de basisschool, dan oefent uw kind eerst dat, en gaat het daarna verder.'],
      ['Mag de rekenmachine gebruikt worden?', 'Bij sommige opgaven wel, net als op een echte toets. Bij die opgaven staat in de app een rekenmachine klaar. Bij andere opgaven rekent uw kind zonder.']
    ]
  }
];
