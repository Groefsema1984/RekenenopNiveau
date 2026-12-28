// ===== Grote ronde 22-12: kans en combinatoriek (kerndoel VO-11B), van kanstaal (niveau 6) naar berekenen (7-8) =====
// Volgorde volgens het kerndoel: eerst kanswoorden en vergelijken, dan kans als breuk en procent, verwachting,
// rooster en combinaties. Alleen verzonnen situaties met dobbelstenen, munten, knikkers en loten: niets veroudert.
// Nieuwe leerdoelen tellen voor bestaande accounts pas mee na oefenen (sinds).
const NIEUW_KANS_LDS = LDS.length;
const KANSWOORD = ['Onmogelijk','Kleine kans','Even grote kans','Grote kans','Zeker'];
// [situatie, gebeurtenis, index in KANSWOORD, waarom]
const DOB='Je gooit een gewone dobbelsteen.', ZAK='In een zak zitten 9 rode knikkers en 1 blauwe. Je pakt er zonder te kijken één.';
const KAART='Je trekt een kaartje uit de getallen 1 tot en met 10.', SOK='In een la liggen 8 zwarte sokken en 2 witte. Je pakt er zonder te kijken één.', BAK='In een bak liggen 5 groene en 5 gele ballen. Je pakt er zonder te kijken één.';
const KANSSIT = [
  [DOB,'je een 7 gooit',0,'Een dobbelsteen heeft geen 7. Het kan dus nooit.'],
  [DOB,'je minder dan 7 gooit',4,'Elke kant van de dobbelsteen is minder dan 7. Het gebeurt dus altijd.'],
  ['Je gooit een munt.','hij op kop valt',2,'Een munt heeft twee kanten: kop en munt. Kop is één van de twee.'],
  [DOB,'je een 6 gooit',1,'Een 6 is maar één van de zes kanten.'],
  [DOB,'je meer dan 1 gooit',3,'Vijf van de zes kanten zijn meer dan 1.'],
  [ZAK,'je een rode pakt',3,'Bijna alle knikkers zijn rood.'],
  [ZAK,'je een blauwe pakt',1,'Er is maar één blauwe knikker tussen tien.'],
  [ZAK,'je een groene pakt',0,'Er zit geen groene knikker in de zak.'],
  [DOB,'je een even getal gooit',2,'Drie kanten zijn even (2, 4 en 6) en drie zijn oneven.'],
  [KAART,'het getal kleiner is dan 11',4,'Alle kaartjes zijn kleiner dan 11.'],
  [KAART,'je de 10 trekt',1,'Er is maar één kaartje met 10, tussen tien kaartjes.'],
  [KAART,'het getal 0 is',0,'Er is geen kaartje met 0.'],
  [KAART,'het getal oneven is',2,'Vijf kaartjes zijn oneven en vijf zijn even.'],
  [KAART,'het getal groter is dan 1',3,'Negen van de tien kaartjes zijn groter dan 1.'],
  [SOK,'je een zwarte pakt',3,'De meeste sokken zijn zwart.'],
  [SOK,'je een witte pakt',1,'Maar twee van de tien sokken zijn wit.'],
  [SOK,'je een rode pakt',0,'Er liggen geen rode sokken in de la.'],
  [BAK,'je een groene pakt',2,'Er zijn evenveel groene als gele ballen.'],
  [BAK,'je een groene of een gele pakt',4,'Alle ballen zijn groen of geel.'],
  ['Een draaischijf heeft 4 vakken. Ze zijn allemaal rood.','de pijl op rood stopt',4,'Elk vak is rood. Het gebeurt dus altijd.']];
const FRUIT = ['appel','peer','kers','druif'];

L({id:'B06.kanswoorden',niv:6,dom:'B',sub:'statistiek',kans:true,naam:'Kans in woorden: onmogelijk, klein, groot of zeker',
  uitleg:'Kan het nooit? Dan is het onmogelijk. Gebeurt het altijd? Dan is het zeker. Daartussen is de kans klein, even groot of groot.',
  gen(r){ const i=r.int(0,KANSSIT.length-1), g=KANSSIT[i][2]; const ander=r.shuffle([0,1,2,3,4].filter(x=>x!==g)).slice(0,3); return {i,ander} },
  vraag:v=>`${KANSSIT[v.i][0]} Hoe groot is de kans dat ${KANSSIT[v.i][1]}?`,
  opties:v=>{ const [,,g,w]=KANSSIT[v.i]; return [[KANSWOORD[g],true]].concat(v.ander.map(a=>[KANSWOORD[a],false,`${w} Dus: ${KANSWOORD[g].toLowerCase()}.`])) },
  anders:v=>'Vraag jezelf eerst: kan het ooit? Gebeurt het altijd? Tel daarna hoeveel uitkomsten goed zijn en hoeveel er zijn.'
});
L({id:'B06.draaischijf',niv:6,dom:'B',sub:'statistiek',kans:true,naam:'Kansen vergelijken op een draaischijf',
  uitleg:'Hoe groter het vak, hoe groter de kans dat de pijl daar stopt.',
  gen(r){ const n=r.pick([3,4]); const f=r.shuffle(FRUIT.slice()).slice(0,n); let w; do{ w=f.map(()=>r.int(1,5)) }while(new Set(w).size<n); return {f,w,t:r.pick(['grootst','kleinst'])} },
  vraag:v=>`Je draait aan de schijf. Bij welk vak is de kans het ${v.t}?`,
  fig:v=>FIG.taart(v.f.map((x,i)=>({w:v.w[i],label:x,kort:''}))).replace('</svg>','<polygon points="130,46 121,120 139,120" fill="var(--ink)"/><circle cx="130" cy="120" r="9" fill="var(--ink)"/></svg>'),
  opties:v=>{ const doel=v.t==='grootst'?Math.max(...v.w):Math.min(...v.w), i=v.w.indexOf(doel); const ander=v.t==='grootst'?'kleinst':'grootst';
    return [[v.f[i][0].toUpperCase()+v.f[i].slice(1),true]].concat(v.f.map((x,j)=>j===i?null:[x[0].toUpperCase()+x.slice(1),false,v.w[j]===(v.t==='grootst'?Math.min(...v.w):Math.max(...v.w))?`Daar is de kans het ${ander}. Kijk naar het ${v.t==='grootst'?'grootste':'kleinste'} vak.`:`Dat vak is niet het ${v.t==='grootst'?'grootste':'kleinste'}. Vergelijk alle vakken.`]).filter(Boolean)).slice(0,3).concat([['Bij elk vak even groot',false,'De vakken zijn niet even groot. Dan is de kans ook niet gelijk.']]) },
  anders:v=>`Zoek het ${v.t==='grootst'?'grootste':'kleinste'} vak. Hoe ${v.t==='grootst'?'groter':'kleiner'} het vak, hoe ${v.t==='grootst'?'groter':'kleiner'} de kans.`
});
L({id:'B07.kansbreuk',niv:7,dom:'B',sub:'statistiek',kans:true,kansMax:()=>1,breukAntw:true,naam:'Kans als breuk: gunstig gedeeld door alle uitkomsten',dec:9,tol:.002,toon:x=>fr(x),verwar:['G1.breukvan'],
  uitleg:'Kans = aantal gunstige uitkomsten gedeeld door het aantal mogelijke uitkomsten. Vereenvoudig de breuk als het kan.',
  gen(r){ let a,b,c; do{ a=r.int(2,8);b=r.int(2,8);c=r.int(2,8) }while(a===b||b===c||a===c); return {a,b,c,k:r.pick(['knikkers','snoepjes','ballen'])} },
  vraag:v=>`In een zak zitten ${v.a} rode, ${v.b} blauwe en ${v.c} gele ${v.k}. Je pakt er zonder te kijken één. Hoe groot is de kans op blauw? Geef je antwoord als breuk.`,
  antw:v=>v.b/(v.a+v.b+v.c),
  stappen:v=>{ const t=v.a+v.b+v.c, g=ggd(v.b,t); return [st(`Alle ${v.k}: ${v.a} + ${v.b} + ${v.c} = ${t}`,t),st(`Blauw: ${v.b} van de ${t}`,v.b),st(`Kans: ${v.b}/${t}${g>1?' = '+fr(v.b/t):''}`,v.b/t)] },
  fouten:v=>{ const t=v.a+v.b+v.c; return zonderGelijk(v.b/t,[[v.b/(v.a+v.c),'Je deelde door de andere kleuren. Deel door alle '+v.k+'.'],[(v.a+v.c)/t,'Dat is de kans op níet blauw.'],[1/3,'Er zijn drie kleuren, maar niet evenveel van elke kleur.'],[1/t,'Er zijn '+v.b+' blauwe, niet één.'],[v.a/t,'Dat is de kans op rood. De vraag gaat over blauw.'],[v.c/t,'Dat is de kans op geel. De vraag gaat over blauw.'],[v.b/(v.a+v.b),'Je vergat de gele '+v.k+'. Deel door alle '+v.k+'.']]) },
  anders:v=>`Stel je voor dat je alle ${v.a+v.b+v.c} ${v.k} op een rij legt. Hoeveel daarvan zijn blauw? Dat getal komt boven de streep.`
});
L({id:'B07.kansprocent',niv:7,dom:'B',sub:'statistiek',kans:true,kansMax:()=>100,naam:'Kans in procent',dec:1,verwar:['V1.procent'],
  uitleg:'Reken eerst de kans uit als deel van het geheel. Doe dat keer 100, dan heb je de kans in procent.',
  gen(r){ const t=r.pick([50,80,200,250,400,500]); let p; do{ p=r.int(1,Math.floor(t/4)) }while((p*100/t*10)%5!==0); return {t,p,c:r.pick(['de schoolloterij','de kerstloterij','de tombola'])} },
  vraag:v=>`Bij ${v.c} zijn ${v.t} loten. Op ${v.p} ${v.p===1?'lot':'loten'} valt een prijs. Je koopt één lot. Hoe groot is de kans op een prijs in procent?`,
  antw:v=>rondaf(v.p/v.t*100,1), eenheid:'%',
  stappen:v=>[st(`Kans: ${v.p} van de ${v.t} = ${v.p}/${v.t}`),st(`${v.p} : ${v.t} = ${nl(v.p/v.t)}`,v.p/v.t),st(`${nl(v.p/v.t)} × 100 = ${nl(rondaf(v.p/v.t*100,1))}%`,rondaf(v.p/v.t*100,1))],
  fouten:v=>zonderGelijk(rondaf(v.p/v.t*100,1),[[v.p,'Dat is het aantal prijzen. Reken uit welk deel van alle loten dat is.'],[rondaf((v.t-v.p)/v.t*100,1),'Dat is de kans op géén prijs.'],[rondaf(v.p/v.t*10,2),'Je deed keer 10. Voor procent doe je keer 100.'],[rondaf(v.t/v.p,1),'Je deelde andersom. Deel het aantal prijzen door alle loten.'],[rondaf(v.p/(v.t-v.p)*100,1),'Je deelde door de loten zonder prijs. Deel door alle loten.']]),
  anders:v=>`Stel dat er 100 loten waren. Hoeveel prijzen zouden er dan zijn? Bij ${v.t} loten zijn het er ${v.p}.`
});
const VERWACHT=[['Je gooit','keer met een gewone dobbelsteen.','een 6',1/6],['Je gooit','keer met een gewone dobbelsteen.','een even getal',1/2],['Je gooit','keer een munt op.','kop',1/2],['Je draait','keer aan een draaischijf met 4 even grote vakken. Eén vak is rood.','rood',1/4],['Je draait','keer aan een draaischijf met 3 even grote vakken. Eén vak is blauw.','blauw',1/3]];
L({id:'B07.verwachting',niv:7,dom:'B',sub:'statistiek',kans:true,kansMax:v=>v.n,naam:'Hoe vaak verwacht je het?',verwar:['B07.kansbreuk'],
  uitleg:'Verwachting = aantal keer × kans. Bij een kans van 1/6 verwacht je het ongeveer 1 op de 6 keer.',
  gen(r){ const i=r.int(0,VERWACHT.length-1); return {i,n:r.pick([60,120,240,300,600])} },
  vraag:v=>{ const [w,d,u]=VERWACHT[v.i]; return `${w} ${v.n} ${d} Hoe vaak verwacht je ongeveer ${u}?` },
  antw:v=>v.n*VERWACHT[v.i][3], eenheid:'keer',
  stappen:v=>{ const [,,u,p]=VERWACHT[v.i]; return [st(`Kans op ${u}: ${fr(p)}`,p),st(`${fr(p)} van ${v.n} = ${v.n} : ${Math.round(1/p)} = ${v.n*p}`,v.n*p)] },
  fouten:v=>{ const p=VERWACHT[v.i][3], dob=/dobbelsteen/.test(VERWACHT[v.i][1]); return zonderGelijk(v.n*p,[[v.n-v.n*p,'Dat is hoe vaak het níet gebeurt.'],[v.n/2,'Niet elke kans is 50%. Reken met de kans '+fr(p)+'.'],[Math.round(1/p),'Dat is het aantal mogelijke uitkomsten. Deel '+v.n+' door dat getal.'],[v.n*p*2,'Je verdubbelde. Neem '+fr(p)+' van '+v.n+'.'],[v.n/6,dob?'Je nam de kans op één getal. Er zijn 3 even getallen.':'Niet alles gaat met een dobbelsteen. Hier is de kans '+fr(p)+'.'],[v.n*p/2,'Je nam de helft te weinig. Neem '+fr(p)+' van '+v.n+'.']]) },
  anders:v=>{ const p=VERWACHT[v.i][3]; return `Verdeel de ${v.n} keer in groepjes van ${Math.round(1/p)}. In elk groepje verwacht je het ongeveer één keer.` }
});
const somRooster = () => `<div aria-hidden="true"><table class="vtab"><thead><tr><th>+</th>${[1,2,3,4,5,6].map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${[1,2,3,4,5,6].map(a=>`<tr><th>${a}</th>${[1,2,3,4,5,6].map(b=>`<td>${a+b}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
L({id:'B08.rooster',niv:8,dom:'B',sub:'statistiek',kans:true,kansMax:()=>1,breukAntw:true,naam:'Kans met twee dobbelstenen (rooster)',dec:9,tol:.002,toon:x=>fr(x),verwar:['B07.kansbreuk'],
  uitleg:'Bij twee dobbelstenen zijn er 6 × 6 = 36 uitkomsten. Zet ze in een rooster en tel de vakjes die passen.',
  gen(r){ return {s:r.pick([3,4,5,6,7,8,9,10,11])} },
  vraag:v=>`Je gooit met twee gewone dobbelstenen en telt de ogen op. Hoe groot is de kans dat de som ${v.s} is? Geef je antwoord als breuk.`,
  model:v=>({svg:somRooster(),tekst:'In het rooster staan alle 36 uitkomsten. Tel de vakjes met jouw som.'}),
  antw:v=>(6-Math.abs(7-v.s))/36,
  stappen:v=>{ const k=6-Math.abs(7-v.s); return [st('Alle uitkomsten: 6 × 6 = 36',36),st(`Vakjes met som ${v.s}: ${k}`,k),st(`Kans: ${k}/36${ggd(k,36)>1?' = '+fr(k/36):''}`,k/36)] },
  fouten:v=>{ const k=6-Math.abs(7-v.s); return zonderGelijk(k/36,[[1/11,'Er zijn 11 sommen, maar die zijn niet even vaak. Tel de vakjes in het rooster.'],[1/36,`Je kunt ${v.s} op ${k} manieren gooien, niet op één.`],[k/6,'Er zijn 36 uitkomsten, niet 6.'],[k/12,'Er zijn 6 × 6 uitkomsten, niet 6 + 6.'],...(k>1?[[Math.ceil(k/2)/36,'Je telde 1 en 2 en 2 en 1 als één uitkomst. Het zijn er twee.']]:[])]) },
  anders:v=>`Schrijf de manieren op: bijvoorbeeld ${v.s>7?v.s-6:1} en ${v.s>7?6:v.s-1}. Let op: 1 en 2 is iets anders dan 2 en 1.`
});
const LUNCH=[['broodjes','drankjes','soorten fruit'],['shirts','broeken','petten'],['voorgerechten','hoofdgerechten','toetjes']];
L({id:'B08.combinaties',niv:8,dom:'B',sub:'statistiek',kans:true,naam:'Combinaties tellen (boomdiagram)',verwar:['B08.rooster'],
  uitleg:'Bij elke keuze horen alle keuzes daarna. Vermenigvuldig daarom de aantallen: 3 shirts en 2 broeken geven 3 × 2 = 6 combinaties.',
  gen(r){ return {i:r.int(0,LUNCH.length-1),a:r.int(2,5),b:r.int(2,4),c:r.int(2,4)} },
  vraag:v=>{ const [x,y,z]=LUNCH[v.i]; return `Je kiest uit ${v.a} ${x}, ${v.b} ${y} en ${v.c} ${z}. Je neemt van elk één. Hoeveel combinaties zijn er?` },
  antw:v=>v.a*v.b*v.c, eenheid:'combinaties',
  stappen:v=>{ const [x,y]=LUNCH[v.i]; return [st(`${x[0].toUpperCase()+x.slice(1)} en ${y}: ${v.a} × ${v.b} = ${v.a*v.b}`,v.a*v.b),st(`Met de derde keuze: ${v.a*v.b} × ${v.c} = ${v.a*v.b*v.c}`,v.a*v.b*v.c)] },
  fouten:v=>zonderGelijk(v.a*v.b*v.c,[[v.a+v.b+v.c,'Bij elke keuze horen alle andere keuzes. Vermenigvuldig in plaats van optellen.'],[v.a*v.b,'Vergeet de derde keuze niet.'],[v.a*v.b+v.c,'Ook de laatste keuze vermenigvuldig je.'],[(v.a+v.b)*v.c,'Je telde de eerste twee keuzes op. Vermenigvuldig alle drie.'],[v.a*(v.b+v.c),'Je telde de laatste twee keuzes op. Vermenigvuldig alle drie.'],[v.a*v.b*v.c+v.a*v.b,'Je telde ook de combinaties zonder derde keuze mee. Je kiest van elk één.']]),
  anders:v=>`Teken een boom: ${v.a} takken, aan elke tak ${v.b} takjes, aan elk takje weer ${v.c}. Tel de uiteinden.`
});
const NIETKANS=[['De kans op regen morgen','dat het morgen droog blijft'],['De kans dat de bus te laat komt,','dat de bus op tijd komt'],['De kans dat je een prijs wint,','dat je geen prijs wint'],['De kans op een volle trein','dat er nog plek is']];
L({id:'B08.nietkans',niv:8,dom:'B',sub:'statistiek',kans:true,kansMax:()=>100,naam:'De kans dat iets níet gebeurt',verwar:['B07.kansprocent'],
  uitleg:'De kans dat iets gebeurt plus de kans dat het niet gebeurt is samen 100%. Dus: niet = 100% min wel.',
  gen(r){ return {i:r.int(0,NIETKANS.length-1),p:r.pick([5,10,15,20,25,30,35,40,45,60,65,70,80,85])} },
  vraag:v=>{ const [a,b]=NIETKANS[v.i]; return `${a} is ${v.p}%. Er zijn maar twee uitkomsten. Hoe groot is de kans ${b}?` },
  antw:v=>100-v.p, eenheid:'%',
  stappen:v=>[st('Samen is het 100%',100),st(`100 − ${v.p} = ${100-v.p}%`,100-v.p)],
  fouten:v=>zonderGelijk(100-v.p,[[v.p,'Dat is de kans dat het wél gebeurt.'],[50,'Twee uitkomsten betekent niet dat elke kans 50% is.'],[100+v.p,'Je telde op. Samen is het 100%, dus haal eraf.'],[rondaf(v.p/2,1),'Je deelde door de twee uitkomsten. Reken 100 min de kans dat het wél gebeurt.']]),
  anders:v=>`Teken een strook van 100%. Kleur ${v.p}% voor 'wel'. De rest is 'niet'.`
});
LDS.slice(NIEUW_KANS_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,23,5) });
