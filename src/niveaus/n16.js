// ===== Begin groep 3: de eerste stap onder niveau 1 =====
// Wat een kind aan het begin van groep 3 al kan of nu leert (SLO-tussendoelen gecijferdheid, eind groep 2 en begin groep 3):
// tellen tot 10 en verder, hoeveelheden in één keer zien (dobbelsteen, vingers), meer en minder, getallen ervoor en erna,
// eerlijk verdelen met kleine aantallen, lengtes vergelijken, vormen herkennen en patronen voortzetten.
// Leerdoelen met `begin: true` horen bij niveau 1, maar komen eerst: de instaptoets van groep 3 begint hier,
// en bij het oefenen krijgen ze voorrang zolang ze nog niet goed gaan.
const NIEUW_BEGIN_LDS=LDS.length;
const BEGIN_DING=[['appel','appels','🍎'],['bal','ballen','⚽'],['ster','sterren','⭐'],['vis','vissen','🐟'],['eend','eenden','🦆'],['bloem','bloemen','🌼']];
const telWoord = n => ['nul','een','twee','drie','vier','vijf','zes','zeven','acht','negen','tien'][n];
FIG.vormen=lijst=>{ let o=''; lijst.forEach((v,i)=>{ const x=40+(i%6)*70, y=40+Math.floor(i/6)*70;
  if(v==='rondje') o+=`<circle cx="${x}" cy="${y}" r="24" class="vlak a"/>`;
  else if(v==='vierkant') o+=`<rect x="${x-22}" y="${y-22}" width="44" height="44" class="vlak b"/>`;
  else o+=`<polygon points="${x},${y-26} ${x+26},${y+20} ${x-26},${y+20}" class="vlak c"/>` });
  return FIG.wrap(o,Math.min(6,lijst.length)*70+10,Math.ceil(lijst.length/6)*70+10,'style="max-width:440px"') };
FIG.torens=hs=>{ let o=''; hs.forEach((h,i)=>{ const x=30+i*90; for(let k=0;k<h;k++) o+=`<rect x="${x}" y="${200-(k+1)*22}" width="50" height="20" rx="3" class="vlak ${['a','b','c'][i%3]}"/>`; o+=FIG.t(x+25,224,'ABC'[i],{fs:18}) });
  return FIG.wrap(o,30+hs.length*90,232,'style="max-width:320px"') };

L({id:'G00.hoeveel',niv:1,begin:true,dom:'G',sub:'getalbegrip',naam:'Hoeveel zie je? Tellen tot 10',
  uitleg:'Wijs elk plaatje één keer aan en tel hardop mee. Het laatste getal dat je zegt, is hoeveel het er zijn. Een rijtje van vijf zie je in één keer.',
  gen(r){ const [e,m,i]=r.pick(BEGIN_DING); return {n:r.int(3,10),m,i} },
  vraag:v=>`Hoeveel ${v.m} zie je?`,
  fig:v=>FIG.rij(v.n,v.i),
  antw:v=>v.n,
  stappen:v=>[st(v.n>5?`Eerst een rijtje van 5`:`Tel: ${Array.from({length:v.n},(_,k)=>k+1).join(', ')}`,v.n>5?5:v.n),st(v.n>5?`5 en nog ${v.n-5} is ${v.n}`:`Het zijn er ${v.n}`,v.n)],
  fouten:v=>[[v.n+1,'Je telde er één te veel. Wijs elk plaatje één keer aan.'],[v.n-1,'Je bent er één vergeten. Wijs elk plaatje aan.'],[v.n>5?5:v.n+2,v.n>5?'Dat is alleen het eerste rijtje. Tel de rest erbij.':'Tel nog eens, langzaam.']],
  anders:v=>`Leg je vinger op het eerste plaatje. Zeg "een". Schuif door naar het volgende en zeg "twee". Ga zo door tot het laatste plaatje.`
});
L({id:'G00.dobbel',niv:1,begin:true,dom:'G',sub:'getalbegrip',naam:'Dobbelsteen: zie je het meteen?',verwar:['G00.hoeveel'],
  uitleg:'De ogen op een dobbelsteen staan altijd op dezelfde plek. Vijf is een kruisje met een stip in het midden. Als je de plaatjes kent, hoef je niet te tellen.',
  gen(r){ return {a:r.int(1,6)} },
  vraag:v=>`Hoeveel ogen gooide je?`,
  fig:v=>FIG.dobbel(v.a),
  antw:v=>v.a,
  stappen:v=>[st(`Tel de ogen: ${Array.from({length:v.a},(_,k)=>k+1).join(', ')}`,v.a)],
  fouten:v=>zonderGelijk(v.a,[[v.a+1,'Eén te veel. Tel elk oog één keer.'],[Math.max(1,v.a-1),'Eén te weinig. Kijk ook naar het midden.'],[7-v.a,'Dat is de onderkant van de dobbelsteen. Tel de ogen die je ziet.']]),
  anders:v=>`Wijs elk oog aan en tel hardop. Probeer het daarna te zien zonder tellen.`
});
L({id:'G00.meer',niv:1,begin:true,dom:'G',sub:'getalbegrip',naam:'Meer of minder?',
  uitleg:'Meer betekent: het grootste aantal. Leg de plaatjes in gedachten naast elkaar. Waar blijven er over? Daar zijn er meer.',
  gen(r){ const [a,b]=r.shuffle(BEGIN_DING).slice(0,2); let x,y; do{ x=r.int(2,9); y=r.int(2,9) }while(Math.abs(x-y)<2); return {a,b,x,y,w:r.ja()?'meer':'minder'} },
  vraag:v=>`Zijn er ${v.w} ${v.a[1]} of ${v.w} ${v.b[1]}?`,
  fig:v=>FIG.rij(v.x,v.a[2])+FIG.rij(v.y,v.b[2]),
  opties:v=>{ const meerA=v.x>v.y, goedA=v.w==='meer'?meerA:!meerA; return [[`${v.w[0].toUpperCase()+v.w.slice(1)} ${v.a[1]}`,goedA,goedA?'':`Tel ze allebei. Er zijn ${v.x} ${v.a[1]} en ${v.y} ${v.b[1]}.`],[`${v.w[0].toUpperCase()+v.w.slice(1)} ${v.b[1]}`,!goedA,!goedA?'':`Tel ze allebei. Er zijn ${v.x} ${v.a[1]} en ${v.y} ${v.b[1]}.`],['Evenveel',false,`Het is niet evenveel: er zijn ${v.x} ${v.a[1]} en ${v.y} ${v.b[1]}.`]] },
  anders:v=>`Tel de ${v.a[1]}: ${v.x}. Tel de ${v.b[1]}: ${v.y}. ${v.w==='meer'?'Welk getal is groter? Daar zijn er meer.':'Welk getal is kleiner? Daar zijn er minder.'}`
});
L({id:'G00.erna',niv:1,begin:true,dom:'G',sub:'getalbegrip',naam:'Welk getal komt erna of ervoor? (tot 10)',verwar:['G00.hoeveel'],
  uitleg:'Tel hardop vanaf 1. Het getal erna is één meer. Het getal ervoor is één minder.',
  gen(r){ const t=r.ja(.65)?'na':'voor'; return {t,x:t==='na'?r.int(1,9):r.int(2,10)} },
  vraag:v=>v.t==='na'?`Welk getal komt na ${v.x}?`:`Welk getal komt vóór ${v.x}?`,
  fig:v=>FIG.lijn(0,10,1,[{x:v.x,label:String(v.x)}],1),
  antw:v=>v.t==='na'?v.x+1:v.x-1,
  stappen:v=>[st(`Tel: ${Array.from({length:Math.min(v.x+1,10)},(_,k)=>k+1).join(', ')}`),st(`${v.t==='na'?'Na':'Vóór'} ${v.x} komt ${v.t==='na'?v.x+1:v.x-1}`,v.t==='na'?v.x+1:v.x-1)],
  fouten:v=>[[v.t==='na'?v.x-1:v.x+1,v.t==='na'?'Dat getal komt juist ervoor. Erna is één meer.':'Dat getal komt juist erna. Ervoor is één minder.'],[v.x,'Dat is hetzelfde getal. Tel één verder.'],[v.t==='na'?v.x+2:v.x-2,'Dat is twee stapjes. Je zoekt het getal direct ernaast: één stapje.']].filter(x=>x[0]>=0&&x[0]<=11),
  anders:v=>`Kijk op de getallenlijn. ${v.t==='na'?'Eén stapje naar rechts':'Eén stapje naar links'} vanaf ${v.x}.`
});
L({id:'G00.vingers',niv:1,begin:true,dom:'G',sub:'getalbegrip',naam:'Vingers: vijf en nog wat',verwar:['G00.dobbel'],
  uitleg:'Een hele hand is vijf. Je hoeft die vingers niet te tellen. Tel daarna de andere vingers erbij: vijf, zes, zeven.',
  gen(r){ return {n:r.pick([5,6,7,8,10])} }, // geen 9: het plaatje voor 4 vingers (🖖) toont er 5
  vraag:v=>`Hoeveel vingers steken er omhoog?`,
  fig:v=>{ const H={1:'☝️',2:'✌️',3:'🤟',4:'🖖',5:'🖐️'}; return FIG.wrap(`<text x="10" y="60" font-size="56">🖐️</text>${v.n>5?`<text x="90" y="60" font-size="56">${H[v.n-5]}</text>`:''}`,180,76,'style="max-width:200px"') },
  antw:v=>v.n,
  stappen:v=>[st('Een hele hand is 5',5),st(v.n>5?`5 en nog ${v.n-5} is ${v.n}`:'Er is geen tweede hand',v.n)],
  fouten:v=>[[v.n-5||6,v.n>5?'Kijk ook naar de eerste hand. Die is 5.':'Tel de vingers van één hand.'],[v.n+1,'Eén te veel. Een hele hand is precies 5.'],[5,'Dat is één hand. Tel de andere vingers erbij.']].filter(x=>x[0]!==v.n),
  anders:v=>`Steek zelf ${v.n} vingers op. Eerst een hele hand: dat is 5.${v.n>5?` Dan nog ${v.n-5} erbij.`:''}`
});
L({id:'V00.eerlijk',niv:1,begin:true,dom:'V',sub:'vtabel',naam:'Eerlijk delen met twee',
  uitleg:'Eerlijk delen betekent: iedereen krijgt evenveel. Geef om de beurt één: één voor jou, één voor mij.',
  gen(r){ const [e,m,i]=r.pick(SNOEP); const a=kind(r); let b; do{ b=kind(r) }while(b===a); return {n:r.pick([2,4,6,8,10]),m,i,a,b} },
  vraag:v=>`${v.a} en ${v.b} delen ${v.n} ${v.m} eerlijk. Hoeveel krijgt ieder?`,
  fig:v=>FIG.stapel(v.n,v.i),
  antw:v=>v.n/2,
  stappen:v=>[st('Om de beurt één geven'),st(`${v.n} eerlijk delen met twee: ieder ${v.n/2}`,v.n/2)],
  fouten:v=>[[v.n,'Dat zijn ze allemaal. Ze moeten ze samen delen.'],[v.n/2+1,'Dan krijgt de ander er minder. Eerlijk is evenveel.'],[Math.max(1,v.n/2-1),'Dan blijven er nog over. Geef ze allemaal weg.']].filter(x=>x[0]!==v.n/2),
  anders:v=>`Pak ${v.n} blokjes. Leg ze om de beurt neer: één links, één rechts. Hoeveel liggen er links?`
});
L({id:'M00.hoogst',niv:1,begin:true,dom:'M',sub:'meetkunde',naam:'Welke toren is het hoogst of het laagst?',vasteVolgorde:true,
  uitleg:'Zet de torens in gedachten naast elkaar. De hoogste komt het verst omhoog. De laagste is het kleinst.',
  gen(r){ const hs=r.shuffle([2,3,4,5,6,7,8]).slice(0,3); return {hs,w:r.ja()?'hoogst':'laagst'} },
  vraag:v=>`Welke toren is het ${v.w}?`,
  fig:v=>FIG.torens(v.hs),
  opties:v=>{ const g=v.w==='hoogst'?Math.max(...v.hs):Math.min(...v.hs); return v.hs.map((h,i)=>[`Toren ${'ABC'[i]}`,h===g,h===g?'':`Toren ${'ABC'[i]} heeft ${h} blokken. Kijk welke toren ${v.w==='hoogst'?'het verst omhoog komt':'het kleinst is'}.`]) },
  anders:v=>`Tel de blokken van elke toren: ${v.hs.map((h,i)=>'ABC'[i]+' heeft '+h).join(', ')}.`
});
L({id:'M00.vormen',niv:1,begin:true,dom:'M',sub:'meetkunde',naam:'Rondjes, vierkanten en driehoeken',
  uitleg:'Een rondje is helemaal rond. Een vierkant heeft vier rechte kanten die even lang zijn. Een driehoek heeft drie punten.',
  gen(r){ const soort=r.pick(['rondje','vierkant','driehoek']); const n=r.int(2,5); const rest=r.int(3,6); const lijst=r.shuffle(Array(n).fill(soort).concat(Array.from({length:rest},()=>r.pick(['rondje','vierkant','driehoek'].filter(x=>x!==soort))))); return {soort,n,lijst} },
  vraag:v=>`Hoeveel ${({rondje:'rondjes',vierkant:'vierkanten',driehoek:'driehoeken'})[v.soort]} zie je?`,
  fig:v=>FIG.vormen(v.lijst),
  antw:v=>v.n,
  stappen:v=>[st(`Zoek alleen de ${({rondje:'rondjes',vierkant:'vierkanten',driehoek:'driehoeken'})[v.soort]}`),st(`Het zijn er ${v.n}`,v.n)],
  fouten:v=>[[v.lijst.length,'Je telde alle vormen. Tel alleen deze vorm.'],[v.n+1,'Eén te veel. Kijk goed naar de vorm.'],[v.n-1,'Je bent er één vergeten.']].filter(x=>x[0]!==v.n&&x[0]>0),
  anders:v=>`Wijs alle ${({rondje:'rondjes',vierkant:'vierkanten',driehoek:'driehoeken'})[v.soort]} één voor één aan en tel mee.`
});
L({id:'B00.rij',niv:1,begin:true,dom:'B',sub:'formules',naam:'Wat komt hierna? Patronen met plaatjes',
  uitleg:'Kijk wat er steeds terugkomt. Zeg het hardop: appel, bal, appel, bal... Dan hoor je wat er hierna komt.',
  gen(r){ const d=r.shuffle(BEGIN_DING).slice(0,3); const p=r.pick([[0,1],[0,1],[0,0,1],[0,1,2],[0,1,1]]); const len=p.length*2+r.int(0,p.length-1); return {d,p,len} },
  vraag:v=>`Wat komt hierna?`,
  fig:v=>FIG.wrap(Array.from({length:v.len},(_,k)=>`<text x="${8+k*40}" y="40" font-size="30">${v.d[v.p[k%v.p.length]][2]}</text>`).join('')+`<text x="${8+v.len*40}" y="40" font-size="30">❓</text>`,v.len*40+50,56),
  opties:v=>{ const g=v.p[v.len%v.p.length]; const gebruikt=[...new Set(v.p)]; const andere=[0,1,2].filter(x=>x!==g); return [[v.d[g][2]+' '+v.d[g][0],true]].concat(andere.map(x=>[v.d[x][2]+' '+v.d[x][0],false,gebruikt.includes(x)?'Zeg het rijtje hardop en ga één verder.':'Dit plaatje zit niet in het rijtje.'])) },
  anders:v=>`Zeg het rijtje hardop: ${Array.from({length:v.len},(_,k)=>v.d[v.p[k%v.p.length]][0]).join(', ')}... Wat zeg je daarna?`
});
L({id:'B00.plek',niv:1,begin:true,dom:'B',sub:'tabellen',naam:'De eerste, de tweede, de derde',
  uitleg:'Tel vanaf het begin van de rij: de eerste, de tweede, de derde. Het begin is links.',
  gen(r){ const dieren=r.shuffle([['het konijn','🐰'],['de kip','🐔'],['de vis','🐟'],['de eend','🦆'],['de poes','🐱']]).slice(0,5); return {dieren,p:r.int(1,5)} },
  vraag:v=>`De rij begint links. Op welke plek staat ${v.dieren[v.p-1][0]}?`,
  fig:v=>FIG.wrap(v.dieren.map((d,k)=>`<text x="${10+k*56}" y="44" font-size="38">${d[1]}</text>`).join('')+`<line x1="10" y1="58" x2="290" y2="58" class="ax"/>`,300,64,'style="max-width:340px"'),
  antw:v=>v.p,
  stappen:v=>[st('Begin links met tellen'),st(`${v.dieren[v.p-1][0][0].toUpperCase()+v.dieren[v.p-1][0].slice(1)} staat op plek ${v.p}`,v.p)],
  fouten:v=>[[6-v.p,'Je begon rechts. De rij begint links.'],[v.p+1,'Eén te ver. Tel vanaf het eerste dier.'],[v.p-1,'Eén te weinig. Het eerste dier is plek 1.']].filter(x=>x[0]!==v.p&&x[0]>0),
  anders:v=>`Wijs het eerste dier links aan en zeg "een". Wijs het volgende aan en zeg "twee". Ga door tot ${v.dieren[v.p-1][0]}.`
});
LDS.slice(NIEUW_BEGIN_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,10) });
