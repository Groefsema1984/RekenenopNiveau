// ---------- Doorgroei naar 1S en 2F: contextopgaven in eenvoudige taal (10-12) ----------
// Voor leerlingen die rekenen wel kunnen, maar vastlopen op lange teksten (vmbo-2F-traject, eind groep 8 naar 1S).
// Regels (kort:true, gecontroleerd in tools/controleer.js): de informatie staat in een kaartje (bron),
// de vraag zelf is kort: hoogstens 12 woorden per zin. Eén handeling per zin, geen bijzinnen, geen overbodige info.
// Laadt na n9.js (bron, bronTabel) en vóór n98.js; model-helpers uit n98.js worden pas bij het maken van een vraag gebruikt.
const NIEUW_KORT_LDS = LDS.length;
const kaartje = (titel,regels) => bron(titel,regels.map(x=>`<p>${x}</p>`).join(''));

// ---------- Niveau 6 (1S, groep 8) ----------
L({id:'X6.prijskaart',niv:6,dom:'V',sub:'procent',naam:'Contextopgave: korting op het prijskaartje',ctx:true,kort:true,verwar:['V06.procentvan'],
  uitleg:'Reken eerst de korting uit. Haal die daarna van de prijs af.',
  gen(r){ let p,k; do{ p=r.pick([30,40,50,60,80,120]); k=r.pick([10,20,25,30,50]) }while(p*k%100!==0); return {p,k,ding:r.pick(['hoodie','sporttas','spijkerbroek','koptelefoon'])} },
  vraag:v=>`${kaartje('🏷️ Sportwinkel',[`${v.ding[0].toUpperCase()+v.ding.slice(1)}: <b>${eur(v.p)}</b>`,`Nu <b>${v.k}% korting</b>`])}Hoeveel betaal je nu voor de ${v.ding}?`,
  antw:v=>v.p*(100-v.k)/100, eenheid:'€',
  stappen:v=>[st(`${v.k}% van ${eur(v.p)} = ${eur(v.p*v.k/100)}`,v.p*v.k/100),st(`${eur(v.p)} − ${eur(v.p*v.k/100)} = ${eur(v.p*(100-v.k)/100)}`,v.p*(100-v.k)/100)],
  fouten:v=>[[v.p*v.k/100,'Dat is de korting. Haal die nog van de prijs af.'],[v.p-v.k,`Je haalde ${v.k} euro eraf. Het is ${v.k} procent.`],[v.p*(100+v.k)/100,'Korting maakt de prijs lager, niet hoger.']],
  model:v=>procentModel(v.k,v.p,'euro'),
  anders:v=>`Reken eerst 10% uit: ${eur(v.p)} : 10 = ${eur(v.p/10)}. Hoeveel keer 10% is ${v.k}%?`
});
L({id:'X6.bijbaan',niv:6,dom:'M',sub:'tijd',naam:'Contextopgave: loon voor je bijbaan',ctx:true,kort:true,
  uitleg:'Reken eerst uit hoeveel uur je werkt. Doe dat aantal uur keer het loon per uur.',
  gen(r){ const u=r.pick([6,7,8]),b=r.pick([8*60+30,9*60,9*60+30,12*60+30]),d=r.pick([3,3.5,4,4.5,5]); return {u,b,d,e:b+d*60} },
  vraag:v=>`${kaartje('🛒 Bijbaan in de supermarkt',[`Loon: <b>${eur(v.u)} per uur</b>`,`Zaterdag werk je van <b>${tijdStr(v.b)}</b> tot <b>${tijdStr(v.e)}</b>.`])}Hoeveel verdien je op zaterdag?`,
  antw:v=>v.u*v.d, eenheid:'€',
  stappen:v=>[st(`Van ${tijdStr(v.b)} tot ${tijdStr(v.e)} is ${nl(v.d)} uur`,v.d,'uur'),st(`${nl(v.d)} × ${eur(v.u)} = ${eur(v.u*v.d)}`,v.u*v.d)],
  fouten:v=>[[v.u*(Math.floor(v.e/60)-Math.floor(v.b/60)),'Je telde alleen de hele uren op de klok. Tel de minuten ook mee.'],[v.u*Math.floor(v.d),'Tel het halve uur ook mee.'],[v.u*(v.d+1),'Tel de uren nog eens. Je telde er één te veel.'],[v.u*(v.d-1),'Tel de uren nog eens. Je telde er één te weinig.'],[v.u+v.d,'Doe het aantal uren keer het loon, niet plus.']],
  anders:v=>`Tel in stappen van een uur vanaf ${tijdStr(v.b)}. Hoeveel stappen heb je nodig tot ${tijdStr(v.e)}?`
});

// ---------- Niveau 7 (1S → 2F) ----------
L({id:'X7.btw',niv:7,dom:'V',sub:'procent',naam:'Contextopgave: btw op de bon',rm:true,ctx:true,kort:true,verwar:['V1.procent'],
  uitleg:'Btw komt bovenop de prijs. Met btw betaal je 121%. Reken dus: prijs × 1,21.',
  gen(r){ return {p:r.pick([20,30,40,45,60,80,120]),w:r.pick(['Fietsenmaker','Telefoonwinkel','Laptopreparatie'])} },
  vraag:v=>`${bron('🧾 '+v.w,bronTabel(['Wat','Bedrag'],[['Reparatie zonder btw',eur(v.p)],['Btw 21%','?']]))}Hoeveel betaal je in totaal, met btw?`,
  antw:v=>rondaf(v.p*1.21,2), eenheid:'€',
  stappen:v=>[st(`21% van ${eur(v.p)} = ${eur(v.p*0.21,true)}`,rondaf(v.p*0.21,2)),st(`${eur(v.p)} + ${eur(v.p*0.21,true)} = ${eur(v.p*1.21,true)}`,rondaf(v.p*1.21,2))],
  fouten:v=>[[rondaf(v.p*0.21,2),'Dat is alleen de btw. Tel de prijs er nog bij.'],[v.p+21,'Btw is 21 procent, niet 21 euro.'],[rondaf(v.p/1.21,2),'Deze prijs is zonder btw. Er moet dus iets bij.']],
  anders:v=>`Zonder btw is 100%. Met btw is 100% + 21% = 121%. Reken ${eur(v.p)} × 1,21.`
});
L({id:'X7.voordeel',niv:7,dom:'V',sub:'vtabel',naam:'Contextopgave: welk pak is het voordeligst?',rm:true,ctx:true,kort:true,
  uitleg:'Reken per pak uit wat één stuk kost. Deel de prijs door het aantal. Het laagste bedrag is het voordeligst.',
  gen(r){ const per=r.shuffle([0.55,0.6,0.65]),n=[4,6,12]; return {n,per,ding:r.pick([['blikjes','blikje'],['pakjes drinken','pakje'],['repen','reep']])} },
  vraag:v=>`${bron('🛒 In de aanbieding',bronTabel(['Pak','Prijs'],v.n.map((n,i)=>[`${n} ${v.ding[0]}`,eur(n*v.per[i],true)])))}Welk pak is het voordeligst per ${v.ding[1]}?`,
  opties:v=>{ const lo=Math.min(...v.per); return v.n.map((n,i)=>[`${n} ${v.ding[0]}`,v.per[i]===lo,`Hier kost één ${v.ding[1]} ${eur(v.per[i],true)}. Dat is meer dan ${eur(lo,true)}.`]) },
  stappen:v=>v.n.map((n,i)=>st(`${eur(n*v.per[i],true)} : ${n} = ${eur(v.per[i],true)} per ${v.ding[1]}`,v.per[i],'€')),
  anders:v=>`Een groot pak is niet altijd voordeliger. Deel bij elk pak de prijs door het aantal ${v.ding[0]}.`
});
L({id:'X7.terras',niv:7,dom:'M',sub:'oppervlak',naam:'Contextopgave: tegels voor het terras',ctx:true,kort:true,verwar:['M1.rechthoek'],
  uitleg:'Reken uit hoeveel tegels er in de lengte passen en hoeveel in de breedte. Doe die twee keer elkaar.',
  gen(r){ return {l:r.pick([3,4,5,6]),b:r.pick([2,3,4]),t:r.pick([[50,2],[25,4]])} },
  vraag:v=>`${kaartje('🧱 Bouwmarkt',[`Terrastegel: <b>${v.t[0]} cm × ${v.t[0]} cm</b>`,`Je terras is <b>${v.l} m</b> lang en <b>${v.b} m</b> breed.`])}Hoeveel tegels heb je nodig?`,
  antw:v=>v.l*v.t[1]*v.b*v.t[1], eenheid:'tegels',
  stappen:v=>[st(`In ${v.l} m passen ${v.l} × ${v.t[1]} = ${v.l*v.t[1]} tegels`,v.l*v.t[1],'tegels'),st(`In ${v.b} m passen ${v.b} × ${v.t[1]} = ${v.b*v.t[1]} tegels`,v.b*v.t[1],'tegels'),st(`${v.l*v.t[1]} × ${v.b*v.t[1]} = ${v.l*v.t[1]*v.b*v.t[1]}`,v.l*v.t[1]*v.b*v.t[1])],
  fouten:v=>[[v.l*v.b,'Dat is het aantal vierkante meters. Er past meer dan één tegel in 1 m².'],[v.l*v.b*v.t[1],`Langs 1 meter passen ${v.t[1]} tegels. Dat geldt voor de lengte én de breedte.`],[2*(v.l+v.b)*v.t[1],'Dat zijn de tegels langs de rand. Het hele terras moet vol.']],
  anders:v=>`Teken 1 m² als vierkant. Hoeveel tegels van ${v.t[0]} cm passen erin? Doe dat keer ${v.l*v.b} m².`
});
L({id:'X7.wandelkaart',niv:7,dom:'V',sub:'schaal',naam:'Contextopgave: afstand op de wandelkaart',rm:true,ctx:true,kort:true,verwar:['V04.schaal'],
  uitleg:'Bij schaal 1 : 25.000 is 1 cm op de kaart 25.000 cm echt. Dat is 250 meter.',
  gen(r){ return {c:r.pick([4,6,8,10,12,14,18])} },
  vraag:v=>`${kaartje('🗺️ Wandelkaart',['Schaal <b>1 : 25.000</b>',`De route is op de kaart <b>${v.c} cm</b> lang.`])}Hoeveel kilometer is de route echt?`,
  antw:v=>v.c*0.25, eenheid:'km',
  stappen:v=>[st('1 cm op de kaart = 25.000 cm = 250 m',250,'m'),st(`${v.c} × 250 m = ${v.c*250} m`,v.c*250,'m'),st(`${v.c*250} m = ${nl(v.c*0.25)} km`,v.c*0.25)],
  fouten:v=>[[v.c*25000,'Dat is in centimeter. Reken om naar kilometer.'],[v.c*250,'Dat is in meter. 1 km = 1000 m.'],[v.c*2.5,'Let op de nullen. 1 cm is 250 m. Dat is 0,25 km.']],
  anders:v=>`Maak een tabel. Kaart 1 cm → echt 250 m. Kaart ${v.c} cm → echt ? m. Reken daarna om naar km.`
});
L({id:'X7.glazen',niv:7,dom:'M',sub:'inhoud',naam:'Contextopgave: glazen vullen',ctx:true,kort:true,verwar:['M4.inhoudmaten'],
  uitleg:'Reken de liters eerst om naar milliliter. 1 liter = 1000 ml. Deel daarna door de inhoud van één glas.',
  gen(r){ const [L_,g]=r.pick([[1,200],[1,250],[1.5,250],[1.5,300],[2,200],[2,250]]); return {L:L_,g,n:r.pick([1,2,3])} },
  vraag:v=>`${kaartje('🥤 Verjaardag',[`Je hebt <b>${v.n} ${v.n===1?'fles':'flessen'}</b> limonade van <b>${nl(v.L)} liter</b>.`,`Een glas is <b>${v.g} ml</b>.`])}Hoeveel glazen kun je vullen?`,
  antw:v=>v.n*v.L*1000/v.g, eenheid:'glazen',
  stappen:v=>[st(`${v.n} × ${nl(v.L)} liter = ${nl(v.n*v.L)} liter = ${v.n*v.L*1000} ml`,v.n*v.L*1000,'ml'),st(`${v.n*v.L*1000} : ${v.g} = ${v.n*v.L*1000/v.g}`,v.n*v.L*1000/v.g)],
  fouten:v=>[[v.L*1000/v.g,`Dat is voor één fles. Je hebt er ${v.n}.`],[rondaf(v.n*v.L*100/v.g,2),'1 liter is 1000 ml, niet 100 ml.'],[rondaf(v.n*v.L*10000/v.g,0),'1 liter is 1000 ml, niet 10.000 ml.']],
  anders:v=>`Hoeveel glazen van ${v.g} ml gaan er in 1 liter (1000 ml)? Doe dat keer ${nl(v.n*v.L)}.`
});
L({id:'X7.fietshuur',niv:7,dom:'B',sub:'formules',naam:'Contextopgave: fiets huren',ctx:true,kort:true,verwar:['B2.woordformule'],
  uitleg:'Het vaste bedrag betaal je één keer. Het bedrag per uur doe je keer het aantal uren. Tel die twee op.',
  gen(r){ return {vast:r.pick([3,4,5,6]),u:r.pick([2,2.5,3]),h:r.pick([2,3,4,5,6])} },
  vraag:v=>`${kaartje('🚲 Fietsverhuur',[`Prijs = <b>${eur(v.vast)}</b> + <b>${eur(v.u,v.u%1!==0)} per uur</b>`])}Je huurt een fiets voor ${v.h} uur. Wat betaal je?`,
  antw:v=>v.vast+v.u*v.h, eenheid:'€',
  stappen:v=>[st(`Per uur: ${v.h} × ${eur(v.u,v.u%1!==0)} = ${eur(v.u*v.h)}`,v.u*v.h),st(`Plus het vaste bedrag: ${eur(v.u*v.h)} + ${eur(v.vast)} = ${eur(v.vast+v.u*v.h)}`,v.vast+v.u*v.h)],
  fouten:v=>[[(v.vast+v.u)*v.h,`De ${eur(v.vast)} betaal je maar één keer.`],[v.u*v.h,`Vergeet het vaste bedrag van ${eur(v.vast)} niet.`],[v.vast*v.h+v.u,'Je hebt de bedragen omgedraaid. Alleen het bedrag per uur gaat keer de uren.']],
  anders:v=>`Maak een tabel: 1 uur, 2 uur, 3 uur … Begin bij ${eur(v.vast)} en tel steeds ${eur(v.u,v.u%1!==0)} erbij.`
});

// ---------- Niveau 8 (2F, vmbo-eindniveau) ----------
L({id:'X8.score',niv:8,dom:'V',sub:'procent',naam:'Contextopgave: hoeveel procent goed?',rm:true,ctx:true,kort:true,dec:1,verwar:['V2.procent'],
  uitleg:'Deel het aantal goed door het totaal. Doe daarna keer 100.',
  gen(r){ const t=r.pick([20,25,40,50,80]); return {t,g:r.int(Math.ceil(t*0.5),t-1),vak:r.pick(['wiskunde','aardrijkskunde','biologie','Engels'])} },
  vraag:v=>`${bron('📝 Uitslag toets '+v.vak,bronTabel(['Vragen','Goed'],[[v.t,v.g]]))}Hoeveel procent van de vragen had je goed?${rondaf(v.g/v.t*100,1)!==v.g/v.t*100?' Rond af op 1 decimaal.':''}`,
  antw:v=>rondaf(v.g/v.t*100,1), eenheid:'%',
  stappen:v=>[st(`${v.g} : ${v.t} = ${nl(rondaf(v.g/v.t,4))}`,rondaf(v.g/v.t,4),''),...(rondaf(v.g/v.t*100,1)!==v.g/v.t*100?[st(`${nl(rondaf(v.g/v.t,4))} × 100 = ${nl(v.g/v.t*100,2)}%`,v.g/v.t*100),st(`Afgerond op 1 decimaal: ${nl(rondaf(v.g/v.t*100,1))}%`,rondaf(v.g/v.t*100,1))]:[st(`${nl(rondaf(v.g/v.t,4))} × 100 = ${nl(rondaf(v.g/v.t*100,1))}%`,rondaf(v.g/v.t*100,1))])],
  fouten:v=>[[rondaf((v.t-v.g)/v.t*100,1),'Dat is het percentage fout.'],[v.g,'Dat is het aantal goed, nog geen procent.'],[rondaf(v.t/v.g*100,1),'Andersom: deel het aantal goed door het totaal.']],
  anders:v=>`Maak een tabel. ${v.t} vragen = 100%. Hoeveel procent is 1 vraag? En ${v.g} vragen?`
});
L({id:'X8.verbruik',niv:8,dom:'V',sub:'vtabel',naam:'Contextopgave: hoe zuinig is de scooter?',rm:true,ctx:true,kort:true,verwar:['V2.vtabel'],
  uitleg:'Je zoekt het aantal kilometer op 1 liter. Deel de kilometers door de liters.',
  gen(r){ return {k:r.pick([30,35,40,45,50]),l:r.pick([3,4,4.5,5,6])} },
  vraag:v=>`${kaartje('🛵 Scooter',[`Gereden: <b>${nl(v.k*v.l)} km</b>`,`Getankt: <b>${nl(v.l)} liter</b> benzine`])}Hoeveel kilometer rijdt de scooter op 1 liter?`,
  antw:v=>v.k, eenheid:'km',
  stappen:v=>[st(`${nl(v.k*v.l)} km : ${nl(v.l)} liter = ${v.k} km per liter`,v.k)],
  fouten:v=>[[rondaf(v.l/(v.k*v.l),3),'Andersom: deel de kilometers door de liters.'],[rondaf(v.k*v.l*v.l,1),'Je moet delen, niet keer doen.'],[rondaf(v.k*v.l-v.l,1),'Min doen helpt hier niet. Deel de kilometers door de liters.']],
  anders:v=>`Maak een tabel. ${nl(v.l)} liter → ${nl(v.k*v.l)} km. 1 liter → ? km. Wat doe je om van ${nl(v.l)} naar 1 te gaan?`
});
L({id:'X8.rit',niv:8,dom:'V',sub:'schaal',naam:'Contextopgave: hoe lang duurt de rit?',rm:true,ctx:true,kort:true,verwar:['M4.snelheid'],
  uitleg:'Deel de afstand door de snelheid. Dan weet je de tijd in uren. Doe keer 60 voor minuten.',
  gen(r){ let s,m; do{ s=r.pick([40,60,80,90,120]); m=r.pick([15,20,30,40,45,50,75,90]) }while((s*m)%60!==0||s*m/60<10); return {s,m,a:s*m/60,w:r.pick(['bus','trein','auto'])} },
  vraag:v=>`${kaartje(v.w==='trein'?'🚆 Treinreis':v.w==='bus'?'🚌 Busreis':'🚗 Autorit',[`Afstand: <b>${v.a} km</b>`,`Gemiddelde snelheid: <b>${v.s} km per uur</b>`])}Hoeveel minuten duurt de rit?`,
  antw:v=>v.m, eenheid:'minuten',
  stappen:v=>[st(`${v.a} : ${v.s} = ${nl(rondaf(v.a/v.s,4))} uur`,rondaf(v.a/v.s,4),'uur'),st(`${nl(rondaf(v.a/v.s,4))} × 60 = ${v.m} minuten`,v.m)],
  fouten:v=>[[rondaf(v.a/v.s,2),'Dat is in uren. Doe keer 60 voor minuten.'],[rondaf(v.a/v.s*100,0),'Een uur heeft 60 minuten, niet 100.'],[rondaf(v.s/v.a*60,1),'Deel de afstand door de snelheid, niet andersom.']].filter(x=>x[0]!==v.m),
  anders:v=>`Hoeveel km rijd je in 1 minuut? ${v.s} : 60 = ${nl(rondaf(v.s/60,2))} km. Hoeveel minuten heb je nodig voor ${v.a} km?`
});
L({id:'X8.bekers',niv:8,dom:'G',sub:'bewerkingen',naam:'Contextopgave: hoeveel dozen kopen?',rm:true,ctx:true,kort:true,
  uitleg:'Deel wat je nodig hebt door wat er in één doos zit. Je kunt alleen hele dozen kopen. Rond dus naar boven af.',
  gen(r){ let n,d; do{ n=r.int(120,480); d=r.pick([24,36,48,50]) }while(n%d===0||n%d<d/4); return {n,d,ding:r.pick(['bekers','bordjes','servetten'])} },
  vraag:v=>`${kaartje('🎉 Schoolfeest',[`Nodig: <b>${v.n} ${v.ding}</b>`,`In één doos zitten <b>${v.d} ${v.ding}</b>.`])}Hoeveel dozen moet je kopen?`,
  antw:v=>Math.ceil(v.n/v.d), eenheid:'dozen',
  stappen:v=>[st(`${v.n} : ${v.d} = ${nl(rondaf(v.n/v.d,2))}`,rondaf(v.n/v.d,2),''),st(`Je kunt geen deel van een doos kopen: ${Math.ceil(v.n/v.d)} dozen`,Math.ceil(v.n/v.d))],
  fouten:v=>[[Math.floor(v.n/v.d),`Dan heb je te weinig ${v.ding}. Rond naar boven af.`],[rondaf(v.n/v.d,1),'Je kunt geen deel van een doos kopen.'],[v.n*v.d,'Je moet delen, niet keer doen.']],
  anders:v=>`Tel in stappen van ${v.d}: ${v.d}, ${2*v.d}, ${3*v.d} … Wanneer kom je boven ${v.n}?`
});
L({id:'X8.recept',niv:8,dom:'V',sub:'vtabel',naam:'Contextopgave: recept voor meer personen',rm:true,ctx:true,kort:true,verwar:['V03.recept'],
  uitleg:'Reken eerst uit wat 1 persoon nodig heeft. Doe dat daarna keer het nieuwe aantal personen.',
  gen(r){ let p,t,a; do{ p=r.pick([4,6]); t=r.pick([3,9,10,14,15]); a=r.pick([150,200,250,300,400,500]) }while(t===p||(a*t)%p!==0); return {p,t,a,ing:r.pick(['pasta','rijst','gehakt','kaas'])} },
  vraag:v=>`${kaartje('🍝 Recept voor '+v.p+' personen',[`<b>${v.a} gram</b> ${v.ing}`])}Je kookt voor ${v.t} personen. Hoeveel gram ${v.ing} heb je nodig?`,
  antw:v=>v.a*v.t/v.p, eenheid:'gram',
  stappen:v=>[st(`1 persoon: ${v.a} : ${v.p} = ${nl(rondaf(v.a/v.p,2))} gram`,rondaf(v.a/v.p,2),'gram'),st(`${v.t} personen: ${v.t} × ${nl(rondaf(v.a/v.p,2))} = ${nl(v.a*v.t/v.p)} gram`,v.a*v.t/v.p)],
  fouten:v=>[[v.a+(v.t-v.p),`Je telde ${Math.abs(v.t-v.p)} gram bij of eraf. Reken met de verhouding.`],[v.a*v.t,`Je deed keer ${v.t}. Reken eerst uit wat 1 persoon nodig heeft.`],[rondaf(v.a*v.p/v.t,1),'Andersom: meer personen betekent meer gram.']].filter(x=>x[0]!==v.a*v.t/v.p),
  anders:v=>`Maak een tabel. ${v.p} personen → ${v.a} gram. 1 persoon → ? gram. ${v.t} personen → ? gram.`
});
L({id:'X8.aquarium',niv:8,dom:'M',sub:'inhoud',naam:'Contextopgave: water in het aquarium',rm:true,ctx:true,kort:true,dec:2,verwar:['M2.inhoud'],
  uitleg:'Het water komt niet tot de rand. Haal dat stuk eerst van de hoogte af. Inhoud = lengte × breedte × hoogte. 1 liter = 1000 cm³.',
  gen(r){ return {l:r.pick([40,50,60,80,100]),b:r.pick([25,30,40]),h:r.pick([30,40,50]),x:r.pick([4,5,8,10])} },
  vraag:v=>`${kaartje('🐠 Aquarium',[`Lengte <b>${v.l} cm</b>, breedte <b>${v.b} cm</b>, hoogte <b>${v.h} cm</b>`])}Het water staat ${v.x} cm onder de rand. Hoeveel liter water zit erin?`,
  antw:v=>v.l*v.b*(v.h-v.x)/1000, eenheid:'liter',
  stappen:v=>[st(`Hoogte van het water: ${v.h} − ${v.x} = ${v.h-v.x} cm`,v.h-v.x,'cm'),st(`${v.l} × ${v.b} × ${v.h-v.x} = ${nl(v.l*v.b*(v.h-v.x))} cm³`,v.l*v.b*(v.h-v.x),'cm³'),st(`${nl(v.l*v.b*(v.h-v.x))} : 1000 = ${nl(v.l*v.b*(v.h-v.x)/1000)} liter`,v.l*v.b*(v.h-v.x)/1000)],
  fouten:v=>[[v.l*v.b*v.h/1000,`Het water komt niet tot de rand. Haal ${v.x} cm van de hoogte af.`],[v.l*v.b*(v.h-v.x),'Dat is in cm³. 1 liter = 1000 cm³.'],[v.l*v.b*(v.h-v.x)/100,'1 liter is 1000 cm³, niet 100 cm³.']],
  anders:v=>`Reken in dm: ${nl(v.l/10)} dm × ${nl(v.b/10)} dm × ${nl((v.h-v.x)/10)} dm. 1 dm³ = 1 liter.`
});

// ---------- Uitbreiding 10-12 avond: Verbanden en Meten (voorstel 4 van de verbeterslag) ----------
L({id:'X7.temperatuur',niv:7,dom:'G',sub:'negatief',naam:'Contextopgave: verschil in temperatuur',ctx:true,kort:true,verwar:['M3.temperatuur'],
  uitleg:'Tel eerst van de temperatuur onder nul tot 0. Tel daarna van 0 tot de temperatuur boven nul. Tel die twee op.',
  gen(r){ return {k:r.int(2,9),w:r.int(3,14),plaats:r.pick(['Groningen','Maastricht','Alkmaar','Zwolle'])} },
  vraag:v=>`${kaartje('🌡️ Weerbericht '+v.plaats,[`Vannacht: <b>−${v.k} °C</b>`,`Vanmiddag: <b>${v.w} °C</b>`])}Hoeveel graden wordt het warmer?`,
  antw:v=>v.k+v.w, eenheid:'graden',
  stappen:v=>[st(`Van −${v.k} naar 0 is ${v.k} graden`,v.k,'graden'),st(`Van 0 naar ${v.w} is ${v.w} graden`,v.w,'graden'),st(`${v.k} + ${v.w} = ${v.k+v.w}`,v.k+v.w)],
  fouten:v=>[[Math.abs(v.w-v.k),'Je deed min. Onder nul tel je de graden tot 0 erbij.'],[v.w,'Je vergat de graden onder nul.'],[v.k,'Je vergat de graden boven nul.']],
  anders:v=>`Teken een thermometer. Tel van −${v.k} omhoog naar 0, en dan door naar ${v.w}.`
});
L({id:'X7.dienstregeling',niv:7,dom:'M',sub:'tijd',naam:'Contextopgave: hoe lang duurt de busrit?',ctx:true,kort:true,verwar:['X2.bus'],
  uitleg:'Tel eerst door tot het volgende hele uur. Tel daarna de minuten na het hele uur erbij.',
  gen(r){ const v=r.int(7,17)*60+r.pick([12,25,38,47,53]); const d=r.int(22,58); return {v,d,a:v+d,lijn:r.pick([3,14,55,170])} },
  vraag:v=>`${bron('🚌 Lijn '+v.lijn,bronTabel(['Halte','Tijd'],[['Station',tijdStr(v.v)],['Ziekenhuis',tijdStr(v.a)]]))}Hoeveel minuten duurt de rit van Station naar Ziekenhuis?`,
  antw:v=>v.d, eenheid:'minuten',
  stappen:v=>{ const h=Math.ceil((v.v+1)/60)*60; return h>=v.a?[st(`${tijdStr(v.v)} → ${tijdStr(v.a)} = ${v.d} minuten`,v.d)]:[st(`${tijdStr(v.v)} → ${tijdStr(h)} = ${h-v.v} minuten`,h-v.v,'minuten'),st(`${tijdStr(h)} → ${tijdStr(v.a)} = ${v.a-h} minuten`,v.a-h,'minuten'),st(`${h-v.v} + ${v.a-h} = ${v.d}`,v.d)] },
  fouten:v=>[[(Math.floor(v.a/60)*100+v.a%60)-(Math.floor(v.v/60)*100+v.v%60),'Je rekende alsof een uur 100 minuten heeft. Een uur heeft 60 minuten.'],[v.d+60,'Je telde een uur te veel.'],[Math.abs(v.a%60-v.v%60),'Je keek alleen naar de minuten. Kijk ook naar het uur.']],
  anders:v=>`Tel in stappen: van ${tijdStr(v.v)} naar het hele uur, en dan verder naar ${tijdStr(v.a)}.`
});
L({id:'X7.schatten',niv:7,dom:'G',sub:'bewerkingen',naam:'Contextopgave: boodschappen schatten',ctx:true,kort:true,
  uitleg:'Bij schatten rond je elke prijs af op hele euro’s. Tel daarna de afgeronde bedragen op.',
  gen(r){ const p=Array.from({length:4},()=>r.int(1,6)+r.pick([0.05,0.1,0.9,0.95,0.98,0.15])); return {p:p.map(x=>rondaf(x,2)),n:r.pick(['chips','drinken','fruit','koekjes'])} },
  vraag:v=>`${bron('🧺 Boodschappen voor de klassenavond',bronTabel(['Wat','Prijs'],[['chips',eur(v.p[0],true)],['drinken',eur(v.p[1],true)],['fruit',eur(v.p[2],true)],['koekjes',eur(v.p[3],true)]]))}Rond elke prijs af op hele euro’s. Hoeveel is het samen ongeveer?`,
  antw:v=>v.p.reduce((s,x)=>s+Math.round(x),0), eenheid:'€',
  stappen:v=>[st(`Afgerond: ${v.p.map(x=>Math.round(x)).join(' + ')}`),st(`${v.p.map(x=>Math.round(x)).join(' + ')} = ${v.p.reduce((s,x)=>s+Math.round(x),0)}`,v.p.reduce((s,x)=>s+Math.round(x),0))],
  fouten:v=>[[v.p.reduce((s,x)=>s+Math.floor(x),0),(x=>x?`Je liet de centen weg. ${eur(x,true)} rond je af naar € ${Math.round(x)}.`:'Je liet de centen weg. Rond af op hele euro’s.')(v.p.find(x=>x%1>=.5))],[rondaf(v.p.reduce((s,x)=>s+x,0),2),'Dat is precies uitgerekend. De vraag is: rond eerst af en tel dan op.'],[v.p.reduce((s,x)=>s+Math.ceil(x),0),(x=>x?`Je rondde alles naar boven af. ${eur(x,true)} rond je af naar € ${Math.round(x)}.`:'Je rondde alles naar boven af.')(v.p.find(x=>x%1<.5))]],
  anders:v=>`Is ${eur(v.p[0],true)} dichter bij ${Math.floor(v.p[0])} of bij ${Math.ceil(v.p[0])} euro? Doe dat bij elke prijs.`
});
const AFSTAND=[['Alkmaar','Heiloo',6],['Alkmaar','Castricum',11],['Alkmaar','Bergen',6],['Heiloo','Castricum',6],['Heiloo','Bergen',9],['Castricum','Bergen',14]];
L({id:'X7.afstanden',niv:7,dom:'B',sub:'tabellen',naam:'Contextopgave: afstanden in een tabel',ctx:true,kort:true,
  uitleg:'Zoek de ene plaats links in de tabel. Zoek de andere plaats bovenaan. Waar rij en kolom elkaar raken, staat de afstand.',
  gen(r){ const p=r.shuffle(['Alkmaar','Heiloo','Castricum','Bergen']); return {a:p[0],b:p[1],c:p[2],t:r.pick([2,4,5])} },
  vraag:v=>{ const pl=['Alkmaar','Heiloo','Castricum','Bergen']; return `${bron('🚲 Fietsafstanden in km',bronTabel(['',...pl],pl.map(x=>[x,...pl.map(y=>x===y?'–':afst(x,y))])))}Je fietst ${v.t} keer per week van ${v.a} naar ${v.b} en terug. Hoeveel km is dat per week?` },
  antw:v=>afst(v.a,v.b)*2*v.t, eenheid:'km',
  stappen:v=>[st(`${v.a} – ${v.b}: ${afst(v.a,v.b)} km`,afst(v.a,v.b),'km'),st(`Heen en terug: 2 × ${afst(v.a,v.b)} = ${2*afst(v.a,v.b)} km`,2*afst(v.a,v.b),'km'),st(`${v.t} keer: ${v.t} × ${2*afst(v.a,v.b)} = ${2*afst(v.a,v.b)*v.t}`,2*afst(v.a,v.b)*v.t)],
  fouten:v=>[[afst(v.a,v.b)*v.t,'Je vergat de terugweg.'],[afst(v.a,v.b)*2,`Dat is één keer heen en terug. Je fietst ${v.t} keer.`],[afst(v.a,v.c)*2*v.t,'Kijk goed in welke rij en kolom je zoekt.']],
  anders:v=>`Zoek eerst de afstand ${v.a} – ${v.b}. Hoeveel km is heen en terug? Doe dat keer ${v.t}.`
});
function afst(x,y){ const r=AFSTAND.find(a=>(a[0]===x&&a[1]===y)||(a[0]===y&&a[1]===x)); return r?r[2]:0 }
L({id:'X7.hek',niv:7,dom:'M',sub:'oppervlak',naam:'Contextopgave: een hek om de tuin',ctx:true,kort:true,verwar:['M1.rechthoek'],
  uitleg:'Een hek gaat om de rand. Je rekent dus de omtrek uit: alle zijden bij elkaar. Haal de opening voor het poortje eraf.',
  gen(r){ return {l:r.int(6,15),b:r.int(4,9),p:r.pick([1,2])} },
  vraag:v=>`${kaartje('🌳 Tuin',[`Lengte <b>${v.l} m</b>, breedte <b>${v.b} m</b>`,`Het poortje is <b>${v.p} m</b> breed.`])}Er komt een hek om de tuin, behalve bij het poortje. Hoeveel meter hek is nodig?`,
  antw:v=>2*(v.l+v.b)-v.p, eenheid:'m',
  stappen:v=>[st(`Omtrek: ${v.l} + ${v.b} + ${v.l} + ${v.b} = ${2*(v.l+v.b)} m`,2*(v.l+v.b),'m'),st(`Zonder poortje: ${2*(v.l+v.b)} − ${v.p} = ${2*(v.l+v.b)-v.p}`,2*(v.l+v.b)-v.p)],
  fouten:v=>[[v.l*v.b,'Dat is de oppervlakte. Een hek gaat om de rand.'],[2*(v.l+v.b),'Je vergat het poortje eraf te halen.'],[v.l+v.b-v.p,'Een tuin heeft vier zijden, niet twee.']],
  anders:v=>`Loop in gedachten om de tuin: ${v.l} m, ${v.b} m, ${v.l} m, ${v.b} m. Haal dan ${v.p} m af.`
});
L({id:'X8.stroom',niv:8,dom:'M',sub:'eenheden',naam:'Contextopgave: stroom van een apparaat',rm:true,ctx:true,kort:true,dec:2,
  uitleg:'Kilowattuur (kWh) = kilowatt × uren. 1000 watt = 1 kilowatt.',
  gen(r){ const [n,w,u]=r.pick([['lamp',10,[3,5,8]],['laptop',60,[2,3,4]],['tv',100,[2,3,4]],['spelcomputer',150,[1,2,3]]]); return {n,w,u:r.pick(u),d:r.pick([7,30])} },
  vraag:v=>`${kaartje('🔌 Energielabel',[`${v.n[0].toUpperCase()+v.n.slice(1)}: <b>${nl(v.w)} watt</b>`,`Aan: <b>${v.u} uur per dag</b>`])}Hoeveel kWh gebruikt het apparaat in ${v.d} dagen?`,
  antw:v=>rondaf(v.w/1000*v.u*v.d,2), eenheid:'kWh',
  stappen:v=>[st(`${nl(v.w)} watt = ${nl(v.w/1000)} kilowatt`,v.w/1000,'kW'),st(`Per dag: ${nl(v.w/1000)} × ${v.u} = ${nl(rondaf(v.w/1000*v.u,3))} kWh`,rondaf(v.w/1000*v.u,3),'kWh'),st(`${v.d} dagen: ${v.d} × ${nl(rondaf(v.w/1000*v.u,3))} = ${nl(rondaf(v.w/1000*v.u*v.d,2))}`,rondaf(v.w/1000*v.u*v.d,2))],
  fouten:v=>[[v.w*v.u*v.d,'Dat is in wattuur. Deel door 1000 voor kWh.'],[rondaf(v.w/1000*v.u,3),`Dat is voor één dag. Doe keer ${v.d}.`],[rondaf(v.w/100*v.u*v.d,2),'1 kilowatt is 1000 watt, niet 100.']],
  anders:v=>`Reken eerst de watt om naar kilowatt: deel door 1000. Doe dan keer de uren en keer de dagen.`
});
L({id:'X8.grafiek',niv:8,dom:'B',sub:'grafieken',naam:'Contextopgave: staafgrafiek lezen',ctx:true,kort:true,
  uitleg:'Lees bij elke staaf af hoe hoog hij komt. Gebruik de lijnen van de grafiek.',
  gen(r){ const m=['jan','feb','mrt','apr','mei','jun']; let w; do{ w=m.map(()=>r.int(2,14)*10) }while(new Set(w).size<2); let i,j; do{ i=r.int(0,5); j=r.int(0,5) }while(i===j||w[i]===w[j]); return {m,w,i,j} },
  vraag:v=>`${bron('📊 Bezoekers van de skatebaan per maand',FIG.staaf(v.m,v.w,{ymax:150,ys:10,yl:'bezoekers'}))}Hoeveel bezoekers is het verschil tussen ${MAAND_LANG[v.i]} en ${MAAND_LANG[v.j]}?`,
  antw:v=>Math.abs(v.w[v.i]-v.w[v.j]), eenheid:'bezoekers',
  stappen:v=>[st(`${MAAND_LANG[v.i]}: ${v.w[v.i]}`,v.w[v.i],'bezoekers'),st(`${MAAND_LANG[v.j]}: ${v.w[v.j]}`,v.w[v.j],'bezoekers'),st(`Verschil: ${Math.max(v.w[v.i],v.w[v.j])} − ${Math.min(v.w[v.i],v.w[v.j])} = ${Math.abs(v.w[v.i]-v.w[v.j])}`,Math.abs(v.w[v.i]-v.w[v.j]))],
  fouten:v=>[[v.w[v.i]+v.w[v.j],'Je telde op. Het verschil vind je met min.'],[Math.abs(v.w[v.i]-v.w[v.j])/10,'Elke lijn is 10 bezoekers, niet 1.'],[v.w[v.i],'Dat is één maand. Trek de maanden van elkaar af.']],
  anders:v=>`Leg een liniaal bij de bovenkant van elke staaf. Welk getal staat ernaast?`
});
const MAAND_LANG=['januari','februari','maart','april','mei','juni'];
L({id:'X8.gemiddeld',niv:8,dom:'B',sub:'statistiek',naam:'Contextopgave: je gemiddelde cijfer',rm:true,ctx:true,kort:true,dec:1,verwar:['B2.gemiddelde'],
  uitleg:'Gemiddelde = alle cijfers bij elkaar opgeteld, gedeeld door het aantal cijfers.',
  gen(r){ const n=r.pick([3,4,5]); return {c:Array.from({length:n},()=>r.int(4,9)+r.pick([0,0.5])),vak:r.pick(['Nederlands','wiskunde','geschiedenis','Engels'])} },
  vraag:v=>`${bron('📒 Cijfers '+v.vak,bronTabel(['Toets',...v.c.map((x,i)=>i+1)],[['Cijfer',...v.c.map(x=>nl(x))]]))}Wat is je gemiddelde cijfer? Rond af op 1 decimaal.`,
  antw:v=>rondaf(v.c.reduce((s,x)=>s+x,0)/v.c.length,1), eenheid:'',
  stappen:v=>[st(`Samen: ${v.c.map(x=>nl(x)).join(' + ')} = ${nl(v.c.reduce((s,x)=>s+x,0))}`,v.c.reduce((s,x)=>s+x,0),''),st(`${nl(v.c.reduce((s,x)=>s+x,0))} : ${v.c.length} ≈ ${nl(rondaf(v.c.reduce((s,x)=>s+x,0)/v.c.length,1))}`,rondaf(v.c.reduce((s,x)=>s+x,0)/v.c.length,1))],
  fouten:v=>[[rondaf(v.c.reduce((s,x)=>s+x,0),1),`Dat is de som. Deel nog door ${v.c.length}.`],[rondaf((Math.max(...v.c)+Math.min(...v.c))/2,1),'Je nam het midden van het hoogste en laagste cijfer. Tel alle cijfers mee.'],[rondaf(v.c.reduce((s,x)=>s+x,0)/(v.c.length+1),1),`Je deelde door ${v.c.length+1}. Je hebt ${v.c.length} cijfers.`]],
  anders:v=>`Tel alle ${v.c.length} cijfers op. Verdeel het totaal eerlijk over ${v.c.length} toetsen.`
});

// foute antwoorden: alleen positief, nooit gelijk aan het goede antwoord, geen dubbele
LDS.slice(NIEUW_KORT_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,10,22);
  if(l.fouten&&l.antw){ const f=l.fouten; l.fouten=v=>{ const a=l.antw(v); return f(v).filter((x,i,al)=>x[0]>0&&Math.abs(x[0]-a)>1e-9&&al.findIndex(y=>Math.abs(y[0]-x[0])<1e-9)===i) } } });

// ---------- Taalladder: de gewone toetstekst bij elke korte opgave (voorstel 3 van de verbeterslag) ----------
// Na 3 keer goed met de korte tekst geeft adaptief.js (taalladder) deze versie: dezelfde getallen, langere zinnen,
// en informatie die je niet nodig hebt (ruis). Zo groeit de leerling naar de taal van echte toetsen.
const LANG = {
  'X6.prijskaart':v=>`${bron('🏷️ Sportwinkel Sprint',`<p>${v.ding[0].toUpperCase()+v.ding.slice(1)}, nieuwe collectie: ${eur(v.p)}</p><p>Alleen deze week: ${v.k}% korting op alle artikelen.</p><p class="bronvoet">Gratis bezorgen vanaf € 25 · Ruilen binnen 30 dagen</p>`)}Daan heeft ${eur(v.p+20)} gespaard. Hij koopt de ${v.ding} deze week. Hoeveel moet hij betalen voor de ${v.ding}?`,
  'X6.bijbaan':v=>`${bron('🛒 Rooster supermarkt',`<p>Uurloon voor jouw leeftijd: ${eur(v.u)}</p><p>Zaterdag: ${tijdStr(v.b)} – ${tijdStr(v.e)}</p><p class="bronvoet">Personeelskorting 10% · Werkkleding krijg je van de winkel</p>`)}Sanne werkt zaterdag volgens het rooster. Ze krijgt alleen haar uurloon. Hoeveel euro verdient Sanne op zaterdag?`,
  'X7.btw':v=>`${bron('🧾 '+v.w,bronTabel(['Omschrijving','Bedrag'],[['Reparatie (arbeid en onderdelen), exclusief btw',eur(v.p)],['Btw 21%','…'],['Totaal te betalen','…']])+'<p class="bronvoet">Betalen kan met pinpas · Garantie 3 maanden</p>')}Op de bon staat de prijs nog zonder btw. Je moet ook 21% btw betalen. Welk bedrag moet je in totaal betalen?`,
  'X7.voordeel':v=>`${bron('🛒 Aanbiedingen deze week',bronTabel(['Verpakking','Prijs','Houdbaar tot'],v.n.map((n,i)=>[`${n} ${v.ding[0]}`,eur(n*v.per[i],true),['maart','juni','september'][i]])))}Voor het schoolkamp wil je zo goedkoop mogelijk inkopen. Het maakt niet uit hoeveel je er per pak krijgt. Bij welke verpakking betaal je het minst per ${v.ding[1]}?`,
  'X7.terras':v=>`${bron('🧱 Bouwmarkt · Tuin',`<p>Betontegel grijs, ${v.t[0]} × ${v.t[0]} cm, dikte 4,5 cm</p><p>Prijs per tegel: ${eur(v.t[0]===50?2.49:0.89,true)}</p>`)}Het terras achter het huis van Emma is ${v.l} meter lang en ${v.b} meter breed. Ze wil het hele terras betegelen met deze tegels. Hoeveel tegels heeft ze nodig?`,
  'X7.wandelkaart':v=>`${bron('🗺️ Wandelkaart Schoorlse Duinen',`<p>Schaal 1 : 25.000</p><p>Groene route: ${v.c} cm op de kaart</p><p class="bronvoet">Hoogste punt: 54 meter · Parkeren bij het bezoekerscentrum</p>`)}Je loopt de groene route. Op de kaart meet je hoe lang de route is. Hoeveel kilometer loop je in het echt?`,
  'X7.glazen':v=>`${bron('🥤 Verjaardagsfeest',`<p>In de koelkast: ${v.n} ${v.n===1?'fles':'flessen'} limonade van ${nl(v.L)} liter</p><p>Plastic bekers van ${v.g} ml</p><p class="bronvoet">Er komen 14 kinderen · Het feest duurt van 14:00 tot 17:00</p>`)}Je vult de bekers helemaal tot de rand. Hoeveel bekers kun je vullen met alle limonade?`,
  'X7.fietshuur':v=>`${bron('🚲 Fietsverhuur De Duinfiets',`<p>Huurprijs: ${eur(v.vast)} vast bedrag, plus ${eur(v.u,v.u%1!==0)} per begonnen uur</p><p class="bronvoet">Borg € 50 (krijg je terug) · Helm gratis</p>`)}Jamal huurt een fiets van 10:00 tot ${10+v.h}:00. Hij brengt de fiets op tijd terug. Hoeveel betaalt Jamal voor de huur?`,
  'X8.score':v=>`${bron('📝 Uitslag toets '+v.vak,bronTabel(['Aantal vragen','Goed','Tijd'],[[v.t,v.g,'50 minuten']])+'<p class="bronvoet">Voldoende vanaf 55% goed</p>')}Je wilt weten hoe goed je de toets hebt gemaakt. Hoeveel procent van alle vragen had je goed?`,
  'X8.verbruik':v=>`${bron('🛵 Ritje naar de kust',`<p>Kilometerteller bij vertrek: 12 480 km</p><p>Gereden: ${nl(v.k*v.l)} km · Getankt na de rit: ${nl(v.l)} liter</p><p class="bronvoet">Benzine: € 2,09 per liter</p>`)}Na de rit tank je de scooter weer helemaal vol. Hoeveel kilometer rijdt de scooter gemiddeld op 1 liter benzine?`,
  'X8.rit':v=>`${bron(v.w==='trein'?'🚆 Reisinformatie':v.w==='bus'?'🚌 Reisinformatie':'🚗 Routeplanner',`<p>Afstand: ${v.a} km</p><p>Gemiddelde snelheid: ${v.s} km per uur</p><p class="bronvoet">Vertrek om 8:15 · 2 tussenstops</p>`)}Je wilt weten hoe lang je onderweg bent. Hoeveel minuten duurt de rit volgens deze gegevens?`,
  'X8.bekers':v=>`${bron('🎉 Schoolfeest',`<p>Aanmeldingen: ${v.n} ${v.ding} nodig</p><p>Groothandel: ${v.ding} per doos van ${v.d} stuks</p><p class="bronvoet">Levering op vrijdag · Een doos kost € 4,75</p>`)}De feestcommissie wil genoeg ${v.ding} hebben voor iedereen. Je kunt alleen hele dozen kopen. Hoeveel dozen moet de commissie bestellen?`,
  'X8.recept':v=>`${bron('🍝 Recept voor '+v.p+' personen',`<p>${v.a} gram ${v.ing}</p><p>1 ui, 2 teentjes knoflook, 1 blik tomaten</p><p class="bronvoet">Bereidingstijd: 25 minuten</p>`)}Je kookt voor ${v.t} personen. Je wilt dat iedereen evenveel krijgt als in het recept. Hoeveel gram ${v.ing} heb je nodig?`,
  'X8.aquarium':v=>`${bron('🐠 Aquarium',`<p>Lengte ${v.l} cm, breedte ${v.b} cm, hoogte ${v.h} cm</p><p class="bronvoet">Glasdikte 6 mm · Geschikt voor 12 vissen</p>`)}Je vult het aquarium met water. Het water komt tot ${v.x} cm onder de rand. Hoeveel liter water zit er in het aquarium?`,
  'X7.temperatuur':v=>`${bron('🌡️ Weerbericht '+v.plaats,`<p>Vannacht −${v.k} °C, kans op gladheid</p><p>Vanmiddag ${v.w} °C, wind uit het zuidwesten</p>`)}Vroeg in de ochtend is het het koudst. In de middag is het het warmst. Hoeveel graden loopt de temperatuur op?`,
  'X7.dienstregeling':v=>`${bron('🚌 Lijn '+v.lijn,bronTabel(['Halte','Vertrek'],[['Station',tijdStr(v.v)],['Centrum',tijdStr(v.v+Math.floor(v.d/3))],['Ziekenhuis',tijdStr(v.a)]])+'<p class="bronvoet">Rijdt niet op zondag · Rolstoeltoegankelijk</p>')}Oma stapt in bij het station en gaat naar het ziekenhuis. Ze blijft in de bus zitten. Hoeveel minuten zit oma in de bus?`,
  'X7.schatten':v=>`${bron('🧺 Kassabon',bronTabel(['Artikel','Prijs'],[['chips',eur(v.p[0],true)],['drinken',eur(v.p[1],true)],['fruit',eur(v.p[2],true)],['koekjes',eur(v.p[3],true)]])+'<p class="bronvoet">Bonuskaart: 12 punten gespaard</p>')}Je wilt snel weten of je genoeg geld bij je hebt. Je rondt elke prijs af op hele euro’s. Hoeveel euro is het samen ongeveer?`,
  'X7.afstanden':v=>{ const pl=['Alkmaar','Heiloo','Castricum','Bergen']; return `${bron('🚲 Fietsafstanden in km',bronTabel(['',...pl],pl.map(x=>[x,...pl.map(y=>x===y?'–':afst(x,y))]))+'<p class="bronvoet">Via fietspaden · Bergen ligt aan zee</p>')}Lotte woont in ${v.a} en traint in ${v.b}. Ze fietst ${v.t} keer per week heen en weer. Hoeveel kilometer fietst ze per week?` },
  'X7.hek':v=>`${bron('🌳 Achtertuin',`<p>Rechthoekig, ${v.l} m lang en ${v.b} m breed</p><p>Poortje: ${v.p} m breed</p><p class="bronvoet">Hek: € 18 per meter · Grasveld in het midden</p>`)}Rond de hele tuin komt een hek. Bij het poortje komt geen hek. Hoeveel meter hek moet er komen?`,
  'X8.stroom':v=>`${bron('🔌 Energieverbruik',`<p>${v.n[0].toUpperCase()+v.n.slice(1)}: ${nl(v.w)} watt</p><p>Gebruik: ${v.u} uur per dag</p><p class="bronvoet">Energielabel A · Stroomprijs € 0,30 per kWh</p>`)}Je wilt weten hoeveel stroom het apparaat gebruikt. Hoeveel kWh gebruikt het in ${v.d} dagen?`,
  'X8.grafiek':v=>`${bron('📊 Bezoekers van de skatebaan per maand',FIG.staaf(v.m,v.w,{ymax:150,ys:10,yl:'bezoekers'})+'<p class="bronvoet">Geopend van 9:00 tot 21:00 · Toegang gratis</p>')}De gemeente vergelijkt de maanden. Hoeveel bezoekers scheelt het tussen ${MAAND_LANG[v.i]} en ${MAAND_LANG[v.j]}?`,
  'X8.gemiddeld':v=>`${bron('📒 Cijferlijst '+v.vak,bronTabel(['Toets',...v.c.map((x,i)=>i+1)],[['Cijfer',...v.c.map(x=>nl(x))],['Weging',...v.c.map(()=>'1')]]))}Alle toetsen tellen even zwaar. Wat is je gemiddelde cijfer voor ${v.vak}? Rond af op 1 decimaal.`
};
Object.entries(LANG).forEach(([id,f])=>{ if(LD[id]) LD[id].lang=f });
// procentmodel (dubbele getallenlijn) ook bij btw en procent goed (voorstel 5); in de lange versie blijft het weg
LD['X7.btw'].model=v=>({svg:FIG.dubbel(['procent','euro'],[[100,v.p],[121,null]]),tekst:'Zonder btw is 100%. Met btw is 121%.'});
LD['X8.score'].model=v=>({svg:FIG.dubbel(['vragen','procent'],[[v.t,100],[v.g,null]]),tekst:'Alle vragen samen zijn 100%.'});
