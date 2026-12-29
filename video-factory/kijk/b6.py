exec(open('/tmp/ow/helpers.py').read())
les('v5-verkeerslichten','verkeer',5,'Verkeerslichten','Je leert wat de kleuren van een verkeerslicht betekenen.',[
 T('Hoi! Vandaag leer je wat de kleuren van een verkeerslicht betekenen.','Verkeerslichten','Rood, oranje en groen.'),
 U('Een verkeerslicht regelt wie er mag rijden. Dan hoeft niet iedereen tegelijk.','Wat doet het?','Het licht regelt wie mag rijden.'),
 S('Elke kleur betekent iets anders. Rood: je stopt. Oranje: je stopt als dat nog veilig kan. Groen: je mag rijden.','Drie kleuren',['Rood: stoppen','Oranje: stoppen als het nog veilig kan','Groen: rijden als het veilig is']),
 U('Bij rood stop je voor de streep. Ook als er niemand aankomt. Staat er een bordje: rechtsaf voor fietsers vrij? Dan mag je wel rechtsaf.','Rood','Stoppen voor de streep.'),
 U('Oranje betekent: het licht wordt zo rood. Kun je nog veilig stoppen? Dan stop je.','Oranje','Stop als het nog veilig kan.'),
 U('Bij groen mag je rijden. Kijk toch goed uit. Soms rijdt iemand nog door rood.','Groen','Rijden, maar blijf opletten.'),
 U('Soms is er een apart licht voor fietsers. Daar staat een fietsje op. Dat licht geldt voor jou.','Het fietslicht','Een fietsje op het licht: voor jou.'),
 V('Let op welk licht voor jou is.',K('Fietslicht','Een licht met een fietsje: dat volg jij.','goed'),K('Geen fietslicht','Dan volg je het gewone licht.','neutraal')),
 U('Knippert het licht oranje? Of is het uit? Dan gelden de gewone voorrangsregels.','Knipperend oranje','Gewone voorrangsregels, extra opletten.'),
 Q('Je fietst naar het licht. Het springt net op oranje. Je kunt niet meer veilig stoppen. Wat doe je? Denk even na.','Het licht springt op oranje. Veilig stoppen lukt niet meer. Wat doe je?',['Je stopt heel hard','Je rijdt rustig door','Je keert om'],'Je rijdt rustig door','Je rijdt rustig door. Bij oranje stop je alleen als dat nog veilig kan.'),
 Z('',['Rood: stoppen voor de streep','Oranje: stoppen als het nog veilig kan','Groen: rijden, maar blijf opletten']),
])
les('v4-fiets-in-orde','verkeer',4,'Je fiets in orde','Je leert wat er op een veilige fiets zit.',[
 T('Hoi! Vandaag leer je over een veilige fiets.','Je fiets in orde','Is jouw fiets veilig?'),
 U('Een veilige fiets heeft een bel. Met de bel waarschuw je anderen.','De bel','Met de bel waarschuw je.'),
 U('Je fiets heeft goede remmen nodig. Dan kun je op tijd stoppen.','De remmen','Goede remmen: op tijd stoppen.'),
 S('In het donker heb je licht nodig. Voor zit een wit of geel licht. Achter zit een rood licht.','Licht',['Voor: wit of geel licht','Achter: rood licht']),
 S('Je fiets heeft ook reflectoren. Achter zit een rode. Op je trappers zitten gele. In je wielen zitten ze ook.','Reflectoren',['Achter: rood','Op de trappers: geel','In de wielen']),
 U('Reflectoren geven geen licht. Ze kaatsen licht terug. Zo zien auto\'s je beter.','Wat doen reflectoren?','Ze kaatsen licht terug.'),
 V('Doet je licht het niet? Dan zien anderen je slecht.',K('Fout','In het donker fietsen zonder licht.','fout'),K('Goed','Licht aan als het donker wordt.','goed')),
 Q('Het wordt donker. Je lampje is kapot. Wat doe je? Denk even na.','Het wordt donker. Je lampje is kapot. Wat doe je?',['Je loopt naast je fiets','Je fietst snel naar huis','Je fietst op de stoep'],'Je loopt naast je fiets','Je loopt naast je fiets. Zonder licht zien anderen je niet goed.'),
 Z('',['Een bel en goede remmen','Voor wit of geel licht, achter rood','Reflectoren: achter, trappers en wielen']),
])
les('n3-licht','natuur',3,'Licht en donker','Je leert waar licht vandaan komt.',[
 T('Hoi! Vandaag leer je over licht en donker.','Licht en donker','Waar komt licht vandaan?'),
 U('Overdag is het licht. Dat licht komt van de zon.','De zon','Het licht komt van de zon.'),
 S('Licht kan ook ergens anders vandaan komen. Van een lamp. Van een kaars. Van een zaklamp.','Ook licht',['Een lamp','Een kaars','Een zaklamp']),
 U('Zonder licht is het donker. Dan zie je bijna niets.','Donker','Zonder licht zie je weinig.'),
 U('Schijn met een zaklamp op je hand. Achter je hand wordt het donker. Dat is een schaduw.','Een schaduw','Je hand houdt het licht tegen.'),
 U('Een schaduw komt als iets het licht tegenhoudt. Buiten heb je ook een schaduw.','Hoe komt het?','Iets houdt het licht tegen.'),
 U('Kijk nooit recht in de zon. Dat is slecht voor je ogen.','Pas op','Nooit recht in de zon kijken.'),
 Q('Je staat buiten in de zon. Waar komt jouw schaduw? Denk even na.','Je staat in de zon. Waar is je schaduw?',['Tussen jou en de zon','Aan de kant weg van de zon','Er is geen schaduw'],'Aan de kant weg van de zon','Aan de kant weg van de zon. Jij houdt het zonlicht tegen.'),
 Z('',['Licht komt van de zon of een lamp','Zonder licht is het donker','Een schaduw komt als iets het licht tegenhoudt']),
])
les('bs4-normen','burgerschap',4,'Regels en afspraken','Je leert waarom we regels en afspraken hebben.',[
 T('Hoi! Vandaag leer je over regels en afspraken.','Regels en afspraken','Waarom zijn ze er?'),
 U('In de klas maken we afspraken. Dan weet iedereen wat er mag.','Afspraken','Iedereen weet wat er mag.'),
 S('Dit zijn afspraken in veel klassen. We luisteren naar elkaar. We ruimen samen op. We zijn aardig voor elkaar.','Voorbeelden',['We luisteren naar elkaar','We ruimen samen op','We zijn aardig voor elkaar']),
 U('Zulke regels heten ook normen. Ze zeggen hoe we met elkaar omgaan. Zo is het fijn voor iedereen.','Normen','Een norm: zo gaan we met elkaar om.'),
 V('Er zijn ook normen buiten de klas.',K('Thuis','Je ruimt je eigen spullen op.','goed'),K('Op straat','Je groet de buren.','goed')),
 U('Soms houdt iemand zich niet aan een afspraak. Soms per ongeluk. Soms ook expres.','Het gaat mis','Per ongeluk of expres.'),
 S('Dan kun je dit doen. Praat erover. Deed je iets fout? Zeg dan sorry. Maak het weer goed.','Wat doe je dan?',['Praat erover','Deed je iets fout? Zeg sorry','Maak het weer goed']),
 Q('Tim pakt de bal af van Sara. Wat doet Tim nu het best? Denk even na.','Tim pakte de bal af. Wat doet Tim nu het best?',['Hij lacht erom','Hij rent weg','Hij geeft de bal terug'],'Hij geeft de bal terug','Hij geeft de bal terug. Zo maakt hij het weer goed.'),
 Z('',['Regels en afspraken heten ook normen','Normen zorgen dat het fijn is','Ging het mis? Praat erover en maak het goed']),
])
les('e4-familie','engels',4,'Familie in het Engels','Je leert familiewoorden in het Engels.',[
 T('Hoi! Vandaag leer je familiewoorden in het Engels.','Familie','Family'),
 U('Familie heet in het Engels family. Wie hoort er bij een familie?','Family','Familie = family.'),
 S('Zo zeg je mama en papa. Mother is moeder. Father is vader. Bij th zit je tong tussen je tanden.','Ouders',['mother: moeder','father: vader','th: tong tussen je tanden']),
 S('En je broer en zus? Brother is broer. Sister is zus.','Broer en zus',['brother: broer','sister: zus']),
 U('Ook opa en oma hebben een Engels woord. Grandma is oma. Grandpa is opa.','Opa en oma','grandma: oma, grandpa: opa'),
 U('Je stelt iemand voor met this is. This is my mother. Dat is: dit is mijn moeder.','This is ...','This is my mother.',{'type':'woorden','zin':'This is my mother.','markeer':[{'woord':'mother','soort':'accent'}]}),
 V('Brother en sister lijken op elkaar. Brother is een jongen, je broer. Sister is een meisje, je zus.',K('brother','broer: een jongen','neutraal'),K('sister','zus: een meisje','neutraal')),
 Q('Je wijst naar je oma. Wat zeg je in het Engels? Denk even na.','Je wijst naar je oma. Wat zeg je?',['This is my sister','This is my mother','This is my grandma'],'This is my grandma','This is my grandma. Grandma is oma.'),
 Z('',['mother en father: moeder en vader','brother en sister: broer en zus','grandma en grandpa: oma en opa']),
])
