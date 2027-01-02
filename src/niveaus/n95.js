// ---------- Verbeterronde 3 (11-12): contextopgaven in doorstroomtoetsstijl voor groep 7 en 8 ----------
// In de doorstroomtoets is ongeveer 6 van de 10 rekenopgaven een context. Groep 7 (niveau 5) en groep 8 (niveau 6)
// hadden er weinig. Elke opgave heeft een kaartje of tabel met de gegevens en daaronder één korte vraagzin.
// Geen rekenmachine (t/m niveau 6), getallen zo gekozen dat uitrekenen op papier goed te doen is.
// Laadt na n9.js (bron, bronTabel) en vóór n96.js. Nieuwe leerdoelen tellen voor bestaande accounts pas na oefenen.
const NIEUW_RONDE3_LDS = LDS.length;
const kaart95 = (titel,regels) => bron(titel,regels.map(x=>`<p>${x}</p>`).join(''));

// ---------- Niveau 5 (groep 7, 1F) ----------
L({id:'X5.fietstocht',niv:5,dom:'B',sub:'tabellen',naam:'Contextopgave: de fietsvierdaagse',ctx:true,
  uitleg:'Tel de afstanden van alle dagen bij elkaar op. Tel eerst de hele kilometers en dan de rest.',
  gen(r){ return {k:[r.int(18,32),r.int(18,32),r.int(18,32),r.int(18,32)]} },
  vraag:v=>`${bron('🚲 Fietsvierdaagse',bronTabel(['Dag','Afstand'],['maandag','dinsdag','woensdag','donderdag'].map((d,i)=>[d,v.k[i]+' km'])))}Hoeveel kilometer fietsen ze in de vier dagen samen?`,
  antw:v=>v.k[0]+v.k[1]+v.k[2]+v.k[3], eenheid:'km',
  stappen:v=>[st(`Maandag en dinsdag: ${v.k[0]} + ${v.k[1]} = ${v.k[0]+v.k[1]}`,v.k[0]+v.k[1],'km'),st(`Woensdag en donderdag: ${v.k[2]} + ${v.k[3]} = ${v.k[2]+v.k[3]}`,v.k[2]+v.k[3],'km'),st(`Samen: ${v.k[0]+v.k[1]} + ${v.k[2]+v.k[3]} = ${v.k[0]+v.k[1]+v.k[2]+v.k[3]}`,v.k[0]+v.k[1]+v.k[2]+v.k[3])],
  fouten:v=>[[v.k[0]+v.k[1]+v.k[2],'Je vergat donderdag.'],[v.k[1]+v.k[2]+v.k[3],'Je vergat maandag.'],[Math.max(...v.k)*4,'Niet elke dag is even lang. Tel de dagen echt op.']],
  anders:v=>`Rond eerst af: ongeveer ${v.k.map(x=>Math.round(x/10)*10).join(' + ')}. Je antwoord moet daar dicht bij liggen.`
});
L({id:'X5.tegels',niv:5,dom:'M',sub:'oppervlak',naam:'Contextopgave: tegels voor het terras',ctx:true,
  uitleg:'Een tegel van 50 cm past 2 keer in een meter. Reken uit hoeveel tegels in de lengte en in de breedte passen. Doe die twee keer elkaar.',
  gen(r){ let l,b; do{ l=r.int(3,8); b=r.int(2,6) }while(l===b); return {l,b} },
  vraag:v=>`${kaart95('🧱 Nieuw terras',[`Het terras is <b>${v.l} meter</b> lang en <b>${v.b} meter</b> breed.`,'Een tegel is <b>50 cm</b> bij <b>50 cm</b>.'])}Hoeveel tegels zijn er nodig?`,
  antw:v=>4*v.l*v.b, eenheid:'tegels',
  stappen:v=>[st(`In de lengte: ${v.l} × 2 = ${2*v.l} tegels`,2*v.l,'tegels'),st(`In de breedte: ${v.b} × 2 = ${2*v.b} tegels`,2*v.b,'tegels'),st(`Samen: ${2*v.l} × ${2*v.b} = ${4*v.l*v.b}`,4*v.l*v.b)],
  fouten:v=>[[v.l*v.b,'Dat zijn tegels van 1 bij 1 meter. Deze tegels zijn kleiner.'],[2*v.l*v.b,'Je deed alleen de lengte keer 2. De breedte ook.'],[2*v.l+2*v.b,'Je telde de tegels langs de rand. Het hele terras moet vol.']],
  anders:v=>`Teken het terras op ruitjespapier. Elk hokje is 50 cm. Tel de hokjes.`
});
L({id:'X5.skeelers',niv:5,dom:'V',sub:'procent',naam:'Contextopgave: skeelers in de uitverkoop',ctx:true,
  uitleg:'Reken eerst uit hoeveel euro de korting is. Haal dat bedrag van de oude prijs af.',
  gen(r){ const p=r.pick([40,60,80,120,140,160]),k=r.pick([10,20,25,50]); return {p,k} },
  vraag:v=>`${kaart95('🏷️ Uitverkoop',[`Skeelers kosten <b>${eur(v.p)}</b>.`,`Deze week krijg je <b>${v.k}% korting</b>.`])}Hoeveel euro betaal je nu?`,
  antw:v=>v.p*(100-v.k)/100, eenheid:'€',
  stappen:v=>[st(`${v.k}% van ${eur(v.p)} = ${eur(v.p*v.k/100)}`,v.p*v.k/100,'€'),st(`Je betaalt ${eur(v.p)} − ${eur(v.p*v.k/100)} = ${eur(v.p*(100-v.k)/100)}`,v.p*(100-v.k)/100)],
  fouten:v=>[[v.p*v.k/100,'Dat is de korting. De vraag is wat je nog betaalt.'],[v.p-v.k,`Je haalde ${v.k} euro af. Het is ${v.k} procent.`],[v.p+v.p*v.k/100,'Bij korting wordt het goedkoper, niet duurder.']],
  anders:v=>v.k===25?`25% is een kwart. Deel ${eur(v.p)} door 4. Haal dat eraf.`:v.k===50?'50% is de helft.':`10% is ${eur(v.p/10)}. Doe dat ${v.k/10} keer.`
});
L({id:'X5.legpuzzel',niv:5,dom:'G',sub:'bewerkingen',naam:'Contextopgave: elke avond puzzelen',ctx:true,
  uitleg:'Deel het aantal stukjes door het aantal per avond. Blijft er iets over? Dan heb je nog een avond nodig.',
  gen(r){ let n,a; do{ n=r.pick([500,750,1000]); a=r.pick([40,60,70,80,90]) }while(n%a===0); return {n,a} },
  vraag:v=>`${kaart95('🧩 Legpuzzel',[`De puzzel heeft <b>${duiz(String(v.n))} stukjes</b>.`,`Je legt <b>${v.a} stukjes</b> per avond.`])}Na hoeveel avonden is de puzzel af?`,
  antw:v=>Math.ceil(v.n/v.a), eenheid:'avonden',
  stappen:v=>[st(`${Math.floor(v.n/v.a)} avonden: ${Math.floor(v.n/v.a)} × ${v.a} = ${Math.floor(v.n/v.a)*v.a} stukjes`,Math.floor(v.n/v.a)*v.a,'stukjes'),st(`Er blijven ${v.n%v.a} stukjes over`,v.n%v.a,'stukjes'),st(`Daarvoor heb je nog een avond nodig: ${Math.ceil(v.n/v.a)}`,Math.ceil(v.n/v.a))],
  fouten:v=>[[Math.floor(v.n/v.a),`Dan liggen er nog ${v.n%v.a} stukjes. De puzzel is pas af als alles ligt.`],[v.n%v.a,'Dat zijn de stukjes die overblijven, niet de avonden.'],[Math.round(v.n/v.a/10)*10,'Dat is te ruw geschat. Reken precies.']],
  anders:v=>`Hoeveel stukjes leg je in 10 avonden? Dat is ${10*v.a}. Tel daarna verder.`
});
L({id:'X5.trein',niv:5,dom:'M',sub:'tijd',naam:'Contextopgave: hoe lang duurt de treinreis?',ctx:true,
  uitleg:'Reken eerst door naar het volgende hele uur. Tel dan de rest erbij.',
  gen(r){ const b=r.int(7,16)*60+r.int(31,58),d=r.int(55,110); return {b,d} },
  vraag:v=>`${bron('🚆 Reisplanner',bronTabel(['','Tijd'],[['vertrek',tijdStr(v.b)],['aankomst',tijdStr(v.b+v.d)]]))}Hoeveel minuten duurt de reis?`,
  antw:v=>v.d, eenheid:'minuten',
  stappen:v=>{ const h=Math.ceil(v.b/60)*60; return [st(`Van ${tijdStr(v.b)} tot ${tijdStr(h)}: ${h-v.b} minuten`,h-v.b,'minuten'),st(`Van ${tijdStr(h)} tot ${tijdStr(v.b+v.d)}: ${v.b+v.d-h} minuten`,v.b+v.d-h,'minuten'),st(`Samen: ${h-v.b} + ${v.b+v.d-h} = ${v.d}`,v.d)] },
  fouten:v=>{ const a=Math.floor((v.b+v.d)/60)*100+(v.b+v.d)%60, b=Math.floor(v.b/60)*100+v.b%60; return [[a-b,'Je rekende alsof een uur 100 minuten heeft. Een uur is 60 minuten.'],[v.d-60,'Tel de hele uren nog eens.'],[v.d+60,'Je telde een uur te veel.']] },
  anders:v=>`Tel in stappen op een klok: eerst tot het hele uur, dan per uur, dan de laatste minuten.`
});
L({id:'X5.pannenkoeken',niv:5,dom:'V',sub:'vtabel',naam:'Contextopgave: pannenkoeken bakken',ctx:true,verwar:['V03.recept'],
  uitleg:'Reken eerst uit hoeveel je voor 1 of 2 pannenkoeken nodig hebt. Reken daarna door naar het aantal dat je wilt bakken.',
  gen(r){ const p=r.pick([4,6,8]),g=r.pick([25,50])*p/2; let n; do{ n=r.int(5,20) }while(n%2!==0||n===p); return {p,g,n} },
  vraag:v=>`${kaart95('🥞 Recept',[`Voor <b>${v.p} pannenkoeken</b> heb je <b>${v.g} gram</b> meel nodig.`])}Hoeveel gram meel heb je nodig voor ${v.n} pannenkoeken?`,
  antw:v=>v.g/v.p*v.n, eenheid:'gram',
  tabel:v=>({kop:['pannenkoeken','gram meel'],rijen:[[v.p,v.g],[2,v.g/v.p*2],[v.n,v.g/v.p*v.n]],leeg:[[1,1],[2,1]]}),
  stappen:v=>[st(`2 pannenkoeken: ${v.g} : ${v.p/2} = ${v.g/v.p*2} gram`,v.g/v.p*2,'gram'),st(`${v.n} pannenkoeken: ${v.n/2} × ${v.g/v.p*2} = ${v.g/v.p*v.n}`,v.g/v.p*v.n)],
  fouten:v=>[[v.g+v.n-v.p,`Je telde ${v.n-v.p} gram erbij. Elke pannenkoek kost ${nl(v.g/v.p)} gram.`],[v.g*v.n,`Je deed ${v.g} keer ${v.n}. Dat is voor ${v.n} keer het hele recept.`],[v.g/v.p*(v.n-2),'Tel nog eens hoeveel pannenkoeken het zijn.']],
  anders:v=>`Maak een verhoudingstabel: ${v.p} pannenkoeken → ${v.g} gram. Halveer, en reken dan verder.`
});

// ---------- Niveau 6 (groep 8, 1S) ----------
L({id:'X6.kamp',niv:6,dom:'G',sub:'bewerkingen',naam:'Contextopgave: wat kost het schoolkamp per kind?',ctx:true,
  uitleg:'Deel het totale bedrag door het aantal kinderen. Schat eerst, zodat je weet of je antwoord kan kloppen.',
  gen(r){ const k=r.int(24,32),p=r.int(38,72); return {k,p,t:k*p} },
  vraag:v=>`${kaart95('🏕️ Schoolkamp',[`Het kamp kost in totaal <b>${eur(v.t)}</b>.`,`Er gaan <b>${v.k} kinderen</b> mee.`,'Iedereen betaalt hetzelfde.'])}Hoeveel euro betaalt één kind?`,
  antw:v=>v.p, eenheid:'€',
  stappen:v=>[st(`Schatten: ${eur(v.t)} : ${v.k} is ongeveer ${eur(Math.round(v.t/v.k/10)*10)}`),st(`Precies: ${eur(v.t)} : ${v.k} = ${eur(v.p)}`,v.p),st(`Controle: ${v.k} × ${v.p} = ${v.t}`)],
  fouten:v=>[[v.t-v.k,'Je deed min. Het bedrag moet verdeeld worden.'],[v.p+1,`Controleer: ${v.k} × ${v.p+1} = ${v.k*(v.p+1)}. Dat is te veel.`],[v.p-1,`Controleer: ${v.k} × ${v.p-1} = ${v.k*(v.p-1)}. Dat is te weinig.`]],
  anders:v=>`Probeer: wat is ${v.k} × 50? Is dat te veel of te weinig? Pas je gok aan.`
});
L({id:'X6.kaartschaal',niv:6,dom:'V',sub:'schaal',naam:'Contextopgave: afstand op de fietskaart',ctx:true,verwar:['X7.wandelkaart'],
  uitleg:'Op de kaart staat wat 1 cm in het echt is. Doe dat keer het aantal centimeters. Reken meters om naar kilometers.',
  gen(r){ const s=r.pick([250,500]),c=r.pick([3,4,5,6,7,8,9])+r.pick([0,0.2,0.4,0.6,0.8]); return {s,c} },
  vraag:v=>`${kaart95('🗺️ Fietskaart',[`Op de kaart is <b>1 cm</b> in het echt <b>${v.s} meter</b>.`,`De route is op de kaart <b>${nl(v.c)} cm</b> lang.`])}Hoeveel kilometer is de route in het echt?`,
  antw:v=>rondaf(v.c*v.s/1000,3), eenheid:'km', dec:3,
  tabel:v=>({kop:['cm op de kaart','meter in het echt','kilometer in het echt'],rijen:[[1,v.s,nl(rondaf(v.s/1000,3))],[nl(v.c),nl(rondaf(v.c*v.s,1)),rondaf(v.c*v.s/1000,3)]],leeg:[[1,2]]}),   /* de vraag is in km: het lege vakje ook (ronde 2-1) */
  stappen:v=>[st(`${nl(v.c)} × ${v.s} = ${nl(rondaf(v.c*v.s,1))} meter`,rondaf(v.c*v.s,1),'meter'),st(`${nl(rondaf(v.c*v.s,1))} meter = ${nl(rondaf(v.c*v.s/1000,3))} km`,rondaf(v.c*v.s/1000,3))],
  fouten:v=>[[rondaf(v.c*v.s,1),'Dat is in meters. De vraag is in kilometers.'],[rondaf(v.c*v.s/100,2),'1 km is 1000 meter, niet 100.'],[rondaf(v.c+v.s/1000,3),'Je telde op. Doe keer.']],
  anders:v=>`Bij 4 cm is het ${nl(4*v.s/1000)} km. Hoe ver is het bij ${nl(v.c)} cm?`
});
L({id:'X6.zwemles',niv:6,dom:'G',sub:'breuken',naam:'Contextopgave: wie heeft een zwemdiploma?',ctx:true,
  uitleg:'Deel het aantal kinderen door de noemer. Doe dat keer de teller. Trek dat af van het totaal.',
  gen(r){ const b=r.pick([[3,4],[2,3],[3,5],[5,6],[3,8],[5,8]]); let n; do{ n=b[1]*r.int(2,8) }while(n<20||n>32); return {b,n} },
  vraag:v=>`${kaart95('🏊 Zwemmen',[`In de klas zitten <b>${v.n} kinderen</b>.`,`<b>${v.b[0]}/${v.b[1]}</b> van de kinderen heeft al zwemdiploma C.`])}Hoeveel kinderen hebben diploma C nog niet?`,
  antw:v=>v.n-v.n/v.b[1]*v.b[0], eenheid:'kinderen',
  model:v=>({svg:FIG.balk(Array.from({length:v.b[1]},(_,i)=>({w:1,label:i<v.b[0]?'':'?',k:i<v.b[0]?'a':'zacht'})),v.n+' kinderen'),tekst:`Verdeel de ${v.n} kinderen in ${v.b[1]} gelijke delen.`}),
  stappen:v=>[st(`1/${v.b[1]} deel: ${v.n} : ${v.b[1]} = ${v.n/v.b[1]}`,v.n/v.b[1],'kinderen'),st(`${v.b[0]}/${v.b[1]} deel: ${v.b[0]} × ${v.n/v.b[1]} = ${v.n/v.b[1]*v.b[0]} met diploma`,v.n/v.b[1]*v.b[0],'kinderen'),st(`Zonder diploma: ${v.n} − ${v.n/v.b[1]*v.b[0]} = ${v.n-v.n/v.b[1]*v.b[0]}`,v.n-v.n/v.b[1]*v.b[0])],
  fouten:v=>[[v.n/v.b[1]*v.b[0],'Dat zijn de kinderen mét diploma. De vraag gaat over wie het nog niet heeft.'],[v.n/v.b[1],'Dat is maar één deel.'],[v.n-v.b[0],`Je haalde ${v.b[0]} kinderen af. Het is ${v.b[0]}/${v.b[1]} deel van de klas.`]],
  anders:v=>`Welk deel heeft het nog niet? Dat is ${v.b[1]-v.b[0]}/${v.b[1]}. Reken dat deel van ${v.n} uit.`
});
L({id:'X6.stemmen',niv:6,dom:'V',sub:'procent',naam:'Contextopgave: de klas kiest een uitje',ctx:true,
  uitleg:'Bereken eerst 10% of 1% van het aantal kinderen. Reken daarna door naar het percentage dat je zoekt.',
  gen(r){ const n=r.pick([20,25,30,40]); let p; do{ p=r.pick([10,20,30,40,60,70,80,15,35,45,55,65]) }while((n*p)%100!==0); const u=r.pick(['het pretpark','de dierentuin','het klimbos','het zwembad']); return {n,p,u} },
  vraag:v=>`${kaart95('🗳️ Stemming in de klas',[`<b>${v.n} kinderen</b> hebben gestemd.`,`<b>${v.p}%</b> kiest ${v.u}.`])}Hoeveel kinderen kiezen ${v.u}?`,
  antw:v=>v.n*v.p/100, eenheid:'kinderen',
  tabel:v=>({kop:['procent','kinderen'],rijen:[[100,v.n],[10,v.n/10],[v.p,v.n*v.p/100]],leeg:[[1,1],[2,1]]}),
  stappen:v=>[st(`10% van ${v.n} = ${nl(v.n/10)}`,v.n/10,'kinderen'),st(`${v.p}% = ${nl(v.p/10)} × ${nl(v.n/10)} = ${v.n*v.p/100}`,v.n*v.p/100)],
  fouten:v=>[[v.p,'Dat is het percentage. De vraag is hoeveel kinderen.'],[v.n-v.n*v.p/100,'Dat zijn de kinderen die iets anders kiezen.'],[rondaf(v.n*v.p/10,1),'Kijk nog eens naar 10%. Dat is het aantal gedeeld door 10.']],
  anders:v=>`${v.n} kinderen is 100%. Maak een verhoudingstabel en ga via 10% naar ${v.p}%.`
});
L({id:'X6.cijfers',niv:6,dom:'B',sub:'statistiek',naam:'Contextopgave: welk cijfer heb je nodig?',ctx:true,maxAntw:()=>10,
  uitleg:'Gemiddelde keer het aantal cijfers is het totaal. Haal de cijfers die je al hebt van dat totaal af.',
  gen(r){ let c,g,x; do{ c=[r.int(5,9),r.int(5,9),r.int(5,9)]; g=r.pick([6,7,8]); x=4*g-c[0]-c[1]-c[2] }while(x<4||x>10||c.every(y=>y===g)); return {c,g,x} },
  vraag:v=>`${bron('📝 Cijfers rekenen',bronTabel(['Toets','Cijfer'],[['toets 1',v.c[0]],['toets 2',v.c[1]],['toets 3',v.c[2]],['toets 4','?']]))}Je wilt gemiddeld een ${v.g} voor de vier toetsen. Welk cijfer moet je dan voor toets 4 halen?`,
  antw:v=>v.x,
  stappen:v=>[st(`Totaal nodig: 4 × ${v.g} = ${4*v.g}`,4*v.g),st(`Al gehaald: ${v.c[0]} + ${v.c[1]} + ${v.c[2]} = ${v.c[0]+v.c[1]+v.c[2]}`,v.c[0]+v.c[1]+v.c[2]),st(`Toets 4: ${4*v.g} − ${v.c[0]+v.c[1]+v.c[2]} = ${v.x}`,v.x)],
  fouten:v=>[[v.g,`Dan is het gemiddelde alleen ${v.g} als de andere cijfers ook ${v.g} zijn.`],[v.x<10?v.x+1:v.x-1,'Controleer: tel alle vier de cijfers op en deel door 4.'],[rondaf((v.c[0]+v.c[1]+v.c[2])/3,1),'Dat is het gemiddelde van de eerste drie toetsen.']],
  anders:v=>`Probeer een cijfer voor toets 4. Tel alle vier op en deel door 4. Is het ${v.g}?`
});
L({id:'X6.moestuin',niv:6,dom:'M',sub:'oppervlak',naam:'Contextopgave: gaas rond de moestuin',ctx:true,verwar:['X7.hek'],
  uitleg:'De omtrek is twee keer de lengte plus twee keer de breedte. Bij de poort komt geen gaas, dus die meters gaan eraf.',
  gen(r){ const l=r.pick([6,7,8,9,10])+r.pick([0,0.5]),b=r.pick([3,4,5])+r.pick([0,0.5]),p=r.pick([1,1.5]); return {l,b,p} },
  vraag:v=>`${kaart95('🥕 Moestuin',[`De tuin is een rechthoek van <b>${nl(v.l)} m</b> bij <b>${nl(v.b)} m</b>.`,`Er komt gaas omheen, behalve bij de poort van <b>${nl(v.p)} m</b>.`])}Hoeveel meter gaas is er nodig?`,
  antw:v=>rondaf(2*v.l+2*v.b-v.p,2), eenheid:'m', dec:1,
  stappen:v=>[st(`Omtrek: ${nl(v.l)} + ${nl(v.b)} + ${nl(v.l)} + ${nl(v.b)} = ${nl(2*v.l+2*v.b)} m`,2*v.l+2*v.b,'m'),st(`Zonder poort: ${nl(2*v.l+2*v.b)} − ${nl(v.p)} = ${nl(2*v.l+2*v.b-v.p)}`,rondaf(2*v.l+2*v.b-v.p,2))],
  fouten:v=>[[rondaf(2*v.l+2*v.b,2),'Dat is de hele omtrek. Bij de poort komt geen gaas.'],[rondaf(v.l+v.b-v.p,2),'Je telde maar twee zijden. Een rechthoek heeft er vier.'],[rondaf(v.l*v.b,2),'Dat is de oppervlakte. Gaas gaat om de rand heen.']],
  anders:v=>`Loop in gedachten om de tuin heen. Tel elke zijde op. Haal de poort eraf.`
});

// foute antwoorden: nooit gelijk aan het goede antwoord, geen dubbele; nieuw voor bestaande accounts pas na oefenen
LDS.slice(NIEUW_RONDE3_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,11,9);
  if(l.fouten&&l.antw){ const f=l.fouten; l.fouten=v=>{ const a=l.antw(v); return f(v).filter((x,i,al)=>isFinite(x[0])&&x[0]>0&&Math.abs(x[0]-a)>1e-9&&al.findIndex(y=>Math.abs(y[0]-x[0])<1e-9)===i) } } });
