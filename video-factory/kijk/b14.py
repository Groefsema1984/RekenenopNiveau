exec(open('/tmp/ow/helpers.py').read())
B=lambda *x,l=True: dict(type='bord',borden=list(x),**({'labels':True} if l else {}))
les('v5-waar-fiets-je','verkeer',5,'Waar fiets je?','Je leert waar je op de fiets moet rijden.',[
 T('Hoi! Vandaag leer je waar je moet fietsen.','Waar fiets je?','Fietspad, strook of weg.'),
 U('Op de fiets rijd je niet zomaar overal. Er zijn regels voor.','Regels','Niet zomaar overal.'),
 U('Is er een fietspad? Dan fiets je daar. Dat is een apart pad, los van de auto\'s.','Het fietspad','Los van de auto\'s.'),
 U('Zie je een rond blauw bord met een fiets? Dan moet je op het fietspad.','Verplicht fietspad','Hier moet je fietsen.',B('fietspad')),
 U('Soms is er een fietsstrook. Dat is een strook op de weg, met een streep ernaast. Vaak is hij rood. Daar fiets je dan.','De fietsstrook','Op de weg, vaak rood.'),
 U('Is er geen fietspad en geen strook? Dan fiets je op de weg, zo veel mogelijk rechts.','Op de weg','Zo veel mogelijk rechts.'),
 U('Op de stoep fiets je niet. De stoep is voor mensen die lopen.','De stoep','Voor mensen die lopen.'),
 U('Zie je een rond bord met een rode rand en een fiets? Dan mag je er niet fietsen.','Fietsen verboden','Hier mag het niet.',B('verbod-fiets')),
 V('Kijk goed waar je rijdt.',K('Goed','Op het fietspad, of rechts op de weg.','goed'),K('Fout','Over de stoep tussen de mensen door.','fout')),
 Q('Je fietst in een straat zonder fietspad en zonder strook. Waar rijd je? Denk even na.','Er is geen fietspad en geen strook. Waar rijd je?',['Rechts op de weg','Midden op de weg','Op de stoep'],'Rechts op de weg','Rechts op de weg. Er is geen fietspad of strook. Dan fiets je zo veel mogelijk rechts.'),
 Z('',['Is er een fietspad, dan fiets je daar','Anders fiets je rechts op de weg','Op de stoep fiets je niet']),
])
les('v8-wie-bepaalt','verkeer',8,'Wie bepaalt wat je doet?','Je leert wat voorgaat: een agent, een verkeerslicht, een bord of een regel.',[
 T('Hoi! Vandaag leer je wie bepaalt wat je doet in het verkeer.','Wie bepaalt het?','Agent, licht, bord of regel.'),
 U('In het verkeer krijg je soms tegelijk een bord, een licht en een agent. Wat gaat dan voor?','Wat gaat voor?','Er is een vaste volgorde.'),
 S('Dit is de volgorde. Eerst een agent of verkeersregelaar. Dan een verkeerslicht. Dan een bord. En als laatste de gewone regels.','De volgorde',['Agent of verkeersregelaar','Verkeerslicht','Verkeersbord','Gewone regels']),
 U('Een agent of een verkeersregelaar gaat altijd voor. Ook als het licht op groen staat.','De agent','Gaat altijd voor.'),
 U('Een verkeersregelaar heeft een geel hesje met een tekst erop. Je ziet die bijvoorbeeld bij een evenement.','De verkeersregelaar','Geel hesje.'),
 U('Is er geen agent? Dan volg je het verkeerslicht. Dat gaat voor het bord.','Het verkeerslicht','Gaat voor het bord.'),
 U('Staat het licht uit of knippert het oranje? Dan volg je de borden en de haaientanden.','Licht uit','Dan tellen de borden.'),
 U('Zijn er geen borden? Dan gelden de gewone regels. Bijvoorbeeld: verkeer van rechts gaat voor.','De gewone regels','Rechts gaat voor.'),
 V('Een agent gebaart dat je moet stoppen, maar het licht is groen.',K('Fout','Doorfietsen, want het licht is groen.','fout'),K('Goed','Stoppen, want de agent gaat voor.','goed')),
 Q('Bij een kruispunt knippert het licht oranje. Er staan haaientanden voor jou. Wie gaat voor? Denk even na.','Het licht knippert oranje. Voor jou staan haaientanden. Wie gaat voor?',['Jij, want jij komt van rechts','Het verkeer op de andere weg','Niemand, je mag gewoon door'],'Het verkeer op de andere weg','Het verkeer op de andere weg. Het licht knippert, dus tellen de haaientanden. Jij verleent voorrang.'),
 Z('',['Een agent of verkeersregelaar gaat altijd voor','Daarna het verkeerslicht, dan het bord','Pas daarna gelden de gewone regels']),
])
les('bs4-geld-kiezen','burgerschap',4,'Kiezen wat je koopt','Je leert dat je moet kiezen wat je koopt.',[
 T('Hoi! Vandaag leer je kiezen wat je koopt.','Kiezen wat je koopt','Je kunt niet alles kopen.'),
 U('Je geld is een keer op. Daarom kun je niet alles kopen.','Geld is op','Niet alles kan.'),
 U('Dus moet je kiezen. Wat wil je het liefst?','Kiezen','Wat wil je het liefst?'),
 U('Sommige dingen heb je echt nodig. Zoals eten en een jas.','Nodig','Eten en een jas.'),
 U('Andere dingen wil je graag. Zoals een snoepje of een spel.','Graag willen','Leuk, maar niet nodig.'),
 U('Eerst koop je wat je nodig hebt. Daarna pas iets leuks.','Eerst wat nodig is','Daarna iets leuks.'),
 U('Wil je iets duurs? Dan kun je sparen. Je legt elke week wat geld opzij.','Sparen','Elke week een beetje.'),
 V('Je hebt vijf euro.',K('Alles nu uitgeven','Dan is het meteen op.','neutraal'),K('Een deel sparen','Later koop je iets groters.','neutraal')),
 Q('Je hebt geld voor één ding. Je hebt een nieuwe muts nodig. Je wilt ook een spel. Wat koop je eerst? Denk even na.','Je hebt geld voor één ding. Wat koop je eerst?',['Het spel','Een zak snoep','De muts'],'De muts','De muts. Die heb je nodig. Voor het spel kun je sparen.'),
 Z('',['Je kunt niet alles kopen, dus je kiest','Eerst wat je nodig hebt','Voor iets duurs kun je sparen']),
])
les('bs6-online-prive','burgerschap',6,'Wat deel je online?','Je leert wat je wel en niet online deelt.',[
 T('Hoi! Vandaag leer je wat je online deelt.','Wat deel je online?','Sommige dingen blijven privé.'),
 U('Wat je online zet, kan iedereen zien. Het is moeilijk om het weer weg te halen.','Online is lang','Moeilijk weg te halen.'),
 U('Privé betekent: alleen voor jou en mensen die je kent en vertrouwt.','Privé','Alleen voor jezelf.'),
 S('Deze dingen houd je privé. Je adres. Je telefoonnummer. Je wachtwoord. En op welke school je zit.','Houd privé',['Je adres','Je telefoonnummer','Je wachtwoord','Je school']),
 U('Je wachtwoord geef je aan niemand. Ook niet aan je beste vriend.','Je wachtwoord','Aan niemand.'),
 U('Wil je een foto van een ander online zetten? Vraag het dan eerst. Die ander moet het goedvinden.','Foto\'s van anderen','Eerst vragen.'),
 U('Vraagt iemand die je niet kent naar je adres? Geef het niet. Vertel het aan je ouders.','Een onbekende vraagt','Vertel het thuis.'),
 U('Twijfel je of iets privé is? Vraag het eerst aan een volwassene.','Twijfel je?','Vraag het eerst.'),
 V('Niet alles hoeft geheim, maar let op wat je deelt.',K('Mag wel','Een tekening die je hebt gemaakt.','goed'),K('Niet doen','Een foto van je huis met het huisnummer.','fout')),
 Q('Je maakt een grappige foto van je vriendin. Je wilt hem online zetten. Wat doe je eerst? Denk even na.','Je wilt een foto van je vriendin online zetten. Wat doe je eerst?',['Je zet hem er meteen op','Je vraagt of zij het goedvindt','Je zet haar naam erbij'],'Je vraagt of zij het goedvindt','Je vraagt of zij het goedvindt. Van een ander zet je pas iets online als die het goedvindt.'),
 Z('',['Wat online staat, is moeilijk weg te halen','Adres, telefoonnummer en wachtwoord houd je privé','Vraag het eerst voor je een foto van een ander deelt']),
])
les('gs3-canon','geschiedenis',3,'De canon','Je leert wat de canon van Nederland is.',[
 T('Hoi! Vandaag leer je wat de canon is.','De canon','Verhalen van vroeger.'),
 U('De canon is een lijst. Er staan belangrijke verhalen op.','Een lijst','Met belangrijke verhalen.'),
 U('Het zijn verhalen uit de geschiedenis van Nederland.','Over Nederland','Uit onze geschiedenis.'),
 U('Er staan vijftig verhalen op de lijst.','Vijftig verhalen','Een lange lijst.'),
 U('Elk verhaal heet een venster. Door een venster kijk je naar vroeger.','Een venster','Kijken naar vroeger.'),
 U('Een venster gaat over de hunebedden. Een ander over de Romeinen.','Voorbeelden','Hunebedden en Romeinen.'),
 U('De vensters staan op volgorde. Eerst heel vroeger, dan steeds later.','Op volgorde','Van vroeger naar later.'),
 Q('Een verhaal uit de canon heet een venster. Waarom? Denk even na.','Waarom heet het een venster?',['Je kijkt erdoor naar vroeger','Het is van glas','Het zit in een huis'],'Je kijkt erdoor naar vroeger','Je kijkt erdoor naar vroeger. Zo leer je over de geschiedenis.'),
 Z('',['De canon is een lijst met verhalen','Elk verhaal heet een venster','De vensters staan op volgorde']),
])
