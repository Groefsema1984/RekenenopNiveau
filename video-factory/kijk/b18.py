exec(open('/tmp/ow/helpers.py').read())
A=lambda w:{'woord':w,'soort':'accent'}

les('t6-vergelijken','taal',6,'Groot, groter, grootst','Je leert vergelijken met -er en -st.',[
 T('Hoi! Vandaag leer je vergelijken.','Groot, groter, grootst','Vergelijken met -er en -st.'),
 U('Met een bijvoeglijk naamwoord zeg je hoe iets is. Een hond is groot.','Hoe is het?','Een grote hond.'),
 U('Vergelijk je twee dingen? Dan zet je er achter het woord. Een paard is groter dan een hond.','Twee dingen: -er','groter dan',{'type':'woorden','zin':'Een paard is groter dan een hond.','markeer':[A('groter')]}),
 U('Is iets het meest van allemaal? Dan zet je st achter het woord. De olifant is het grootst.','Het meest: -st','het grootst',{'type':'woorden','zin':'De olifant is het grootst van allemaal.','markeer':[A('grootst')]}),
 S('Zo gaat het dus. Eerst groot. Dan groter. Dan grootst.','Drie trappen',['groot','groter: twee dingen','grootst: de meeste van allemaal']),
 U('Eindigt het woord op een r? Dan komt er der achter. Duur wordt duurder. Ver wordt verder.','Op een r: -der','duurder, verder',{'type':'woorden','zin':'Die jas is duurder dan mijn jas.','markeer':[A('duurder')]}),
 U('Let op de spelling. Dik wordt dikker, met twee k\'s. Groot wordt groter, met één o.','Spelling','dikker, groter'),
 U('Een paar woorden gaan anders. Goed, beter, best. En veel, meer, meest.','Anders','goed, beter, best'),
 V('Twee of allemaal?',K('Twee dingen','Tim is langer dan Lisa.','goed'),K('Van allemaal','Tim is de langste van de klas.','goed')),
 Q('Mijn fiets is ... dan jouw fiets. Het woord is snel. Denk even na.','Mijn fiets is ... dan jouw fiets. (snel)',['snelst','sneller','meer snel'],'sneller','Sneller. Je vergelijkt twee fietsen. Dus zet je er achter snel.'),
 Z('',['Vergelijk je twee dingen? Zet -er erachter','Het meest van allemaal? Zet -st erachter','Goed, beter, best gaat anders']),
])
les('t7-gevoelswoorden','taal',7,'Woorden voor gevoel','Je leert precieze woorden voor gevoel en karakter.',[
 T('Hoi! Vandaag leer je precieze woorden voor gevoel.','Woorden voor gevoel','Meer dan blij of boos.'),
 U('Blij en boos zijn goede woorden. Maar vaak kun je preciezer zeggen wat iemand voelt.','Preciezer','Meer dan blij of boos.'),
 U('Zenuwachtig ben je als er iets spannends komt. Bijvoorbeeld vlak voor een spreekbeurt.','Zenuwachtig','Voor iets spannends.'),
 U('Opgelucht ben je als iets spannends goed is afgelopen. Je zucht en ontspant.','Opgelucht','Het is goed afgelopen.'),
 U('Teleurgesteld ben je als iets tegenvalt. Je had op meer gehoopt.','Teleurgesteld','Het valt tegen.'),
 U('Jaloers ben je als je iets wilt wat een ander heeft. Trots ben je op iets wat goed ging.','Jaloers en trots','Willen wat een ander heeft.'),
 U('Er zijn ook woorden voor karakter. Die zeggen hoe iemand meestal is. Zoals behulpzaam, eerlijk of verlegen.','Karakter','Hoe iemand meestal is.'),
 V('Gevoel of karakter?',K('Gevoel','Vandaag is Aya zenuwachtig.','neutraal'),K('Karakter','Aya is altijd behulpzaam.','neutraal')),
 U('Precieze woorden maken een verhaal sterker. De lezer snapt dan beter wat iemand voelt.','In een verhaal','De lezer snapt het beter.'),
 Q('Welke zin zegt het het preciest? Denk even na.','Welke zin zegt het het preciest?',['Lina voelt zich raar.','Lina is zenuwachtig voor de toets.','Lina heeft een gevoel.'],'Lina is zenuwachtig voor de toets.','Lina is zenuwachtig voor de toets. Nu weet je precies wat ze voelt.'),
 Z('',['Zeg zo precies mogelijk wat iemand voelt','Zenuwachtig, opgelucht en teleurgesteld zijn gevoelens','Behulpzaam en eerlijk zeggen iets over karakter']),
])
les('e7-continuous','engels',7,'Wat gebeurt er nu?','Je leert zeggen wat er nu gebeurt met am, is of are en -ing.',[
 T('Hoi! Vandaag leer je zeggen wat er nu gebeurt.','Wat gebeurt er nu?','am, is, are + -ing'),
 U('Wil je zeggen wat iemand nu aan het doen is? Dan gebruik je am, is of are, en een werkwoord met ing.','Nu bezig','am, is, are + -ing'),
 U('I am reading betekent: ik ben aan het lezen. Na I komt am.','I am','I am reading.',{'type':'woorden','zin':'I am reading a book.','markeer':[A('am'),A('reading')]}),
 U('Bij he, she en it gebruik je is. She is playing betekent: zij is aan het spelen.','He, she, it: is','She is playing.',{'type':'woorden','zin':'She is playing outside.','markeer':[A('is'),A('playing')]}),
 U('Bij you, we en they gebruik je are. They are eating betekent: zij zijn aan het eten.','You, we, they: are','They are eating.',{'type':'woorden','zin':'They are eating pizza.','markeer':[A('are'),A('eating')]}),
 S('Zo maak je de zin. Eerst wie. Dan am, is of are. Dan het werkwoord met ing.','Stap voor stap',['Wie? I, she, they ...','am, is of are','werkwoord + -ing']),
 U('Let op de spelling. Bij run komt er een extra n bij: running. Bij write valt de e weg: writing.','Spelling','running, writing'),
 U('Een vraag maak je door am, is of are vooraan te zetten. Are you sleeping? Is he cooking?','Een vraag','Are you sleeping?'),
 V('Nu of altijd?',K('Nu bezig','I am walking to school.','goed'),K('Altijd zo','I walk to school every day.','neutraal')),
 Q('Welke zin is goed? Denk even na.','Welke zin is goed?',['He is swim.','He is swimming.','He swimming.'],'He is swimming.','He is swimming. Bij he hoort is, en het werkwoord krijgt ing.'),
 Z('',['Nu bezig? Gebruik am, is of are','Het werkwoord krijgt -ing','Een vraag begint met am, is of are']),
])
les('n7-planten-groeien','natuur',7,'Hoe groeit een plant?','Je leert hoe een plant uit een zaadje groeit en wat hij nodig heeft.',[
 T('Hoi! Vandaag leer je hoe een plant groeit.','Hoe groeit een plant?','Van zaadje tot bloem.'),
 U('Een plant begint als een zaadje. In het zaadje zit een heel klein plantje met wat voedsel.','Het zaadje','Een klein plantje en voedsel.'),
 U('Krijgt het zaadje water en warmte? Dan gaat het kiemen. Het zaadje barst open.','Kiemen','Water en warmte.'),
 S('Eerst groeit er een worteltje naar beneden. Dan groeit er een stengel naar boven. Daarna komen de eerste blaadjes.','Zo groeit het',['Een wortel naar beneden','Een stengel naar boven','De eerste blaadjes']),
 U('De wortels houden de plant vast in de grond. Ze nemen ook water op.','De wortels','Vasthouden en water opnemen.'),
 U('In de bladeren maakt de plant zijn eigen voedsel. Daarvoor heeft hij licht, water en lucht nodig.','De bladeren','Licht, water en lucht.'),
 U('Zonder licht kan een plant geen voedsel maken. Dan wordt hij zwak.','Licht','Nodig voor voedsel.'),
 U('Later krijgt de plant bloemen. Uit een bloem komen weer nieuwe zaadjes.','Bloemen','Nieuwe zaadjes.'),
 V('Wat heeft hij nodig?',K('Kiemen','Water en warmte.','goed'),K('Groeien','Licht, water en lucht.','goed')),
 Q('Een plant staat een paar weken in een donkere kast. Wat gebeurt er? Denk even na.','Een plant staat weken in een donkere kast. Wat gebeurt er?',['Hij groeit sneller','Er verandert niets','Hij wordt zwak en bleek'],'Hij wordt zwak en bleek','Hij wordt zwak en bleek. Zonder licht kan hij geen voedsel maken.'),
 Z('',['Een zaadje kiemt met water en warmte','Eerst komt de wortel, dan de stengel en de blaadjes','Een plant heeft licht, water en lucht nodig']),
])
les('bs7-provincie','burgerschap',7,'De provincie','Je leert wat een provincie doet en wie er de baas is.',[
 T('Hoi! Vandaag leer je wat de provincie doet.','De provincie','Tussen gemeente en land.'),
 U('Nederland heeft twaalf provincies. Elke provincie bestaat uit een aantal gemeenten.','Twaalf provincies','Met veel gemeenten.'),
 U('De provincie zit tussen de gemeente en het land in. Ze regelt dingen voor een groter gebied.','Tussenin','Groter dan een gemeente.'),
 S('De provincie zorgt bijvoorbeeld voor de natuur. En voor wegen en bussen in de regio.','Taken',['Natuur','Wegen tussen plaatsen','Bussen in de regio']),
 U('De inwoners kiezen elke vier jaar de Provinciale Staten. Dat zijn de volksvertegenwoordigers van de provincie.','Provinciale Staten','Gekozen door de inwoners.'),
 U('Het dagelijks bestuur heet Gedeputeerde Staten. Zij voeren de plannen uit.','Gedeputeerde Staten','Het dagelijks bestuur.'),
 U('De voorzitter is de commissaris van de Koning. Die wordt benoemd door de regering.','De commissaris','Benoemd, niet gekozen.'),
 U('De Provinciale Staten kiezen ook de Eerste Kamer. Zo tellen ze mee voor het hele land.','Eerste Kamer','Gekozen door de Staten.'),
 V('Gemeente of provincie?',K('Gemeente','Een speeltuin in je wijk.','neutraal'),K('Provincie','Een natuurgebied in de regio.','neutraal')),
 Q('Er moet een nieuwe weg komen door drie gemeenten. Wie beslist dat vaak? Denk even na.','Een nieuwe weg door drie gemeenten. Wie beslist dat vaak?',['De provincie','De school in het dorp','De Europese Unie'],'De provincie','De provincie. Die zorgt vaak voor wegen tussen plaatsen.'),
 Z('',['Nederland heeft twaalf provincies','De inwoners kiezen de Provinciale Staten','De commissaris van de Koning is de voorzitter']),
])
import sys; sys.path.insert(0,'/tmp/vf/video-factory')
from les_model import Les
import schrijf_les
ok=[]
for x in L:
    l=Les.model_validate(x)
    try: schrijf_les.controleer(l,l.groep); print('ok',x['slug']); ok.append(x)
    except Exception as e: print('FOUT',x['slug'],e)
if '--schrijf' in sys.argv:
    import os
    for x in ok:
        d='/tmp/vf/video-factory/inbox/'+x['slug']; os.makedirs(d,exist_ok=True)
        json.dump(x,open(d+'/lesson.json','w'),ensure_ascii=False,indent=1)
    print('geschreven',len(ok))
