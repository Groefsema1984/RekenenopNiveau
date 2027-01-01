exec(open('/tmp/ow/helpers.py').read())
W=lambda zin,w: dict(type='woorden',zin=zin,markeer=[dict(woord=w,soort='accent')])
les('e4-school','engels',4,'School in het Engels','Je leert schoolwoorden in het Engels.',[
 T('Hoi! Vandaag leer je schoolwoorden in het Engels.','School','School'),
 U('Op school heb je veel spullen. Die leer je nu in het Engels.','Spullen','Nu in het Engels.'),
 S('Dit heb je in je tas. Pen is pen. Pencil is potlood. Book is boek.','In je tas',['pen: pen','pencil: potlood','book: boek']),
 S('En in de klas? Teacher is juf of meester. Table is tafel. Chair is stoel.','In de klas',['teacher: juf of meester','table: tafel','chair: stoel']),
 U('Rubber is een gum. Bag is je tas.','Nog twee','rubber: gum, bag: tas'),
 U('Je zegt wat je hebt met I have. I have a book. Dat is: ik heb een boek.','I have ...','I have a book.',W('I have a book.','book')),
 V('Teacher en table beginnen allebei met een t. Teacher is een mens. Table is een ding.',K('teacher','juf of meester','neutraal'),K('table','tafel','neutraal')),
 Q('Je wilt tekenen. Je wilt het ook weg kunnen gummen. Wat pak je? Denk even na.','Je wilt tekenen en gummen. Wat pak je?',['A book','A chair','A pencil'],'A pencil','A pencil. Pencil is potlood. Dat kun je uitgummen.'),
 Z('',['pen, pencil en book: pen, potlood en boek','teacher: juf of meester','I have a book: ik heb een boek']),
])
les('bs3-iedereen-anders','burgerschap',3,'Iedereen is anders','Je leert dat kinderen verschillen, en dat dat goed is.',[
 T('Hoi! Vandaag leer je dat iedereen anders is.','Iedereen is anders','En dat is goed.'),
 U('Kijk eens rond in de klas. Niemand is precies hetzelfde.','In de klas','Niemand is hetzelfde.'),
 U('De een heeft krullen. De ander heeft steil haar.','Hoe je eruitziet','Krullen of steil haar.'),
 U('De een houdt van voetbal. De ander leest graag.','Wat je leuk vindt','Voetbal of lezen.'),
 U('Sommige kinderen spreken thuis een andere taal.','Thuis','Een andere taal.'),
 U('Anders zijn is niet raar. Het maakt de klas juist leuk.','Anders is goed','Het maakt de klas leuk.'),
 V('Hoe ga je ermee om?',K('Goed','Je speelt samen, ook als je verschilt.','goed'),K('Niet goed','Je lacht iemand uit omdat hij anders is.','fout')),
 Q('Een nieuw kind praat nog niet goed Nederlands. Wat doe je? Denk even na.','Een nieuw kind praat nog weinig Nederlands. Wat doe je?',['Je vraagt of hij meedoet','Je lacht om hoe hij praat','Je speelt alleen met je vrienden'],'Je vraagt of hij meedoet','Je vraagt of hij meedoet. Iedereen hoort erbij, ook als hij anders is.'),
 Z('',['Iedereen is anders','Anders zijn is niet raar','Je speelt samen, ook als je verschilt']),
])
les('bs5-nieuws-maken','burgerschap',5,'Hoe wordt nieuws gemaakt?','Je leert hoe een journalist nieuws maakt.',[
 T('Hoi! Vandaag leer je hoe nieuws gemaakt wordt.','Hoe maak je nieuws?','Het werk van een journalist.'),
 U('Nieuws maken is het werk van een journalist. Die werkt bijvoorbeeld voor de krant. Of voor de radio, de tv of een website.','De journalist','Krant, radio, tv of website.'),
 S('Een journalist werkt in stappen. Eerst informatie zoeken. Dan controleren of het klopt. Daarna het verhaal vertellen.','Drie stappen',['Informatie zoeken','Controleren','Vertellen']),
 U('Zoeken doet een journalist op veel manieren. Hij praat met mensen die erbij waren. Hij leest stukken en gaat zelf kijken.','Zoeken','Praten, lezen, kijken.'),
 U('Een bron is waar informatie vandaan komt. Dat kan een persoon zijn of een stuk tekst.','Een bron','Waar informatie vandaan komt.'),
 U('Dan controleert de journalist. Klopt wat de bron zegt? Hij zoekt het na bij een tweede bron.','Controleren','Een tweede bron.'),
 U('Vertellen doet de journalist zo duidelijk mogelijk. Wat gebeurde er, waar, wanneer en bij wie?','Vertellen','Wat, waar, wanneer, wie?'),
 U('Een journalist vertelt eerlijk. Hij laat ook mensen aan het woord die er anders over denken.','Eerlijk','Ook de andere kant.'),
 V('Is het nieuws of niet?',K('Nieuws','Gecontroleerd bij meer bronnen.','goed'),K('Gerucht','Iemand zegt het, niemand controleert het.','fout')),
 Q('Een journalist hoort van één persoon dat de school dichtgaat. Wat doet hij eerst? Denk even na.','Eén persoon zegt dat de school dichtgaat. Wat doet de journalist eerst?',['Meteen het bericht plaatsen','Het navragen bij de school','Het aan zijn vrienden vertellen'],'Het navragen bij de school','Het navragen bij de school. Eerst controleren, dan pas vertellen.'),
 Z('',['Een journalist zoekt informatie','Hij controleert het bij een tweede bron','Dan vertelt hij het eerlijk en duidelijk']),
])
les('bs6-overtuigen','burgerschap',6,'Overtuigen','Je leert iemand overtuigen met argumenten, en merken wanneer jij overgehaald wordt.',[
 T('Hoi! Vandaag leer je hoe je iemand overtuigt.','Overtuigen','Met goede argumenten.'),
 U('Overtuigen is iemand laten vinden wat jij vindt. Dat doe je met argumenten.','Overtuigen','Iemand laten vinden wat jij vindt.'),
 U('Een argument is een reden. Het zegt waarom jij iets vindt.','Een argument','Een reden: waarom.'),
 U('Bijvoorbeeld: de klas moet een moestuin krijgen. Want dan leer je hoe groente groeit.','Een voorbeeld','Want dan leer je ...'),
 S('Zo overtuig je goed. Zeg eerst wat je vindt. Geef dan je argumenten. Luister ook naar de ander.','Zo doe je het',['Zeg wat je vindt','Geef je argumenten','Luister naar de ander']),
 U('Een sterk argument kun je uitleggen of laten zien. Een zwak argument is alleen: ik wil het gewoon.','Sterk of zwak','Uitleggen of laten zien.'),
 U('Soms probeert iemand jou over te halen. Zonder goede reden, maar met druk.','Overgehaald worden','Met druk, zonder reden.'),
 U('Bijvoorbeeld: iedereen doet het, dus jij ook. Of: doe het nu, anders ben je een watje.','Let op','Iedereen doet het ...'),
 U('Merk je druk? Vraag dan: wat is de reden? Je mag altijd nee zeggen.','Wat doe je?','Vraag naar de reden.'),
 V('Wat is een goed argument?',K('Sterk','Buiten spelen geeft ons meer beweging.','goed'),K('Zwak','Omdat ik het zeg.','fout')),
 Q('Je wilt dat de klas een uitje naar de dierentuin maakt. Wat overtuigt het best? Denk even na.','Welk argument overtuigt het best voor een uitje naar de dierentuin?',['Ik wil het gewoon heel graag','Iedereen wil het toch ook','Daar leer je veel over dieren'],'Daar leer je veel over dieren','Daar leer je veel over dieren. Dat is een reden. De andere twee zeggen alleen wat iemand wil.'),
 Z('',['Een argument is een reden','Zeg wat je vindt en geef je argumenten','Bij druk vraag je naar de reden']),
])
les('bs8-basiswaarden','burgerschap',8,'Basiswaarden','Je leert de basiswaarden vrijheid, gelijkwaardigheid en solidariteit.',[
 T('Hoi! Vandaag leer je drie basiswaarden van Nederland.','Basiswaarden','Vrijheid, gelijkwaardigheid, solidariteit.'),
 U('Een waarde is iets wat mensen heel belangrijk vinden. Basiswaarden zijn waarden die we in Nederland samen delen.','Wat is een waarde?','Iets wat je belangrijk vindt.'),
 S('Dit zijn er drie. Vrijheid. Gelijkwaardigheid. En solidariteit.','Drie basiswaarden',['Vrijheid','Gelijkwaardigheid','Solidariteit']),
 U('Vrijheid betekent dat je zelf mag kiezen. Wat je denkt, wat je gelooft en wat je zegt.','Vrijheid','Zelf kiezen.'),
 U('Vrijheid heeft wel grenzen. Je mag een ander niet bedreigen of pijn doen.','Grenzen','Geen ander pijn doen.'),
 U('Gelijkwaardigheid betekent dat iedereen evenveel waard is. Rijk of arm, jongen of meisje, waar je ook vandaan komt.','Gelijkwaardigheid','Iedereen evenveel waard.'),
 U('Solidariteit betekent dat je voor elkaar zorgt. Wie het moeilijk heeft, krijgt hulp van de anderen.','Solidariteit','Voor elkaar zorgen.'),
 U('Een voorbeeld is de zorgverzekering. Iedereen betaalt mee, ook als je zelf niet ziek bent.','Een voorbeeld','Iedereen betaalt mee.'),
 U('Deze waarden zie je terug in de Grondwet. Artikel 1 zegt dat iedereen in gelijke gevallen gelijk behandeld wordt.','De Grondwet','Artikel 1.'),
 V('Welke waarde zie je hier?',K('Vrijheid','Je zegt je mening in de klas.','neutraal'),K('Solidariteit','Je helpt een klasgenoot die het moeilijk heeft.','neutraal')),
 Q('Welke daad past het best bij solidariteit? Denk even na.','Welke daad past het best bij solidariteit?',['Geld inzamelen na een overstroming','Alleen voor je eigen spullen zorgen','Zelf kiezen wat je wilt geloven'],'Geld inzamelen na een overstroming','Geld inzamelen na een overstroming. Dan zorg je samen voor wie het moeilijk heeft.'),
 Z('',['Vrijheid: zelf kiezen, zonder een ander pijn te doen','Gelijkwaardigheid: iedereen is evenveel waard','Solidariteit: je zorgt voor elkaar']),
])
import sys
