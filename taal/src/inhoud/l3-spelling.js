// ===== Spelling: klanken, spellingregels, werkwoordspelling, leestekens en leenwoorden, Niveau 1 t/m 12 =====
// Didactiek: spelling is grotendeels regelgestuurd. Elke categorie heeft een vaste denkstap (klanken luisteren, klappen in
// klankgroepen, verlengen, 't kofschip, het onderwerp zoeken). De leerling schrijft het woord zelf (dictee, productief),
// de meerkeuzevorm ("welk woord is goed geschreven?") dient voor de flits en het herkennen van woordbeelden.
// Werkwoordspelling volgt het stappenplan (onderwerp → persoonsvorm → tijd → regel) en wordt pas na de basis gemengd aangeboden.
const sp=(id,niv,sub,naam,cat,regels,extra={})=>SP(Object.assign({id,niv,dom:'S',sub,naam},extra),cat,regels);
const S_=(id,niv,sub,naam,uitleg,extra={})=>{ if(uitleg&&typeof uitleg==='object'){ extra=uitleg; uitleg='' } return Object.assign({id,niv,dom:'S',sub,naam},uitleg?{uitleg}:{},extra) };

// ---------- categorieën ----------
const KAT={
  KLANK:{uitleg:'Zeg het woord langzaam en luister naar elke klank. Voor elke klank schrijf je de letter(s). Een korte klank schrijf je met één letter (kat, vis), een lange klank aan het eind van een kort woord met twee (kaas, boom, vuur).',
    fb:(v,x)=>`Luister nog eens goed: ${v.w}. Hoor je een korte of een lange klank?`,tag:'klank'},
  GROEP:{uitleg:'Sommige klanken schrijf je met twee letters samen: oe, ie, ui, eu, ei, ij, ou, au. Die letters horen bij elkaar. Zeg het woord en luister welke klank je hoort.',
    fb:(v,x)=>`In ${v.w} hoor je de klank ${v.extra}. Die schrijf je als ${v.extra}.`,tag:'klank'},
  CLUSTER:{uitleg:'Let op klanken die je met meer letters schrijft: sch (schoen), ng (zingen), nk (bank), cht (lucht), aai, ooi, oei, eeuw, ieuw.',
    fb:(v,x)=>`Luister naar de klank: in ${v.w} schrijf je ${v.extra}.`,tag:'klank'},
  VERDUBBEL:{uitleg:'Klap het woord in klankgroepen. Eindigt een klankgroep op een <b>korte</b> klank, dan verdubbel je de medeklinker: bom-men, kat-ten. Eindigt een klankgroep op een <b>lange</b> klank, dan schrijf je die met één letter: bo-men, ra-men.',
    fb:(v,x)=>`Klap het woord: ${v.extra}. ${/(.)\1/.test(v.w.replace(/aa|ee|oo|uu/g,''))?'De eerste klankgroep heeft een korte klank, dus een dubbele medeklinker.':'De eerste klankgroep eindigt op een lange klank, dus één letter.'}`,tag:'klankgroep',
    stappen:v=>[st(`Klap het woord in klankgroepen: ${v.extra}.`),st(/(.)\1/.test(v.w.replace(/aa|ee|oo|uu/g,''))?'De eerste klankgroep heeft een korte klank: dubbele medeklinker.':'De eerste klankgroep eindigt op een lange klank: één letter.'),st('Dus: {?}',v.w)],
    waarom:{vraag:'Waarom schrijf je bomen met één o?',opties:['De klankgroep bo- eindigt op een lange klank: dan schrijf je één letter.','Omdat het meervoud is.','Omdat je de o kort uitspreekt.']}},
  VERLENG:{uitleg:'Hoor je aan het eind een t, maar twijfel je tussen d en t (of b en p)? Maak het woord langer: hond → honden, dus hond met d. Kat → katten, dus kat met t.',
    fb:(v,x)=>`Maak het woord langer: ${v.extra}. Dan hoor je welke letter het is.`,tag:'klank',
    stappen:v=>[st('Je hoort een t aan het eind. Is het een d of een t?'),st('Maak het woord langer: {?}',v.extra),st('Dus: {?}',v.w)],
    waarom:{vraag:'Hoe weet je of hond met een d of een t eindigt?',opties:['Maak het woord langer: honden. Dan hoor je een d.','Je hoort aan het eind een t, dus een t.','Je zoekt het onderwerp van de zin.']}},
  WEET:{uitleg:'Bij ei/ij, au/ou en g/ch is er geen regel: je hoort hetzelfde. Dit zijn weetwoorden. Onthoud het woordbeeld: schrijf het woord, bedek het, schrijf het opnieuw en controleer. Een ezelsbruggetje helpt ook.',
    fb:(v,x)=>`${v.w} is een weetwoord: dat moet je onthouden.${v.extra?' Tip: '+v.extra:''}`,tag:'klank'},
  IG:{uitleg:'Je hoort -uh, maar schrijft het anders. Aan het eind klinkt -ig als -uhg (gezellig), -lijk als -luhk (vrolijk) en -isch als -ies (logisch). Een woord op -ig krijgt nooit een -ch aan het eind.',
    fb:(v,x)=>`Het einde klinkt anders dan je het schrijft. ${v.extra}`,tag:'klank'},
  TUSSEN:{uitleg:'Tussen-n: schrijf -en- als het eerste deel een meervoud op alleen -en heeft (pannen → pannenkoek, boeken → boekenkast). Heeft het eerste deel ook of alleen een meervoud op -s, of is er geen meervoud? Dan -e- (rijstebrij) of niets. Uitzonderingen onthoud je: zonnebril, koninginnedag.',
    fb:(v,x)=>`${v.extra}`,tag:'tussenn'},
  LEEN:{uitleg:'Leenwoorden komen uit een andere taal en houden vaak hun eigen spelling: cadeau (Frans), computer (Engels), taxi. Leer het woordbeeld en let op de letters die je anders hoort: c, x, y, eau, ou, ch.',
    fb:(v,x)=>`${v.w} is een leenwoord.${v.extra?' '+v.extra:''} Onthoud het woordbeeld.`,tag:'klank'},
  LASTIG:{uitleg:'Bij lastige woorden helpt het om het woord in stukjes te verdelen en te kijken waar het vandaan komt (onmiddellijk = on + middel + lijk). Let op dubbele letters, trema en woorden die vaak fout gaan.',
    fb:(v,x)=>`De goede spelling is ${v.w}.${v.extra?' '+v.extra:''}`,tag:'klank'},
};

// ---------- Niveau 1 (groep 3) ----------
sp('S1.klanken',1,'klanken','Korte en lange klanken',KAT.KLANK,[
 'kat|De ~ slaapt op de bank.|kaat,kad','vis|De ~ zwemt in de kom.|vies,fis','boom|In de tuin staat een ~.|bom,boon','maan|De ~ schijnt in de nacht.|man,maam',
 'roos|Mama krijgt een rode ~.|ros,roz','pen|Ik schrijf met een ~.|peen,pin','bus|We gaan met de ~ naar opa.|buus,bos','zon|De ~ schijnt.|zoon,son',
 'vuur|Het ~ is heel heet.|vur,fuur','been|Ik heb pijn aan mijn ~.|ben,beem','bel|De ~ gaat: de school begint.|beel,bal','kaas|Ik eet een broodje ~.|kas,kaaz',
 'mes|Snijd het brood met een ~.|mees,mis','peer|Ik eet een ~.|per,pier'],{flits:true});
sp('S1.klankgroepen',1,'klanken','oe, ie, ui, eu, ei en ou',KAT.GROEP,[
 'boek|Ik lees een ~.|buk,boak|oe','vies|Mijn handen zijn ~.|vis,vees|ie','huis|Ons ~ is groot.|hijs,hus|ui','neus|Ik snuit mijn ~.|nus,nees|eu',
 'koe|De ~ staat in de wei.|ku,koo|oe','muis|De kat vangt een ~.|mus,mies|ui','vier|Ik ben ~ jaar.|vir,veer|ie','deur|Doe de ~ dicht.|dur,deer|eu',
 'goud|De ring is van ~.|gaud,god|ou','geit|De ~ eet gras.|git,geet|ei','tuin|We spelen in de ~.|tun,toin|ui','soep|Ik eet ~ met een lepel.|sup,sop|oe',
 'brief|Ik schrijf een ~ aan oma.|brif,breef|ie','fout|Dat is een ~.|faut,fot|ou']);
P(S_('S1.leestekens',1,'leestekens','Hoofdletter en punt','Een zin begint met een hoofdletter en eindigt met een punt. Een naam begint ook altijd met een hoofdletter: Sam, Lisa, Utrecht.',{flits:true,tag:'hoofdletter'}),[
 'Welke zin is goed geschreven?|Ik ga naar school.|ik ga naar school.§Een zin begint met een hoofdletter.|Ik ga naar school§Aan het eind van een zin staat een punt.|ik ga naar school§Hoofdletter vooraan en een punt achteraan.',
 'Welke zin is goed geschreven?|De kat is zwart.|de kat is zwart.§Een zin begint met een hoofdletter.|De kat is zwart§Vergeet de punt niet.|De Kat is zwart.§Kat is geen naam: geen hoofdletter.',
 'Welke zin is goed geschreven?|Sam heeft een hond.|sam heeft een hond.§Sam is een naam en staat vooraan: hoofdletter.|Sam heeft een Hond.§Hond is geen naam.|Sam heeft een hond§Vergeet de punt niet.',
 'Welk woord krijgt een hoofdletter?|Lisa|fiets§Fiets is geen naam.|boom§Boom is geen naam.|blij',
 'Welke zin is goed geschreven?|Mijn oma woont in Gouda.|Mijn oma woont in gouda.§Gouda is de naam van een stad: hoofdletter.|mijn oma woont in Gouda.§Een zin begint met een hoofdletter.|Mijn Oma woont in Gouda.§Oma is hier geen naam.',
 'Welk woord krijgt een hoofdletter?|Amsterdam|stad§Stad is geen naam.|huis|straat',
 'Welke zin is goed geschreven?|We spelen buiten.|We spelen buiten§Vergeet de punt niet.|we spelen buiten.§Hoofdletter vooraan.|We Spelen buiten.§Alleen het eerste woord.',
 'Welk woord krijgt een hoofdletter?|Noor|meisje§Meisje is geen naam.|juf§Juf is geen naam.|school',
 'uitleg:Een zin: hoofdletter vooraan, punt achteraan. Namen van mensen, dieren en plaatsen krijgen een hoofdletter.']);

// ---------- Niveau 2 (groep 4) ----------
sp('S2.clusters',2,'klanken','sch, ng, nk en cht',KAT.CLUSTER,[
 'schoen|Ik strik mijn ~.|sgoen,shoen|sch','school|We gaan naar ~.|sgool,skool|sch','bank|Ik zit op de ~.|bang,banq|nk','zingen|We ~ een lied.|zinken,ziengen|ng',
 'lucht|De ~ is blauw.|lugt,luch|cht','ring|Ze draagt een ~.|rink,rieng|ng','drinken|Ik wil iets ~.|dringen,drienken|nk','licht|Doe het ~ aan.|ligt,lich|cht',
 'schaap|Het ~ zegt mèèh.|sgaap,schap|sch','koning|De ~ woont in een paleis.|konink,konieng|ng','denken|Ik moet even ~.|dengen,dinken|nk','nacht|In de ~ slaap ik.|nagt,nach|cht',
 'slang|De ~ kruipt door het gras.|slank§Slank is een ander woord: dun.,slangk|ng','schrijven|Ik kan al ~.|sgrijven,schreiven|sch']);
sp('S2.klankgroepen',2,'klanken','aai, ooi, oei, eeuw, ieuw en uw',KAT.CLUSTER,[
 'haai|Een ~ heeft scherpe tanden.|hai,haaj|aai','mooi|Wat een ~ tekening!|moi,mooj|ooi','groei|Die plant ~t snel.|groi,groej|oei','sneeuw|In de winter valt er ~.|sneuw,sneew|eeuw',
 'nieuw|Ik heb een ~e fiets.|niew,nuw|ieuw','duw|Geef me geen ~.|duuw,du|uw','draai|Ik maak een ~ op de wip.|drai,dray|aai','kooi|De vogel zit in een ~.|koi,kooj|ooi',
 'leeuw|De ~ is de koning van de dieren.|leuw,leew|eeuw','koei|Ik heb een ~ op mijn arm.|kooi§Kooi is een ander woord.,koej|oei','zaaien|We gaan zaadjes ~.|zaien,zajen|aai','ruw|Het hout is ~.|ruuw,ru|uw']);
P(S_('S2.hoofdletters',2,'leestekens','Vraagteken, uitroepteken en namen','Een vraag eindigt met een vraagteken: Kom je spelen? Een zin die je hard roept of die schrikt, eindigt met een uitroepteken: Pas op! Namen van mensen, dieren, plaatsen en straten krijgen een hoofdletter.',{flits:true,tag:'hoofdletter'}),[
 'Welk teken hoort aan het eind? <i>Kom je bij mij spelen</i>|?|.§Het is een vraag: vraagteken.|!|,',
 'Welk teken hoort aan het eind? <i>Pas op, de pan is heet</i>|!|?§Het is geen vraag.|,|:',
 'Welk teken hoort aan het eind? <i>Hoe oud ben jij</i>|?|.§Het is een vraag: vraagteken.|!|,',
 'Welk teken hoort aan het eind? <i>Ik eet een appel</i>|.|?§Het is geen vraag.|!§Je roept het niet.|,',
 'Welke zin is goed geschreven?|Onze hond heet Max.|Onze hond heet max.§Max is een naam: hoofdletter.|onze hond heet Max.§Een zin begint met een hoofdletter.|Onze Hond heet Max.§Hond is geen naam.',
 'Welke zin is goed geschreven?|Waar woon jij?|Waar woon jij.§Het is een vraag.|waar woon jij?§Hoofdletter vooraan.|Waar woon jij!',
 'Welke zin is goed geschreven?|Ik woon in de Dorpsstraat.|Ik woon in de dorpsstraat.§De naam van een straat krijgt een hoofdletter.|ik woon in de Dorpsstraat.§Hoofdletter vooraan.|Ik woon in De Dorpsstraat.',
 'Welke zin is goed geschreven?|Help, de kat zit in de boom!|Help, de kat zit in de boom?§Het is geen vraag.|help, de kat zit in de boom!§Hoofdletter vooraan.|Help, de Kat zit in de boom!',
 'uitleg:Vraag → vraagteken. Roepen of schrikken → uitroepteken. Gewone zin → punt. Namen krijgen een hoofdletter.']);
P(S_('S2.woordbeeld',2,'regels','Woorden met -je, -tje en -pje','Een verkleinwoord maak je met -je (huisje), -tje (stoeltje), -pje (boompje) of -etje (balletje). Na een m komt -pje: boom → boompje, raam → raampje.',{flits:true,tag:'klank'}),[
 'Welk woord is goed geschreven?|boompje|boomje§Na een m komt -pje.|boomtje|bompje§Boom heeft een lange o.',
 'Welk woord is goed geschreven?|raampje|raamtje§Na een m komt -pje.|raamje|rampje',
 'Welk woord is goed geschreven?|stoeltje|stoelje§Na de l komt hier -tje.|stoelpje|stultje',
 'Welk woord is goed geschreven?|balletje|baltje§Na een korte klank komt -etje.|balje|baletje§Na een korte klank verdubbel je de l.',
 'Welk woord is goed geschreven?|visje|vistje§Na een s komt -je.|visetje|vissje',
 'Welk woord is goed geschreven?|deurtje|deurje§Na de r komt -tje.|deurpje|durtje',
 'Welk woord is goed geschreven?|bloempje|bloemje§Na een m komt -pje.|bloemtje|blumpje',
 'Welk woord is goed geschreven?|ringetje|ringje§Na -ng komt -etje.|ringtje|rinkje',
 'uitleg:Na een m komt -pje, na een korte klank -etje, na een s, k, p of t meestal -je.']);

// ---------- Niveau 3 (groep 5) ----------
sp('S3.verdubbelen',3,'regels','Eén of twee medeklinkers (klankgroepen)',KAT.VERDUBBEL,[
 'bomen|In het bos staan veel ~.|bommen,boomen|bo-men','bommen|In de oorlog vielen ~.|bomen,boommen|bom-men','ramen|We lappen de ~.|rammen,raamen|ra-men','katten|Wij hebben twee ~.|katen,kaaten|kat-ten',
 'manen|Een leeuw heeft lange ~.|mannen,maanen|ma-nen','mannen|Drie ~ dragen de kast.|manen,maanen|man-nen','zeker|Weet je het ~?|zekker,zeeker|ze-ker','bakker|De ~ bakt brood.|baker,baaker|bak-ker',
 'lopen|We ~ naar het park.|loppen,loopen|lo-pen','pakken|Ik moet mijn tas ~.|paken,paaken|pak-ken','tafel|Het bord staat op ~.|taffel,taafel|ta-fel','sokken|Ik trek mijn ~ aan.|soken,sookken|sok-ken',
 'beker|Ik drink uit een ~.|bekker,beeker|be-ker','ballen|We spelen met drie ~.|balen,baallen|bal-len','straten|In de stad zijn veel ~.|stratten,straaten|stra-ten','pennen|In mijn etui zitten vier ~.|penen,peenen|pen-nen']);
sp('S3.verlengen',3,'regels','d of t aan het eind: verlengen',KAT.VERLENG,[
 'hond|De ~ blaft.|hont,hondt|honden','paard|Ik rijd op een ~.|paart,paardt|paarden','kind|Er speelt een ~ in de tuin.|kint,kindt|kinderen','bed|Ik lig in mijn ~.|bet,bedt|bedden',
 'hand|Geef me je ~.|hant,handt|handen','kast|Mijn kleren liggen in de ~.|kasd,kastt|kasten','land|Nederland is een klein ~.|lant,landt|landen','brood|Ik eet ~ met kaas.|broot,broodt|broden',
 'rond|Een bal is ~.|ront,rondt|ronde','koud|Het water is ~.|kout,koudt|koude','web|De spin maakt een ~.|wep,webb|webben','goed|Dat heb je ~ gedaan.|goet,goedt|goede',
 'wit|De sneeuw is ~.|wid,witt|witte','held|Jij bent mijn ~!|helt,heldt|helden','tand|Mijn ~ is los.|tant,tandt|tanden','krab|Op het strand loopt een ~.|krap§Krap betekent iets anders: net genoeg.,krabb|krabben']);
sp('S3.ei-ij',3,'klanken','ei of ij, au of ou',KAT.WEET,[
 'ijs|Ik eet een ~je.|eis§Eis is een ander woord.,eiz|','trein|We gaan met de ~.|trijn,train|','klein|De muis is ~.|klijn,klain|','tijd|Hoe laat is het? Ik heb geen ~.|teid,tijt|Verleng: tijden.',
 'pijn|Ik heb ~ in mijn buik.|pein,peijn|','geit|De ~ eet gras.|gijt,geid|','fijn|Wat ~ dat je er bent!|fein,fain|','dijk|Achter de ~ ligt de zee.|deik,dijg|',
 'blauw|De lucht is ~.|blouw,blau|','oud|Mijn opa is heel ~.|aud,out|Verleng: oude.','touw|We springen over het ~.|tauw,tou|','pauw|Een ~ heeft prachtige veren.|pouw,pau|',
 'zout|Er zit veel ~ in chips.|zaut,zoud|','saus|Ik wil ~ op mijn friet.|sous,saaus|','koud|Het ijs is ~.|kaud,kout|Verleng: koude.','vrouw|Die ~ is mijn tante.|vrauw,vrou|']);
WWT(S_('S3.ww-tt',3,'werkwoorden','Werkwoord: ik loop, hij loopt, wij lopen'),[
 'lopen|loop|liep|gelopen|h|naar huis|','werken|werk|werkte|gewerkt|h|in de tuin|','spelen|speel|speelde|gespeeld|h|op het plein|','fietsen|fiets|fietste|gefietst|z|naar school|',
 'maken|maak|maakte|gemaakt|h|een tekening|','lezen|lees|las|gelezen|h|een boek|','zwemmen|zwem|zwom|gezwommen|h|in het meer|','slapen|slaap|sliep|geslapen|h|in een tent|',
 'kijken|kijk|keek|gekeken|h|naar de film|','koken|kook|kookte|gekookt|h|het eten|','schrijven|schrijf|schreef|geschreven|h|een brief|','bakken|bak|bakte|gebakken|h|een taart|'],
 PERS.filter(x=>['ik','hij','mv'].includes(x.p)));
P(S_('S3.leestekens',3,'leestekens','Punt, vraagteken, uitroepteken en hoofdletters','Kijk wat voor zin het is: een mededeling (punt), een vraag (vraagteken) of een uitroep (uitroepteken). Namen van mensen, plaatsen en landen krijgen een hoofdletter. Let op: dagen en maanden krijgen géén hoofdletter (maandag, januari).',{tag:'hoofdletter'}),[
 'Welke zin is goed geschreven?|Op maandag ga ik zwemmen.|Op Maandag ga ik zwemmen.§Dagen van de week krijgen geen hoofdletter.|op maandag ga ik zwemmen.§Hoofdletter vooraan.|Op maandag ga ik zwemmen?§Het is geen vraag.',
 'Welke zin is goed geschreven?|Mijn verjaardag is in mei.|Mijn verjaardag is in Mei.§Maanden krijgen geen hoofdletter.|mijn verjaardag is in mei.§Hoofdletter vooraan.|Mijn Verjaardag is in mei.',
 'Welke zin is goed geschreven?|We gaan op vakantie naar Frankrijk.|We gaan op vakantie naar frankrijk.§Een land krijgt een hoofdletter.|We gaan op Vakantie naar Frankrijk.§Vakantie is geen naam.|we gaan op vakantie naar Frankrijk.',
 'Welke zin is goed geschreven?|Wil jij ook een koekje?|Wil jij ook een koekje.§Het is een vraag.|wil jij ook een koekje?§Hoofdletter vooraan.|Wil Jij ook een koekje?§Jij is geen naam.',
 'Welke zin is goed geschreven?|Wat een mooie tekening!|Wat een mooie tekening?§Dit is een uitroep, geen vraag.|wat een mooie tekening!§Hoofdletter vooraan.|Wat een Mooie tekening!',
 'Welk woord krijgt een hoofdletter?|Duitsland|woensdag§Dagen krijgen geen hoofdletter.|juli§Maanden krijgen geen hoofdletter.|winter§Seizoenen krijgen geen hoofdletter.',
 'Welk woord krijgt een hoofdletter?|Rotterdam|december§Maanden krijgen geen hoofdletter.|zondag§Dagen krijgen geen hoofdletter.|zomer',
 'Welke zin is goed geschreven?|Lisa en Tom spelen in het park.|Lisa en tom spelen in het park.§Tom is een naam.|lisa en Tom spelen in het park.§Lisa staat vooraan en is een naam.|Lisa en Tom spelen in het Park.',
 'uitleg:Namen, plaatsen en landen krijgen een hoofdletter; dagen, maanden en seizoenen niet.']);

// ---------- Niveau 4 (groep 6) ----------
sp('S4.ig-lijk',4,'regels','-ig, -lijk en -isch',KAT.IG,[
 'gezellig|Het is ~ op het feest.|gezelluk,gezellich|Je hoort -uhg, je schrijft -ig.','vrolijk|Ze heeft een ~ lied.|vroluk,vrolijg|Je hoort -luhk, je schrijft -lijk.','prettig|Ik vind het ~ hier.|prettuch,prettich|Je hoort -uhg, je schrijft -ig.','eerlijk|Wees altijd ~.|eerluk,eerlek|Je hoort -luhk, je schrijft -lijk.',
 'handig|Een zakmes is ~.|handuch,handich|-ig, nooit -ich.','duidelijk|Je uitleg is heel ~.|duideluk,duidelijkt|-lijk.','logisch|Dat is ~ toch?|logies,logis|-isch klinkt als -ies.','gelukkig|Ik ben ~.|gelukkuch,gelukkich|-ig.',
 'moeilijk|De som is ~.|moeiluk,moeilek|-lijk.','zonnig|Het is ~ weer.|zonnuch,zonnich|-ig.','praktisch|Die tas is erg ~.|praktis,praktiesch|-isch.','vriendelijk|De buurman is ~.|vriendeluk,vriendelijck|-lijk.',
 'nieuwsgierig|Ik ben ~ naar het einde.|nieuwsgieruch,nieuwsgierich|-ig.','eigenlijk|Wat wil je ~?|eigenluk,eigelijk|-lijk.']);
sp('S4.g-ch',4,'klanken','g of ch, en woorden met -cht',KAT.WEET,[
 'lachen|We moeten erg ~.|lagen§Lagen is een ander woord.,lacgen|','liegen|Je mag niet ~.|liechen,lieggen|','dag|Fijne ~!|dach,dagg|Verleng: dagen.','zacht|Het kussen is ~.|zagt,zach|',
 'lucht|In de ~ vliegt een vogel.|lugt,luchd|','vlag|De ~ wappert.|vlach,flag|Verleng: vlaggen.','kachel|De ~ brandt.|kagel,kaggel|','vliegtuig|Het ~ stijgt op.|vliechtuig,vliegtuich|tuig met een g.',
 'echt|Is dat ~ waar?|egt,ech|','zeggen|Wat wil je ~?|zechen,zegen|','gracht|In Amsterdam vaar je door de ~.|gragt,grach|','berg|We klimmen op een ~.|berch,berrg|Verleng: bergen.']);
WWT(S_('S4.ww-tt',4,'werkwoorden','Werkwoord tegenwoordige tijd: alle personen'),[
 'werken|werk|werkte|gewerkt|h|in de tuin|','spelen|speel|speelde|gespeeld|h|op het plein|','fietsen|fiets|fietste|gefietst|z|naar school|','lopen|loop|liep|gelopen|h|naar huis|',
 'zwemmen|zwem|zwom|gezwommen|h|in het meer|','schrijven|schrijf|schreef|geschreven|h|een brief|','lezen|lees|las|gelezen|h|een boek|','kijken|kijk|keek|gekeken|h|naar de film|',
 'bellen|bel|belde|gebeld|h|naar opa|','dansen|dans|danste|gedanst|h|op het feest|','leren|leer|leerde|geleerd|h|voor de toets|','helpen|help|hielp|geholpen|h|de juf|']);
WWT(S_('S4.ww-d',4,'werkwoorden','Werkwoorden met een d in de stam: ik word, hij wordt',{verwar:['S4.ww-tt']}),[
 'worden|word|werd|geworden|z|later piloot|','vinden|vind|vond|gevonden|h|een euro|','houden|houd|hield|gehouden|h|van pannenkoeken|','rijden|rijd|reed|gereden|h|op een paard|',
 'antwoorden|antwoord|antwoordde|geantwoord|h|op de vraag|','branden|brand|brandde|gebrand|h|een kaarsje|','zenden|zend|zond|gezonden|h|een bericht|','snijden|snijd|sneed|gesneden|h|het brood|',
 'wenden|wend|wendde|gewend|h|de boot|','melden|meld|meldde|gemeld|h|zich bij de juf|']);
P(S_('S4.leestekens',4,'leestekens','Komma bij een opsomming en aanhalingstekens','Bij een opsomming zet je komma\'s tussen de dingen die je opsomt. Voor het laatste woord staat "en" of "of", zonder komma. Wat iemand letterlijk zegt, staat tussen aanhalingstekens: Juf zegt: "Pak je boek."',{tag:'hoofdletter'}),[
 'Welke zin is goed?|Ik koop appels, peren en bananen.|Ik koop appels peren en bananen.§Bij een opsomming komt er een komma tussen.|Ik koop appels, peren, en bananen.§Voor "en" komt geen komma.|Ik koop, appels, peren en bananen.',
 'Welke zin is goed?|Juf zegt: "Pak je boek."|Juf zegt "Pak je boek."§Voor de aanhalingstekens staat een dubbele punt.|Juf zegt: Pak je boek.§Wat juf zegt, staat tussen aanhalingstekens.|Juf zegt: "pak je boek."§Na de dubbele punt begint het gezegde met een hoofdletter.',
 'Welke zin is goed?|Op mijn brood wil ik kaas, ham of pindakaas.|Op mijn brood wil ik kaas ham of pindakaas.§Zet komma\'s tussen de dingen die je opsomt.|Op mijn brood wil ik kaas, ham, of pindakaas.§Voor "of" komt geen komma.|Op, mijn brood wil ik kaas, ham of pindakaas.',
 'Welke zin is goed?|Tim vraagt: "Mag ik meedoen?"|Tim vraagt: "Mag ik meedoen."§Tim stelt een vraag.|Tim vraagt "mag ik meedoen?"§Dubbele punt en hoofdletter.|Tim vraagt: Mag ik meedoen?§Wat Tim zegt, staat tussen aanhalingstekens.',
 'Welke zin is goed?|In de klas zitten Lisa, Daan, Aya en Sem.|In de klas zitten Lisa Daan Aya en Sem.§Komma\'s tussen de namen.|In de klas zitten Lisa, Daan, Aya, en Sem.§Voor "en" geen komma.|In de klas zitten, Lisa, Daan, Aya en Sem.',
 'Waar komen de aanhalingstekens? <i>Mama roept: Het eten is klaar!</i>|om: Het eten is klaar!|om: Mama roept§Mama roept is niet wat ze zegt.|om: klaar!|nergens§Wat iemand letterlijk zegt, staat tussen aanhalingstekens.',
 'Welke zin is goed?|"Kom je mee?" vraagt Noor.|"Kom je mee." vraagt Noor.§Het is een vraag.|Kom je mee? vraagt Noor.§Wat Noor zegt, staat tussen aanhalingstekens.|"kom je mee?" vraagt Noor.§Het gezegde begint met een hoofdletter.',
 'Welke zin is goed?|We hebben een hond, twee katten en een vis.|We hebben een hond twee katten en een vis.§Komma bij een opsomming.|We hebben, een hond, twee katten en een vis.|We hebben een hond, twee katten, en een vis.§Voor "en" geen komma.',
 'uitleg:Opsomming: komma\'s, maar niet voor "en" of "of". Letterlijk gezegd: dubbele punt, aanhalingstekens, hoofdletter.']);

// ---------- Niveau 5 (groep 7) ----------
const WW_ZWAK=[
 'werken|werk|werkte|gewerkt|h|in de tuin|','fietsen|fiets|fietste|gefietst|z|naar school|','maken|maak|maakte|gemaakt|h|een tekening|de tekening','spelen|speel|speelde|gespeeld|h|op het plein|',
 'bellen|bel|belde|gebeld|h|naar opa|','horen|hoor|hoorde|gehoord|h|een geluid|het geluid','wonen|woon|woonde|gewoond|h|in Utrecht|','leven|leef|leefde|geleefd|h|in de bossen|',
 'verhuizen|verhuis|verhuisde|verhuisd|z|naar Groningen|','stoppen|stop|stopte|gestopt|h|met voetbal|','dansen|dans|danste|gedanst|h|op het feest|','branden|brand|brandde|gebrand|h|een kaarsje|het kaarsje',
 'praten|praat|praatte|gepraat|h|met de juf|','beantwoorden|beantwoord|beantwoordde|beantwoord|h|de vraag|het formulier','bestellen|bestel|bestelde|besteld|h|een pizza|de pizza','vertellen|vertel|vertelde|verteld|h|een verhaal|het verhaal',
 'koken|kook|kookte|gekookt|h|soep|het ei','verven|verf|verfde|geverfd|h|de schutting|de schutting','reizen|reis|reisde|gereisd|h|door Spanje|','plakken|plak|plakte|geplakt|h|een sticker|de sticker',
 'zetten|zet|zette|gezet|h|thee|de thee','wachten|wacht|wachtte|gewacht|h|op de bus|','betalen|betaal|betaalde|betaald|h|de rekening|de rekening','herhalen|herhaal|herhaalde|herhaald|h|de les|de les',
 'ontdekken|ontdek|ontdekte|ontdekt|h|een geheim|het geheim','verbazen|verbaas|verbaasde|verbaasd|h|iedereen|','overtuigen|overtuig|overtuigde|overtuigd|h|de jury|','bouwen|bouw|bouwde|gebouwd|h|een hut|de hut',
 'pakken|pak|pakte|gepakt|h|de tas|de tas','fotograferen|fotografeer|fotografeerde|gefotografeerd|h|een vlinder|de vlinder','missen|mis|miste|gemist|h|de trein|de trein'];
const zwakZonder=(...uit)=>WW_ZWAK.filter(x=>!uit.includes(x.split('|')[0]));
WWV(S_('S5.ww-vt',5,'werkwoorden',"Verleden tijd: 't kofschip (-te of -de)"),zwakZonder('praten','wachten','zetten'));
WWD(S_('S5.ww-vd',5,'werkwoorden','Voltooid deelwoord: d of t?',{verwar:['S5.ww-vt']}),zwakZonder('praten','wachten','zetten','fietsen','verbazen'));
WWT(S_('S5.ww-jij',5,'werkwoorden','Jij en je: vóór of achter de persoonsvorm',{verwar:['S4.ww-tt']}),[
 'worden|word|werd|geworden|z|later piloot|','vinden|vind|vond|gevonden|h|het leuk|','lopen|loop|liep|gelopen|h|naar huis|','werken|werk|werkte|gewerkt|h|in de tuin|',
 'houden|houd|hield|gehouden|h|van spruitjes|','spelen|speel|speelde|gespeeld|h|op het plein|','rijden|rijd|reed|gereden|h|op een paard|','schrijven|schrijf|schreef|geschreven|h|een brief|',
 'antwoorden|antwoord|antwoordde|geantwoord|h|op de vraag|','zwemmen|zwem|zwom|gezwommen|h|in het meer|'],
 PERS.filter(x=>['jij','hij','ik'].includes(x.p)));
sp('S5.leenwoorden',5,'leenwoorden','Leenwoorden: c, x, y, eau en ou',KAT.LEEN,[
 'cadeau|Voor mijn verjaardag kreeg ik een ~.|kado,cado|Uit het Frans: eau klinkt als oo.','taxi|We nemen een ~ naar het station.|taksi,tacsi|Een x klinkt als ks.','baby|Mijn tante heeft een ~ gekregen.|beebie,babie|Uit het Engels: y klinkt als ie.','computer|Ik werk op de ~.|kompjoeter,computter|Uit het Engels.',
 'bureau|Mijn boeken liggen op mijn ~.|buro,bureo|eau klinkt als oo.','garage|De auto staat in de ~.|garaazje,garasje|g klinkt als zj.','centrum|We winkelen in het ~.|sentrum,centrumm|c klinkt hier als s.','menu|Wat staat er op het ~?|menuu,menoe|Uit het Frans.',
 'chauffeur|De ~ rijdt de bus.|sjoffeur,chauffeurr|ch klinkt als sj, au als oo.','camping|We kamperen op een ~.|kemping,camfing|Uit het Engels.','examen|Mijn zus heeft ~.|eksamen,egzamen|x klinkt als ks.','hobby|Tekenen is mijn ~.|hobbie,hoby|y klinkt als ie.',
 'citroen|Een ~ is zuur.|sitroen,citroun|c klinkt hier als s.','journalist|De ~ schrijft voor de krant.|zjoernalist,journalisd|j klinkt als zj, ou als oe.','restaurant|We eten in een ~.|restorant,restaurand|au klinkt als oo.']);
P(S_('S5.leestekens',5,'leestekens','Directe rede en hoofdletters bij namen','Directe rede: wat iemand letterlijk zegt staat tussen aanhalingstekens. Staat de spreker ervoor, dan komt er een dubbele punt. Staat de spreker erachter, dan staat er een komma (of ? of !) vóór het sluitteken. Namen van talen, volken en feestdagen krijgen een hoofdletter: Engels, Nederlanders, Kerstmis.',{tag:'hoofdletter'}),[
 'Welke zin is goed?|"Ik ben moe," zei Sem.|"Ik ben moe." zei Sem.§Staat de spreker erachter, dan een komma in plaats van een punt.|"Ik ben moe" zei Sem.§Er hoort een komma bij.|Ik ben moe, zei Sem.§Wat Sem zegt, staat tussen aanhalingstekens.',
 'Welke zin is goed?|Ik leer Engels en Frans.|Ik leer engels en frans.§Talen krijgen een hoofdletter.|Ik leer Engels en frans.§Ook Frans is een taal.|ik leer Engels en Frans.',
 'Welke zin is goed?|Met Kerstmis eten we bij oma.|Met kerstmis eten we bij oma.§Feestdagen krijgen een hoofdletter.|Met Kerstmis eten we bij Oma.§Oma is hier geen naam.|met Kerstmis eten we bij oma.',
 'Welke zin is goed?|Moeder vroeg: "Heb je je huiswerk af?"|Moeder vroeg: "heb je je huiswerk af?"§Na de dubbele punt begint het citaat met een hoofdletter.|Moeder vroeg "Heb je je huiswerk af?"§Er hoort een dubbele punt voor.|Moeder vroeg: "Heb je je huiswerk af"?§Het vraagteken hoort bij de vraag: binnen de aanhalingstekens.',
 'Welke zin is goed?|De Belgen spreken Nederlands, Frans of Duits.|De belgen spreken Nederlands, Frans of Duits.§Inwoners van een land krijgen een hoofdletter.|De Belgen spreken nederlands, frans of duits.§Talen krijgen een hoofdletter.|De Belgen spreken Nederlands, Frans, of Duits.§Voor "of" geen komma.',
 'Welke zin is goed?|"Wat een herrie!" riep de buurman.|"Wat een herrie!", riep de buurman.§Na een uitroepteken komt geen komma meer.|"Wat een herrie" riep de buurman!|"wat een herrie!" riep de buurman.',
 'Welk woord schrijf je met een hoofdletter?|Pasen|lente§Seizoenen krijgen geen hoofdletter.|zaterdag§Dagen krijgen geen hoofdletter.|vakantie',
 'Welk woord schrijf je met een hoofdletter?|Spaans|augustus§Maanden krijgen geen hoofdletter.|herfst|feest',
 'uitleg:Directe rede: aanhalingstekens; spreker vóór: dubbele punt, spreker erachter: komma. Talen, volken en feestdagen: hoofdletter.']);
SB(S_('S5.saboteur',5,'werkwoorden','Zoek de spelfout in de tekst','Lees elke zin en controleer de werkwoorden: zoek het onderwerp en de persoonsvorm. Controleer ook woorden met d/t aan het eind (verlengen) en klankgroepen.',{tag:'dt'}),[
 'Lees het verhaaltje.|Sem gaat elke dag op de fiets naar school. # Hij {fietst→fietst} snel. # Onderweg {wordt→wordt} hij ingehaald door Aya. # Zij {fiets→fietst} nog sneller. # Samen komen ze op tijd aan.|Na Zij (één persoon) komt stam + t: fietst.|dt',
 'Lees het briefje.|Lieve oma, # ik {vindt→vind} het leuk dat je komt. # Mama bakt een taart. # Papa haalt je op van het station. # Tot zaterdag!|Bij ik schrijf je alleen de stam: vind, zonder t.|dt',
 'Lees het verhaaltje.|Daan woont in een groot huis. # Achter het huis ligt een tuin. # In de tuin {staad→staat} een hut. # Daan speelt daar elke middag. # Zijn hond ligt dan in de zon.|Staan: stam staa → staat. Je schrijft geen d.|dt',
 'Lees het verhaaltje.|Gisteren was het feest op school. # De kinderen {dansden→dansten} op muziek. # De juf deelde ijsjes uit. # Iedereen had veel plezier.|Dansen: stam dans, s zit in \'t kofschip, dus dansten.|kofschip',
 'Lees de tekst.|Noor heeft een nieuwe hamster. # Ze {noemd→noemt} hem Pluk. # Pluk rent de hele nacht in zijn rad. # Overdag slaapt hij in zijn huisje.|Ze (één persoon) + stam + t: noemt. De zin staat in de tegenwoordige tijd.|dt',
 'Lees het verhaaltje.|Vorige week {verhuisden→verhuisden} wij naar Zwolle. # Het nieuwe huis is groot. # Ik heb een eigen {kammer→kamer}. # Mijn broer helpt met de dozen.|Klap het woord: ka-mer. Lange a aan het eind van de klankgroep, dus één m.|klankgroep',
 'Lees de tekst.|Wanneer {word→wordt} jouw broer twaalf? # Hij wordt in mei jarig. # Dan geeft hij een feest. # Ik ben ook uitgenodigd.|Hier is jouw broer het onderwerp, niet jij: stam + t, wordt.|dt',
 'Lees de tekst.|Mijn opa is heel {oút→oud}. # Hij is negentig jaar. # Toch fietst hij nog elke dag. # Hij zegt: "Bewegen houdt je jong."|Verleng het woord: oude. Dus oud met een d.|klank'].map(x=>x.replace('{fietst→fietst}','fietst').replace('{wordt→wordt}','wordt').replace('{verhuisden→verhuisden}','verhuisden')));

// ---------- Niveau 6 (groep 8) ----------
WWB(S_('S6.ww-bn',6,'werkwoorden','Bijvoeglijk gebruikt voltooid deelwoord of verleden tijd',{verwar:['S5.ww-vd','S5.ww-vt']}),WW_ZWAK.filter(x=>x.split('|')[6]));
WWT(S_('S6.ww-mix',6,'werkwoorden','Werkwoordspelling gemengd: d, t of dt',{verwar:['S5.ww-jij','S4.ww-d']}),[
 'worden|word|werd|geworden|z|later piloot|','vinden|vind|vond|gevonden|h|het leuk|','houden|houd|hield|gehouden|h|van spruitjes|','rijden|rijd|reed|gereden|h|op een paard|',
 'antwoorden|antwoord|antwoordde|geantwoord|h|op de vraag|','branden|brand|brandde|gebrand|h|een kaarsje|','verbranden|verbrand|verbrandde|verbrand|h|het oude papier|','raden|raad|raadde|geraden|h|het antwoord|',
 'werken|werk|werkte|gewerkt|h|in de tuin|','beantwoorden|beantwoord|beantwoordde|beantwoord|h|de vraag|','verhuizen|verhuis|verhuisde|verhuisd|z|naar Groningen|','leven|leef|leefde|geleefd|h|gezond|']);
sp('S6.tussen-n',6,'regels','Samenstellingen: met of zonder tussen-n',KAT.TUSSEN,[
 'pannenkoek|We eten vanavond ~en.|pannekoek,pannen koek|Pan heeft als meervoud alleen pannen: pannenkoek.','boekenkast|De ~ staat vol.|boekekast,boekkast|Boek → boeken (alleen -en): boekenkast.','zonnebril|Ik zet mijn ~ op.|zonnenbril,zonbril|Uitzondering: zonnebril, zonder n.','paardenstaart|Mijn zus heeft een ~.|paardestaart,paardstaart|Paard → paarden: paardenstaart.',
 'kippensoep|Opa maakt ~.|kippesoep,kipsoep|Kip → kippen: kippensoep.','ruggengraat|De ~ houdt je rechtop.|ruggegraat,ruggen graat|Rug → ruggen: ruggengraat.','rijstebrij|Ik eet graag ~.|rijstenbrij,rijstbrij|Rijst heeft geen meervoud: rijstebrij, met -e-.','zonsondergang|De ~ is prachtig.|zonnenondergang,zonondergang|Met een tussen-s: zonsondergang.',
 'beddengoed|Het ~ ligt in de kast.|beddegoed,bedgoed|Bed → bedden: beddengoed.','apenstaartje|Een e-mailadres heeft een ~.|apestaartje,aapstaartje|Aap → apen: apenstaartje.','koninginnedag|Vroeger was het ~ op 30 april.|koninginnendag,koningindag|Uitzondering: koninginnedag.','slangenbeet|Een ~ kan gevaarlijk zijn.|slangebeet,slangbeet|Slang → slangen: slangenbeet.',
 'tandenborstel|Ik poets met mijn ~.|tandeborstel,tandborstel|Tand → tanden: tandenborstel.','hondenhok|De hond slaapt in het ~.|hondehok,hondhok|Hond → honden: hondenhok.']);
sp('S6.leenwoorden',6,'leenwoorden','Engelse en Franse leenwoorden',KAT.LEEN,[
 'chatten|Na school ga ik even ~.|tsjetten,chetten|Uit het Engels.','skateboard|Hij doet trucs op zijn ~.|sketbord,skatebord|Uit het Engels.','team|Ons ~ heeft gewonnen.|tiem,teem|ea klinkt als ie.','interview|De burgemeester gaf een ~.|interviu,intervjoe|Uit het Engels.',
 'paraplu|Neem een ~ mee, het regent.|paraplue,parapluu|Uit het Frans.','jury|De ~ kiest de winnaar.|zjurie,juri|j klinkt als zj, y als ie.','genre|Welk ~ boek lees jij graag?|zjanre,gendre|g klinkt als zj.','manager|De ~ leidt het bedrijf.|menedzjer,maneger|Uit het Engels.',
 'souvenir|Ik koop een ~ in Parijs.|soevenir,souvenier|ou klinkt als oe.','cursus|Mama volgt een ~ Spaans.|kursus,cursis|c klinkt als k.','website|Kijk op onze ~.|wepsite,websijt|Uit het Engels.','apparaat|Dit ~ maakt koffie.|aparaat,apparraat|Twee p\'s, één r.']);
P(S_('S6.apostrof',6,'leestekens',"Meervoud en bezit met 's",'Woorden die eindigen op a, o, u, i of y krijgen in het meervoud \'s: auto\'s, opa\'s, menu\'s, baby\'s. Zo blijft de klank lang. Bij -e is het gewoon -s: tantes. Bezit bij een naam op een lange klinker: Anna\'s fiets, maar Peters fiets.',{flits:true,tag:'hoofdletter'}),[
 "Wat is het meervoud van <b>opa</b>?|opa's|opas§Zonder apostrof lees je de a kort: o-pas.|opa'en|opaas",
 "Wat is het meervoud van <b>foto</b>?|foto's|fotos§Na een o aan het eind komt 's.|foto'en|fotoos",
 "Wat is het meervoud van <b>tante</b>?|tantes|tante's§Na een e komt gewoon -s, zonder apostrof.|tanten|tantees",
 "Wat is het meervoud van <b>menu</b>?|menu's|menus§Na een u aan het eind komt 's.|menuen|menuus",
 "Welke zin is goed?|Dat is Anna's fiets.|Dat is Annas fiets.§Bij een naam op een lange a komt 's.|Dat is Anna'fiets.|Dat is Anna fiets.",
 "Welke zin is goed?|Dat is Peters fiets.|Dat is Peter's fiets.§Na Peter (geen lange klinker aan het eind) komt geen apostrof.|Dat is Peter fiets.|Dat is Peterz fiets.",
 "Wat is het meervoud van <b>baby</b>?|baby's|babys§Na een y komt 's.|babies§Dat is Engels; in het Nederlands is het baby's.|baby'en",
 "Wat is het meervoud van <b>pizza</b>?|pizza's|pizzas§Na een a aan het eind komt 's.|pizzaas|pizze",
 "uitleg:Na a, o, u, i en y komt 's, zodat de klank lang blijft. Na een e of een medeklinker komt gewoon -s."]);
SB(S_('S6.saboteur',6,'werkwoorden','Zoek de fout: werkwoorden in een tekst','Controleer elk werkwoord: wat is het onderwerp, is het tegenwoordige of verleden tijd, is het een voltooid deelwoord? Gebruik verlengen en \'t kofschip.',{tag:'dt'}),[
 'Lees de tekst over een schoolreis.|Vorige week gingen we op schoolreis. # We {fietsde→fietsten} naar het bos. # Daar hadden de juffen een speurtocht uitgezet. # Ons groepje vond als eerste de schat. # Iedereen was moe maar blij.|Fietsen: stam fiets, s zit in \'t kofschip: fietste, meervoud fietsten.|kofschip',
 'Lees het bericht.|Hoi Mila, # {Wordt→Word} je ook zo moe van die hitte? # Ik lig de hele dag in het zwembad. # Morgen gaan we naar het strand. # Groetjes, Fenna|Je staat achter de persoonsvorm: dan geen t. Word je.|dt',
 'Lees de tekst over de bibliotheek.|In de bibliotheek leen je boeken. # Je {betaald→betaalt} een klein bedrag per jaar. # Kinderen mogen gratis lenen. # Je kunt er ook kranten lezen.|Je staat vóór de persoonsvorm en de zin is tegenwoordige tijd: stam + t, betaalt.|dt',
 'Lees het verhaaltje.|Het pakketje is gisteren {bezorgt→bezorgd}. # Het lag bij de buren. # Mijn vader heeft het opgehaald. # Er zat een nieuwe lamp in.|Voltooid deelwoord: verleng het woord, de bezorgde post. Je hoort een d.|kofschip',
 'Lees het nieuwsbericht.|De brandweer redde een kat uit een boom. # Het dier zat er al twee dagen. # De eigenaar {bedankten→bedankte} de brandweer met taart. # De kat heet Simba.|Het onderwerp (de eigenaar) is enkelvoud: bedankte, zonder n.|dt',
 'Lees de tekst over de toets.|Morgen hebben we een toets. # Ik {herhaal→herhaal} vanavond de woordjes. # Mijn moeder {overhoord→overhoort} mij. # Dan weet ik zeker dat ik ze ken.|Mijn moeder (één persoon) + stam + t: overhoort. Het is geen voltooid deelwoord.|dt',
 'Lees de tekst over het weer.|Het {regende→regende} de hele ochtend. # Na de middag {klaarden→klaarde} het op. # Toen gingen we naar buiten. # We speelden tot het donker werd.|Het onderwerp (het) is enkelvoud: klaarde.|dt'].map(x=>x.replace(/\{([^}→]*)→\1\}/g,'$1')));

// ---------- Niveau 7 (vwo 1 / 2F) ----------
P(S_('S7.engels',7,'werkwoorden','Engelse werkwoorden vervoegen','Engelse werkwoorden vervoeg je volgens de Nederlandse regels. Neem de Nederlandse stam (updaten → update) en gebruik \'t kofschip met de laatste <b>letter die je hoort</b>: updaten → updatete, geüpdatet; downloaden → downloadde, gedownload; chatten → chatte, gechat; skaten → skatete, geskatet.',{tag:'kofschip'}),[
 'Gisteren ___ (updaten) ik mijn telefoon.|updatete|updatede§Je hoort een t aan het eind van de stam: -te.|update§De zin gaat over gisteren: verleden tijd.|updaitte',
 'Ik heb het bestand ___ (downloaden).|gedownload|gedownloadt§Verleng: het gedownloade bestand. Je hoort een d.|gedownloaded§Dat is Engels.|downloadt',
 'Wij ___ (chatten) tot laat in de avond.|chatten§Meervoud tegenwoordige tijd: hele werkwoord. Of verleden tijd: chatten (stam chat + te + n = chatten).|chatte§Wij is meervoud.|chatted§Dat is Engels.|chatden',
 'Mijn broer heeft het hele weekend ___ (gamen).|gegamed|gegamet§Je hoort aan het eind van de stam een m (game): niet in \'t kofschip, dus d.|gegaamd|gamede',
 'De app ___ (crashen) steeds.|crasht|crashed§Dat is Engels. Nederlands: stam crash + t.|crashd|crash§Het onderwerp is enkelvoud: stam + t.',
 'Hij heeft de foto ___ (liken).|geliket|geliked§Dat is Engels. De stam eindigt op de klank k: in \'t kofschip, dus t.|gelikt|gelaikt',
 'Vorige week ___ (skaten) wij in het park.|skateten|skateden§De laatste klank van de stam is t: -te(n).|skatten|skaten',
 'Zij heeft het bericht ___ (forwarden).|geforward|geforwardt§Achter een voltooid deelwoord nooit dt. Verleng: het geforwarde bericht.|geforwarded§Dat is Engels.|forwardt',
 'uitleg:Engelse werkwoorden volgen de Nederlandse regels: let op de klank waarop de stam eindigt.']);
P(S_('S7.homofonen',7,'werkwoorden','Gelijkklinkende vormen: gebeurt of gebeurd, wordt of word','Sommige vormen klinken hetzelfde. Bepaal eerst welke soort vorm het is. Is het de persoonsvorm in de tegenwoordige tijd? Dan stam (+ t). Staat er een hulpwerkwoord als is, heeft of wordt bij? Dan is het vaak een voltooid deelwoord: verleng het (het gebeurde ongeluk).',{flits:true,tag:'dt',verwar:['S6.ww-mix']}),[
 'Wat ___ er als je op deze knop drukt?|gebeurt|gebeurd§Het is de persoonsvorm in de tegenwoordige tijd: stam + t.|gebeurdt§Gebeuren heeft stam gebeur, zonder d.|gebeur',
 'Er is iets geks ___.|gebeurd|gebeurt§Na "is" volgt hier een voltooid deelwoord: het gebeurde ongeluk, met een d.|gebeurdt|gebeurde',
 'Hij ___ morgen dertien.|wordt|word§Hij + stam + t: wordt.|wort|worden',
 '___ je morgen dertien?|Word|Wordt§Je staat achter de persoonsvorm: geen t.|Wort|Worden',
 'Het boek ___ door veel kinderen gelezen.|wordt|word§Het boek is het onderwerp: stam + t.|wort|worden§Het onderwerp is enkelvoud.',
 'De taart is helemaal ___.|opgegeten|opgeeten|opgegeeten|opgegeetten',
 'Ik ___ het niet erg.|vind|vindt§Bij ik geen t.|vint|vinden',
 'Wie ___ de prijs?|wint|wind§Winnen: stam win + t.|wintt|winnen',
 'De wedstrijd is door ons team ___.|gewonnen|gewont|gewint|gewonen',
 'Het pakket ___ morgen ___ (bezorgen).|wordt … bezorgd|word … bezorgd§Het pakket + stam + t: wordt.|wordt … bezorgt§Na wordt volgt hier een voltooid deelwoord: het bezorgde pakket.|word … bezorgt',
 'uitleg:Zoek het onderwerp en kijk of het woord de persoonsvorm is of een voltooid deelwoord.']);
sp('S7.trema',7,'leestekens','Trema en koppelteken',{uitleg:'Een trema (¨) laat zien dat er een nieuwe klankgroep begint als je anders een andere klank zou lezen: ideeën, Israëliër, geïnteresseerd. Een koppelteken (-) zet je als twee klinkers in een samenstelling botsen: zee-egel, auto-ongeluk, of tussen gelijkwaardige delen: Noord-Holland.',
 fb:(v,x)=>`${v.extra}`,tag:'hoofdletter'},[
 'ideeën|Heb jij goede ~?|ideeen,ideeèn|Zonder trema lees je idee-en als een andere klank: ideeën.','zee-egel|Op het strand lag een ~.|zeeegel,zeeëgel|In een samenstelling botsen de klinkers: koppelteken.','geïnteresseerd|Ik ben erg ~ in sterren.|geinteresseerd,geïntresseerd|Trema op de i: ge-in.','auto-ongeluk|Er was een ~ op de snelweg.|autoongeluk,autoöngeluk|Samenstelling met botsende klinkers: koppelteken.',
 'beëindigen|We moeten de les ~.|beeindigen,beindigen|be-ein-di-gen: trema op de e.','reünie|De oud-leerlingen hebben een ~.|reunie,rëunie|re-u-nie: trema op de u.','na-apen|Je moet mij niet ~.|naapen,naäpen|Samenstelling: koppelteken.','Noord-Holland|Haarlem ligt in ~.|Noordholland,Noord Holland|Een windrichting voor een provincienaam: koppelteken.',
 'egoïstisch|Hij is erg ~.|egoistisch,egoisties|e-go-is-tisch: trema op de i.','zeeën|De oceanen en de ~ zijn zout.|zeeen,zeën|Meervoud van zee: zee-en, met trema.','oud-leerling|Zij is een ~ van onze school.|oudleerling,oud leerling|oud-: koppelteken.','privé-eigendom|Dit bos is ~.|privéeigendom,privé eigendom|Botsende klinkers: koppelteken.']);
P(S_('S7.hoofdletters',7,'leestekens','Hoofdletters: aardrijkskunde, instellingen, afkortingen','Aardrijkskundige namen, instellingen en merken krijgen een hoofdletter: de Noordzee, de Tweede Kamer, het Rijksmuseum. Afgeleide woorden ook: Nederlands, Fries, Amsterdammer. Maar: een algemene soortnaam niet: de zee, de minister, een museum.',{tag:'hoofdletter'}),[
 'Welke zin is goed?|We zwemmen in de Noordzee.|We zwemmen in de noordzee.§Noordzee is een naam: hoofdletter.|We zwemmen in de Noordzee|We Zwemmen in de Noordzee.',
 'Welke zin is goed?|Ze bezocht het Rijksmuseum in Amsterdam.|Ze bezocht het rijksmuseum in Amsterdam.§Het is de naam van een museum.|Ze bezocht het Rijksmuseum in amsterdam.|Ze bezocht het Rijks Museum in Amsterdam.',
 'Welke zin is goed?|Mijn oom is een echte Amsterdammer.|Mijn oom is een echte amsterdammer.§Inwoners van een plaats krijgen een hoofdletter.|Mijn Oom is een echte Amsterdammer.|Mijn oom is een echte AmsterDammer.',
 'Welke zin is goed?|De minister sprak in de Tweede Kamer.|De Minister sprak in de Tweede Kamer.§Minister is hier een functie, geen naam.|De minister sprak in de tweede kamer.§De Tweede Kamer is een naam.|De minister sprak in de Tweede kamer.',
 'Welke zin is goed?|We lezen een Engelstalig boek.|We lezen een engelstalig boek.§Afgeleid van een taal: hoofdletter.|We lezen een Engels Talig boek.|We lezen een EngelsTalig boek.',
 'Welke zin is goed?|In de Tweede Wereldoorlog werd Rotterdam gebombardeerd.|In de tweede wereldoorlog werd Rotterdam gebombardeerd.§Een bekende historische gebeurtenis is een naam.|In de Tweede wereldoorlog werd Rotterdam gebombardeerd.|In de tweede Wereldoorlog werd Rotterdam gebombardeerd.',
 'Welke zin is goed?|De Rijn stroomt door Duitsland.|De rijn stroomt door Duitsland.§Een rivier heeft een naam: hoofdletter.|De Rijn stroomt door duitsland.|de Rijn stroomt door Duitsland.',
 'Welke zin is goed?|Mijn vader werkt bij de gemeente Utrecht.|Mijn vader werkt bij de Gemeente Utrecht.§Gemeente is een soortnaam.|Mijn vader werkt bij de gemeente utrecht.|Mijn Vader werkt bij de gemeente Utrecht.',
 'uitleg:Namen en woorden die van namen zijn afgeleid krijgen een hoofdletter; soortnamen en functies niet.']);
SB(S_('S7.saboteur',7,'werkwoorden','Zoek de fout in een zakelijke tekst','Controleer werkwoorden (onderwerp, tijd, voltooid deelwoord) en lastige woorden. Lees de zin zonder bijzinnen om het onderwerp te vinden.',{tag:'dt'}),[
 'Lees het bericht van de school.|Beste ouders, # Volgende week {word→wordt} het schoolplein opnieuw ingericht. # De kinderen spelen die week op het grasveld. # Wij danken u voor uw begrip.|Het schoolplein is het onderwerp: stam + t, wordt.|dt',
 'Lees de recensie.|De film duurt twee uur. # Toch {verveeld→verveelt} hij geen moment. # De muziek is spannend. # Ik raad hem iedereen aan.|Hij (de film) + stam + t: verveelt. Het is geen voltooid deelwoord.|dt',
 'Lees de tekst.|Het museum is vorig jaar {verbouwt→verbouwd}. # Er is een nieuwe zaal bij gekomen. # Daar hangen schilderijen van Rembrandt. # De toegang is gratis voor kinderen.|Na "is" volgt een voltooid deelwoord: het verbouwde museum, dus een d.|kofschip',
 'Lees de mail.|Geachte heer Jansen, # Hierbij {stuurt→stuur} ik u mijn verslag. # Ik hoop dat u het met plezier leest. # Met vriendelijke groet, # Lotte de Vries|Bij ik: alleen de stam, stuur.|dt',
 'Lees de tekst over sport.|Sporten is goed voor je gezondheid. # Wie veel {beweegd→beweegt}, slaapt beter. # Ook voel je je vaak vrolijker. # Begin dus vandaag nog!|Wie is het onderwerp (enkelvoud): stam + t, beweegt.|dt',
 'Lees het verslag.|Op dinsdag {bezochte→bezochten} wij de rechtbank. # Een rechter vertelde over haar werk. # Daarna mochten we een zitting bijwonen. # Het was een leerzame dag.|Bezoeken is een sterk werkwoord: bezocht, meervoud bezochten.|kofschip']);

// ---------- Niveau 8 (vwo 2 / 2F) ----------
WWB(S_('S8.ww-bn',8,'werkwoorden','Lastige vormen: -de/-te, -dde/-tte en de bijvoeglijke vorm',{verwar:['S6.ww-bn']}),[
 'beantwoorden|beantwoord|beantwoordde|beantwoord|h|de vraag|het formulier','verbranden|verbrand|verbrandde|verbrand|h|het afval|de taart','bestellen|bestel|bestelde|besteld|h|een boek|het boek','verwachten|verwacht|verwachtte|verwacht|h|veel gasten|de uitslag',
 'ontwerpen|ontwerp|ontwierp|ontworpen|h|een huis|','betalen|betaal|betaalde|betaald|h|de rekening|de rekening','verhuizen|verhuis|verhuisde|verhuisd|z|naar Groningen|de kast','vergelijken|vergelijk|vergeleek|vergeleken|h|de prijzen|',
 'overtuigen|overtuig|overtuigde|overtuigd|h|de jury|de jury','verrassen|verras|verraste|verrast|h|haar moeder|de jarige','reserveren|reserveer|reserveerde|gereserveerd|h|een tafel|de tafel','beloven|beloof|beloofde|beloofd|h|een beloning|de beloning',
 'verbeteren|verbeter|verbeterde|verbeterd|h|de fouten|de toets','scheiden|scheid|scheidde|gescheiden|h|het afval|','onthouden|onthoud|onthield|onthouden|h|het nummer|','vertalen|vertaal|vertaalde|vertaald|h|de tekst|de tekst'].filter(x=>!/\|\|$/.test(x)||x.split('|')[6]));
P(S_('S8.ww-zin',8,'werkwoorden','Werkwoordspelling in lange zinnen','In een lange zin met een bijzin heeft elke deelzin een eigen persoonsvorm met een eigen onderwerp. Zoek bij elk werkwoord het eigen onderwerp: "De jongen die ik gisteren zag, woont hier." Bij zag is ik het onderwerp, bij woont de jongen.',{tag:'dt',verwar:['S7.homofonen']}),[
 'De vrouw die naast ons ___ (wonen), werkt in het ziekenhuis.|woont|wonen§Die verwijst naar de vrouw: enkelvoud.|woond|woon',
 'De boeken die jij gisteren ___ (bestellen), zijn binnen.|bestelde|bestelden§Het onderwerp van de bijzin is jij: enkelvoud.|besteld§Dit is een voltooid deelwoord; hier hoort de verleden tijd.|bestelt',
 'Weet jij wat er gisteren ___ (gebeuren)?|gebeurde|gebeurden|gebeurd§Hier is het de persoonsvorm in de verleden tijd: gebeurde.|gebeurt§De zin gaat over gisteren.',
 'Als je dat ___ (vinden), moet je het zeggen.|vindt|vind§Je staat vóór de persoonsvorm: stam + t.|vint|vinden',
 'Het meisje met de rode jas ___ (lijken) op mijn zus.|lijkt|lijken§Het onderwerp is het meisje, niet de rode jas.|lijk|leek',
 'De leerlingen van klas 2b ___ (verdienen) een compliment.|verdienen|verdient§Het onderwerp is de leerlingen: meervoud.|verdiend|verdien',
 'Hoe ___ (heten) de jongen die gisteren ___ (winnen)?|heet … won|heten … won§De jongen is enkelvoud.|heet … wonnen§Bij won is de jongen het onderwerp.|heette … wint',
 'Iedereen die zich ___ (aanmelden), krijgt een bevestiging.|aanmeldt|aanmelden§Iedereen is enkelvoud.|aanmeld|aanmeldde',
 'uitleg:Zoek bij elke persoonsvorm het eigen onderwerp. Laat bijvoeglijke bepalingen (met de rode jas, van klas 2b) weg.']);
P(S_('S8.komma',8,'leestekens','Komma\'s in samengestelde zinnen','Je zet een komma tussen twee persoonsvormen die naast elkaar staan: "Als het regent, blijf ik thuis." Ook bij een uitbreiding of een uitroep: "Sara, kom je?", "Ja, dat klopt." Voor "en" komt meestal geen komma, voor "maar" vaak wel.',{tag:'hoofdletter'}),[
 'Welke zin is goed?|Als het mooi weer is, gaan we naar het strand.|Als het mooi weer is gaan we naar het strand.§Twee persoonsvormen naast elkaar (is, gaan): komma ertussen.|Als, het mooi weer is gaan we naar het strand.|Als het mooi weer, is gaan we naar het strand.',
 'Welke zin is goed?|Ik wilde komen, maar ik was ziek.|Ik wilde komen maar, ik was ziek.§De komma staat vóór maar.|Ik wilde, komen maar ik was ziek.|Ik wilde komen maar ik, was ziek.',
 'Welke zin is goed?|Sanne, wil je even helpen?|Sanne wil je even helpen?§Als je iemand aanspreekt, zet je een komma na de naam.|Sanne wil, je even helpen?|Sanne, wil je, even helpen?',
 'Welke zin is goed?|De man die daar loopt, is mijn oom.|De man, die daar loopt is mijn oom.|De man die daar loopt is mijn oom.§Loopt en is staan naast elkaar: komma ertussen.|De man die, daar loopt is mijn oom.',
 'Welke zin is goed?|Nadat we gegeten hadden, gingen we wandelen.|Nadat we gegeten hadden gingen we wandelen.§Twee persoonsvormen naast elkaar: komma.|Nadat, we gegeten hadden gingen we wandelen.|Nadat we, gegeten hadden, gingen we wandelen.',
 'Welke zin is goed?|Nee, dat heb ik niet gezegd.|Nee dat heb ik niet gezegd.§Na ja of nee aan het begin komt een komma.|Nee, dat heb ik, niet gezegd.|Nee dat, heb ik niet gezegd.',
 'Welke zin is goed?|Mijn broer, die in Delft studeert, komt dit weekend thuis.|Mijn broer die in Delft studeert komt dit weekend thuis.§Een uitleg tussendoor zet je tussen komma\'s.|Mijn broer, die in Delft studeert komt dit weekend thuis.§Ook na de uitleg komt een komma.|Mijn broer die in Delft studeert, komt, dit weekend thuis.',
 'uitleg:Komma tussen twee persoonsvormen, na een aanspreking, na ja/nee en rond een uitleg tussendoor.']);
sp('S8.tussen-n',8,'regels','Tussen-n en tussen-s: lastige gevallen',KAT.TUSSEN,[
 'pannenkoek|We bakken ~en.|pannekoek,pannen koek|Pan → pannen: met n.','zonnestraal|Een ~ valt door het raam.|zonnenstraal,zonstraal|Uitzondering: zon heeft hier een -e-, net als zonnebril en zonnebloem.','pijpenstelen|Het regent ~.|pijpestelen,pijpstelen|Pijp → pijpen: met n.','ganzenbord|We spelen ~.|ganzebord,gansbord|Gans → ganzen: met n.',
 'bessensap|Ik drink ~.|bessesap,bessap|Bes → bessen: met n.','hersenschudding|Na de val had ze een ~.|hersensschudding,herseschudding|Hersenen: hersen-, geen extra s.','gedachtegang|Ik volg zijn ~ niet.|gedachtengang,gedachtesgang|Gedachte heeft ook een meervoud op -s (gedachtes): dan geen tussen-n, alleen -e-. Dus gedachtegang.','vredesoverleg|Er is ~ tussen de landen.|vredeoverleg,vredenoverleg|Tussen-s: vredes-.',
 'schapenvlees|In Ierland eten ze veel ~.|schapevlees,schaapvlees|Schaap → schapen: met n.','bananenschil|Pas op voor de ~.|bananeschil,banaanschil|Banaan → bananen: met n.','paardebloem|In het gras groeit een ~.|paardenbloem,paardbloem|Uitzondering: een plantnaam waarin het eerste deel geen paard meer betekent: paardebloem.','koninginnenrit|De ~ is de zwaarste etappe.|koninginnerit,koninginrit|Koningin → koninginnen: met n. Alleen koninginnedag is een uitzondering.']);
SB(S_('S8.saboteur',8,'werkwoorden','Zoek de fout: werkwoorden en lastige woorden','Lees elke zin kritisch. Zoek bij elke persoonsvorm het onderwerp. Verleng voltooide deelwoorden en controleer leenwoorden.',{tag:'dt'}),[
 'Lees de tekst over het klimaat.|De aarde {word→wordt} steeds warmer. # Dat komt door de uitstoot van broeikasgassen. # Wetenschappers verwachten dat de zeespiegel stijgt. # Daarom worden de dijken verhoogd.|De aarde (enkelvoud) + stam + t: wordt.|dt',
 'Lees de aankondiging.|Het concert dat gepland stond voor zaterdag, {is uitgestelt→is uitgesteld}. # De zanger is ziek. # Kaartjes blijven geldig. # Een nieuwe datum volgt.|Voltooid deelwoord: het uitgestelde concert, dus een d.|kofschip',
 'Lees de tekst.|Mijn zus {studeerd→studeert} geneeskunde in Leiden. # Ze woont op kamers. # Elk weekend komt ze naar huis. # Dan neemt ze haar was mee.|Mijn zus + stam + t: studeert.|dt',
 'Lees de recensie.|Het boek {verteld→vertelt} het verhaal van een vluchteling. # De hoofdpersoon is twaalf jaar. # Hij reist alleen naar Europa. # Het boek is ontroerend en spannend.|Het boek + stam + t: vertelt. Het is geen voltooid deelwoord.|dt',
 'Lees het verslag.|Tijdens de excursie {bezichtigde→bezichtigden} we een oude molen. # De molenaar vertelde hoe meel wordt gemaakt. # We mochten zelf aan de wieken draaien. # Het was erg interessant.|We is meervoud: bezichtigden.|dt',
 'Lees het artikel.|Steeds meer jongeren {kiest→kiezen} voor een tussenjaar. # Ze willen eerst reizen of werken. # Daarna beginnen ze aan een studie. # Volgens onderzoekers is dat vaak een goede keuze.|Het onderwerp is jongeren (meervoud): kiezen.|dt']);

// ---------- Niveau 9 (vwo 3 / 2F→3F) ----------
sp('S9.lastig',9,'leenwoorden','Woorden die vaak fout gaan',KAT.LASTIG,[
 'onmiddellijk|Kom ~ hier!|onmiddelijk,onmidellijk|on + middel + lijk: twee keer dubbel.','interessant|Wat een ~ boek!|intressant,interresant|in-te-res-sant.','definitief|De uitslag is ~.|difinitief,definitiev|de-fi-ni-tief.','enthousiast|De klas reageerde ~.|entousiast,enthoesiast|Met th, en -ou- klinkt als oe.',
 'trouwens|Ik ga ~ ook.|trouwes,trouwen|Met -ens.','eventueel|We kunnen ~ morgen afspreken.|eventuëel,evenueel|e-ven-tu-eel.','parallel|De lijnen lopen ~.|paralel,parralel|Eén r, twee keer l: pa-ral-lel.','bibliotheek|Ik leen een boek in de ~.|bieb,bibliotheck|Met th: bi-bli-o-theek.',
 'accommodatie|De ~ was erg luxe.|accomodatie,acommodatie|Dubbel c en dubbel m.','commissie|De ~ neemt een besluit.|comissie,commisie|Dubbel m, dubbel s.','tegenwoordig|~ heeft iedereen een telefoon.|tegewoordig,tegenwoordich|tegen + woordig.','categorie|In welke ~ val jij?|catagorie,kategorie|ca-te-go-rie.',
 'vanzelfsprekend|Het is niet ~ dat je wint.|vanzelf sprekend,vanzelfsprekent|Aaneen, verleng: vanzelfsprekende.','sowieso|Ik kom ~.|zowiezo,sowiezo|Met s en w.']);
P(S_('S9.aaneen',9,'regels','Aaneen of los: samenstellingen en vaste combinaties','Een samenstelling schrijf je aan elkaar: voetbalveld, schoolreisje, zonnebrandcrème. Vaste woordgroepen schrijf je los: ten slotte, op dit moment, in plaats van. Let op het verschil in betekenis: tenminste (in elk geval) en ten minste (minimaal).',{tag:'tussenn'}),[
 'Welke zin is goed?|We spelen op het voetbalveld.|We spelen op het voetbal veld.§Een samenstelling schrijf je aan elkaar.|We spelen op het voet-bal-veld.|We spelen op het Voetbalveld.',
 'Welke zin is goed?|Ten slotte bedank ik iedereen.|Tenslotte bedank ik iedereen.§Ten slotte (tot slot) schrijf je los.|Ten-slotte bedank ik iedereen.|Tenslot bedank ik iedereen.',
 'Welke zin is goed?|Je moet ten minste vijf vragen beantwoorden.|Je moet tenminste vijf vragen beantwoorden.§Minimaal = ten minste, los.|Je moet ten-minste vijf vragen beantwoorden.|Je moet tenminsten vijf vragen beantwoorden.',
 'Welke zin is goed?|Hij komt niet, tenminste dat zei hij.|Hij komt niet, ten minste dat zei hij.§In de betekenis "in elk geval" schrijf je tenminste aan elkaar.|Hij komt niet, ten-minste dat zei hij.|Hij komt niet, tenminsten dat zei hij.',
 'Welke zin is goed?|In plaats van thee drink ik koffie.|Inplaats van thee drink ik koffie.§In plaats van schrijf je los.|In plaatsvan thee drink ik koffie.|Inplaatsvan thee drink ik koffie.',
 'Welke zin is goed?|Ik heb mijn zonnebrandcrème vergeten.|Ik heb mijn zonnebrand crème vergeten.§Een samenstelling schrijf je aan elkaar.|Ik heb mijn zonne brandcrème vergeten.|Ik heb mijn zonnenbrandcrème vergeten.',
 'Welke zin is goed?|Op dit moment is de winkel gesloten.|Opdit moment is de winkel gesloten.§Een vaste woordgroep schrijf je los.|Op ditmoment is de winkel gesloten.|Opditmoment is de winkel gesloten.',
 'Welke zin is goed?|Hij vertrok halverwege de film.|Hij vertrok halver wege de film.§Halverwege is één woord.|Hij vertrok halfweg de film.|Hij vertrok halverweg de film.',
 'Welke zin is goed?|Dat is de enige manier om erachter te komen.|Dat is de enige manier om er achter te komen.§Erachter komen: aan elkaar.|Dat is de enige manier om erachterte komen.|Dat is de enige manier om er-achter te komen.',
 'uitleg:Samenstellingen aan elkaar, vaste woordgroepen los. Let op tenminste (in elk geval) en ten minste (minimaal).']);
P(S_('S9.ww-lastig',9,'werkwoorden','Lastige werkwoordsvormen','Let op: bij een vraag met <b>je</b> achter de persoonsvorm valt de t weg, maar alleen als je het onderwerp is ("Word je moe?"). Bij "Wordt je broer moe?" is je broer het onderwerp: wél een t. Bij u kan "u hebt" en "u heeft". De gebiedende wijs is de stam: "Word wakker!", "Houd vol!"',{tag:'dt',verwar:['S7.homofonen','S8.ww-zin']}),[
 '___ (worden) je vader ook vijftig dit jaar?|Wordt|Word§Het onderwerp is je vader, niet je. Dus stam + t.|Worden|Wort',
 '___ (worden) je niet moe van al dat lopen?|Word|Wordt§Je is het onderwerp en staat achter de persoonsvorm: geen t.|Worden|Wort',
 '___ (houden) je jas aan, het is koud!|Houd|Houdt§De gebiedende wijs is de stam, zonder t.|Houden|Hout',
 '___ (vinden) je zus het ook leuk?|Vindt|Vind§Je zus is het onderwerp: stam + t.|Vinden|Vint',
 'Wanneer ___ (antwoorden) jij op mijn bericht?|antwoord|antwoordt§Jij staat achter de persoonsvorm: geen t.|antwoorde|antwoorden',
 '___ (raden) eens wie er jarig is!|Raad|Raadt§Gebiedende wijs: de stam.|Raden|Raat',
 'Wat ___ (vinden) jouw ouders van je cijfers?|vinden|vindt§Het onderwerp is jouw ouders: meervoud.|vind|vint',
 'Gisteren ___ (verbranden) ik me aan de pan.|verbrandde|verbrande§Verleden tijd: stam verbrand + de.|verbrand§Dit is de tegenwoordige tijd; de zin gaat over gisteren.|verbrandt§Bij ik nooit stam + t.',
 'uitleg:Is je het onderwerp en staat het achter de persoonsvorm? Dan geen t. Is "je + zelfstandig naamwoord" het onderwerp? Dan wel een t.']);
SB(S_('S9.saboteur',9,'werkwoorden','Zoek de fout in een betoog','Lees als een redacteur: controleer elke persoonsvorm, elk voltooid deelwoord en lastige woorden. Een fout zit vaak in een lange zin met een bijzin.',{tag:'dt'}),[
 'Lees het fragment uit een betoog.|Veel scholen verbieden de telefoon in de klas. # Dat is volgens mij een goede zaak. # Een leerling die steeds op zijn telefoon {kijkt→kijkt} raakt afgeleid. # Onderzoek {toond→toont} aan dat de concentratie dan daalt. # Bovendien worden er minder ruzies gemaakt.|Onderzoek + stam + t: toont.|dt',
 'Lees het fragment.|De gemeente heeft besloten de bibliotheek te sluiten. # Volgens de wethouder {word→wordt} de bieb te weinig bezocht. # Bewoners zijn het daar niet mee eens. # Zij hebben een petitie aangeboden.|De bieb is het onderwerp: wordt.|dt',
 'Lees het fragment.|Sinds de invoering van de nieuwe regel {zijn→is} het aantal ongelukken gedaald. # Dat blijkt uit cijfers van de politie. # Toch willen sommige politici de regel afschaffen. # Dat lijkt mij onverstandig.|Het onderwerp is het aantal (enkelvoud): is gedaald.|stijl',
 'Lees het fragment.|Iedereen {heb→heeft} recht op goed onderwijs. # Dat staat in de grondwet. # Toch is niet elke school even goed. # Daarom moet de overheid meer investeren.|Iedereen is enkelvoud: heeft.|dt',
 'Lees het fragment.|De directeur {beantwoorde→beantwoordde} alle vragen van de ouders. # Hij legde uit waarom het rooster verandert. # De meeste ouders waren tevreden. # Een paar ouders willen nog een gesprek.|Verleden tijd: stam beantwoord + de: beantwoordde.|kofschip',
 'Lees het fragment.|Het {onmiddelijke→onmiddellijke} gevolg van de storm was een stroomstoring. # Duizenden huizen zaten zonder licht. # De netbeheerder werkte de hele nacht door. # Pas de volgende ochtend was alles hersteld.|On-middel-lijk: twee keer dubbel.|klank'].map(x=>x.replace('{kijkt→kijkt}','kijkt')));

// ---------- Niveau 10 (vwo 4 / 3F) ----------
sp('S10.lastig',10,'leenwoorden','Lastige woorden in zakelijke teksten',KAT.LASTIG,[
 'consequentie|Die keuze heeft een grote ~.|consekwentie,konsequentie|con-se-quen-tie.','hypothese|De onderzoeker toetst een ~.|hypotese,hipothese|Met y en th.','criterium|Aan welk ~ moet het voldoen?|kriterium,criteria§Criteria is het meervoud.|Enkelvoud criterium, meervoud criteria.','faillissement|Het bedrijf ging ~.|faillisement,failliesement|Dubbel l, dubbel s.',
 'millennium|We leven in het derde ~.|milennium,millenium|Dubbel l, dubbel n.','representatief|De steekproef is niet ~.|representatiev,represantatief|re-pre-sen-ta-tief.','geëmancipeerd|Zij is een ~e vrouw.|geemancipeerd,geëmancipeert|Trema op de e, verleng: d.','synchroon|De dansers bewegen ~.|sinchroon,synchroom|Met y en ch.',
 'pseudoniem|De schrijver gebruikt een ~.|seudoniem,pseudonym|Met ps.','asymmetrisch|De vorm is ~.|asymetrisch,assymmetrisch|a + symmetrisch: één s, dubbel m.','procedure|Volg de ~ stap voor stap.|procedurre,prosedure|pro-ce-du-re.','recensie|Ik lees een ~ van de film.|recentie,resensie|re-cen-sie.',
 'stakeholder|Elke ~ krijgt een stem.|stakehouder,steekholder|Engels leenwoord.','officieel|Het is nu ~.|officiëel,offiecieel|of-fi-ci-eel, zonder trema.']);
P(S_('S10.ww-lastig',10,'werkwoorden','Werkwoordspelling: de lastigste gevallen','Lastige gevallen: (1) het onderwerp staat ver weg of achter de persoonsvorm; (2) een vorm kan zowel persoonsvorm als voltooid deelwoord zijn (hij verbrandt / hij heeft verbrand); (3) Engelse werkwoorden; (4) stam op -d + t (hij beantwoordt). Werk altijd met het stappenplan.',{tag:'dt',verwar:['S9.ww-lastig']}),[
 'Het rapport dat gisteren door de commissie ___ (presenteren), bevat veel aanbevelingen.|werd gepresenteerd|werd gepresenteert§Voltooid deelwoord: het gepresenteerde rapport, met een d.|wordt gepresenteerd§De zin gaat over gisteren.|werd presenteerd',
 'Na lang overleg ___ (beslissen) de raad gisteren om de school te sluiten.|besliste|beslisde§De laatste letter van de stam is s: \'t kofschip, -te.|beslist|beslissen',
 'Het ___ (verbazen) mij dat niemand reageert.|verbaast|verbaasd§Het is de persoonsvorm in de tegenwoordige tijd: stam + t.|verbaas|verbaasdt',
 'Ik ben erg ___ (verbazen) over de uitslag.|verbaasd|verbaast§Hier is het een voltooid deelwoord (de verbaasde blik), met een d.|verbaas|verbaasdt',
 'De resultaten van het onderzoek ___ (worden) volgende week bekendgemaakt.|worden|wordt§Het onderwerp is de resultaten: meervoud.|word|werd',
 'Hij ___ (beantwoorden) elke mail binnen een dag.|beantwoordt|beantwoord§Hij + stam (beantwoord) + t.|beantwoorde|beantwoordde§De zin staat in de tegenwoordige tijd.',
 'Het ___ (updaten) systeem werkt sneller dan het oude.|geüpdatete|geüpdate§Voltooid deelwoord geüpdatet + e.|geupdatete§Trema op de u.|updatete',
 'Wat ___ (vinden) jij en je zus van het plan?|vinden|vind§Het onderwerp (jij en je zus) is meervoud.|vindt|vond',
 'uitleg:Gebruik het stappenplan: onderwerp → persoonsvorm → tijd → regel. Bij twijfel tussen d/t: verleng.']);
P(S_('S10.leestekens',10,'leestekens','Puntkomma, dubbele punt en gedachtestreepje','Een dubbele punt kondigt iets aan: een opsomming, uitleg of citaat. Een puntkomma scheidt twee zinnen die inhoudelijk sterk samenhangen (sterker dan een komma, zwakker dan een punt). Een gedachtestreepje markeert een uitweiding of een verrassende wending.',{tag:'hoofdletter'}),[
 'Welk leesteken past het best? <i>Neem mee ___ een pen, een rekenmachine en een geodriehoek.</i>|:|;§Een puntkomma kondigt niets aan.|,|–',
 'Welk leesteken past het best? <i>Het regende de hele dag ___ toch ging de wedstrijd door.</i>|;|:§Er volgt geen uitleg of opsomming.|?|"',
 'Welke zin is goed?|Er is één oplossing: harder werken.|Er is één oplossing; harder werken.§Er volgt een aankondiging: dubbele punt.|Er is één oplossing, harder werken.|Er is één oplossing. Harder werken;',
 'Welke zin is goed?|Hij won de prijs – tot ieders verbazing.|Hij won de prijs; tot ieders verbazing.§Tot ieders verbazing is geen zin; een puntkomma scheidt zinnen.|Hij won de prijs: tot ieders verbazing:|Hij won de prijs, – tot ieders verbazing.',
 'Welke zin is goed?|Sommige leerlingen kozen biologie; anderen kozen economie.|Sommige leerlingen kozen biologie: anderen kozen economie.§Het tweede deel is geen uitleg van het eerste.|Sommige leerlingen kozen biologie, anderen; kozen economie.|Sommige leerlingen kozen biologie anderen kozen economie.',
 'Welk leesteken past het best? <i>De minister zei het duidelijk ___ "Dit gaat niet door."</i>|:|;|,|–',
 'Welke zin is goed?|De oorzaak is bekend: een kortsluiting.|De oorzaak is bekend; een kortsluiting.§Er volgt een uitleg: dubbele punt.|De oorzaak is bekend, een kortsluiting;|De oorzaak: is bekend een kortsluiting.',
 'uitleg:Dubbele punt: er komt iets aan. Puntkomma: twee volledige, nauw verwante zinnen. Gedachtestreepje: uitweiding of wending.']);
SB(S_('S10.saboteur',10,'werkwoorden','Redigeren: zoek de fout in een zakelijke tekst','Redigeer de tekst: controleer werkwoordspelling, lastige woorden, hoofdletters en verwijswoorden.',{tag:'dt'}),[
 'Lees de alinea uit een verslag.|Het onderzoek is uitgevoerd onder 400 leerlingen. # Uit de resultaten {blijkt→blijkt} dat de meeste leerlingen te weinig slapen. # Een kwart van de ondervraagden {geeft→geeft} aan na middernacht naar bed te gaan. # Dit {heeft→hebben} gevolgen voor de schoolprestaties.|Dit is het onderwerp (enkelvoud): heeft.|dt',
 'Lees de alinea.|De school {heeft→heeft} een nieuw beleid opgesteld. # Leerlingen die drie keer te laat {komt→komen}, moeten zich melden. # Ouders worden daarover ingelicht. # Het beleid wordt na een jaar geëvalueerd.|Die verwijst naar leerlingen: meervoud, komen.|dt',
 'Lees de alinea.|De commissie {heeft→heeft} het voorstel {beoordeelt→beoordeeld}. # Zij concludeert dat het plan haalbaar is. # Wel {wordt→wordt} aangeraden de kosten opnieuw te berekenen. # Een definitief besluit volgt in juni.|Voltooid deelwoord: het beoordeelde voorstel, dus een d.|kofschip',
 'Lees de alinea.|De resultaten zijn {representatief→representatief} voor alle scholen. # Toch {moet→moeten} we voorzichtig zijn met conclusies. # De steekproef was namelijk klein. # Vervolgonderzoek {is→is} daarom {noodzakelijk→noodzakelijk}.|We is meervoud: moeten.|dt',
 'Lees de alinea.|Het {faillisement→faillissement} van het bedrijf kwam als een verrassing. # Honderden werknemers verloren hun baan. # De vakbond eist nu een sociaal plan. # De curator onderzoekt de boekhouding.|Faillissement: dubbel l en dubbel s.|klank'].map(x=>x.replace(/\{([^}→]*)→\1\}/g,'$1')));

// ---------- Niveau 11 (vwo 5 / 3F) ----------
sp('S11.lastig',11,'leenwoorden','Lastige woorden en leenwoorden op 3F-niveau',KAT.LASTIG,[
 'ambitieus|Ze heeft een ~ plan.|ambitieuze§Zonder zelfstandig naamwoord erachter geen -e.,ambiesjeus|Uit het Frans: -tieus.','connotatie|Dat woord heeft een negatieve ~.|connontatie,konnotatie|con-no-ta-tie.','ressentiment|Er heerst veel ~ in de wijk.|resentiment,ressentiement|Dubbel s.','mediëren|Een bemiddelaar probeert te ~.|medieren,mediëeren|Trema op de e.',
 'nuance|Je mist de ~ in zijn betoog.|nuanse,nuancé|nu-an-ce.','argumentatie|De ~ is zwak.|argumentasie,argummentatie|ar-gu-men-ta-tie.','paradox|Dat is een echte ~.|paradocks,paredox|Met x.','pittoresk|Het dorp is ~.|pitoresk,pittoreks|Dubbel t.',
 'vice versa|Hij helpt haar en ~.|vise versa,visa versa|Latijn, los geschreven.','ad hoc|Het besluit werd ~ genomen.|adhoc,ad-hoc|Latijn, los.','pakweg|Het duurt ~ een uur.|pak weg,pakwech|Aaneen.','überhaupt|Heb je het ~ gelezen?|uberhaupt,überhoupt|Duits leenwoord met umlaut.']);
P(S_('S11.ww',11,'werkwoorden','Werkwoordspelling en congruentie in complexe zinnen','Congruentie: de persoonsvorm past bij het onderwerp. Let op: "een groot aantal leerlingen" is enkelvoud (aantal), "noch hij noch zij" volgt het dichtstbijzijnde deel, "u bent" en "u hebt/heeft", en bij inversie met je in een vraag die geen onderwerp is.',{tag:'dt',verwar:['S10.ww-lastig']}),[
 'Een groot aantal leerlingen ___ (zijn) het niet eens met het besluit.|is|zijn§Het hoofdwoord van het onderwerp is aantal: enkelvoud. In spreektaal hoor je zijn, maar in de schrijftaal is is beter.|ben|was',
 'Zowel de docent als de leerlingen ___ (vinden) het nieuwe rooster prettig.|vinden|vindt§Zowel … als … met twee delen: meervoud.|vind|vond',
 'Ieder van de deelnemers ___ (ontvangen) een certificaat.|ontvangt|ontvangen§Ieder is het onderwerp: enkelvoud.|ontvang|ontvangd',
 'De commissie, bestaande uit vijf leden, ___ (vergaderen) maandelijks.|vergadert|vergaderen§Het onderwerp is de commissie: enkelvoud.|vergaderd§Dit is een voltooid deelwoord.|vergader',
 'Wat ___ (betekenen) deze resultaten voor het beleid?|betekenen|betekent§Het onderwerp is deze resultaten (meervoud), dat staat achter de persoonsvorm.|betekend|beteken',
 'Er ___ (zijn) de afgelopen jaren veel onderzoek gedaan.|is|zijn§Onderzoek is enkelvoud.|ben|waren§Het onderwerp onderzoek is enkelvoud, en de zin staat in de voltooide tijd.',
 'Wat ___ (vinden) u van ons voorstel?|vindt|vind§Bij u altijd stam + t, ook na de persoonsvorm.|vinden|vint',
 'Het merendeel van de klachten ___ (gaan) over de wachttijd.|gaat|gaan§Het hoofdwoord is merendeel: enkelvoud.|gaad|ging',
 'uitleg:Zoek het hoofdwoord van het onderwerp: aantal, merendeel en ieder zijn enkelvoud. Bij u altijd stam + t.']);
P(S_('S11.hoofdletters',11,'leestekens','Hoofdletters en afkortingen in formele teksten','Instellingen, wetten en documenten met een eigen naam krijgen een hoofdletter (de Eerste Kamer, de Grondwet). Een algemene verwijzing niet (een kamerlid, de minister van Onderwijs). Afkortingen: zonder punten als je ze als letters uitspreekt (EU, NS, vwo), met punten bij verkorte woorden (bijv., d.w.z., o.a.).',{tag:'hoofdletter'}),[
 'Welke zin is goed?|Het wetsvoorstel ligt bij de Eerste Kamer.|Het wetsvoorstel ligt bij de eerste kamer.§De Eerste Kamer is een instelling met een eigen naam.|Het Wetsvoorstel ligt bij de Eerste Kamer.|Het wetsvoorstel ligt bij de Eerste kamer.',
 'Welke zin is goed?|Een kamerlid stelde vragen aan de minister.|Een Kamerlid stelde vragen aan de Minister.§Minister is een functie zonder naam: kleine letter.|Een kamerlid stelde vragen aan de Minister.|Een Kamerlid stelde vragen aan de minister van onderwijs.',
 'Welke afkorting is goed geschreven?|d.w.z.|dwz§Afkortingen van verkorte woorden krijgen punten.|d.w.z|D.W.Z.',
 'Welke afkorting is goed geschreven?|bijv.|bv|bijv|Bijv.',
 'Welke zin is goed?|Mijn zus zit op het vwo.|Mijn zus zit op het VWO.§Schoolsoorten schrijf je met kleine letters.|Mijn zus zit op het v.w.o.|Mijn zus zit op het Vwo.',
 'Welke zin is goed?|Dit staat in artikel 1 van de Grondwet.|Dit staat in artikel 1 van de grondwet.§De Nederlandse Grondwet is een eigennaam.|Dit staat in Artikel 1 van de Grondwet.|Dit staat in artikel 1 van de Grond Wet.',
 'Welke zin is goed?|De twintigste eeuw was een eeuw van grote veranderingen.|De Twintigste Eeuw was een eeuw van grote veranderingen.§Eeuwen krijgen geen hoofdletter.|De twintigste Eeuw was een eeuw van grote veranderingen.|de twintigste eeuw was een eeuw van grote veranderingen.',
 'uitleg:Eigennamen van instellingen en wetten: hoofdletter. Functies, schoolsoorten en eeuwen: kleine letter.']);
SB(S_('S11.saboteur',11,'werkwoorden','Redigeren op 3F-niveau','Redigeer de tekst als een eindredacteur: werkwoorden, congruentie, lastige woorden en leestekens.',{tag:'dt'}),[
 'Lees het fragment uit een beschouwing.|Kunstmatige intelligentie verandert de arbeidsmarkt ingrijpend. # Een groot aantal beroepen {zullen→zal} veranderen. # Dat betekent niet dat al het werk verdwijnt. # Wel wordt van werknemers verwacht dat zij zich blijven ontwikkelen.|Het hoofdwoord is aantal: enkelvoud, zal.|stijl',
 'Lees het fragment.|De minister heeft het rapport ontvangen. # Hij {bestudeerd→bestudeert} het de komende weken. # Daarna stuurt hij een reactie naar de Tweede Kamer. # Die reactie wordt in het najaar besproken.|Hij + stam + t: bestudeert.|dt',
 'Lees het fragment.|Het debat over de klimaatwet werd {verdaagt→verdaagd}. # Verschillende partijen wilden eerst meer informatie. # De voorzitter stemde daarmee in. # Het debat wordt over twee weken voortgezet.|Voltooid deelwoord: het verdaagde debat, met een d.|kofschip',
 'Lees het fragment.|Zowel de leerlingen als de docent {was→waren} tevreden over de excursie. # Het programma was goed voorbereid. # De gids vertelde boeiend. # Volgend jaar gaat de excursie opnieuw door.|Zowel … als … : meervoud, waren.|stijl',
 'Lees het fragment.|De schrijver gebruikt een {pseudoniem→pseudoniem} om zijn privacy te beschermen. # Zijn roman wordt alom geprezen. # Critici noemen het boek {ambitieus→ambitieus} en {pitoresk→pittoresk}. # Toch weet niemand wie hij is.|Pittoresk: met dubbel t.|klank'].map(x=>x.replace(/\{([^}→]*)→\1\}/g,'$1')));

// ---------- Niveau 12 (vwo 6 / 4F) ----------
sp('S12.lastig',12,'leenwoorden','Moeilijke woorden op 4F-niveau',KAT.LASTIG,[
 'idiosyncrasie|Elke schrijver heeft zijn ~.|idiosyncracie,idiosynkrasie|Met s: idio-syn-cra-sie.','reminiscentie|Het boek is een ~ aan zijn jeugd.|reminissentie,reminiscensie|re-mi-nis-cen-tie.','onomatopee|"Koekoek" is een ~.|onomatopeë,onnomatopee|o-no-ma-to-pee.','cesuur|In de dichtregel valt een ~.|sesuur,cesuure|ce-suur.',
 'connaisseur|Hij is een echte ~ van wijn.|conaisseur,connaiseur|Dubbel n en dubbel s.','perceptie|De ~ van het publiek veranderde.|perseptie,perceptsie|per-cep-tie.','legitiem|Is dat een ~e vraag?|legitim,legietiem|le-gi-tiem.','eufemisme|"Heengaan" is een ~ voor sterven.|eufimisme,eufemism|eu-fe-mis-me.',
 'quasi|Hij deed ~ geïnteresseerd.|kwasi,quasie|Latijn.','sui generis|Dit kunstwerk is ~.|suigeneris,sui-generis|Latijn, los geschreven.','ressort|Dat valt niet onder mijn ~.|resort§Een resort is een vakantieoord.,ressoort|Dubbel s.','exquis|Het diner was ~.|exkies,exquies|Frans, met qu.']);
P(S_('S12.ww',12,'werkwoorden','Werkwoordspelling: de moeilijkste vormen','Op 4F-niveau gaat het om de randgevallen: vormen die zowel persoonsvorm als deelwoord kunnen zijn, het werkwoord in een lange bijzin, Engelse werkwoorden en congruentie bij lastige onderwerpen. Lees de hele zin en bepaal eerst de functie van de vorm.',{tag:'dt',verwar:['S11.ww','S10.ww-lastig']}),[
 'De door de directie ___ (bespreken) maatregelen worden morgen ingevoerd.|besproken|bespraken§Hier is de vorm een voltooid deelwoord dat als bijvoeglijk naamwoord wordt gebruikt.|bespreekte|besprokene',
 'Het aantal klachten dat de afgelopen maand ___ (binnenkomen), is opvallend hoog.|binnenkwam|binnenkwamen§Dat verwijst naar het aantal: enkelvoud.|binnengekomen|binnenkomt',
 'Hij ___ (verwachten) dat de beurs zich snel herstelt.|verwacht|verwachtt§Achter een stam op t komt geen extra t.|verwachtte§De zin staat in de tegenwoordige tijd (herstelt).|verwachten',
 'De gisteren ___ (verwachten) storm bleef uit.|verwachte|verwachtte§Bijvoeglijk gebruikt voltooid deelwoord: verwacht + e.|verwacht|verwachtten',
 'De docent ___ (verwachten) gisteren meer van de klas.|verwachtte|verwachte§Verleden tijd: stam verwacht + te.|verwacht|verwachtten',
 'Wie van jullie ___ (hebben) de opdracht al ingeleverd?|heeft|hebben§Wie is enkelvoud, ook al volgt "van jullie".|hebt|heb',
 'Het ___ (outsourcen) werk bleek duurder dan gedacht.|geoutsourcete|geoutsourcede§De stam eindigt op de klank s: \'t kofschip, -t, + e.|geoutsourcet|outsourcete',
 'Noch de leerlingen noch de docent ___ (weten) waar de sleutel is.|weet|weten§Bij noch … noch … volgt de persoonsvorm het dichtstbijzijnde deel: de docent.|wist|weten zij',
 'uitleg:Bepaal eerst de functie: persoonsvorm (tijd en onderwerp) of voltooid deelwoord (verlengen). Zoek bij een lange zin het echte onderwerp.']);
P(S_('S12.leestekens',12,'leestekens','Interpunctie in complexe zinnen','Op 4F-niveau gebruik je leestekens om betekenis te sturen. Een komma rond een beperkende bijzin verandert de betekenis: "De leerlingen die ziek waren, bleven thuis" (alleen de zieken) tegenover "De leerlingen, die ziek waren, bleven thuis" (alle leerlingen waren ziek).',{tag:'hoofdletter'}),[
 'Welke zin betekent dat <b>alle</b> deelnemers te laat waren?|De deelnemers, die te laat waren, misten de start.|De deelnemers die te laat waren, misten de start.§Zonder komma\'s gaat het alleen om de deelnemers die te laat waren.|De deelnemers die te laat waren misten de start.§Zonder komma\'s is de bijzin beperkend.|De deelnemers die, te laat waren, misten de start.',
 'Welke zin betekent dat <b>alleen sommige</b> boeken beschadigd zijn?|De boeken die beschadigd zijn, worden vervangen.|De boeken, die beschadigd zijn, worden vervangen.§Met komma\'s zijn alle boeken beschadigd.|De boeken die, beschadigd zijn, worden vervangen.|De boeken; die beschadigd zijn, worden vervangen.',
 'Welke zin is het best gepunctueerd?|De conclusie is helder: het beleid werkt niet.|De conclusie is helder; het beleid werkt niet.§Een uitleg of conclusie kondig je aan met een dubbele punt.|De conclusie is helder, het beleid werkt niet.§Twee hoofdzinnen met alleen een komma: dat is een komma-fout.|De conclusie is helder het beleid werkt niet.',
 'Welke zin is goed?|Hij schreef – en dat verbaasde iedereen – een positieve recensie.|Hij schreef, en dat verbaasde iedereen – een positieve recensie.§Gebruik twee dezelfde tekens rond een uitweiding.|Hij schreef – en dat verbaasde iedereen, een positieve recensie.|Hij schreef en dat verbaasde iedereen een positieve recensie.',
 'Welke zin bevat een kommafout?|De vergadering duurde lang, niemand had nog energie.|De vergadering duurde lang; niemand had nog energie.§Een puntkomma tussen twee hoofdzinnen is goed.|De vergadering duurde lang. Niemand had nog energie.|De vergadering duurde lang, zodat niemand nog energie had.',
 'Welke zin is goed?|"Wie wil," zei de voorzitter, "mag nu reageren."|"Wie wil" zei de voorzitter "mag nu reageren."§Een onderbroken citaat krijgt komma\'s rond de aanduiding van de spreker.|"Wie wil," zei de voorzitter, "Mag nu reageren."§Het citaat loopt door: geen hoofdletter.|"Wie wil", zei de voorzitter: "mag nu reageren."',
 'uitleg:Komma\'s rond een bijzin maken hem uitbreidend (geldt voor allen); zonder komma\'s is hij beperkend. Twee hoofdzinnen scheid je niet met alleen een komma.']);
SB(S_('S12.saboteur',12,'werkwoorden','Eindredactie op 4F-niveau','Lees als eindredacteur: controleer werkwoorden, congruentie, interpunctie en woordkeus. De fout is subtiel.',{tag:'dt'}),[
 'Lees het fragment uit een essay.|De vraag of literatuur ons beter maakt, is oud. # Al bij Aristoteles {word→wordt} zij gesteld. # Moderne onderzoekers zijn sceptischer. # Zij wijzen erop dat lezers vooral bevestiging zoeken.|Zij (de vraag) is het onderwerp, achter de persoonsvorm: wordt.|dt',
 'Lees het fragment.|De door de regering {voorgestelde→voorgestelde} hervorming stuit op verzet. # Critici menen dat zij de kloof tussen arm en rijk {vergroot→vergroot}. # Een meerderheid van de Kamer {staan→staat} echter achter het plan. # Het debat belooft spannend te worden.|Het hoofdwoord is meerderheid: enkelvoud, staat.|stijl',
 'Lees het fragment.|In zijn laatste roman {verkend→verkent} de auteur de grenzen van het geheugen. # De verteller weet niet meer wat echt gebeurd is. # Daardoor ontstaat een onbetrouwbaar perspectief. # Het effect is vervreemdend.|De auteur + stam + t: verkent.|dt',
 'Lees het fragment.|Het onderzoek, dat in 2019 {startte→startte}, is inmiddels afgerond. # De onderzoekers {concludeerden→concludeerden} dat het effect klein is. # Toch {word→wordt} het programma voortgezet. # Dat roept vragen op.|Het programma is het onderwerp: wordt.|dt',
 'Lees het fragment.|De {connaiseur→connaisseur} proefde de wijn met gesloten ogen. # Hij noemde het aroma complex maar evenwichtig. # Zijn oordeel was voor de wijnboer van groot belang. # Een positieve recensie kan de verkoop verdubbelen.|Connaisseur: dubbel n en dubbel s.|klank'].map(x=>x.replace(/\{([^}→]*)→\1\}/g,'$1')));
