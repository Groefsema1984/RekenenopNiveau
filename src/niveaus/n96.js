// ---------- Verbeterronde 2 (11-12): contextopgaven aan de randen van de leerlijn ----------
// Groep 5 en 6 (niveau 3-4): korte contextopgaven met een kaartje, hoogstens 12 woorden per zin. Opgaven met een
// verhouding hebben een tabel, zodat het schema (schema.js) bij verhaalsommen ook in groep 5-6 verschijnt.
// Havo/vwo (niveau 9-12): 3F-contexten met rente, snelheid, samengestelde grootheden, index en grafieken.
// Laadt na n9.js (bron, bronTabel) en vóór n97.js. Nieuwe leerdoelen tellen voor bestaande accounts pas na oefenen.
const NIEUW_RONDE2_LDS = LDS.length;
const kaart96 = (titel,regels) => bron(titel,regels.map(x=>`<p>${x}</p>`).join(''));

// ---------- Niveau 3 (groep 5) ----------
L({id:'X3.zakgeld',niv:3,dom:'V',sub:'vtabel',naam:'Contextopgave: zakgeld sparen',ctx:true,verwar:['V03.recept'],
  uitleg:'Elke week komt er hetzelfde bedrag bij. Doe het bedrag keer het aantal weken.',
  gen(r){ return {e:r.pick([2,3,4,5]),w:r.pick([3,4,6,7,8,9])} },
  vraag:v=>`${kaart96('🐷 Spaarpot',[`Je krijgt <b>${eur(v.e)}</b> zakgeld per week.`,'Je spaart alles op.'])}Hoeveel euro heb je na ${v.w} weken?`,
  antw:v=>v.e*v.w, eenheid:'€',
  tabel:v=>({kop:['weken','euro'],rijen:[[1,v.e],[v.w,v.e*v.w]],leeg:[[1,1]]}),
  stappen:v=>[st(`1 week: ${eur(v.e)}`),st(`${v.w} weken: ${v.w} × ${v.e} = ${v.e*v.w}`,v.e*v.w)],
  fouten:v=>[[v.e+v.w,'Je telde op. Elke week komt er '+v.e+' euro bij. Doe keer.'],[v.e*(v.w-1),'Tel nog eens hoeveel weken het zijn.'],[v.e*(v.w+1),'Je telde een week te veel.']],
  anders:v=>`Tel in sprongen van ${v.e}: ${v.e}, ${2*v.e}, ${3*v.e} … Doe ${v.w} sprongen.`
});
L({id:'X3.bussen',niv:3,dom:'G',sub:'bewerkingen',naam:'Contextopgave: bussen voor het schoolreisje',ctx:true,
  uitleg:'Deel het aantal kinderen door het aantal plekken in een bus. Blijft er iets over? Dan heb je nog een bus nodig.',
  gen(r){ let k,p; do{ p=r.pick([20,25,30,40]); k=r.int(45,190) }while(k%p===0); return {k,p} },
  vraag:v=>`${kaart96('🚌 Schoolreisje',[`Er gaan <b>${v.k} kinderen</b> mee.`,`In één bus passen <b>${v.p} kinderen</b>.`])}Hoeveel bussen zijn er nodig?`,
  antw:v=>Math.ceil(v.k/v.p), eenheid:'bussen',
  stappen:v=>[st(`${Math.floor(v.k/v.p)} bussen: ${Math.floor(v.k/v.p)} × ${v.p} = ${Math.floor(v.k/v.p)*v.p} kinderen`,Math.floor(v.k/v.p)*v.p,'kinderen'),st(`Er blijven ${v.k%v.p} kinderen over`,v.k%v.p,'kinderen'),st(`Die hebben ook een bus nodig: ${Math.ceil(v.k/v.p)} bussen`,Math.ceil(v.k/v.p))],
  fouten:v=>[[Math.floor(v.k/v.p),`Dan blijven er ${v.k%v.p} kinderen thuis. Zij hebben ook een bus nodig.`],[v.k-v.p,'Je deed min. Kijk hoe vaak '+v.p+' in '+v.k+' past.'],[v.k%v.p,'Dat zijn de kinderen die overblijven, niet het aantal bussen.']],
  anders:v=>`Tel in sprongen van ${v.p}: ${v.p}, ${2*v.p}, ${3*v.p} … Wanneer heb je ${v.k} of meer?`
});
L({id:'X3.wisselgeld',niv:3,dom:'M',sub:'tijd',naam:'Contextopgave: wisselgeld bij de snackbar',ctx:true,
  uitleg:'Tel eerst op wat je koopt. Haal dat bedrag van je geld af.',
  gen(r){ const a=r.pick([1.5,2,2.5,3]),b=r.pick([0.5,1,1.25,1.75]); return {a,b,g:a+b<=4.5?5:10} },
  vraag:v=>`${bron('🍟 Snackbar',bronTabel(['Wat','Prijs'],[['patat',eur(v.a,true)],['drinken',eur(v.b,true)]]))}Je koopt patat en drinken. Je betaalt met ${eur(v.g)}. Hoeveel krijg je terug?`,
  antw:v=>rondaf(v.g-v.a-v.b,2), eenheid:'€',
  stappen:v=>[st(`Samen: ${eur(v.a,true)} + ${eur(v.b,true)} = ${eur(v.a+v.b,true)}`,v.a+v.b),st(`Terug: ${eur(v.g)} − ${eur(v.a+v.b,true)} = ${eur(v.g-v.a-v.b,true)}`,rondaf(v.g-v.a-v.b,2))],
  fouten:v=>[[v.a+v.b,'Dat moet je betalen. De vraag is hoeveel je terugkrijgt.'],[rondaf(v.g-v.a,2),'Je vergat het drinken.'],[rondaf(v.g-v.b,2),'Je vergat de patat.']],
  anders:v=>`Tel op vanaf ${eur(v.a+v.b,true)} tot ${eur(v.g)}. Hoeveel moet je erbij doen?`
});
L({id:'X3.film',niv:3,dom:'M',sub:'tijd',naam:'Contextopgave: welke film duurt langer?',ctx:true,
  uitleg:'Reken eerst uit hoe lang elke film duurt. Een uur is 60 minuten, een half uur 30, een kwartier 15. Haal daarna de korte film van de lange af.',
  gen(r){ const [fa,fb]=r.shuffle(['De Draak','Ruimtereis','Het Bos','Piratenschip']).slice(0,2); let da,db; do{ da=r.pick([90,105,120,135,150]); db=r.pick([60,75,90,105]) }while(da<=db||da-db===90);
    const ba=r.pick([13,14])*60+r.pick([0,30]), bb=r.pick([15,16])*60+r.pick([0,30]); return {fa,fb,da,db,ba,bb,eerst:r.ja()} },
  vraag:v=>{ const rij=[[v.fa,tijdStr(v.ba),tijdStr(v.ba+v.da)],[v.fb,tijdStr(v.bb),tijdStr(v.bb+v.db)]]; return `${bron('🎬 Bioscoop',bronTabel(['Film','Begint','Klaar'],v.eerst?rij:rij.reverse()))}Hoeveel minuten duurt ${v.fa} langer dan ${v.fb}?` },
  antw:v=>v.da-v.db, eenheid:'minuten',
  stappen:v=>[st(`${v.fa}: van ${tijdStr(v.ba)} tot ${tijdStr(v.ba+v.da)} is ${v.da} minuten`,v.da),st(`${v.fb}: van ${tijdStr(v.bb)} tot ${tijdStr(v.bb+v.db)} is ${v.db} minuten`,v.db),st(`${v.da} − ${v.db} = ${v.da-v.db}`,v.da-v.db)],
  fouten:v=>[[v.da,`Zo lang duurt ${v.fa} in totaal. De vraag is hoeveel langer.`],[v.da+v.db,'Je telde de films bij elkaar op. Haal de korte van de lange af.'],[(v.da-v.db)/60*100,'Een uur heeft 60 minuten, niet 100.'],[v.db,`Zo lang duurt ${v.fb}. De vraag is het verschil.`]],
  anders:v=>`Tel bij elke film in stappen van een kwartier. Vergelijk dan de twee tijden.`
});
L({id:'X3.pizza',niv:3,dom:'G',sub:'breuken',naam:'Contextopgave: stukken pizza',ctx:true,
  uitleg:'Verdeel de stukken in gelijke groepjes. Bij een kwart maak je 4 groepjes, bij de helft 2.',
  gen(r){ const n=r.pick([8,12,16]),b=r.pick([[1,2,'de helft'],[1,4,'een kwart'],[3,4,'drie kwart']]); return {n,b} },
  vraag:v=>`${kaart96('🍕 Pizza',[`De pizza is in <b>${v.n} stukken</b> gesneden.`,`Jij eet <b>${v.b[2]}</b> van de pizza.`])}Hoeveel stukken eet jij?`,
  antw:v=>v.n/v.b[1]*v.b[0], eenheid:'stukken',
  stappen:v=>[st(`${v.n} stukken in ${v.b[1]} groepjes: ${v.n} : ${v.b[1]} = ${v.n/v.b[1]}`,v.n/v.b[1],'stukken'),st(`${v.b[0]} groepje${v.b[0]>1?'s':''}: ${v.b[0]} × ${v.n/v.b[1]} = ${v.n/v.b[1]*v.b[0]}`,v.n/v.b[1]*v.b[0])],
  fouten:v=>[[v.b[1],`Dat is het aantal groepjes. Hoeveel stukken zitten in ${v.b[0]===1?'één groepje':v.b[0]+' groepjes'}?`],[v.n-v.n/v.b[1]*v.b[0],'Dat zijn de stukken die overblijven.'],[v.n/2,'Dat is de helft. Kijk goed welk deel jij eet.']],
  model:v=>({svg:FIG.balk(Array.from({length:v.b[1]},(_,i)=>({w:1,label:'',k:i<v.b[0]?'a':'zacht'})),v.n+' stukken'),tekst:`Verdeel de ${v.n} stukken in ${v.b[1]} gelijke groepjes.`}),
  anders:v=>`Leg ${v.n} stukjes papier neer. Verdeel ze over ${v.b[1]} borden. Hoeveel liggen er op ${v.b[0]} ${v.b[0]===1?'bord':'borden'}?`
});
L({id:'X3.sporten',niv:3,dom:'B',sub:'tabellen',naam:'Contextopgave: welke sport kiest de klas?',ctx:true,
  uitleg:'Zoek de twee sporten in de tabel. Haal het kleinste getal van het grootste af.',
  gen(r){ const s=['voetbal','hockey','zwemmen','turnen']; let n,i,j; do{ n=s.map(()=>r.int(2,12)); i=r.int(0,3); j=r.int(0,3) }while(i===j||n[i]===n[j]); return {s,n,i,j} },
  vraag:v=>`${bron('📋 Sport in onze klas',bronTabel(['Sport','Kinderen'],v.s.map((x,k)=>[x,v.n[k]])))}Hoeveel kinderen meer kiezen ${v.n[v.i]>v.n[v.j]?v.s[v.i]:v.s[v.j]} dan ${v.n[v.i]>v.n[v.j]?v.s[v.j]:v.s[v.i]}?`,
  antw:v=>Math.abs(v.n[v.i]-v.n[v.j]), eenheid:'kinderen',
  stappen:v=>[st(`${v.s[v.i]}: ${v.n[v.i]}, ${v.s[v.j]}: ${v.n[v.j]}`),st(`${Math.max(v.n[v.i],v.n[v.j])} − ${Math.min(v.n[v.i],v.n[v.j])} = ${Math.abs(v.n[v.i]-v.n[v.j])}`,Math.abs(v.n[v.i]-v.n[v.j]))],
  fouten:v=>[[v.n[v.i]+v.n[v.j],'Je telde op. Hoeveel meer vind je met min.'],[Math.max(v.n[v.i],v.n[v.j]),'Dat is het aantal bij één sport. De vraag is hoeveel meer.'],[Math.abs(v.n[v.i]-v.n[v.j])+1,'Reken het verschil nog eens na.']],
  anders:v=>`Tel verder vanaf ${Math.min(v.n[v.i],v.n[v.j])} tot ${Math.max(v.n[v.i],v.n[v.j])}. Hoeveel stappen zijn dat?`
});

// ---------- Niveau 4 (groep 6) ----------
L({id:'X4.sap',niv:4,dom:'V',sub:'vtabel',naam:'Contextopgave: pakjes sap kopen',ctx:true,verwar:['V04.verhouding'],
  uitleg:'Reken eerst uit wat één pakje kost. Doe dat daarna keer het aantal pakjes dat je wilt.',
  gen(r){ const p=r.pick([0.4,0.5,0.6,0.75,0.8]),a=r.pick([2,3,4]); let b; do{ b=r.int(5,9) }while(b===a); return {p,a,b} },
  vraag:v=>`${kaart96('🛒 Supermarkt',[`<b>${v.a} pakjes</b> sap kosten samen <b>${eur(v.a*v.p,true)}</b>.`])}Hoeveel kosten ${v.b} pakjes sap?`,
  antw:v=>rondaf(v.b*v.p,2), eenheid:'€',
  tabel:v=>({kop:['pakjes','euro'],rijen:[[v.a,rondaf(v.a*v.p,2)],[1,v.p],[v.b,rondaf(v.b*v.p,2)]],leeg:[[2,1]]}),
  stappen:v=>[st(`1 pakje: ${eur(v.a*v.p,true)} : ${v.a} = ${eur(v.p,true)}`,v.p),st(`${v.b} pakjes: ${v.b} × ${eur(v.p,true)} = ${eur(v.b*v.p,true)}`,rondaf(v.b*v.p,2))],
  fouten:v=>[[rondaf(v.a*v.p*v.b,2),`Je deed de prijs van ${v.a} pakjes keer ${v.b}. Reken eerst uit wat 1 pakje kost.`],[rondaf(v.a*v.p+(v.b-v.a),2),'Je telde het aantal extra pakjes bij de prijs op. Reken met de prijs per pakje.'],[v.p,'Dat is de prijs van 1 pakje.']],
  anders:v=>`Maak een tabel: ${v.a} pakjes → ${eur(v.a*v.p,true)}. 1 pakje → ? ${v.b} pakjes → ?`
});
L({id:'X4.moestuin',niv:4,dom:'M',sub:'oppervlak',naam:'Contextopgave: de moestuin van de school',ctx:true,verwar:['M1.rechthoek'],
  uitleg:'Reken eerst de oppervlakte uit: lengte keer breedte, in vierkante meter (m²). Doe dat daarna keer het aantal plantjes per m².',
  gen(r){ return {l:r.int(3,9),b:r.int(2,6),z:r.pick([2,3,4])} },
  vraag:v=>`${kaart96('🥕 Moestuin',[`Het tuintje is <b>${v.l} m</b> lang en <b>${v.b} m</b> breed.`,`Op elke m² komen <b>${v.z} plantjes</b>.`])}Hoeveel plantjes passen er in het tuintje?`,
  antw:v=>v.l*v.b*v.z, eenheid:'plantjes',
  tabel:v=>({kop:['m²','plantjes'],rijen:[[1,v.z],[v.l*v.b,v.l*v.b*v.z]],leeg:[[1,1]]}),
  stappen:v=>[st(`Oppervlakte: ${v.l} × ${v.b} = ${v.l*v.b} m²`,v.l*v.b,'m²'),st(`Plantjes: ${v.l*v.b} × ${v.z} = ${v.l*v.b*v.z}`,v.l*v.b*v.z)],
  fouten:v=>[[v.l*v.b,'Dat zijn de vierkante meters. Op elke m² komen '+v.z+' plantjes.'],[2*(v.l+v.b)*v.z,'Je rekende met de rand (omtrek). Het hele tuintje wordt beplant.'],[(v.l+v.b)*v.z,'Lengte en breedte doe je keer elkaar, niet plus.']],
  anders:v=>`Teken het tuintje op ruitjespapier: ${v.l} hokjes lang en ${v.b} breed. Elk hokje is 1 m².`
});
L({id:'X4.rondjes',niv:4,dom:'M',sub:'eenheden',naam:'Contextopgave: rondjes om het park',ctx:true,
  uitleg:'Reken eerst alles uit in meters. 1000 meter is 1 kilometer.',
  gen(r){ return {m:r.pick([250,500,750,1500]),n:r.int(2,6)} },
  vraag:v=>`${kaart96('🏃 Sponsorloop',[`Eén rondje om het park is <b>${v.m} meter</b>.`,`Jij loopt <b>${v.n} rondjes</b>.`])}Hoeveel kilometer loop je?`,
  antw:v=>v.m*v.n/1000, eenheid:'km', dec:2,
  stappen:v=>[st(`${v.n} × ${v.m} m = ${v.m*v.n} m`,v.m*v.n,'m'),st(`${v.m*v.n} m = ${nl(v.m*v.n/1000)} km`,v.m*v.n/1000)],
  fouten:v=>[[v.m*v.n,'Dat is in meters. Reken om naar kilometer.'],[v.m*v.n/100,'1 kilometer is 1000 meter, niet 100.'],[v.m/1000,'Dat is maar één rondje.']],
  anders:v=>`Vier rondjes van 250 m is 1000 m = 1 km. Hoeveel meter loop jij? Hoeveel keer 1000 is dat?`
});
L({id:'X4.sparen',niv:4,dom:'G',sub:'bewerkingen',naam:'Contextopgave: sparen voor een spel',ctx:true,
  uitleg:'Kijk hoeveel weken je nodig hebt. Is het na een week nog niet genoeg? Dan spaar je nog een week.',
  gen(r){ let p,w; do{ p=r.pick([25,30,35,40,45,50,60]); w=r.pick([4,6,7,8]) }while(p%w===0); return {p,w,s:r.pick(['spel','skateboard','boek','bal'])} },
  vraag:v=>`${kaart96('💰 Sparen',[`Een ${v.s} kost <b>${eur(v.p)}</b>.`,`Je spaart <b>${eur(v.w)}</b> per week.`])}Na hoeveel weken heb je genoeg geld?`,
  antw:v=>Math.ceil(v.p/v.w), eenheid:'weken',
  stappen:v=>[st(`${Math.floor(v.p/v.w)} weken: ${Math.floor(v.p/v.w)} × ${v.w} = ${Math.floor(v.p/v.w)*v.w} euro, nog te weinig`,Math.floor(v.p/v.w)*v.w,'euro'),st(`${Math.ceil(v.p/v.w)} weken: ${Math.ceil(v.p/v.w)*v.w} euro, genoeg`,Math.ceil(v.p/v.w))],
  fouten:v=>[[Math.floor(v.p/v.w),`Na ${Math.floor(v.p/v.w)} weken heb je ${eur(Math.floor(v.p/v.w)*v.w)}. Dat is nog te weinig.`],[v.p-v.w,'Je deed min. Kijk hoe vaak '+v.w+' in '+v.p+' past.'],[v.p*v.w,'Je deed keer. Kijk hoe vaak '+v.w+' in '+v.p+' past.']],
  anders:v=>`Tel per week: ${v.w}, ${2*v.w}, ${3*v.w} … Wanneer heb je ${v.p} of meer?`
});
L({id:'X4.plattegrond',niv:4,dom:'V',sub:'schaal',naam:'Contextopgave: afstand op de plattegrond',ctx:true,verwar:['V03.kaart'],
  uitleg:'Elke centimeter op de plattegrond is in het echt even ver. Doe het aantal centimeters keer de echte afstand van 1 cm.',
  gen(r){ return {s:r.pick([20,25,50,100]),c:r.int(3,12),pl:r.pick(['de ingang naar de apen','het restaurant naar de leeuwen','de speeltuin naar de olifanten'])} },
  vraag:v=>`${kaart96('🦁 Plattegrond van de dierentuin',[`1 cm op de plattegrond is <b>${v.s} m</b> in het echt.`,`Van ${v.pl} is <b>${v.c} cm</b>.`])}Hoeveel meter loop je in het echt?`,
  antw:v=>v.s*v.c, eenheid:'m',
  tabel:v=>({kop:['cm op de kaart','meter echt'],rijen:[[1,v.s],[v.c,v.s*v.c]],leeg:[[1,1]]}),
  stappen:v=>[st(`1 cm is ${v.s} m`),st(`${v.c} cm is ${v.c} × ${v.s} = ${v.s*v.c} m`,v.s*v.c)],
  fouten:v=>[[v.s+v.c,'Je telde op. Elke centimeter is '+v.s+' meter. Doe keer.'],[v.s*v.c*100,'Je antwoord moet in meters. Doe niet nog eens keer 100.'],[v.c,'Dat is de afstand op de plattegrond.']],
  anders:v=>`Maak een tabel: 1 cm → ${v.s} m, 2 cm → ${2*v.s} m … Ga door tot ${v.c} cm.`
});
L({id:'X4.bieb',niv:4,dom:'B',sub:'grafieken',naam:'Contextopgave: boeken lenen in de bieb',ctx:true,
  uitleg:'Zoek de staaf van de maand. Kijk naar de bovenkant van de staaf. Lees het getal af aan de kant.',
  gen(r){ const m=['jan','feb','mrt','apr','mei']; const w=m.map(()=>r.int(2,9)*10); return {m,w,i:r.int(0,4)} },
  vraag:v=>`${bron('📚 Geleende boeken door onze klas',FIG.staaf(v.m,v.w,{ymax:100,ys:10,yl:'boeken'}))}Hoeveel boeken leende de klas in ${['januari','februari','maart','april','mei'][v.i]}?`,
  antw:v=>v.w[v.i], eenheid:'boeken',
  stappen:v=>[st(`Staaf van ${['januari','februari','maart','april','mei'][v.i]} komt tot ${v.w[v.i]}`,v.w[v.i])],
  fouten:v=>[[v.w[v.i]/10,'Elke lijn is 10 boeken, niet 1.'],[v.w[(v.i+1)%5]===v.w[v.i]?v.w[v.i]+10:v.w[(v.i+1)%5],'Dat is de staaf van een andere maand.'],[v.w[v.i]+10,'Kijk precies naar de bovenkant van de staaf.']],
  anders:v=>`Leg je liniaal langs de bovenkant van de staaf. Welk getal staat aan de kant?`
});

// ---------- Niveau 9-12 (3F, havo/vwo) ----------
L({id:'X9.spaarrente',niv:9,dom:'V',sub:'groei',naam:'Contextopgave: rente op je spaarrekening',rm:true,ctx:true,dec:2,
  uitleg:'Bij rente per jaar groeit het bedrag elk jaar met hetzelfde percentage. De groeifactor is 1 + rente/100.',
  gen(r){ return {b:r.pick([500,800,1200,2500]),p:r.pick([1.5,2,2.5,3]),j:r.pick([2,3,5])} },
  vraag:v=>`${bron('🏦 Spaarrekening Jongeren',`<p>Rente: ${nl(v.p)}% per jaar, elk jaar bijgeschreven</p><p class="bronvoet">Gratis bankpas · Opnemen wanneer je wilt</p>`)}Je zet ${eur(v.b)} op deze rekening en neemt ${v.j} jaar niets op. Hoeveel staat er na ${v.j} jaar op? Rond af op centen.`,
  antw:v=>rondaf(v.b*Math.pow(1+v.p/100,v.j),2), eenheid:'€',
  stappen:v=>[st(`Groeifactor: 1 + ${nl(v.p)}/100 = ${nl(1+v.p/100)}`,1+v.p/100,''),st(`${eur(v.b)} × ${nl(1+v.p/100)}${SUP(v.j)} ≈ ${eur(v.b*Math.pow(1+v.p/100,v.j),true)}`,rondaf(v.b*Math.pow(1+v.p/100,v.j),2))],
  fouten:v=>[[rondaf(v.b*(1+v.p/100*v.j),2),'Dat is enkelvoudige rente. Vanaf jaar 2 krijg je ook rente over de rente.'],[rondaf(v.b*v.p/100*v.j,2),'Dat is alleen de rente. Tel het beginbedrag erbij.'],[rondaf(v.b*Math.pow(1+v.p/100,v.j-1),2),`Je rekende met ${v.j-1} jaar.`]],
  anders:v=>`Reken jaar voor jaar: ${eur(v.b)} × ${nl(1+v.p/100)} = …, en dat weer × ${nl(1+v.p/100)}. Doe dat ${v.j} keer.`
});
L({id:'X9.fietssnelheid',niv:9,dom:'V',sub:'schaal',naam:'Contextopgave: gemiddelde snelheid van een fietstocht',rm:true,ctx:true,dec:1,verwar:['M4.snelheid'],
  uitleg:'Snelheid in km per uur = afstand in km gedeeld door de tijd in uren. Reken de minuten eerst om naar uren.',
  gen(r){ const t=r.pick([30,40,45,50,75,90]),s=r.pick([12,15,18,20,24]); return {t,s,a:rondaf(s*t/60,1)} },
  vraag:v=>`${bron('🚴 Sportapp',bronTabel(['Afstand','Tijd','Hoogtemeters'],[[nl(v.a)+' km',v.t+' min','35 m']]))}Wat was je gemiddelde snelheid in km per uur? Rond af op 1 decimaal.`,
  antw:v=>rondaf(v.a/(v.t/60),1), eenheid:'km/u',
  stappen:v=>[st(`${v.t} min = ${v.t} : 60 = ${nl(rondaf(v.t/60,4))} uur`,rondaf(v.t/60,4),'uur'),st(`${nl(v.a)} : ${nl(rondaf(v.t/60,4))} ≈ ${nl(rondaf(v.a/(v.t/60),1))} km/u`,rondaf(v.a/(v.t/60),1))],
  fouten:v=>[[rondaf(v.a/v.t,1),'Dat is km per minuut. Reken om naar km per uur.'],[rondaf(v.a/(v.t/100),1),'Een uur heeft 60 minuten, niet 100.'],[rondaf(v.t/v.a,1),'Andersom: afstand gedeeld door tijd.']],
  anders:v=>`Hoeveel km fiets je in 1 minuut? ${nl(v.a)} : ${v.t}. Doe dat keer 60 voor een uur.`
});
L({id:'X9.leden',niv:9,dom:'V',sub:'pverandering',naam:'Contextopgave: groei van de sportclub',rm:true,ctx:true,dec:1,verwar:['V06.procentstijging'],
  uitleg:'Procentuele verandering = (nieuw − oud) : oud × 100%.',
  gen(r){ let o,n; do{ o=r.int(30,90)*10; n=o+r.int(-15,30)*10 }while(n===o||n<100); return {o,n,c:r.pick(['hockeyclub','voetbalclub','zwemvereniging','tennisclub'])} },
  vraag:v=>`${bron('📰 Uit de lokale krant',`<p>De ${v.c} had vorig jaar ${v.o} leden. Dit jaar zijn het er ${v.n}.</p><p class="bronvoet">Contributie dit jaar: € 185 per jaar</p>`)}Met hoeveel procent is het aantal leden veranderd? Gebruik een min-teken bij een daling. Rond af op 1 decimaal.`,
  antw:v=>rondaf((v.n-v.o)/v.o*100,1), eenheid:'%', negatief:true,
  stappen:v=>[st(`Verschil: ${v.n} − ${v.o} = ${v.n-v.o}`,v.n-v.o,''),st(`${v.n-v.o} : ${v.o} × 100 ≈ ${nl(rondaf((v.n-v.o)/v.o*100,1))}%`,rondaf((v.n-v.o)/v.o*100,1))],
  fouten:v=>[[rondaf((v.n-v.o)/v.n*100,1),'Deel door het oude aantal, niet door het nieuwe.'],[v.n-v.o,'Dat is het verschil in leden, nog geen procent.'],[rondaf(v.n/v.o*100,1),'Dat is het nieuwe aantal als percentage van het oude. Haal er 100 af.']],
  anders:v=>`Oud = 100%. Hoeveel procent is ${v.n} van ${v.o}? Wat is het verschil met 100%?`
});
L({id:'X10.dichtheid',niv:10,dom:'V',sub:'schaal',naam:'Contextopgave: bevolkingsdichtheid',rm:true,ctx:true,verwar:['M4.snelheid'],
  uitleg:'Bevolkingsdichtheid = aantal inwoners gedeeld door de oppervlakte in km². Het antwoord is in inwoners per km².',
  gen(r){ return {g:r.pick(['Duinwijk','Bosveen']),i:r.int(120,980)*100,o:r.int(12,140)} },   // verzonnen gemeenten: geen feiten die verouderen
  vraag:v=>`${bron('🗺️ '+v.g+' in cijfers',bronTabel(['Inwoners','Oppervlakte','Aantal scholen'],[[nl(v.i),v.o+' km²','ongeveer 15']]))}Bereken de bevolkingsdichtheid van ${v.g}. Rond af op hele inwoners per km².`,
  antw:v=>Math.round(v.i/v.o), eenheid:'inwoners per km²',
  stappen:v=>[st(`${nl(v.i)} : ${v.o} ≈ ${nl(Math.round(v.i/v.o))} inwoners per km²`,Math.round(v.i/v.o))],
  fouten:v=>[[rondaf(v.o/v.i,4),'Andersom: inwoners gedeeld door oppervlakte.'],[v.i*v.o,'Je moet delen, niet keer doen.'],[Math.round(v.i/v.o/1000),'Reken niet om naar duizenden.']],
  anders:v=>`Als alle inwoners eerlijk over de ${v.o} km² verdeeld worden: hoeveel wonen er dan op 1 km²?`
});
L({id:'X10.lening',niv:10,dom:'V',sub:'groei',naam:'Contextopgave: een lening met rente',rm:true,ctx:true,dec:2,
  uitleg:'Bij een lening groeit je schuld als je niets terugbetaalt. De groeifactor per jaar is 1 + rente/100.',
  gen(r){ return {b:r.pick([1000,1500,2000,3000]),p:r.pick([5,6,8,10]),j:r.pick([2,3,4])} },
  vraag:v=>`${bron('💳 Lening voor een scooter',`<p>Lening: ${eur(v.b)} · Rente ${v.p}% per jaar</p><p class="bronvoet">Je betaalt pas terug na ${v.j} jaar · Afsluitkosten: geen</p>`)}Je betaalt in de tussentijd niets terug. Hoeveel moet je na ${v.j} jaar in totaal terugbetalen? Rond af op centen.`,
  antw:v=>rondaf(v.b*Math.pow(1+v.p/100,v.j),2), eenheid:'€',
  stappen:v=>[st(`Groeifactor ${nl(1+v.p/100)} per jaar`,1+v.p/100,''),st(`${eur(v.b)} × ${nl(1+v.p/100)}${SUP(v.j)} ≈ ${eur(v.b*Math.pow(1+v.p/100,v.j),true)}`,rondaf(v.b*Math.pow(1+v.p/100,v.j),2))],
  fouten:v=>[[rondaf(v.b*(1+v.p/100*v.j),2),'Je rekende elk jaar rente over alleen het beginbedrag. De rente komt ook over de rente.'],[rondaf(v.b*Math.pow(1+v.p/100,v.j)-v.b,2),'Dat is alleen de rente. De lening zelf moet je ook terugbetalen.'],[rondaf(v.b*(1+v.p/100),2),'Dat is na 1 jaar.']],
  anders:v=>`Jaar 1: ${eur(v.b)} × ${nl(1+v.p/100)}. Jaar 2: dat bedrag weer × ${nl(1+v.p/100)}. Ga door tot jaar ${v.j}.`
});
L({id:'X10.contract',niv:10,dom:'B',sub:'formules',naam:'Contextopgave: welk energiecontract is goedkoper?',rm:true,ctx:true,
  uitleg:'Schrijf voor elk contract een formule: kosten = vast bedrag + prijs per kWh × aantal kWh. Zet de formules gelijk.',
  gen(r){ let a,b,p,q,x; do{ a=r.pick([5,6,8,10]); b=a+r.pick([4,6,8,10]); p=r.pick([0.3,0.32,0.34,0.36]); q=rondaf(p-r.pick([0.02,0.04,0.05]),2); x=(b-a)/(p-q) }while(Math.abs(x-Math.round(x))>1e-9); return {a,b,p,q,x:Math.round(x)} },
  vraag:v=>`${bron('⚡ Twee contracten',bronTabel(['','Vast per maand','Per kWh'],[['Contract A',eur(v.a),eur(v.p,true)],['Contract B',eur(v.b),eur(v.q,true)]])+'<p class="bronvoet">Beide contracten: groene stroom, maandelijks opzegbaar</p>')}Bij hoeveel kWh per maand kosten beide contracten precies evenveel?`,
  antw:v=>v.x, eenheid:'kWh',
  stappen:v=>[st(`A: ${nl(v.a)} + ${nl(v.p)}x, B: ${nl(v.b)} + ${nl(v.q)}x`),st(`Verschil vast: ${v.b-v.a}, verschil per kWh: ${nl(rondaf(v.p-v.q,2))}`,rondaf(v.p-v.q,2),''),st(`x = ${v.b-v.a} : ${nl(rondaf(v.p-v.q,2))} = ${v.x}`,v.x)],
  fouten:v=>[[rondaf((v.b-v.a)/(v.p+v.q),1),'Je moet het verschil in prijs per kWh nemen, niet de som.'],[rondaf((v.a+v.b)/(v.p-v.q),1),'Neem het verschil van de vaste bedragen, niet de som.'],[v.b-v.a,'Dat is het verschil in vaste kosten. Deel nog door het verschil per kWh.']],
  anders:v=>`Contract B kost per maand ${eur(v.b-v.a)} meer vast, maar per kWh ${eur(rondaf(v.p-v.q,2),true)} minder. Na hoeveel kWh is dat voordeel ${eur(v.b-v.a)}?`
});
L({id:'X11.index',niv:11,dom:'V',sub:'pverandering',naam:'Contextopgave: prijsindex',rm:true,ctx:true,dec:2,
  uitleg:'Een indexcijfer vergelijkt met een basisjaar (index 100). Nieuwe prijs = oude prijs × nieuwe index : oude index.',
  gen(r){ const [w,p]=r.pick([['een brood',2.5],['een bioscoopkaartje',12],['een fietsband',18],['een paar sportschoenen',80]]); return {i1:r.pick([100,104,110]),i2:r.pick([118,124,128,133]),p,w} },
  vraag:v=>`${bron('📈 Prijsindex (2020 = 100)',bronTabel(['Jaar','2020','2022','2026'],[['Index',100,v.i1,v.i2]]))}In 2022 kostte ${v.w} ${eur(v.p,true)}. De prijs stijgt mee met de index. Wat kost het in 2026? Rond af op centen.`,
  antw:v=>rondaf(v.p*v.i2/v.i1,2), eenheid:'€',
  stappen:v=>[st(`Prijs 2026 = ${eur(v.p,true)} × ${v.i2} : ${v.i1}`),st(`${eur(v.p,true)} × ${v.i2} = ${eur(v.p*v.i2,true)}`,rondaf(v.p*v.i2,2)),st(`${eur(v.p*v.i2,true)} : ${v.i1} ≈ ${eur(v.p*v.i2/v.i1,true)}`,rondaf(v.p*v.i2/v.i1,2))], // eerst keer, dan delen: geen afgeronde factor (checkronde 17-12)
  fouten:v=>[[rondaf(v.p*v.i2/100,2),'Je rekende vanaf 2020. Het bedrag hoort bij 2022: deel door de index van 2022.'],[rondaf(v.p*(1+(v.i2-v.i1)/100),2),'Indexpunten zijn geen procenten. Reken met de verhouding van de indexcijfers.'],[rondaf(v.p+v.i2-v.i1,2),'Je telde de indexpunten op bij de prijs.']],
  anders:v=>`Maak een verhoudingstabel: index ${v.i1} → ${eur(v.p,true)}, index ${v.i2} → ?`
});
L({id:'X11.pomp',niv:11,dom:'M',sub:'inhoud',naam:'Contextopgave: een zwembad vullen',rm:true,ctx:true,dec:1,verwar:['M8.zwembad'],
  uitleg:'Reken de inhoud uit in m³. 1 m³ = 1000 liter. Deel daarna door wat de pomp per minuut geeft.',
  gen(r){ return {l:r.pick([10,12,15,20]),b:r.pick([5,6,8]),d:r.pick([1.2,1.4,1.5]),p:r.pick([200,250,400,500])} },
  fig:v=>FIG.doos(v.l,v.b,v.d,v.l+' m',v.b+' m',nl(v.d)+' m'),   /* schets (ronde 28-12) */
  vraag:v=>`${bron('🏊 Buitenbad',`<p>Bassin: ${v.l} m lang, ${v.b} m breed, overal ${nl(v.d)} m diep</p><p>Pomp: ${v.p} liter per minuut</p><p class="bronvoet">Watertemperatuur 24 °C · Open van mei tot september</p>`)}Het bad is leeg. Hoeveel uur duurt het om het helemaal te vullen? Rond af op 1 decimaal.`,
  antw:v=>rondaf(v.l*v.b*v.d*1000/v.p/60,1), eenheid:'uur',
  stappen:v=>[st(`Inhoud: ${v.l} × ${v.b} × ${nl(v.d)} = ${nl(v.l*v.b*v.d)} m³ = ${nl(v.l*v.b*v.d*1000)} liter`,v.l*v.b*v.d*1000,'liter'),st(`${nl(v.l*v.b*v.d*1000)} : ${v.p} = ${nl(rondaf(v.l*v.b*v.d*1000/v.p,1))} minuten`,rondaf(v.l*v.b*v.d*1000/v.p,1),'minuten'),st(`: 60 ≈ ${nl(rondaf(v.l*v.b*v.d*1000/v.p/60,1))} uur`,rondaf(v.l*v.b*v.d*1000/v.p/60,1))],
  fouten:v=>[[rondaf(v.l*v.b*v.d*1000/v.p,1),'Dat is in minuten. Deel door 60 voor uren.'],[rondaf(v.l*v.b*v.d/v.p/60,4),'1 m³ is 1000 liter. Reken de inhoud eerst om naar liters.'],[rondaf(v.l*v.b*v.d*100/v.p/60,1),'1 m³ is 1000 liter, niet 100.']],
  anders:v=>`Hoeveel liter pompt de pomp in een uur? ${v.p} × 60. Hoeveel van die uren passen in het bad?`
});
L({id:'X11.huizen',niv:11,dom:'B',sub:'statistiek',naam:'Contextopgave: mediaan en gemiddelde huizenprijs',rm:true,ctx:true,verwar:['B3.mediaan'],
  uitleg:'De mediaan is het middelste getal als je alles op volgorde zet. Het gemiddelde is alles opgeteld, gedeeld door het aantal.',
  gen(r){ const p=Array.from({length:6},()=>r.int(28,52)*10000); p.push(r.int(110,180)*10000); return {p:r.shuffle(p)} },
  vraag:v=>`${bron('🏠 Verkochte huizen in een straat',bronTabel(['Huis','A','B','C','D','E','F','G'],[['Prijs (× € 1000)',...v.p.map(x=>x/1000)]]))}Hoeveel euro verschillen het gemiddelde en de mediaan? Rond af op hele euro’s.`,
  antw:v=>{ const s=v.p.slice().sort((a,b)=>a-b); return Math.abs(Math.round(s[3]-s.reduce((a,b)=>a+b,0)/7)) }, eenheid:'€',
  stappen:v=>{ const s=v.p.slice().sort((a,b)=>a-b),g=s.reduce((a,b)=>a+b,0)/7; return [st(`Op volgorde: middelste (4e) = ${eur(s[3])}`,s[3]),st(`Gemiddelde: ${eur(s.reduce((a,b)=>a+b,0))} : 7 ≈ ${eur(Math.round(g))}`,Math.round(g)),st(`Verschil ≈ ${eur(Math.abs(Math.round(s[3]-g)))}`,Math.abs(Math.round(s[3]-g)))] },
  fouten:v=>{ const s=v.p.slice().sort((a,b)=>a-b),g=s.reduce((a,b)=>a+b,0)/7; return [[Math.abs(Math.round(v.p[3]-g)),'Zet de prijzen eerst op volgorde. De mediaan is het middelste getal daarvan.'],[Math.abs(Math.round(s[3]/1000-g/1000)),'De prijzen staan in duizenden euro’s. Je antwoord moet in euro’s.'],[Math.round(g),'Dat is het gemiddelde. De vraag is het verschil met de mediaan.']] },
  anders:v=>`Eén huis is veel duurder dan de rest. Dat trekt het gemiddelde omhoog, maar de mediaan niet. Reken beide uit en trek ze van elkaar af.`
});
L({id:'X12.afschrijving',niv:12,dom:'V',sub:'groei',naam:'Contextopgave: waardedaling van een auto',rm:true,ctx:true,
  uitleg:'Daalt iets elk jaar met hetzelfde percentage, dan is de groeifactor 1 − daling/100. Doe die factor tot de macht het aantal jaren.',
  gen(r){ return {w:r.pick([18000,24000,30000,36000]),p:r.pick([12,15,18,20]),j:r.pick([3,4,5])} },
  vraag:v=>`${bron('🚗 Waarde van een tweedehands auto',`<p>Nieuwprijs: ${eur(v.w)}</p><p>Waardedaling: ${v.p}% per jaar, ten opzichte van de waarde van het jaar ervoor</p><p class="bronvoet">Wegenbelasting: € 74 per maand</p>`)}Wat is de auto na ${v.j} jaar waard? Rond af op hele euro’s.`,
  antw:v=>Math.round(v.w*Math.pow(1-v.p/100,v.j)), eenheid:'€',
  stappen:v=>[st(`Groeifactor: 1 − ${v.p}/100 = ${nl(1-v.p/100)}`,1-v.p/100,''),st(`${eur(v.w)} × ${nl(1-v.p/100)}${SUP(v.j)} ≈ ${eur(Math.round(v.w*Math.pow(1-v.p/100,v.j)))}`,Math.round(v.w*Math.pow(1-v.p/100,v.j)))],
  fouten:v=>[[Math.round(v.w*(1-v.p/100*v.j)),`Je haalde ${v.j} keer ${v.p}% van de nieuwprijs af. De daling gaat elk jaar over de waarde van het jaar ervoor.`],[Math.round(v.w*Math.pow(v.p/100,v.j)),`Het percentage dat overblijft is ${100-v.p}%, niet ${v.p}%.`],[Math.round(v.w*Math.pow(1-v.p/100,v.j-1)),`Je rekende met ${v.j-1} jaar.`]],
  anders:v=>`Elk jaar blijft ${100-v.p}% over. Reken jaar voor jaar: × ${nl(1-v.p/100)}, ${v.j} keer.`
});
L({id:'X12.maquette',niv:12,dom:'M',sub:'oppervlak',naam:'Contextopgave: oppervlakte op een bouwtekening',rm:true,ctx:true,dec:2,verwar:['M4.plattegrond'],
  uitleg:'Bij schaal 1 : n worden lengtes n keer zo groot. Oppervlaktes worden dan n × n keer zo groot.',
  gen(r){ return {n:r.pick([50,100,200]),a:r.pick([12,18,24,30,45])} },
  vraag:v=>`${bron('📐 Bouwtekening woonkamer',`<p>Schaal 1 : ${v.n}</p><p>Oppervlakte van de kamer op de tekening: ${v.a} cm²</p><p class="bronvoet">Plafondhoogte 2,6 m · Vloerverwarming</p>`)}Hoeveel m² is de woonkamer in het echt?`,
  antw:v=>rondaf(v.a*v.n*v.n/10000,2), eenheid:'m²',
  stappen:v=>[st(`Lengtes × ${v.n}, oppervlakte × ${v.n} × ${v.n} = ${nl(v.n*v.n)}`,v.n*v.n,''),st(`${v.a} × ${nl(v.n*v.n)} = ${nl(v.a*v.n*v.n)} cm²`,v.a*v.n*v.n,'cm²'),st(`${nl(v.a*v.n*v.n)} cm² = ${nl(rondaf(v.a*v.n*v.n/10000,2))} m² (1 m² = 10 000 cm²)`,rondaf(v.a*v.n*v.n/10000,2))],
  fouten:v=>[[rondaf(v.a*v.n/10000,4),`Je deed alleen × ${v.n}. Voor oppervlakte is dat × ${v.n} × ${v.n}.`],[rondaf(v.a*v.n*v.n/100,2),'1 m² is 10 000 cm², niet 100 cm².'],[rondaf(v.a*v.n/100,2),`Oppervlakte wordt ${v.n} × ${v.n} keer zo groot, niet ${v.n} keer.`]],
  anders:v=>`Stel de kamer is op de tekening een rechthoek van bijvoorbeeld 4 cm × ${nl(v.a/4)} cm. Hoe lang zijn die zijden echt in meters? Reken dan de oppervlakte uit.`
});
L({id:'X12.taxi',niv:12,dom:'B',sub:'formules',naam:'Contextopgave: taxitarief uit twee ritten',rm:true,ctx:true,dec:2,verwar:['B4.formuleterug'],
  uitleg:'Bij een lineair verband is de prijs per km het hellingsgetal: verschil in prijs : verschil in km. Het starttarief vind je door terug te rekenen.',
  gen(r){ const s=r.pick([3,3.5,4,4.5]),k=r.pick([1.8,2.2,2.5,2.9]); let a,b; do{ a=r.int(3,8); b=r.int(10,25) }while(b-a<4); return {s,k,a,b} },
  vraag:v=>`${bron('🚕 Twee taxiritten',bronTabel(['Rit','Afstand','Prijs'],[['Rit 1',v.a+' km',eur(v.s+v.k*v.a,true)],['Rit 2',v.b+' km',eur(v.s+v.k*v.b,true)]])+'<p class="bronvoet">Prijs = starttarief + vast bedrag per km · Fooi niet inbegrepen</p>')}Hoeveel is het starttarief van deze taxi?`,
  antw:v=>v.s, eenheid:'€',
  stappen:v=>[st(`Per km: (${eur(v.s+v.k*v.b,true)} − ${eur(v.s+v.k*v.a,true)}) : (${v.b} − ${v.a}) = ${eur(v.k,true)}`,v.k),st(`Start: ${eur(v.s+v.k*v.a,true)} − ${v.a} × ${eur(v.k,true)} = ${eur(v.s,true)}`,v.s)],
  fouten:v=>[[v.k,'Dat is de prijs per km. Het starttarief is wat je betaalt bij 0 km.'],[rondaf((v.s+v.k*v.a)/v.a,2),'Je deelde de prijs door de afstand. Daar zit het starttarief nog in.'],[rondaf(v.s+v.k*v.a-v.k,2),`Je haalde maar 1 km af. Rit 1 was ${v.a} km.`]],
  anders:v=>`Rit 2 is ${v.b-v.a} km langer dan rit 1. Hoeveel duurder is hij? Dan weet je de prijs per km. Reken daarna rit 1 terug naar 0 km.`
});

// foute antwoorden: nooit gelijk aan het goede antwoord, geen dubbele; nieuw voor bestaande accounts pas na oefenen
LDS.slice(NIEUW_RONDE2_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,11,6);
  if(l.fouten&&l.antw){ const f=l.fouten; l.fouten=v=>{ const a=l.antw(v); return f(v).filter((x,i,al)=>isFinite(x[0])&&(x[0]>0||l.negatief)&&Math.abs(x[0]-a)>1e-9&&al.findIndex(y=>Math.abs(y[0]-x[0])<1e-9)===i) } } });
