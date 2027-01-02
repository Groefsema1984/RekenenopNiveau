exec(open('/tmp/ow/helpers.py').read())
A=lambda w:{'woord':w,'soort':'accent'}
les('t6-g-of-ch','taal',6,'G of ch?','Je leert wanneer je g schrijft en wanneer ch.',[
 T('Hoi! Vandaag leer je wanneer je g schrijft en wanneer ch.','G of ch?','Ze klinken bijna hetzelfde.'),
 U('Zeg goed en lachen. De g en de ch klinken bijna hetzelfde. Daarom twijfel je soms.','Zelfde klank','goed en lachen',{'type':'woorden','zin':'Het is goed om te lachen.','markeer':[A('goed'),A('lachen')]}),
 U('De meeste woorden schrijf je met een g. Denk aan groot, regen en vogel.','Meestal een g','groot, regen, vogel',{'type':'woorden','zin':'Een grote vogel zit in de regen.','markeer':[A('grote'),A('vogel'),A('regen')]}),
 U('Hoor je de klank vlak voor een t? Dan schrijf je meestal ch. Zoals in lucht, nacht en licht.','Voor een t: ch','lucht, nacht, licht',{'type':'woorden','zin':'In de nacht zie je geen licht in de lucht.','markeer':[A('nacht'),A('licht'),A('lucht')]}),
 S('Zo kies je. Hoor je de klank voor een t? Schrijf dan meestal ch. Anders schrijf je meestal g.','Stap voor stap',['Hoor je de klank voor een t?','Ja: meestal ch','Nee: meestal een g']),
 U('Let op. Komt het woord van een woord met een g? Dan houd je de g. Hij zegt komt van zeggen. Hoogte komt van hoog.','Let op','zegt van zeggen, hoogte van hoog',{'type':'woorden','zin':'Hij zegt dat de hoogte goed is.','markeer':[A('zegt'),A('hoogte')]}),
 U('Een paar woorden zonder t schrijf je toch met ch. Zoals lachen, kachel en juichen. Die moet je onthouden.','Onthouden','lachen, kachel, juichen'),
 V('Voor een t of niet?',K('Ch','zacht, echt, tocht','goed'),K('G','zagen, logo, gras','goed')),
 U('Twijfel je nog? Zoek het woord dan op in het woordenboek.','Twijfel je?','Zoek het op.'),
 Q('Welk woord is goed geschreven? Denk even na.','Welk woord is goed geschreven?',['de gragt','de grachd','de gracht'],'de gracht','De gracht. De klank staat voor een t. Dus schrijf je ch.'),
 Z('',['De meeste woorden schrijf je met een g','Voor een t schrijf je meestal ch','Komt het van een woord met g? Houd de g']),
])
les('t7-meervoud-s-en','taal',7,"Meervoud: -s, -'s of -en",'Je leert wanneer het meervoud -en, -s of -\'s krijgt.',[
 T('Hoi! Vandaag leer je het meervoud met en, met s of met apostrof s.',"Meervoud","-en, -s of -'s?"),
 U('Meervoud betekent meer dan één. Eén boek, twee boeken.','Meer dan één','één boek, twee boeken'),
 U('De meeste woorden krijgen en. Zoals boeken, bomen en huizen.','Meestal -en','boeken, bomen, huizen',{'type':'woorden','zin':'Bij de huizen staan hoge bomen.','markeer':[A('huizen'),A('bomen')]}),
 U('Eindigt een woord op el, er, em of en? Dan krijgt het meestal een s. Zoals tafels en bakkers.','Vaak -s','tafels, bakkers',{'type':'woorden','zin':'De bakkers zetten brood op de tafels.','markeer':[A('bakkers'),A('tafels')]}),
 U('Ook woorden op je krijgen een s. Eén meisje, twee meisjes.','Op -je: -s','meisjes, huisjes'),
 U("Eindigt een woord op a, i, o, u of y? Dan zet je een apostrof voor de s. Zoals auto's en opa's.","Apostrof s","auto's, opa's",{'type':'woorden','zin':"De opa's stappen in de auto's.",'markeer':[A("opa's"),A("auto's")]}),
 U("De apostrof helpt bij het lezen. Zonder apostrof zou je autos lezen, met een korte o.","Waarom?","Zo lees je het goed."),
 S("Zo kies je. Eindigt het woord op een a, i, o, u of y? Dan apostrof s. Op el, er, em, en of je? Dan s. Anders meestal en.",'Stap voor stap',["Op a, i, o, u, y: -'s","Op -el, -er, -em, -en, -je: -s",'Anders meestal -en']),
 V('Welk meervoud?',K('-s',"lepels, emmers",'goed'),K("-'s","pizza's, kano's",'goed')),
 Q('Eén baby, twee ...? Hoe schrijf je het? Denk even na.','Eén baby, twee ...?',["baby's",'babyen','babys'],"baby's","Baby's. Het woord eindigt op een y. Dus zet je een apostrof voor de s."),
 Z('',['De meeste woorden krijgen -en',"Op -el, -er, -em, -en of -je krijg je -s","Op a, i, o, u of y schrijf je -'s"]),
])
les('e6-can','engels',6,"Can en can't",'Je leert zeggen wat je wel en niet kunt in het Engels.',[
 T('Hoi! Vandaag leer je can en can\'t.',"Can en can't",'Kunnen en niet kunnen.'),
 U('Can betekent kunnen. I can swim betekent: ik kan zwemmen.','Can','I can swim.',{'type':'woorden','zin':'I can swim.','markeer':[A('can')]}),
 U("Can't betekent niet kunnen. I can't fly betekent: ik kan niet vliegen.","Can't","I can't fly.",{'type':'woorden','zin':"I can't fly.",'markeer':[A("can't")]}),
 U("Can't is kort voor cannot. Je zegt het als één woord.","Kort","can't = cannot"),
 U('Na can komt het werkwoord zonder s. Je zegt she can swim. Dus niet she can swims.','Geen s','She can swim.',{'type':'woorden','zin':'She can swim.','markeer':[A('can'),A('swim')]}),
 U('Ook can zelf krijgt nooit een s. Het is he can, en niet he cans.','Altijd can','He can, niet he cans'),
 S('Een vraag maak je zo. Zet can vooraan. Can you swim? Je antwoordt: Yes, I can. Of: No, I can\'t.','Een vraag',['Can you swim?','Yes, I can.',"No, I can't."]),
 V('Wat kan een vis?',K('Can','A fish can swim.','goed'),K("Can't","A fish can't walk.",'fout')),
 U("Vertel het eens zelf. Wat kun jij? Zeg: I can ... En wat kun je niet? Zeg: I can't ...","Nu jij","I can ... I can't ..."),
 Q('Welke zin is goed? Denk even na.','Welke zin is goed?',['She cans dance.','She can dance.','She can dances.'],'She can dance.','She can dance. Na can komt het werkwoord zonder s. Ook can krijgt geen s.'),
 Z('',['Can betekent kunnen',"Can't betekent niet kunnen",'Na can komt het werkwoord zonder s']),
])
les('n5-magneten','natuur',5,'Magneten','Je leert wat een magneet aantrekt en hoe de polen werken.',[
 T('Hoi! Vandaag leer je over magneten.','Magneten','Aantrekken en afstoten.'),
 U('Een magneet trekt sommige dingen naar zich toe. Dat heet aantrekken.','Aantrekken','Een magneet trekt.'),
 U('Een magneet trekt ijzer aan. Een paperclip van ijzer springt naar de magneet.','IJzer','Een paperclip springt erheen.'),
 U('Hout, plastic, papier en glas trekt een magneet niet aan. Ook aluminium niet.','Niet aantrekken','Hout, plastic, papier, glas'),
 V('Trekt de magneet het aan?',K('Ja','Een paperclip van ijzer.','goed'),K('Nee','Een houten potlood.','fout')),
 U('Elke magneet heeft twee kanten. Die heten polen: de noordpool en de zuidpool.','Twee polen','Noordpool en zuidpool.'),
 S('Breng je twee magneten bij elkaar? Een noordpool en een zuidpool trekken elkaar aan. Twee noordpolen duwen elkaar weg. Dat heet afstoten.','Polen',['Noord en zuid: aantrekken','Noord en noord: afstoten','Zuid en zuid: afstoten']),
 U('Een magneet werkt ook door papier heen. Zo zet je met een magneet een tekening op de koelkast.','Door papier','Een tekening op de koelkast.'),
 U('De naald van een kompas is ook een magneet. De ene punt wijst altijd naar het noorden.','Kompas','Eén punt wijst naar het noorden.'),
 Q('Welk voorwerp trekt een magneet aan? Denk even na.','Welk voorwerp trekt een magneet aan?',['Een ijzeren spijker','Een plastic lepel','Een glazen knikker'],'Een ijzeren spijker','Een ijzeren spijker. Een magneet trekt ijzer aan. Plastic en glas niet.'),
 Z('',['Een magneet trekt ijzer aan','Een noordpool en een zuidpool trekken elkaar aan','Twee dezelfde polen stoten elkaar af']),
])
les('bs5-grondrechten','burgerschap',5,'Grondrechten','Je leert wat grondrechten zijn en welke in de Grondwet staan.',[
 T('Hoi! Vandaag leer je wat grondrechten zijn.','Grondrechten','Rechten voor iedereen.'),
 U('Nederland heeft een Grondwet. Dat is de belangrijkste wet van het land.','De Grondwet','De belangrijkste wet.'),
 U('In de Grondwet staan grondrechten. Dat zijn rechten die iedereen in Nederland heeft.','Grondrechten','Voor iedereen.'),
 S('Drie grondrechten zijn: gelijke behandeling, vrijheid van meningsuiting en vrijheid van godsdienst.','Drie voorbeelden',['Gelijke behandeling','Vrijheid van meningsuiting','Vrijheid van godsdienst']),
 U('Het eerste artikel zegt: iedereen wordt gelijk behandeld. Dus ook als je er anders uitziet of een ander geloof hebt.','Artikel 1','Iedereen gelijk.'),
 U('Vrijheid van meningsuiting betekent: je mag zeggen wat je denkt. Ook als de regering het er niet mee eens is.','Je mening','Zeggen wat je denkt.'),
 U('Maar er zijn grenzen. Je mag niet oproepen tot geweld. En je mag een ander niet discrimineren.','Grenzen','Geen geweld, geen discriminatie.'),
 U('Vrijheid van godsdienst betekent: je mag zelf kiezen wat je gelooft. Of dat je niet gelooft.','Geloof','Zelf kiezen.'),
 V('Grondrecht of niet?',K('Grondrecht','Je mag zeggen wat je van een plan vindt.','goed'),K('Geen grondrecht','Je mag elke dag een ijsje.','fout')),
 Q('Een krant schrijft dat een plan van de regering slecht is. Mag dat? Denk even na.','Een krant noemt een plan van de regering slecht. Mag dat?',['Nee, dat is verboden','Ja, dat mag volgens de Grondwet','Alleen als de koning het goed vindt'],'Ja, dat mag volgens de Grondwet','Ja, dat mag. Iedereen mag zeggen wat hij denkt, ook een krant.'),
 Z('',['Grondrechten staan in de Grondwet','Iedereen wordt gelijk behandeld','Je mag zeggen wat je denkt en zelf kiezen wat je gelooft']),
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
