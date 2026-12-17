// ---------- Verbeterronde 3 (11-12): groep 4 aanvullen en 3F Getallen ----------
// Groep 4 (niveau 2) had de minste leerdoelen en geen verhaalsommen: twee korte verhaalsommen, een verhaalsom met
// verhoudingstabel, dubbelen en halveren, meter en centimeter, en een plaatjesgrafiek. Vraagzinnen hoogstens 10 woorden.
// 3F (niveau 9-12): zinvol afronden, kommatijd, significante cijfers en rekenen met een rest in een context.
// Laadt na n9.js (bron, bronTabel) en vóór n95.js. Nieuwe leerdoelen tellen voor bestaande accounts pas na oefenen.
const NIEUW_RONDE3B_LDS = LDS.length;
const kaart94 = (titel,regels) => bron(titel,regels.map(x=>`<p>${x}</p>`).join(''));

// ---------- Niveau 2 (groep 4) ----------
L({id:'X2.stickers',niv:2,dom:'G',sub:'bewerkingen',naam:'Verhaalsom: stickers erbij',ctx:true,
  uitleg:'Er komt iets bij, dus je doet plus. Doe eerst de tientallen erbij en dan de losse.',
  gen(r){ let a,b; do{ a=r.int(21,59); b=r.int(12,38) }while(a%10+b%10<10||a+b>99); return {a,b} },
  vraag:v=>`${kaart94('⭐ Stickers',[`Je hebt <b>${v.a}</b> stickers.`,`Je krijgt er <b>${v.b}</b> bij.`])}Hoeveel stickers heb je nu?`,
  antw:v=>v.a+v.b, eenheid:'stickers',
  stappen:v=>[st(`${v.a} + ${v.b-v.b%10} = ${v.a+v.b-v.b%10}`,v.a+v.b-v.b%10),st(`${v.a+v.b-v.b%10} + ${v.b%10} = ${v.a+v.b}`,v.a+v.b)],
  fouten:v=>[[v.a+v.b-10,'Over de tien ga je naar het volgende tiental.'],[v.a-v.b,'Je krijgt er stickers bij. Doe plus.'],[v.a+v.b+10,'Tel de tientallen nog eens.']],
  anders:v=>`Spring op de getallenlijn: vanaf ${v.a} eerst ${v.b-v.b%10} verder, dan nog ${v.b%10}.`
});
L({id:'X2.snoep',niv:2,dom:'G',sub:'bewerkingen',naam:'Verhaalsom: snoepjes uitdelen',ctx:true,
  uitleg:'Er gaat iets af, dus je doet min. Haal eerst de tientallen eraf en dan de losse.',
  gen(r){ let a,b; do{ a=r.int(41,95); b=r.int(13,38) }while(a%10>=b%10||a-b<10); return {a,b} },
  vraag:v=>`${kaart94('🍬 Trakteren',[`In de zak zitten <b>${v.a}</b> snoepjes.`,`Je deelt er <b>${v.b}</b> uit.`])}Hoeveel snoepjes zitten er nog in de zak?`,
  antw:v=>v.a-v.b, eenheid:'snoepjes',
  stappen:v=>[st(`${v.a} − ${v.b-v.b%10} = ${v.a-v.b+v.b%10}`,v.a-v.b+v.b%10),st(`${v.a-v.b+v.b%10} − ${v.b%10} = ${v.a-v.b}`,v.a-v.b)],
  fouten:v=>[[v.a-v.b+10,'Onder de tien ga je naar het tiental ervoor.'],[v.a+v.b,'Je deelt snoepjes uit. Er gaan er dus af.'],[v.a-v.b-10,'Tel de tientallen nog eens.']],
  anders:v=>`Spring terug op de getallenlijn: vanaf ${v.a} eerst ${v.b-v.b%10} terug, dan nog ${v.b%10}.`
});
L({id:'X2.wielen',niv:2,dom:'V',sub:'vtabel',naam:'Verhaalsom: hoeveel wielen?',ctx:true,
  uitleg:'Elk ding heeft evenveel. Doe het aantal dingen keer het aantal per ding.',
  gen(r){ const d=r.pick([['fietsen','fiets',2,'🚲'],['auto\'s','auto',4,'🚗'],['stoelen','stoel',4,'🪑']]); return {d,n:r.int(3,9)} },
  vraag:v=>`${kaart94(v.d[3]+' '+v.d[0][0].toUpperCase()+v.d[0].slice(1),[`Er staan <b>${v.n} ${v.d[0]}</b>.`,`Elke ${v.d[1]} heeft <b>${v.d[2]}</b> ${v.d[1]==='stoel'?'poten':'wielen'}.`])}Hoeveel ${v.d[1]==='stoel'?'poten':'wielen'} zijn het samen?`,
  antw:v=>v.n*v.d[2],
  tabel:v=>({kop:[v.d[0],v.d[1]==='stoel'?'poten':'wielen'],rijen:[[1,v.d[2]],[v.n,v.n*v.d[2]]],leeg:[[1,1]]}),
  stappen:v=>[st(`1 ${v.d[1]}: ${v.d[2]}`),st(`${v.n} × ${v.d[2]} = ${v.n*v.d[2]}`,v.n*v.d[2])],
  fouten:v=>[[v.n+v.d[2],'Je deed plus. Elke '+v.d[1]+' heeft er '+v.d[2]+'. Doe keer.'],[(v.n-1)*v.d[2],'Tel nog eens hoeveel het er zijn.'],[(v.n+1)*v.d[2],'Je rekende met één '+v.d[1]+' te veel.']],
  anders:v=>`Tel in sprongen van ${v.d[2]}: ${v.d[2]}, ${2*v.d[2]}, ${3*v.d[2]} … Doe ${v.n} sprongen.`
});
L({id:'G02.dubbelhelft',niv:2,dom:'G',sub:'bewerkingen',naam:'Dubbel en helft tot 100',
  uitleg:'Dubbel is twee keer. De helft is in twee gelijke delen. Doe eerst de tientallen, dan de losse.',
  gen(r){ const d=r.int(0,1)===0; return {d,n:d?r.int(13,49):2*r.int(11,49)} },
  vraag:v=>v.d?`Wat is het dubbele van <b>${v.n}</b>?`:`Wat is de helft van <b>${v.n}</b>?`,
  antw:v=>v.d?2*v.n:v.n/2,
  stappen:v=>{ const t=v.n-v.n%10,e=v.n%10; if(!e) return [st(v.d?`Dubbel ${t} = ${2*t}`:`Helft van ${t} = ${t/2}`,v.d?2*t:t/2)]; // rond tiental: één stap, geen "dubbel 0"
    return v.d?[st(`Dubbel ${t} = ${2*t}`,2*t),st(`Dubbel ${e} = ${2*e}`,2*e),st(`${2*t} + ${2*e} = ${2*v.n}`,2*v.n)]:(t/10%2===0?[st(`Helft van ${t} = ${t/2}`,t/2),st(`Helft van ${e} = ${e/2}`,e/2),st(`${t/2} + ${e/2} = ${v.n/2}`,v.n/2)]:[st(`Helft van ${t-10} = ${(t-10)/2}`,(t-10)/2),st(`Helft van ${10+e} = ${(10+e)/2}`,(10+e)/2),st(`${(t-10)/2} + ${(10+e)/2} = ${v.n/2}`,v.n/2)]) },
  fouten:v=>v.d?[[v.n+2,'Dubbel is niet plus 2. Het is twee keer het getal.'],[2*v.n-10,'Kijk nog eens naar de losse. Kwamen die over de tien?'],[v.n*10,'Dat is keer 10. Dubbel is keer 2.']]:[[v.n-2,'De helft is niet min 2. Verdeel in twee gelijke delen.'],[v.n/2+5,'Controleer: doe je antwoord dubbel. Kom je op '+v.n+'?'],[2*v.n,'Dat is het dubbele. De vraag is de helft.']],
  anders:v=>v.d?`Splits ${v.n} in ${v.n-v.n%10} en ${v.n%10}. Doe ze allebei dubbel.`:`Verdeel ${v.n} knikkers over twee kinderen. Hoeveel krijgt ieder?`
});
L({id:'M02.meter',niv:2,dom:'M',sub:'eenheden',naam:'Meter en centimeter',
  uitleg:'1 meter is 100 centimeter. Tel de centimeters erbij.',
  gen(r){ const m=r.int(1,2); return {m,c:m===1?r.int(10,45):r.int(5,95)} }, // een kind van 2 meter bestaat niet: dan het bord in de klas
  vraag:v=>`${kaart94('📏 Meten',[v.m===1?`Jij bent <b>${v.m} meter en ${v.c} centimeter</b> lang.`:`Het bord is <b>${v.m} meter en ${v.c} centimeter</b> lang.`])}Hoeveel centimeter is dat?`,
  antw:v=>100*v.m+v.c, eenheid:'cm',
  stappen:v=>[st(`${v.m} meter = ${100*v.m} centimeter`,100*v.m,'cm'),st(`${100*v.m} + ${v.c} = ${100*v.m+v.c}`,100*v.m+v.c)],
  fouten:v=>[[v.m+v.c,'1 meter is 100 centimeter, niet 1.'],[10*v.m+v.c,'1 meter is 100 centimeter, niet 10.'],[100*v.m,'Je vergat de losse centimeters.']],
  anders:v=>`Leg ${v.m===1?'één meterlat':'twee meterlatten'} neer. Elke lat is 100 cm. Tel er ${v.c} cm bij.`
});
L({id:'B02.picto',niv:2,dom:'B',sub:'tabellen',naam:'Grafiek met plaatjes: hoeveel meer?',
  uitleg:'Tel de plaatjes in elke rij. Haal het kleinste getal van het grootste af.',
  gen(r){ const f=['appel','peer','banaan','druif']; let w,i,j; do{ w=f.map(()=>r.int(1,8)); i=r.int(0,3); j=r.int(0,3) }while(i===j||w[i]-w[j]<2); return {f,w,i,j} },
  vraag:v=>`${bron('🍎 Lievelingsfruit van de klas',FIG.picto(v.f.map((x,k)=>[x,v.w[k]]),'🙂'),'Elk gezichtje is één kind.')}Hoeveel kinderen meer kiezen ${v.f[v.i]} dan ${v.f[v.j]}?`,
  antw:v=>v.w[v.i]-v.w[v.j], eenheid:'kinderen',
  stappen:v=>[st(`${v.f[v.i]}: ${v.w[v.i]} ${v.w[v.i]===1?'kind':'kinderen'}`,v.w[v.i]),st(`${v.f[v.j]}: ${v.w[v.j]} ${v.w[v.j]===1?'kind':'kinderen'}`,v.w[v.j]),st(`${v.w[v.i]} − ${v.w[v.j]} = ${v.w[v.i]-v.w[v.j]}`,v.w[v.i]-v.w[v.j])],
  fouten:v=>[[v.w[v.i]+v.w[v.j],'Je telde ze bij elkaar. De vraag is hoeveel meer.'],[v.w[v.i],'Dat zijn alleen de kinderen bij '+v.f[v.i]+'.'],[v.w[v.j],'Dat zijn alleen de kinderen bij '+v.f[v.j]+'.']],
  anders:v=>`Leg de rijen naast elkaar. Hoeveel gezichtjes heeft ${v.f[v.i]} extra?`
});

// ---------- 3F Getallen (niveau 9-12) ----------
L({id:'G9.zinvol',niv:9,dom:'G',sub:'komma',naam:'Rekenmachine-uitkomst zinvol afronden',ctx:true,rm:true,dec:2,
  uitleg:'Geld rond je af op centen: twee cijfers achter de komma. Kijk naar het derde cijfer om te beslissen.',
  gen(r){ let t,n; do{ t=r.pick([50,100,125,200,250,1000]); n=r.pick([3,6,7,9,11,12]) }while(Math.abs(t/n*100-Math.round(t/n*100))<1e-9); return {t,n} },
  vraag:v=>`${kaart94('🧮 Prijs per kaartje',[`Een pakket van ${v.n} kaartjes kost <b>${eur(v.t)}</b>.`,`De rekenmachine geeft ${eur(v.t)} : ${v.n} = <b>${nl(v.t/v.n,7)}</b>.`])}Hoeveel kost één kaartje, afgerond op centen?`,
  antw:v=>rondaf(v.t/v.n,2), eenheid:'€',
  stappen:v=>[st(`${v.t} : ${v.n} = ${nl(v.t/v.n,5)}…`,rondaf(v.t/v.n,5)),st(`Op centen: ${nl(rondaf(v.t/v.n,2),2)}`,rondaf(v.t/v.n,2))],
  fouten:v=>[[Math.floor(v.t/v.n*100)/100,'Je liet de rest weg. Kijk naar het derde cijfer achter de komma.'],[rondaf(v.t/v.n,1),'Centen zijn twee cijfers achter de komma, niet één.'],[Math.round(v.t/v.n),'Op centen afronden, niet op hele euro\'s.']],
  anders:v=>`Schrijf de uitkomst op met drie cijfers achter de komma. Is het derde cijfer 5 of meer? Dan gaat het tweede cijfer omhoog.`
});
L({id:'G9.uurkomma',niv:9,dom:'G',sub:'komma',naam:'Tijd als kommagetal: uren in minuten',ctx:true,rm:true,
  uitleg:'Een uur heeft 60 minuten. Het deel achter de komma is een deel van 60 minuten, niet een aantal minuten.',
  gen(r){ const h=r.int(1,4),d=r.pick([0.1,0.15,0.2,0.25,0.35,0.4,0.45,0.6,0.75,0.8,0.9]); return {h,d,u:rondaf(h+d,2)} },
  vraag:v=>`${kaart94('⏱️ Werkbriefje',[`Op het werkbriefje staat: <b>${nl(v.u)} uur</b> gewerkt.`])}Hoeveel minuten is dat?`,
  antw:v=>Math.round(v.u*60), eenheid:'minuten',
  stappen:v=>[st(`${v.h} uur = ${60*v.h} minuten`,60*v.h,'minuten'),st(`${nl(v.d)} uur = ${nl(v.d)} × 60 = ${Math.round(v.d*60)} minuten`,Math.round(v.d*60),'minuten'),st(`Samen: ${60*v.h} + ${Math.round(v.d*60)} = ${Math.round(v.u*60)}`,Math.round(v.u*60))],
  fouten:v=>[[60*v.h+Math.round(v.d*100),`${nl(v.u)} uur is niet ${v.h} uur en ${Math.round(v.d*100)} minuten. Achter de komma staat een deel van een uur.`],[Math.round(v.u*100),'Een uur heeft 60 minuten, niet 100.'],[60*v.h,'Je vergat het deel achter de komma.']],
  anders:v=>`0,5 uur is een half uur: 30 minuten. 0,25 uur is een kwartier. Hoeveel is ${nl(v.d)} uur?`
});
L({id:'G10.significant',niv:10,dom:'G',sub:'getalbegrip',naam:'Afronden op significante cijfers',
  uitleg:'Significante cijfers tel je vanaf het eerste cijfer dat geen 0 is. Nullen vooraan tellen niet mee.',
  gen(r){ const e=r.pick([-2,-1,3,4,5]),m=r.int(1001,9899)/1000,s=e===-2?2:r.pick([2,3]); return {x:rondaf(m*10**e,10),s,e} },
  vraag:v=>`Rond <b>${nl(v.x,10)}</b> af op <b>${v.s} significante cijfers</b>.`,
  antw:v=>Number(v.x.toPrecision(v.s)), dec:6,
  stappen:v=>[st(`Het eerste cijfer dat geen 0 is: ${String(v.x).replace(/[0.]/g,'')[0]}`),st(`Bewaar ${v.s} cijfers vanaf daar en kijk naar het volgende cijfer`),st(`Uitkomst: ${nl(Number(v.x.toPrecision(v.s)),10)}`,Number(v.x.toPrecision(v.s)))],
  fouten:v=>[[rondaf(v.x,v.s),`Je rondde af op ${v.s} cijfers achter de komma. Significante cijfers tel je vanaf het eerste cijfer dat geen 0 is.`],[Number(v.x.toPrecision(v.s+1)),'Dat zijn te veel cijfers.'],[Number(v.x.toPrecision(v.s-1)),'Dat zijn te weinig cijfers.']],
  anders:v=>`Schrijf het getal in wetenschappelijke notatie. Rond het getal vóór × 10 af op ${v.s} cijfers.`
});
L({id:'G10.verf',niv:10,dom:'G',sub:'bewerkingen',naam:'Contextopgave: hoeveel blikken verf?',ctx:true,rm:true,
  uitleg:'Deel de oppervlakte door wat één blik dekt. Je kunt alleen hele blikken kopen, dus rond naar boven af.',
  gen(r){ let a,d,l; do{ a=r.int(28,95)+r.pick([0,0.5]); d=r.pick([7.5,10,12.5,15]); l=r.pick([1,2]) }while(Math.abs(a*l/d-Math.round(a*l/d))<1e-9); return {a,d,l} },
  vraag:v=>`${kaart94('🎨 Muren verven',[`De muren zijn samen <b>${nl(v.a)} m²</b>.`,`Je verft ze <b>${v.l===1?'één keer':'twee keer'}</b>.`,`Eén blik verf is genoeg voor <b>${nl(v.d)} m²</b>.`])}Hoeveel blikken verf moet je kopen?`,
  antw:v=>Math.ceil(v.a*v.l/v.d), eenheid:'blikken',
  stappen:v=>[st(`Te verven: ${v.l} × ${nl(v.a)} = ${nl(v.a*v.l)} m²`,v.a*v.l,'m²'),st(`${nl(v.a*v.l)} : ${nl(v.d)} = ${nl(rondaf(v.a*v.l/v.d,2))}`,rondaf(v.a*v.l/v.d,2)),st(`Naar boven: ${Math.ceil(v.a*v.l/v.d)} blikken`,Math.ceil(v.a*v.l/v.d))],
  fouten:v=>[[Math.floor(v.a*v.l/v.d),'Dan heb je te weinig verf. Rond naar boven af.'],[Math.ceil(v.a/v.d),v.l===2?'Je verft twee keer. Dat kost dubbel zoveel verf.':'Kijk nog eens naar de oppervlakte.'],[Math.round(v.a*v.l/v.d*10)/10,'Je kunt geen deel van een blik kopen.'],[Math.ceil(v.a*v.l/v.d)+1,'Dat is een blik te veel. Controleer hoeveel m² je met één blik minder kunt verven.']],
  anders:v=>`Hoeveel m² kun je verven met ${Math.floor(v.a*v.l/v.d)} blikken? Is dat genoeg voor ${nl(v.a*v.l)} m²?`
});
L({id:'G11.valuta',niv:11,dom:'G',sub:'komma',naam:'Contextopgave: geld wisselen',ctx:true,rm:true,dec:2,
  uitleg:'De koers zegt hoeveel vreemd geld je krijgt voor 1 euro. Van vreemd geld naar euro deel je door de koers.',
  gen(r){ const k=r.pick([[1.0842,'dollar'],[0.8563,'pond'],[11.27,'kroon'],[161.4,'yen']]),b=k[0]>100?r.pick([5000,8000,12000,20000]):k[0]>10?r.pick([500,750,1200]):r.pick([150,250,320,480]); return {k,b} },
  vraag:v=>`${kaart94('💱 Wisselkantoor',[`Stel: voor <b>€ 1</b> krijg je <b>${nl(v.k[0])} ${v.k[1]}</b>.`,`Je houdt <b>${duiz(String(v.b))} ${v.k[1]}</b> over na je reis.`])}Hoeveel euro is dat, afgerond op centen?`,
  antw:v=>rondaf(v.b/v.k[0],2), eenheid:'€',
  stappen:v=>[st(`Van ${v.k[1]} naar euro: delen door ${nl(v.k[0])}`),st(`${duiz(String(v.b))} : ${nl(v.k[0])} = ${nl(rondaf(v.b/v.k[0],2),2)}`,rondaf(v.b/v.k[0],2))],
  fouten:v=>[[rondaf(v.b*v.k[0],2),'Je deed keer. Je gaat van vreemd geld naar euro, dus deel door de koers.'],[Math.floor(v.b/v.k[0]*100)/100,'Rond af, niet afkappen. Kijk naar het derde cijfer achter de komma.'],[rondaf(v.b/v.k[0],0),'Afronden op centen, niet op hele euro\'s.']],
  anders:v=>`Controleer: doe je antwoord keer ${nl(v.k[0])}. Kom je dan ongeveer op ${duiz(String(v.b))} ${v.k[1]}?`
});
L({id:'G12.plank',niv:12,dom:'G',sub:'bewerkingen',naam:'Contextopgave: stukken zagen en de rest',ctx:true,rm:true,
  uitleg:'Deel de lengte van de plank door de lengte van een stuk. Alleen hele stukken tellen. Wat overblijft is de rest.',
  gen(r){ let p,s; do{ p=r.pick([180,210,240,270,300]); s=r.pick([35,40,45,55,65]) }while(p%s===0); return {p,s} },
  vraag:v=>`${kaart94('🪚 Planken zagen',[`Een plank is <b>${nl(v.p/100)} m</b> lang.`,`Je zaagt er zoveel mogelijk stukken van <b>${nl(v.s/100)} m</b> af.`])}Hoeveel centimeter blijft er over?`,
  antw:v=>v.p%v.s, eenheid:'cm',
  stappen:v=>[st(`${nl(v.p/100)} : ${nl(v.s/100)} = ${nl(rondaf(v.p/v.s,3))}, dus ${Math.floor(v.p/v.s)} hele stukken`,Math.floor(v.p/v.s),'stukken'),st(`${Math.floor(v.p/v.s)} × ${v.s} cm = ${Math.floor(v.p/v.s)*v.s} cm`,Math.floor(v.p/v.s)*v.s,'cm'),st(`Rest: ${v.p} − ${Math.floor(v.p/v.s)*v.s} = ${v.p%v.s}`,v.p%v.s)],
  fouten:v=>{ const q=v.p/v.s; return [[Math.round((q-Math.floor(q))*100),`De ${Math.round((q-Math.floor(q))*100)} achter de komma is een deel van een stuk, geen centimeters.`],[Math.floor(q),'Dat is het aantal hele stukken. De vraag is de rest.'],[v.s-v.p%v.s,'Dat is wat je tekortkomt voor nog een stuk.']] },
  anders:v=>`Zet de stukken in gedachten achter elkaar: ${v.s}, ${2*v.s}, ${3*v.s} cm … Waar kom je net onder ${v.p} cm uit?`
});

// foute antwoorden: nooit gelijk aan het goede antwoord, geen dubbele; nieuw voor bestaande accounts pas na oefenen
LDS.slice(NIEUW_RONDE3B_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,11,8);
  if(l.fouten&&l.antw){ const f=l.fouten; l.fouten=v=>{ const a=l.antw(v); return f(v).filter((x,i,al)=>isFinite(x[0])&&x[0]>0&&Math.abs(x[0]-a)>1e-9&&al.findIndex(y=>Math.abs(y[0]-x[0])<1e-9)===i) } } });
