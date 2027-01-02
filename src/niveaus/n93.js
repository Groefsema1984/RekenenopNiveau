// ---------- Verbeterronde 4 (12-12): 3F aanvullen naar ongeveer 30 leerdoelen per niveau ----------
// Niveau 9-12 had 23-26 leerdoelen, groep 7-8 37-38. Aanvulling vooral in Meten en Verbanden, met contexten
// en verzonnen gegevens die niet verouderen. Vraagzinnen hoogstens 20 woorden. Rekenmachine toegestaan.
// Laadt na n9.js (bron, bronTabel) en vóór n94.js. Nieuwe leerdoelen tellen voor bestaande accounts pas na oefenen.
const NIEUW_RONDE4_LDS = LDS.length;
const kaart93 = (titel,regels) => bron(titel,regels.map(x=>`<p>${x}</p>`).join(''));
const PI_TXT = 'Gebruik π ≈ 3,14 of de knop π op je rekenmachine.';

// ---------- Niveau 9 ----------
L({id:'B9.cirkel',niv:9,dom:'B',sub:'grafieken',naam:'Hoeveel graden in een cirkeldiagram?',ctx:true,rm:true,dec:1,
  uitleg:'Een hele cirkel is 360 graden. Een percentage van de cirkel is hetzelfde percentage van 360.',
  gen(r){ return {p:r.pick([5,15,20,35,40,45,55,65,72.5]),v:r.pick(['fiets','bus','lopend','auto'])} },
  vraag:v=>`${kaart93('📊 Hoe kom je naar school?',[`<b>${nl(v.p)}%</b> van de leerlingen komt ${v.v==='lopend'?'lopend':'met de '+v.v}.`,'Je tekent dit in een cirkeldiagram.'])}Hoeveel graden is dat stuk van de cirkel?`,
  antw:v=>rondaf(v.p/100*360,1), eenheid:'°',
  stappen:v=>[st(`1% van 360° = 3,6°`,3.6,'°'),st(`${nl(v.p)} × 3,6 = ${nl(rondaf(v.p*3.6,1))}°`,rondaf(v.p*3.6,1))],
  fouten:v=>[[v.p,'Dat is het percentage. Een cirkel heeft 360 graden, niet 100.'],[rondaf(v.p/100*180,1),'Een hele cirkel is 360 graden, niet 180.'],[rondaf(360-v.p*3.6,1),'Dat is de rest van de cirkel.']],
  anders:v=>`25% is een kwart cirkel: 90°. Hoeveel graden is dan ${nl(v.p)}%?`
});
L({id:'B9.mediaan',niv:9,dom:'B',sub:'statistiek',naam:'De mediaan van een rij getallen',
  uitleg:'Zet de getallen eerst op volgorde. De mediaan is het middelste getal. Bij een even aantal neem je het gemiddelde van de twee middelste.',
  gen(r){ const n=r.pick([7,9,8]); let a; do{ a=Array.from({length:n},()=>r.int(2,40)) }while(new Set(a).size<n); return {a} },
  vraag:v=>`${bron('⏱️ Huiswerk in minuten',bronTabel(['Dag'].concat(v.a.map((_,i)=>String(i+1))),[['Minuten'].concat(v.a)]))}Wat is de mediaan van deze getallen?`,
  antw:v=>{ const s=[...v.a].sort((x,y)=>x-y),n=s.length; return n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2 }, dec:1,
  stappen:v=>{ const s=[...v.a].sort((x,y)=>x-y),n=s.length,m=n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2; return [st(`Op volgorde: ${s.join(', ')}`),st(n%2?`Het middelste getal (nummer ${(n+1)/2}) is ${m}`:`De middelste twee zijn ${s[n/2-1]} en ${s[n/2]}, gemiddeld ${nl(m)}`,m)] },
  fouten:v=>{ const n=v.a.length; return [[n%2?v.a[(n-1)/2]:(v.a[n/2-1]+v.a[n/2])/2,'Je nam het middelste getal zonder ze eerst op volgorde te zetten.'],[rondaf(v.a.reduce((x,y)=>x+y,0)/n,1),'Dat is het gemiddelde. De mediaan is het middelste getal.'],[Math.max(...v.a)-Math.min(...v.a),'Dat is de spreiding: grootste min kleinste.']] },
  anders:v=>`Schrijf alle getallen van klein naar groot. Streep om en om de kleinste en de grootste weg tot er één (of twee) over blijven.`
});
L({id:'M9.omtrekcirkel',niv:9,dom:'M',sub:'oppervlak',naam:'Omtrek van een cirkel in een context',ctx:true,rm:true,dec:1,
  uitleg:'De omtrek van een cirkel is π keer de middellijn (diameter). '+PI_TXT,
  gen(r){ return {d:r.pick([2.5,3,4,4.5,6,7.5,8]),w:r.pick([['Rond zwembad','Het zwembad'],['Rond bloemperk','Het bloemperk'],['Ronde vijver','De vijver']])} },
  fig:v=>FIG.middellijn(nl(v.d)+' m'),   /* schets (ronde 28-12) */
  vraag:v=>`${kaart93('⭕ '+v.w[0],[`${v.w[1]} heeft een middellijn van <b>${nl(v.d)} m</b>.`,'Er komt een rand omheen.'])}Hoeveel meter is de rand? Rond af op één decimaal.`,
  antw:v=>rondaf(Math.PI*v.d,1), eenheid:'m', ookGoed:v=>[rondaf(3.14*v.d,1)],   /* met π = 3,14 kom je soms 0,1 anders uit (ronde 2-1) */
  stappen:v=>[st(`Omtrek = π × middellijn`),st(`π × ${nl(v.d)} = ${nl(rondaf(Math.PI*v.d,3))}`,rondaf(Math.PI*v.d,3)),st(`Afgerond: ${nl(rondaf(Math.PI*v.d,1))} m`,rondaf(Math.PI*v.d,1))],
  fouten:v=>[[rondaf(Math.PI*v.d/2,1),'Je gebruikte de straal. De omtrek is π keer de hele middellijn.'],[rondaf(Math.PI*(v.d/2)**2,1),'Dat is de oppervlakte. De rand is de omtrek.'],[rondaf(2*Math.PI*v.d,1),'Je deed 2 × π × de middellijn. Dat is twee keer te veel.']],
  anders:v=>`De omtrek is iets meer dan 3 keer de middellijn: ongeveer 3 × ${nl(v.d)} = ${nl(3*v.d)} m. Is je antwoord iets groter?`
});
L({id:'M9.vloer',niv:9,dom:'M',sub:'oppervlak',naam:'Contextopgave: laminaat met extra voor zaagverlies',ctx:true,rm:true,
  uitleg:'Reken de oppervlakte uit. Doe er het percentage extra bij. Deel door wat er in één pak zit en rond naar boven af.',
  gen(r){ let l,b,p,e; do{ l=r.pick([3.2,3.6,4.2,4.5,5.1]); b=r.pick([2.8,3,3.5,3.8]); p=r.pick([1.44,1.8,2.2]); e=r.pick([5,10]) }while(Math.abs(l*b*(1+e/100)/p-Math.round(l*b*(1+e/100)/p))<0.05); return {l,b,p,e} },
  fig:v=>FIG.rechthoek(v.l,v.b,nl(v.l)+' m',nl(v.b)+' m'),   /* schets (ronde 28-12) */
  vraag:v=>`${kaart93('🏠 Nieuwe vloer',[`De kamer is <b>${nl(v.l)} m</b> bij <b>${nl(v.b)} m</b>.`,`Koop <b>${v.e}% extra</b> voor zaagverlies.`,`In één pak zit <b>${nl(v.p)} m²</b>.`])}Hoeveel pakken moet je kopen?`,
  antw:v=>Math.ceil(rondaf(v.l*v.b*(1+v.e/100)/v.p,6)), eenheid:'pakken',
  stappen:v=>{ const o=rondaf(v.l*v.b,2),m=rondaf(o*(1+v.e/100),3); return [st(`Oppervlakte: ${nl(v.l)} × ${nl(v.b)} = ${nl(o)} m²`,o,'m²'),st(`Met ${v.e}% extra: ${nl(o)} × ${nl(1+v.e/100)} = ${nl(m)} m²`,m,'m²'),st(`${nl(m)} : ${nl(v.p)} = ${nl(rondaf(m/v.p,2))}, naar boven: ${Math.ceil(rondaf(m/v.p,6))}`,Math.ceil(rondaf(m/v.p,6)))] },
  fouten:v=>[[Math.ceil(rondaf(v.l*v.b/v.p,6)),`Je vergat de ${v.e}% extra.`],[Math.floor(v.l*v.b*(1+v.e/100)/v.p),'Dan kom je tekort. Rond naar boven af.'],[Math.ceil(rondaf(2*(v.l+v.b)*(1+v.e/100)/v.p,6)),'Je rekende met de omtrek. Een vloer gaat over de oppervlakte.'],[Math.ceil(rondaf(v.l*v.b*(1+v.e/100),6)),'Dat is het aantal m². De vraag is het aantal pakken.']],
  anders:v=>`Met ${v.e}% extra doe je de oppervlakte keer ${nl(1+v.e/100)}.`
});

// ---------- Niveau 10 ----------
L({id:'B10.nieuwgemiddelde',niv:10,dom:'B',sub:'statistiek',naam:'Het gemiddelde verandert door één extra cijfer',rm:true,dec:2,
  uitleg:'Reken eerst het totaal uit: gemiddelde keer aantal. Tel het nieuwe getal erbij en deel door het nieuwe aantal.',
  gen(r){ const n=r.pick([19,24,29,39]),g=r.pick([5.8,6.2,6.5,7.1]),x=r.pick([3,4,9,9.5,10]); return {n,g,x} },
  vraag:v=>`${kaart93('📝 Toetsuitslag',[`<b>${v.n} leerlingen</b> haalden gemiddeld een <b>${nl(v.g)}</b>.`,`Een leerling maakt de toets later en haalt een <b>${nl(v.x)}</b>.`])}Wat is nu het gemiddelde van de hele klas? Rond af op twee decimalen.`,
  antw:v=>rondaf((v.n*v.g+v.x)/(v.n+1),2),
  stappen:v=>[st(`Totaal eerst: ${v.n} × ${nl(v.g)} = ${nl(rondaf(v.n*v.g,2))}`,rondaf(v.n*v.g,2)),st(`Plus ${nl(v.x)}: ${nl(rondaf(v.n*v.g+v.x,2))}`,rondaf(v.n*v.g+v.x,2)),st(`Gedeeld door ${v.n+1}: ${nl(rondaf((v.n*v.g+v.x)/(v.n+1),2))}`,rondaf((v.n*v.g+v.x)/(v.n+1),2))],
  fouten:v=>[[rondaf((v.g+v.x)/2,2),'Je nam het gemiddelde van twee getallen. Het oude gemiddelde telt voor '+v.n+' leerlingen.'],[rondaf((v.n*v.g+v.x)/v.n,2),`Deel door ${v.n+1}: er is een leerling bij gekomen.`],[v.g,'Eén cijfer verandert het gemiddelde een beetje. Reken het uit.']],
  anders:v=>`Kijk of je antwoord logisch is: een ${nl(v.x)} ${v.x>v.g?'trekt het gemiddelde iets omhoog':'trekt het gemiddelde iets omlaag'}, maar maar een klein beetje.`
});
L({id:'M10.oppcirkel',niv:10,dom:'M',sub:'oppervlak',naam:'Oppervlakte van een cirkel in een context',ctx:true,rm:true,dec:2,
  uitleg:'De oppervlakte van een cirkel is π × straal × straal. De straal is de helft van de middellijn. '+PI_TXT,
  gen(r){ return {d:r.pick([0.8,1,1.2,1.4,1.6,1.8,2.4])} },
  fig:v=>FIG.middellijn(nl(v.d)+' m'),   /* schets (ronde 28-12) */
  vraag:v=>`${kaart93('🍽️ Ronde tafel',[`Het tafelblad heeft een middellijn van <b>${nl(v.d)} m</b>.`])}Hoeveel m² is het tafelblad? Rond af op twee decimalen.`,
  antw:v=>rondaf(Math.PI*(v.d/2)**2,2), eenheid:'m²', ookGoed:v=>[rondaf(3.14*(v.d/2)**2,2)],   /* met π = 3,14 kom je soms 0,01 anders uit (ronde 2-1) */
  stappen:v=>[st(`Straal = ${nl(v.d)} : 2 = ${nl(v.d/2)} m`,v.d/2,'m'),st(`π × ${nl(v.d/2)} × ${nl(v.d/2)} = ${nl(rondaf(Math.PI*(v.d/2)**2,4))}`,rondaf(Math.PI*(v.d/2)**2,4)),st(`Afgerond: ${nl(rondaf(Math.PI*(v.d/2)**2,2))} m²`,rondaf(Math.PI*(v.d/2)**2,2))],
  fouten:v=>[[rondaf(Math.PI*v.d**2,2),'Je rekende met de middellijn. Gebruik de straal: de helft.'],[rondaf(Math.PI*v.d,2),'Dat is de omtrek. De vraag is de oppervlakte.'],[rondaf(Math.PI*v.d/2,2),'Je vergat de straal met zichzelf te vermenigvuldigen: π × straal × straal.'],[rondaf(3*(v.d/2)**2,2),'Gebruik π, niet 3.']],
  anders:v=>`Een vierkant van ${nl(v.d)} bij ${nl(v.d)} m is ${nl(rondaf(v.d*v.d,2))} m². De cirkel past erin, dus hij is iets kleiner (ongeveer 0,79 keer zo groot).`
});
L({id:'M10.vijver',niv:10,dom:'M',sub:'inhoud',naam:'Contextopgave: hoeveel liter in de vijver?',ctx:true,rm:true,
  uitleg:'Reken de inhoud uit in m³: lengte × breedte × diepte. 1 m³ is 1000 liter.',
  gen(r){ return {l:r.pick([2.5,3,3.5,4]),b:r.pick([1.5,2,2.4]),d:r.pick([0.6,0.8,0.75,1.2])} },
  fig:v=>FIG.doos(v.l,v.b,v.d,nl(v.l)+' m',nl(v.b)+' m',nl(v.d*100)+' cm'),   /* schets (ronde 28-12) */
  vraag:v=>`${kaart93('🐟 Vijver',[`De vijver is een rechthoekige bak van <b>${nl(v.l)} m</b> bij <b>${nl(v.b)} m</b>.`,`Hij is <b>${nl(v.d*100)} cm</b> diep.`])}Hoeveel liter water past erin?`,
  antw:v=>rondaf(v.l*v.b*v.d*1000,1), eenheid:'liter', dec:1, tol:.5,   /* 2812,5 en ook 2812 of 2813 goed (ronde 2-1) */
  stappen:v=>[st(`Diepte: ${nl(v.d*100)} cm = ${nl(v.d)} m`,v.d,'m'),st(`${nl(v.l)} × ${nl(v.b)} × ${nl(v.d)} = ${nl(rondaf(v.l*v.b*v.d,3))} m³`,rondaf(v.l*v.b*v.d,3),'m³'),st(`× 1000 = ${nl(rondaf(v.l*v.b*v.d*1000,1))} liter`,rondaf(v.l*v.b*v.d*1000,1))],
  fouten:v=>[[rondaf(v.l*v.b*v.d,3),'Dat is in m³. 1 m³ is 1000 liter.'],[Math.round(v.l*v.b*v.d*100*1000),'Reken de diepte eerst om naar meters.'],[Math.round(v.l*v.b*v.d*100),'1 m³ is 1000 liter, niet 100.']],
  anders:v=>`Een kubus van 1 m bij 1 m bij 1 m past 1000 pakken melk van 1 liter. Hoeveel van die kubussen passen in de vijver?`
});
L({id:'B10.ledengroei',niv:10,dom:'B',sub:'formules',naam:'Lineaire groei doortrekken',ctx:true,rm:true,
  uitleg:'Kijk hoeveel er elk jaar bij komt. Dat is steeds hetzelfde. Tel het aantal jaren tot het gevraagde jaar en reken door.',
  gen(r){ const s=r.int(180,420),d=r.pick([12,15,18,24,35]),j=r.int(2020,2022),k=r.int(6,10); return {s,d,j,k} },
  vraag:v=>`${bron('⚽ Leden van de club',bronTabel(['Jaar',String(v.j),String(v.j+1),String(v.j+2),String(v.j+3)],[['Leden',v.s,v.s+v.d,v.s+2*v.d,v.s+3*v.d]]))}De groei blijft elk jaar gelijk. Hoeveel leden heeft de club in ${v.j+v.k}?`,
  antw:v=>v.s+v.k*v.d, eenheid:'leden',
  stappen:v=>[st(`Per jaar: ${v.s+v.d} − ${v.s} = ${v.d} leden erbij`,v.d),st(`Van ${v.j} tot ${v.j+v.k} is ${v.k} jaar`,v.k,'jaar'),st(`${v.s} + ${v.k} × ${v.d} = ${v.s+v.k*v.d}`,v.s+v.k*v.d)],
  fouten:v=>[[v.s+(v.k-1)*v.d,'Tel de jaren nog eens: van '+v.j+' tot '+(v.j+v.k)+' is '+v.k+' jaar.'],[v.s+3*v.d+v.k*v.d,`Je begon bij ${v.j+3}, maar telde vanaf ${v.j}.`],[v.s*v.k,'Je deed keer. Er komt elk jaar hetzelfde aantal bij.']],
  anders:v=>`Maak de formule: leden = ${v.s} + ${v.d} × aantal jaren na ${v.j}.`
});

// ---------- Niveau 11 ----------
L({id:'G11.haakjes',niv:11,dom:'G',sub:'bewerkingen',naam:'Haakjes en machten op de rekenmachine',rm:true,dec:2,
  uitleg:'Eerst wat tussen haakjes staat, dan machten, dan keer en delen, dan plus en min. Zet op de rekenmachine zelf haakjes.',
  gen(r){ return {a:r.pick([2.5,3.4,4.5,6.2]),b:r.pick([1.8,2.7,3.1]),c:r.pick([3,4,5,8])} },
  vraag:v=>`Bereken <b>(${nl(v.a)} + ${nl(v.b)})² : ${v.c}</b>. Rond af op twee decimalen.`,
  antw:v=>rondaf((v.a+v.b)**2/v.c,2),
  stappen:v=>[st(`Haakjes: ${nl(v.a)} + ${nl(v.b)} = ${nl(rondaf(v.a+v.b,2))}`,rondaf(v.a+v.b,2)),st(`Kwadraat: ${nl(rondaf(v.a+v.b,2))}² = ${nl(rondaf((v.a+v.b)**2,4))}`,rondaf((v.a+v.b)**2,4)),st(`Gedeeld door ${v.c}: ${nl(rondaf((v.a+v.b)**2/v.c,2))}`,rondaf((v.a+v.b)**2/v.c,2))],
  fouten:v=>[[rondaf(v.a+v.b**2/v.c,2),'Zonder haakjes rekent de rekenmachine alleen het tweede getal in het kwadraat.'],[rondaf((v.a**2+v.b**2)/v.c,2),'Een kwadraat van een som is niet de som van de kwadraten.'],[rondaf((v.a+v.b)*2/v.c,2),'Kwadraat is keer zichzelf, niet keer 2.']],
  anders:v=>`Schat: ${nl(v.a)} + ${nl(v.b)} is ongeveer ${Math.round(v.a+v.b)}. In het kwadraat is dat ${Math.round(v.a+v.b)**2}. Gedeeld door ${v.c}?`
});
L({id:'G11.gemneg',niv:11,dom:'G',sub:'negatief',naam:'Gemiddelde met negatieve getallen',negatief:true,rm:true,dec:2,
  uitleg:'Tel alle getallen op, let op de mintekens. Deel door het aantal getallen.',
  gen(r){ let t; do{ t=Array.from({length:5},()=>rondaf(r.int(-60,45)/10,1)) }while(t.filter(x=>x<0).length<2||t.filter(x=>x>0).length<2); return {t} },
  vraag:v=>`${bron('🌡️ Temperatuur om 7 uur',bronTabel(['ma','di','wo','do','vr'],[v.t.map(x=>nl(x)+' °C')]))}Wat was de gemiddelde temperatuur om 7 uur? Rond af op twee decimalen.`,
  antw:v=>rondaf(v.t.reduce((a,b)=>a+b,0)/5,2), eenheid:'°C',
  stappen:v=>[st(`Samen: ${v.t.map(x=>nl(x)).join(' + ')} = ${nl(rondaf(v.t.reduce((a,b)=>a+b,0),1))}`,rondaf(v.t.reduce((a,b)=>a+b,0),1)),st(`Gedeeld door 5: ${nl(rondaf(v.t.reduce((a,b)=>a+b,0)/5,2))}`,rondaf(v.t.reduce((a,b)=>a+b,0)/5,2))],
  fouten:v=>[[rondaf(v.t.reduce((a,b)=>a+Math.abs(b),0)/5,2),'Je telde de temperaturen onder nul op alsof ze boven nul waren.'],[rondaf(v.t.reduce((a,b)=>a+b,0),2),'Dat is het totaal. Deel nog door 5.'],[rondaf((Math.max(...v.t)+Math.min(...v.t))/2,2),'Dat is het midden tussen de hoogste en laagste. Gebruik alle vijf.']],
  anders:v=>`Tel eerst alle temperaturen boven nul op, dan alle onder nul. Trek die twee van elkaar af en deel door 5.`
});
L({id:'V11.mengsel',niv:11,dom:'V',sub:'procent',naam:'Contextopgave: limonade aanlengen',ctx:true,rm:true,dec:2,
  uitleg:'De hoeveelheid siroop blijft gelijk als je water toevoegt. Reken uit hoeveel siroop erin zit. Bereken dan de nieuwe totale hoeveelheid.',
  gen(r){ let a,p,q; do{ a=r.pick([2,3,4,5]); p=r.pick([20,25,30]); q=r.pick([10,12,15]) }while(q>=p||Math.abs(a*p/q*100-Math.round(a*p/q*100))>1e-9); return {a,p,q} },
  vraag:v=>`${kaart93('🥤 Limonade',[`In een kan zit <b>${v.a} liter</b> limonade met <b>${v.p}% siroop</b>.`,`Je wilt dat er nog maar <b>${v.q}% siroop</b> in zit.`])}Hoeveel liter water moet je erbij doen?`,
  antw:v=>rondaf(v.a*v.p/v.q-v.a,2), eenheid:'liter',
  stappen:v=>[st(`Siroop: ${v.p}% van ${v.a} liter = ${nl(v.a*v.p/100)} liter`,v.a*v.p/100,'liter'),st(`${nl(v.a*v.p/100)} liter moet ${v.q}% zijn, dus totaal ${nl(v.a*v.p/100)} : ${nl(v.q/100)} = ${nl(rondaf(v.a*v.p/v.q,2))} liter`,rondaf(v.a*v.p/v.q,2),'liter'),st(`Water erbij: ${nl(rondaf(v.a*v.p/v.q,2))} − ${v.a} = ${nl(rondaf(v.a*v.p/v.q-v.a,2))}`,rondaf(v.a*v.p/v.q-v.a,2))],
  fouten:v=>[[rondaf(v.a*v.p/v.q,2),'Dat is de totale hoeveelheid. Er zat al '+v.a+' liter in.'],[rondaf(v.a*(v.p-v.q)/100,2),'Je rekende met het verschil in procenten. Kijk naar hoeveel siroop er is.'],[rondaf(v.a*v.p/100,2),'Dat is de siroop. De vraag is hoeveel water erbij moet.']],
  anders:v=>`Probeer: als je 1 liter water toevoegt, hoeveel procent siroop zit er dan in? Te veel? Probeer meer water.`
});
L({id:'V11.literprijs',niv:11,dom:'V',sub:'vtabel',naam:'Contextopgave: welke fles is voordeliger per liter?',ctx:true,rm:true,dec:1,
  uitleg:'Reken voor beide flessen de prijs per liter uit: prijs gedeeld door het aantal liter. Vergelijk dan.',
  gen(r){ let a,b,c,d; do{ a=r.pick([1.5,1.25,0.75]); b=r.pick([1.29,1.49,1.69,1.89]); c=r.pick([2,3]); d=r.pick([1.99,2.39,2.79,3.49]) }while(Math.abs(b/a-d/c)<0.03); return {a,b,c,d} },
  vraag:v=>`${bron('🥤 Sap in de supermarkt',bronTabel(['Fles','Inhoud','Prijs'],[['A',nl(v.a)+' liter',eur(v.b,true)],['B',nl(v.c)+' liter',eur(v.d,true)]]))}Hoeveel cent per liter is de voordeligste fles goedkoper? Rond af op één decimaal.`,
  antw:v=>rondaf(Math.abs(v.b/v.a-v.d/v.c)*100,1), eenheid:'cent',
  stappen:v=>[st(`A: ${eur(v.b,true)} : ${nl(v.a)} = ${nl(rondaf(v.b/v.a,4))} euro per liter`,rondaf(v.b/v.a,4)),st(`B: ${eur(v.d,true)} : ${nl(v.c)} = ${nl(rondaf(v.d/v.c,4))} euro per liter`,rondaf(v.d/v.c,4)),st(`Verschil: ${nl(rondaf(Math.abs(v.b/v.a-v.d/v.c)*100,1))} cent per liter`,rondaf(Math.abs(v.b/v.a-v.d/v.c)*100,1))],
  fouten:v=>[[rondaf(Math.abs(v.b-v.d)*100,1),'Dat is het verschil in prijs per fles. De vraag is per liter.'],[rondaf(Math.abs(v.b*v.a-v.d*v.c)*100,1),'Je deed keer. Prijs per liter is prijs gedeeld door liters.'],[rondaf(Math.abs(v.b/v.a-v.d/v.c),1),'Dat is in euro. De vraag is in cent.']],
  anders:v=>`Hoeveel zou ${nl(v.c)} liter van fles A kosten? Vergelijk dat met fles B.`
});
L({id:'M11.wiel',niv:11,dom:'M',sub:'oppervlak',naam:'Contextopgave: hoe vaak draait het wiel rond?',ctx:true,rm:true,
  uitleg:'Bij één keer rond legt het wiel zijn omtrek af: π × middellijn. Deel de afstand door de omtrek. Let op dezelfde eenheid.',
  gen(r){ return {d:r.pick([50,55,60,66,70,71]),k:r.pick([1,2,5])} },
  fig:v=>FIG.middellijn(v.d+' cm'),   /* schets (ronde 28-12) */
  vraag:v=>`${kaart93('🚲 Fietswiel',[`Het wiel heeft een middellijn van <b>${v.d} cm</b>.`,`Je fietst <b>${v.k} km</b>.`])}Hoeveel keer draait het wiel helemaal om? Rond af op een heel getal.`,
  antw:v=>Math.round(v.k*100000/(Math.PI*v.d)), eenheid:'keer', ookGoed:v=>[Math.round(v.k*100000/(3.14*v.d)),Math.round(v.k*100000/rondaf(Math.PI*v.d,2))],   /* met π = 3,14 of een afgeronde omtrek kom je net anders uit (ronde 2-1) */
  stappen:v=>[st(`Omtrek: π × ${v.d} = ${nl(rondaf(Math.PI*v.d,2))} cm`,rondaf(Math.PI*v.d,2),'cm'),st(`${v.k} km = ${duiz(String(v.k*100000))} cm`,v.k*100000,'cm'),st(`${duiz(String(v.k*100000))} : ${nl(rondaf(Math.PI*v.d,2))} ≈ ${Math.round(v.k*100000/(Math.PI*v.d))}`,Math.round(v.k*100000/(Math.PI*v.d)))],
  fouten:v=>[[Math.round(v.k*100000/v.d),'Je deelde door de middellijn. Eén rondje is de omtrek.'],[Math.round(v.k*10000/(Math.PI*v.d)),'1 km is 100.000 cm, niet 10.000.'],[Math.round(v.k*100000/(Math.PI*v.d/2)),'Je gebruikte de straal in plaats van de middellijn.']],
  anders:v=>`Eén rondje is ongeveer 3 × ${v.d} cm = ${3*v.d} cm. Hoeveel van die stukken passen in ${v.k} km?`
});
L({id:'M11.ladder',niv:11,dom:'M',sub:'meetkunde',naam:'Contextopgave: hoe hoog reikt de ladder?',ctx:true,rm:true,dec:2,verwar:['M6.pythagoras'],
  fig:v=>FIG.driehoek(v.a,Math.sqrt(v.l*v.l-v.a*v.a),nl(v.a)+' m','?',nl(v.l)+' m'),   /* schets (ronde 28-12) */
  uitleg:'De ladder, de muur en de grond vormen een rechthoekige driehoek. De ladder is de schuine zijde. Gebruik de stelling van Pythagoras.',
  gen(r){ return {l:r.pick([4,4.5,5,6,7]),a:r.pick([1.2,1.4,1.5,1.8])} },
  vraag:v=>`${kaart93('🧱 Ladder tegen de muur',[`De ladder is <b>${nl(v.l)} m</b> lang.`,`De voet staat <b>${nl(v.a)} m</b> van de muur.`])}Hoe hoog komt de ladder tegen de muur? Rond af op twee decimalen.`,
  antw:v=>rondaf(Math.sqrt(v.l**2-v.a**2),2), eenheid:'m',
  stappen:v=>[st(`${nl(v.l)}² − ${nl(v.a)}² = ${nl(rondaf(v.l**2,2))} − ${nl(rondaf(v.a**2,2))} = ${nl(rondaf(v.l**2-v.a**2,2))}`,rondaf(v.l**2-v.a**2,2)),st(`√${nl(rondaf(v.l**2-v.a**2,2))} = ${nl(rondaf(Math.sqrt(v.l**2-v.a**2),2))} m`,rondaf(Math.sqrt(v.l**2-v.a**2),2))],
  fouten:v=>[[rondaf(Math.sqrt(v.l**2+v.a**2),2),'Je telde de kwadraten op. De ladder is de langste zijde, dus trek af.'],[rondaf(v.l-v.a,2),'Je haalde de lengtes van elkaar af. Gebruik de kwadraten.'],[rondaf(v.l**2-v.a**2,2),'Neem nog de wortel.']],
  anders:v=>`De hoogte moet iets kleiner zijn dan ${nl(v.l)} m. Controleer: hoogte² + ${nl(v.a)}² moet ${nl(v.l)}² zijn.`
});
L({id:'B11.venn',niv:11,dom:'B',sub:'tabellen',naam:'Contextopgave: overlap tellen',ctx:true,
  uitleg:'Wie beide heeft, telt bij allebei mee. Tel de twee groepen op en haal de overlap één keer af. De rest heeft geen van beide.',
  gen(r){ let n,h,k,b; do{ n=r.int(24,32); h=r.int(8,16); k=r.int(6,14); b=r.int(2,6) }while(h+k-b>=n||b>=Math.min(h,k)); return {n,h,k,b} },
  vraag:v=>`${kaart93('🐶 Huisdieren in de klas',[`In de klas zitten <b>${v.n} leerlingen</b>.`,`<b>${v.h}</b> hebben een hond en <b>${v.k}</b> hebben een kat.`,`<b>${v.b}</b> leerlingen hebben allebei.`])}Hoeveel leerlingen hebben geen hond en geen kat?`,
  antw:v=>v.n-(v.h+v.k-v.b), eenheid:'leerlingen',
  stappen:v=>[st(`Hond of kat: ${v.h} + ${v.k} − ${v.b} = ${v.h+v.k-v.b}`,v.h+v.k-v.b),st(`Geen van beide: ${v.n} − ${v.h+v.k-v.b} = ${v.n-(v.h+v.k-v.b)}`,v.n-(v.h+v.k-v.b))],
  fouten:v=>[[v.n-v.h-v.k,`Je telde de ${v.b} met allebei twee keer mee.`],[v.n-v.h-v.k-v.b,'De leerlingen met allebei zitten al in beide groepen.'],[v.h+v.k-v.b,'Dat zijn de leerlingen met een hond of kat.']],
  anders:v=>`Teken twee cirkels die overlappen. Zet ${v.b} in het midden. Hoeveel staan er alleen bij hond, alleen bij kat?`
});

// ---------- Niveau 12 ----------
L({id:'G12.repeterend',niv:12,dom:'G',sub:'getalbegrip',naam:'Een repeterende breuk: welk cijfer staat waar?',
  uitleg:'Bij een repeterende breuk komt een groepje cijfers steeds terug. Kijk hoe lang dat groepje is. Gebruik de rest bij delen door die lengte.',
  gen(r){ const k=r.pick([[7,'142857'],[13,'076923'],[41,'02439'],[27,'037']]); return {k,p:r.int(15,60)} },
  vraag:v=>`1/${v.k[0]} = 0,${v.k[1].repeat(3)}… Welk cijfer staat op plek <b>${v.p}</b> achter de komma?`,
  antw:v=>+v.k[1][(v.p-1)%v.k[1].length],
  stappen:v=>[st(`Het groepje "${v.k[1]}" heeft ${v.k[1].length} cijfers`,v.k[1].length),st(`${v.p} : ${v.k[1].length} = ${Math.floor(v.p/v.k[1].length)} rest ${v.p%v.k[1].length}`,v.p%v.k[1].length),st(`Plek ${(v.p-1)%v.k[1].length+1} in het groepje: ${v.k[1][(v.p-1)%v.k[1].length]}`,+v.k[1][(v.p-1)%v.k[1].length])],
  fouten:v=>{ const L=v.k[1].length,i=(v.p-1)%L; return [[+v.k[1][(i+1)%L],'Je telde één plek te ver. Plek 1 is het eerste cijfer achter de komma.'],[+v.k[1][(i+L-1)%L],'Je telde één plek te weinig.'],[+v.k[1][v.p%10%L],'Je keek naar het laatste cijfer van '+v.p+'. Kijk naar de rest bij delen door '+L+'.'],...v.k[1].split('').map(c=>[+c,'Tel de plekken opnieuw. Gebruik de rest bij delen door '+L+'.'])] },
  anders:v=>`Schrijf de plekken ${v.k[1].length}, ${2*v.k[1].length}, ${3*v.k[1].length} … op. Daar staat steeds het laatste cijfer van het groepje.`
});
L({id:'G12.haar',niv:12,dom:'G',sub:'getalbegrip',naam:'Contextopgave: heel kleine maten',ctx:true,rm:true,
  uitleg:'Zet alles in dezelfde eenheid. 1 meter is 1000 millimeter. Deel de lengte door de dikte van één.',
  gen(r){ return {d:r.pick([0.04,0.05,0.08,0.1]),w:r.pick(['haar','vel papier']),m:r.pick([1,2,5])} },
  vraag:v=>`${kaart93('🔬 Heel dun',[`Een ${v.w} is <b>${nl(v.d)} mm</b> dik.`])}Hoeveel ${v.w==='haar'?'haren':'vellen'} leg je ${v.w==='haar'?'naast':'op'} elkaar voor een dikte van ${v.m} meter?`,
  antw:v=>Math.round(v.m*1000/v.d), eenheid:v=>v.w==='haar'?'haren':'vellen',
  stappen:v=>[st(`${v.m} m = ${duiz(String(v.m*1000))} mm`,v.m*1000,'mm'),st(`${duiz(String(v.m*1000))} : ${nl(v.d)} = ${duiz(String(Math.round(v.m*1000/v.d)))}`,Math.round(v.m*1000/v.d))],
  fouten:v=>[[Math.round(v.m*100/v.d),'1 meter is 1000 mm, niet 100.'],[Math.round(v.m/v.d),'Zet de meters eerst om naar millimeters.'],[Math.round(v.m*1000*v.d),'Je deed keer. Deel de lengte door de dikte.']],
  anders:v=>`Hoeveel ${v.w==='haar'?'haren':'vellen'} passen in 1 mm? Dat is 1 : ${nl(v.d)}. Hoeveel mm is ${v.m} meter?`
});
L({id:'V12.inhalen',niv:12,dom:'V',sub:'schaal',naam:'Contextopgave: wanneer haalt de scooter de fietser in?',ctx:true,rm:true,
  uitleg:'Reken eerst de voorsprong in km uit. De scooter wint per uur het verschil in snelheid. Voorsprong gedeeld door dat verschil is de tijd.',
  gen(r){ let f,s,m; do{ f=r.pick([15,16,18,20]); s=r.pick([25,30,36,40]); m=r.pick([10,15,20,30]) }while(Math.abs(f*m/(s-f)-Math.round(f*m/(s-f)))>1e-9); return {f,s,m} },
  vraag:v=>`${kaart93('🛵 Achterop',[`Een fietser vertrekt en rijdt <b>${v.f} km/u</b>.`,`<b>${v.m} minuten</b> later vertrekt een scooter van dezelfde plek, <b>${v.s} km/u</b>.`])}Na hoeveel minuten rijden haalt de scooter de fietser in?`,
  antw:v=>Math.round(v.f*v.m/(v.s-v.f)), eenheid:'minuten',
  stappen:v=>[st(`Voorsprong: ${v.f} × ${nl(v.m/60)} uur = ${nl(rondaf(v.f*v.m/60,3))} km`,rondaf(v.f*v.m/60,3),'km'),st(`Inloop per uur: ${v.s} − ${v.f} = ${v.s-v.f} km`,v.s-v.f,'km'),st(`${nl(rondaf(v.f*v.m/60,3))} : ${v.s-v.f} = ${nl(rondaf(v.f*v.m/60/(v.s-v.f),3))} uur = ${Math.round(v.f*v.m/(v.s-v.f))} minuten`,Math.round(v.f*v.m/(v.s-v.f)))],
  fouten:v=>[[Math.round(v.f*v.m/v.s),'Je deelde door de snelheid van de scooter. De scooter wint alleen het verschil.'],[Math.round(v.f*v.m/(v.s-v.f))+v.m,'Je telde de wachttijd van de scooter mee. De vraag is hoe lang de scooter rijdt.'],[v.s-v.f,'Dat is het verschil in snelheid.']],
  anders:v=>`Maak een tabel per 10 minuten: hoe ver is de fietser, hoe ver is de scooter? Wanneer zijn ze gelijk?`
});
L({id:'M12.bol',niv:12,dom:'M',sub:'inhoud',naam:'Inhoud van een bol',ctx:true,rm:true,dec:1,
  uitleg:'Inhoud van een bol = 4/3 × π × straal × straal × straal. Gebruik de straal in cm, dan krijg je cm³. 1000 cm³ = 1 liter.',
  gen(r){ const c=r.pick([['🏐 Bal','Een volleybal',[20,21,22]],['🏀 Basketbal','Een basketbal',[23,24,25]],['🌍 Globe','Een globe',[30,32,40]],['🤸 Skippybal','Een skippybal',[45,55,65]]]); return {c,d:r.pick(c[2])} },
  fig:v=>FIG.middellijn(v.d+' cm',true),   /* schets (ronde 28-12) */
  vraag:v=>`${kaart93(v.c[0],[`${v.c[1]} heeft een middellijn van <b>${v.d} cm</b>.`])}Hoeveel liter is de inhoud? Rond af op één decimaal.`,
  antw:v=>rondaf(4/3*Math.PI*(v.d/2)**3/1000,1), eenheid:'liter', ookGoed:v=>[rondaf(4/3*3.14*(v.d/2)**3/1000,1)],   /* met π = 3,14 (ronde 2-1) */
  stappen:v=>[st(`Straal: ${nl(v.d/2)} cm`,v.d/2,'cm'),st(`4/3 × π × ${nl(v.d/2)}³ = ${nl(rondaf(4/3*Math.PI*(v.d/2)**3,0))} cm³`,rondaf(4/3*Math.PI*(v.d/2)**3,0),'cm³'),st(`: 1000 = ${nl(rondaf(4/3*Math.PI*(v.d/2)**3/1000,1))} liter`,rondaf(4/3*Math.PI*(v.d/2)**3/1000,1))],
  fouten:v=>[[rondaf(4/3*Math.PI*v.d**3/1000,1),'Je rekende met de middellijn. Gebruik de straal.'],[rondaf(4/3*Math.PI*(v.d/2)**3/100,1),'1 liter is 1000 cm³, niet 100.'],[rondaf(Math.PI*(v.d/2)**3/1000,1),'Je vergat de 4/3 in de formule.']],
  anders:v=>`Een kubus van ${v.d} cm is ${duiz(String(v.d**3))} cm³. Een bol die erin past is ongeveer de helft daarvan (0,52 keer).`
});
L({id:'M12.helling',niv:12,dom:'M',sub:'meetkunde',naam:'Hellingspercentage van een weg',ctx:true,rm:true,dec:1,
  fig:v=>FIG.driehoek(v.a,v.a*.22,v.a+' m',v.h+' m','weg'),   /* schets (ronde 28-12) */
  uitleg:'Hellingspercentage = hoogteverschil gedeeld door de horizontale afstand, keer 100.',
  gen(r){ return {h:r.pick([24,30,36,45,54,60]),a:r.pick([400,500,600,800])} },
  vraag:v=>`${kaart93('⛰️ Bergweg',[`Een weg stijgt <b>${v.h} meter</b>.`,`Dat gebeurt over <b>${v.a} meter</b> horizontale afstand.`])}Wat is het hellingspercentage? Rond af op één decimaal.`,
  antw:v=>rondaf(v.h/v.a*100,1), eenheid:'%',
  stappen:v=>[st(`${v.h} : ${v.a} = ${nl(rondaf(v.h/v.a,4))}`,rondaf(v.h/v.a,4)),st(`× 100 = ${nl(rondaf(v.h/v.a*100,1))}%`,rondaf(v.h/v.a*100,1))],
  fouten:v=>[[rondaf(v.a/v.h,1),'Je deelde andersom. Hoogte gedeeld door afstand.'],[rondaf(v.h/v.a,3),'Doe nog keer 100 voor procent.'],[rondaf(v.h/(v.a+v.h)*100,1),'Deel door de horizontale afstand, niet door afstand plus hoogte.']],
  anders:v=>`10% helling betekent 10 m omhoog per 100 m. Hoeveel meter omhoog is het hier per 100 m?`
});
L({id:'B12.steekproef',niv:12,dom:'B',sub:'statistiek',naam:'Contextopgave: van steekproef naar schatting',ctx:true,rm:true,
  uitleg:'Reken uit welk deel van de steekproef iets kiest. Ga ervan uit dat dat deel in de hele groep hetzelfde is.',
  gen(r){ const s=r.pick([200,250,400,500]); let k; do{ k=r.int(Math.round(s*0.12),Math.round(s*0.6)) }while((k*20)%s!==0); return {s,k,t:r.pick([8000,12000,15000,24000])} },
  vraag:v=>`${kaart93('📋 Enquête',[`In een stad wonen <b>${duiz(String(v.t))} jongeren</b>. Onderzoekers vragen <b>${v.s} jongeren</b> wat ze willen.`,`<b>${v.k}</b> van hen willen een skatepark.`])}Hoeveel jongeren in de hele stad willen naar schatting een skatepark?`,
  antw:v=>Math.round(v.k/v.s*v.t), eenheid:'jongeren',
  stappen:v=>[st(`Deel: ${v.k} : ${v.s} = ${nl(v.k/v.s)} (${nl(rondaf(v.k/v.s*100,1))}%)`,v.k/v.s),st(`${nl(v.k/v.s)} × ${duiz(String(v.t))} = ${duiz(String(Math.round(v.k/v.s*v.t)))}`,Math.round(v.k/v.s*v.t))],
  fouten:v=>[[v.k,'Dat is alleen de steekproef.'],[Math.round(v.t-v.k/v.s*v.t),'Dat zijn de jongeren die géén skatepark willen.'],[Math.round(v.k*v.t/1000),'Je deelde door 1000 in plaats van door de grootte van de steekproef.']],
  anders:v=>`Hoeveel keer zo groot is de groep in de stad als de groep die je vroeg? Doe ${v.k} keer dat getal.`
});

// foute antwoorden: nooit gelijk aan het goede antwoord, geen dubbele; nieuw voor bestaande accounts pas na oefenen
LDS.slice(NIEUW_RONDE4_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,12,7);
  if(l.fouten&&l.antw){ const f=l.fouten; l.fouten=v=>{ const a=l.antw(v); return f(v).filter((x,i,al)=>isFinite(x[0])&&(x[0]>0||l.negatief)&&Math.abs(x[0]-a)>1e-9&&al.findIndex(y=>Math.abs(y[0]-x[0])<1e-9)===i) } } });
