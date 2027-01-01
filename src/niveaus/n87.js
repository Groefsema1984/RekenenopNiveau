// ===== Referentiesets 1-1-2027: aanvulling niveau 5-7 (groep 7 tot en met klas 1) =====
// Onderwerpen waar groep 8 het vaakst fout gaat: de rest van een deling als kommagetal of breuk, een procentuele
// stijging uit een grafiek, miljoenen en centen, schatten met "ongeveer", een realistische maat kiezen, de oppervlakte
// van een samengestelde vorm en afronden op tienduizendtallen. Alle opgaven zijn eigen opgaven met verzonnen gegevens;
// er is niets overgenomen uit de referentiesets (voorwaarden CvTE). Nieuwe leerdoelen tellen voor bestaande accounts
// pas mee na oefenen (sinds).
const NIEUW_REF87 = LDS.length;

/* ---------- 1. de rest van een deling als kommagetal of als breuk ---------- */
const VERDEEL87 = [['meter lint','kinderen','meter','kind'],['kilo zand','zakken','kilo','zak'],['liter sap','kannen','liter','kan'],['euro','kinderen','euro','kind']];
L({id:'G05.restkomma',niv:5,dom:'G',sub:'komma',naam:'Delen met rest: de rest als kommagetal',dec:2,
  uitleg:'Moet alles eerlijk verdeeld worden, dan deel je de rest ook. Deel de rest door het deelgetal en zet het achter de komma.',
  gen(r){ let a,b,i; do{ b=r.pick([2,4,5]); a=r.int(101,499); i=r.int(0,VERDEEL87.length-1) }while(a%b===0); /* niveau 5 (1F): hooguit 2 decimalen (keuring 16) */ return {a,b,i} },
  vraag:v=>{ const [w,d]=VERDEEL87[v.i]; return `Je verdeelt ${v.a} ${w} eerlijk over ${v.b} ${d}. Er mag niets overblijven. Hoeveel ${VERDEEL87[v.i][2]} is dat per ${VERDEEL87[v.i][3]}?` },
  antw:v=>rondaf(v.a/v.b,2), eenheid:v=>VERDEEL87[v.i][0]==='euro'?'€':VERDEEL87[v.i][2],
  stappen:v=>{ const q=Math.floor(v.a/v.b), r=v.a%v.b; return [st(`${v.a} : ${v.b} = ${q} rest ${r}`,q),st(`De rest ook verdelen: ${r} : ${v.b} = ${nl(rondaf(r/v.b,3))}`,rondaf(r/v.b,3)),st(`Samen: ${q} + ${nl(rondaf(r/v.b,3))} = ${nl(rondaf(v.a/v.b,3))}`,rondaf(v.a/v.b,3))] },
  fouten:v=>{ const q=Math.floor(v.a/v.b), r=v.a%v.b; return zonderGelijk(rondaf(v.a/v.b,3),[[q,'Dan blijft de rest over. Hier moet alles verdeeld worden.'],[rondaf(q+r/10,3),`De rest is ${r}, maar dat is niet ${nl(rondaf(r/10,1))}. Deel de rest nog door ${v.b}.`],[q+1,'Naar boven afronden hoeft niet: je kunt de rest precies verdelen.']]) },
  anders:v=>`Deel eerst zonder komma: ${v.a} : ${v.b}. Hoeveel blijft er over? Verdeel die rest ook over ${v.b}.`
});
const gcd87 = (a,b) => b? gcd87(b,a%b) : a;
L({id:'G06.restbreuk',niv:6,dom:'G',sub:'breuken',naam:'Delen met rest: de uitkomst als gemengd getal',
  uitleg:'Bij delen kun je de rest als breuk schrijven. 25 : 3 = 8 rest 1. De rest 1 deel je ook door 3: dat is 1/3. Dus 25 : 3 = 8 1/3.',
  gen(r){ let a,b; do{ b=r.pick([3,6,7,9]); a=r.int(100,700) }while(a%b<2||gcd87(a%b,b)!==1); return {a,b} },
  vraag:v=>`Reken uit: <b>${v.a} : ${v.b}</b>. Welke uitkomst is goed, geschreven als gemengd getal?`,
  opties:v=>{ const q=Math.floor(v.a/v.b), r=v.a%v.b; return [[`${q} ${r}/${v.b}`,true],[`${q},${r}`,false,`De rest is ${r}, maar dat is niet 0,${r}. Schrijf de rest als breuk: ${r}/${v.b}.`],[`${q} 1/${r}`,false,`Teller en noemer zijn omgedraaid. De rest ${r} staat boven de streep: ${r}/${v.b}.`],[`${q+1} ${r}/${v.b}`,false,`${v.b} × ${q+1} = ${v.b*(q+1)}. Dat is meer dan ${v.a}. Het hele getal is ${q}.`]] },
  anders:v=>`Hoe vaak past ${v.b} in ${v.a}? Dat is het hele getal. Wat overblijft, zet je boven de streep, met ${v.b} eronder.`
});

/* ---------- 2. een procentuele stijging uit een grafiek ---------- */
const GRAF87 = [['leden van de zwemclub','leden'],['bezoekers van de bieb per week','bezoekers'],['verkochte ijsjes in juli','ijsjes'],['fietsen in de stalling','fietsen']];
L({id:'B06.procgrafiek',niv:6,dom:'B',sub:'grafieken',naam:'Procentuele stijging aflezen uit een grafiek',
  uitleg:'Lees eerst beide getallen af. Reken het verschil uit. Deel het verschil door het oude getal en doe keer 100.',
  gen(r){ let a,p,ys,b; do{ a=r.pick([20,40,50,60,80,100,120,150,200,250,400]); p=r.pick([10,20,25,50]); b=a*(100+p)/100; ys=[10,20,25,50,100].find(y=>a%y===0&&b%y===0&&(b+y)/y<=10) }while(!Number.isInteger(b)||!ys); /* raster van hooguit 10 lijnen, beide staven precies op een lijn */ return {a,b,p,ys,i:r.int(0,GRAF87.length-1),j:r.int(2019,2024)} },
  fig:v=>FIG.staaf([String(v.j),String(v.j+1)],[v.a,v.b],{ymin:0,ymax:v.b+v.ys,ys:v.ys,yl:GRAF87[v.i][1]}),
  vraag:v=>`De grafiek laat het aantal ${GRAF87[v.i][0]} zien in ${v.j} en ${v.j+1}. Met hoeveel procent is het aantal gestegen?`,
  antw:v=>v.p, eenheid:'%',
  stappen:v=>[st(`Aflezen: ${v.a} en ${v.b}`,v.b),st(`Verschil: ${v.b} − ${v.a} = ${v.b-v.a}`,v.b-v.a),st(`${v.b-v.a} : ${v.a} × 100 = ${v.p}%`,v.p)],
  fouten:v=>zonderGelijk(v.p,[[v.b-v.a,'Dat is het verschil in aantallen, niet in procenten.'],[rondaf((v.b-v.a)/v.b*100,1),`Je deelde door het nieuwe getal. Deel door het oude getal: ${v.a}.`],[rondaf(v.b/v.a*100,1),'Dat is het nieuwe aantal als procent van het oude. De stijging is wat erbij kwam.']]),
  anders:v=>`Het oude aantal (${v.a}) is 100%. Hoeveel procent is het verschil daarvan?`
});

/* ---------- 3. miljoenen en centen ---------- */
L({id:'G05.centen',niv:5,dom:'G',sub:'komma',naam:'Centen en euro’s omrekenen',dec:2,
  uitleg:'100 cent is 1 euro. Van cent naar euro deel je door 100: de komma gaat twee plaatsen naar links. Van euro naar cent doe je keer 100.',
  gen(r){ const wat=r.pick(['naarEuro','naarCent']); return wat==='naarEuro'?{wat,c:r.int(105,9990)}:{wat,e:rondaf(r.int(102,490)/100,2),d:r.pick(['Een schrift','Een pen','Een gum','Een pakje stickers'])} },
  vraag:v=>v.wat==='naarEuro'?`In de spaarpot zit ${nl(v.c)} cent. Hoeveel euro is dat?`:`${v.d} kost ${eur(v.e)}. Hoeveel cent is dat?`,
  antw:v=>v.wat==='naarEuro'?rondaf(v.c/100,2):Math.round(v.e*100), eenheid:v=>v.wat==='naarEuro'?'€':'cent',
  stappen:v=>v.wat==='naarEuro'?[st(`100 cent = € 1`),st(`${nl(v.c)} : 100 = ${nl(rondaf(v.c/100,2))}`,rondaf(v.c/100,2))]:[st(`€ 1 = 100 cent`),st(`${nl(v.e)} × 100 = ${Math.round(v.e*100)}`,Math.round(v.e*100))],
  fouten:v=>v.wat==='naarEuro'?zonderGelijk(rondaf(v.c/100,2),[[rondaf(v.c/10,1),'Je deelde door 10. Er gaan 100 cent in een euro.'],[rondaf(v.c/1000,3),'Je deelde door 1000. Er gaan 100 cent in een euro.']]):zonderGelijk(Math.round(v.e*100),[[Math.round(v.e*10),'Je deed keer 10. Er gaan 100 cent in een euro.'],[Math.round(v.e*1000),'Je deed keer 1000. Er gaan 100 cent in een euro.']]),
  anders:v=>v.wat==='naarEuro'?'Tel hoeveel keer 100 cent erin past: dat zijn de hele euro’s. Wat overblijft, zijn de centen achter de komma.':'Elke euro is 100 cent. De centen achter de komma tel je erbij.'
});
const MLJ87 = [['Een museum had vorig jaar','bezoekers'],['Een filmpje is','keer bekeken'],['Een stad heeft','inwoners'],['Een streamingdienst heeft','abonnees']];
L({id:'G06.miljoen',niv:6,dom:'G',sub:'getalbegrip',naam:'Rekenen met miljoenen',dec:2,
  uitleg:'1 miljoen = 1.000.000, dat zijn zes nullen. 2,5 miljoen is 2.500.000. Van een groot getal naar miljoenen deel je door 1.000.000.',
  gen(r){ const wat=r.pick(['cijfers','miljoen','delen','cent']);
    if(wat==='cijfers') return {wat,m:rondaf(r.int(11,49)/10,1),i:r.int(0,MLJ87.length-1)};
    if(wat==='miljoen') return {wat,x:r.int(102,990)*10000,i:r.int(0,MLJ87.length-1)};
    if(wat==='delen'){ const n=r.pick([4,5,8]); return {wat,n,m:n*r.pick([0.25,0.5,0.75,1.5])} }
    return {wat,m:r.pick([1,2,3,5])} },
  vraag:v=>({cijfers:()=>`${MLJ87[v.i][0]} ${nl(v.m)} miljoen ${MLJ87[v.i][1]}. Hoeveel is dat, helemaal in cijfers?`,
    miljoen:()=>`${MLJ87[v.i][0]} ${nl(v.x)} ${MLJ87[v.i][1]}. Hoeveel miljoen is dat?`,
    delen:()=>`Een gemeente verdeelt ${nl(v.m)} miljoen euro eerlijk over ${v.n} scholen. Hoeveel euro krijgt elke school?`,
    cent:()=>`Een inzamelactie haalt ${v.m} miljoen cent op. Hoeveel euro is dat?`})[v.wat](),
  antw:v=>({cijfers:Math.round(v.m*1e6),miljoen:rondaf(v.x/1e6,2),delen:v.m*1e6/v.n,cent:v.m*1e6/100})[v.wat], eenheid:v=>v.wat==='delen'||v.wat==='cent'?'€':'',
  stappen:v=>({cijfers:[st('1 miljoen = 1.000.000'),st(`${nl(v.m)} × 1.000.000 = ${nl(Math.round(v.m*1e6))}`,Math.round(v.m*1e6))],
    miljoen:[st('Deel door 1.000.000'),st(`${nl(v.x)} : 1.000.000 = ${nl(rondaf(v.x/1e6,2))}`,rondaf(v.x/1e6,2))],
    delen:[st(`${nl(v.m)} miljoen = ${nl(v.m*1e6)}`,v.m*1e6),st(`${nl(v.m*1e6)} : ${v.n} = ${nl(v.m*1e6/v.n)}`,v.m*1e6/v.n)],
    cent:[st(`${v.m} miljoen cent = ${nl(v.m*1e6)} cent`,v.m*1e6),st(`${nl(v.m*1e6)} : 100 = ${nl(v.m*1e4)} euro`,v.m*1e4)]})[v.wat],
  fouten:v=>{ const a=({cijfers:Math.round(v.m*1e6),miljoen:rondaf(v.x/1e6,2),delen:v.m*1e6/v.n,cent:v.m*1e4})[v.wat];
    return zonderGelijk(a,[[a*10,'Te veel nullen. Een miljoen heeft er zes.'],[a/10,'Te weinig nullen. Een miljoen heeft er zes.'],...(v.wat==='cent'?[[v.m*1e6,'Dat is het aantal cent. Deel nog door 100 voor euro’s.']]:[])]) },
  anders:v=>'Schrijf 1.000.000 op en tel de nullen: zes. Bij 2,5 miljoen schuift de komma zes plaatsen naar rechts: 2.500.000.'
});

/* ---------- 4. schatten met "ongeveer" bij grote getallen ---------- */
L({id:'G06.ongeveer',niv:6,dom:'G',sub:'bewerkingen',naam:'Schatten: ongeveer hoeveel is het?',
  uitleg:'Rond elk getal af op een mooi rond getal, zoals 5000 of 20. Reken dan met de ronde getallen. Tel goed hoeveel nullen er zijn.',
  gen(r){ const op=r.pick(['keer','deel']); const k=r.pick([2,3,4,5,6,8]), m=r.pick([2,3,4,5]);
    if(op==='keer') return {op,a:k*1000+r.int(-40,40),b:m*10+r.pick([-1,1]),est:k*m*10000};
    const b=m*10+r.pick([-1,1]); return {op,a:k*m*10000+r.int(-300,300),b,est:k*1000} },
  vraag:v=>`Ongeveer hoeveel is <b>${nl(v.a)} ${v.op==='keer'?'×':':'} ${v.b}</b>? Reken niet precies uit, maar schat.`,
  opties:v=>{ const rb=Math.round(v.b/10)*10, ra=v.op==='keer'?Math.round(v.a/1000)*1000:Math.round(v.a/10000)*10000;
    const uitleg=`${nl(ra)} ${v.op==='keer'?'×':':'} ${rb} = ${nl(v.est)}.`;
    return [[nl(v.est),true],[nl(v.est/10),false,`Er mist een nul. Rond af: ${uitleg}`],[nl(v.est*10),false,`Er staat een nul te veel. Rond af: ${uitleg}`],[nl(v.est*100),false,`Dat is veel te groot. Rond af: ${uitleg}`]] },
  anders:v=>`Maak van ${nl(v.a)} en ${v.b} ronde getallen. Reken eerst zonder de nullen en zet de nullen er daarna achter.`
});

/* ---------- 5. een realistische maat kiezen ---------- */
const MAAT87 = [
  ['de lengte van een volwassen man','1,80 m','18 cm','18 m','1,80 km'],
  ['de hoogte van een voordeur','2 m','20 cm','20 m','2 km'],
  ['het gewicht van een pak suiker','1 kg','1 g','100 kg','10 g'],
  ['de inhoud van een pak melk','1 liter','1 ml','100 liter','10 ml'],
  ['de inhoud van een emmer','10 liter','10 ml','1.000 liter','0,1 liter'],
  ['het gewicht van een kinderfiets','10 kg','10 g','1.000 kg','100 g'],
  ['de lengte van een voetbalveld','100 m','100 cm','10 km','1 m'],
  ['de omtrek van de stam van een oude eik','3 m','3 cm','300 m','3 km'],
  ['de inhoud van een aquarium voor in de woonkamer','60 liter','60 ml','6.000 liter','0,6 liter'],
  ['het gewicht van een olifant','5.000 kg','5 kg','50 kg','500.000 kg'],
  ['de dikte van een dik leesboek','3 cm','3 m','30 m','0,03 mm'],
  ['de inhoud van een theelepel','5 ml','5 liter','50 liter','0,5 liter']];
L({id:'M05.realistisch',niv:5,dom:'M',sub:'eenheden',naam:'Welke maat kan kloppen?',
  uitleg:'Denk aan iets wat je kent. Een deur is ongeveer 2 meter hoog, een pak melk is 1 liter en een pak suiker weegt 1 kilo. Vergelijk daarmee.',
  gen(r){ return {i:r.int(0,MAAT87.length-1)} },
  vraag:v=>`Welke maat past het best bij <b>${MAAT87[v.i][0]}</b>?`,
  opties:v=>{ const [,g,...f]=MAAT87[v.i]; return [[g,true]].concat(f.map(x=>[x,false,`${x} is niet realistisch voor ${MAAT87[v.i][0]}. Vergelijk met iets wat je kent.`])) },
  anders:v=>'Stel je het voor. Past het in je hand, is het zo groot als jij, of zo groot als een huis? Kies dan de maat die daarbij hoort.'
});

/* ---------- 6. oppervlakte van een samengestelde vorm, afronden op tienduizendtallen ---------- */
L({id:'M06.huisvorm',niv:6,dom:'M',sub:'oppervlak',naam:'Oppervlakte van een samengestelde vorm',
  uitleg:'Verdeel de vorm in stukken die je kent: een rechthoek en een driehoek. Reken elk stuk uit en tel ze op. Een driehoek is de helft van een rechthoek.',
  gen(r){ return {b:r.pick([4,6,8,10]),h:r.pick([3,4,5,6]),t:r.pick([2,3,4])} },
  fig:v=>FIG.huis(v.b,v.h,v.t,v.b+' m',v.h+' m',v.t+' m'),
  vraag:v=>`De voorkant van een schuurtje is een rechthoek met een driehoek erop. De rechthoek is ${v.b} m breed en ${v.h} m hoog. De driehoek is ${v.t} m hoog. Hoeveel m² is de hele voorkant?`,
  antw:v=>v.b*v.h+v.b*v.t/2, eenheid:'m²',
  stappen:v=>[st(`Rechthoek: ${v.b} × ${v.h} = ${v.b*v.h}`,v.b*v.h),st(`Driehoek: ${v.b} × ${v.t} : 2 = ${v.b*v.t/2}`,v.b*v.t/2),st(`Samen: ${v.b*v.h} + ${v.b*v.t/2} = ${v.b*v.h+v.b*v.t/2}`,v.b*v.h+v.b*v.t/2)],
  fouten:v=>zonderGelijk(v.b*v.h+v.b*v.t/2,[[v.b*v.h+v.b*v.t,'De driehoek is de helft van een rechthoek. Deel die door 2.'],[v.b*v.h,'Je vergat de driehoek bovenop.'],[(v.b*v.h+v.b*v.t)/2,'Alleen de driehoek deel je door 2, niet de rechthoek.']]),
  anders:v=>`Teken een streep tussen de rechthoek en het dak. Reken de rechthoek uit (${v.b} × ${v.h}). Het dak is een halve rechthoek van ${v.b} bij ${v.t}.`
});
const GROOT87 = [['In een provincie wonen','inwoners'],['Een voetbalclub heeft','fans op social media'],['Een pretpark had dit jaar','bezoekers'],['Een krant wordt gelezen door','mensen']];
L({id:'G07.tienduizend',niv:7,dom:'G',sub:'getalbegrip',naam:'Afronden op tienduizendtallen en honderdduizendtallen',
  uitleg:'Zoek de plek waarop je afrondt. Kijk naar het cijfer rechts daarvan. Is dat 5 of meer, dan rond je naar boven af. Alle cijfers daarna worden nul.',
  gen(r){ const op=r.pick([10000,100000]); let x; do{ x=r.int(1020,9980)*1000+r.int(0,999) }while(Math.floor(x/(op/10))%10===0||x%op<op/100); return {x,op,i:r.int(0,GROOT87.length-1)} },
  vraag:v=>`${GROOT87[v.i][0]} ${nl(v.x)} ${GROOT87[v.i][1]}. Rond dit getal af op ${v.op===10000?'tienduizendtallen':'honderdduizendtallen'}.`,
  antw:v=>Math.round(v.x/v.op)*v.op,
  stappen:v=>[st(`Kijk naar het cijfer rechts van de ${v.op===10000?'tienduizendtallen':'honderdduizendtallen'}: ${Math.floor(v.x/(v.op/10))%10}`,Math.floor(v.x/(v.op/10))%10),st(`${Math.floor(v.x/(v.op/10))%10>=5?'5 of meer: naar boven':'4 of minder: naar beneden'}, dus ${nl(Math.round(v.x/v.op)*v.op)}`,Math.round(v.x/v.op)*v.op)],
  fouten:v=>zonderGelijk(Math.round(v.x/v.op)*v.op,[[Math.floor(v.x/v.op)*v.op===Math.round(v.x/v.op)*v.op?Math.ceil(v.x/v.op)*v.op:Math.floor(v.x/v.op)*v.op,'Kijk nog eens naar het cijfer rechts van de plek waarop je afrondt.'],[Math.round(v.x/(v.op/10))*(v.op/10),'Je rondde af op een plek te ver naar rechts.'],[Math.round(v.x/(v.op*10))*v.op*10,'Je rondde af op een plek te ver naar links.']]),
  anders:v=>`Zet een streep achter het cijfer van de ${v.op===10000?'tienduizendtallen':'honderdduizendtallen'}. Kijk naar het eerste cijfer na de streep.`
});

LDS.slice(NIEUW_REF87).forEach(l=>{ l.sinds=Date.UTC(2027,0,1,10) });
