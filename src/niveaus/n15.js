// ===== Groep 3 en 4 (niveau 1 en 2): van plaatje naar som =====
// Jonge kinderen leren rekenen in drie treden: eerst met plaatjes, dan met plaatjes én de som, daarna alleen de som.
// Leerdoelen met `beeld` krijgen die opbouw vanzelf (zie beeldStap in vraag.js). `beeldVraag` is de vraag bij trede 1:
// zonder som, alleen kijken en tellen. Vaste modellen uit groep 3 en 4: bussom, vleksom, splitshuisje, dobbelstenen,
// rekenrek, getallenlijn, tientallen en losse blokjes, honderdveld.
const NIEUW_BEELD_LDS=LDS.length;

// ---------- beelden ----------
// rij plaatjes; de laatste `weg` zijn doorgestreept (erafsom)
FIG.rij=(n,emoji,weg=0)=>{ const per=10, w=34; let o='';
  for(let i=0;i<n;i++){ const x=14+(i%per)*w+(i%per>=5?10:0), y=34+Math.floor(i/per)*38; o+=`<text x="${x}" y="${y}" font-size="26">${emoji}</text>`;
    if(i>=n-weg) o+=`<line x1="${x-2}" y1="${y-24}" x2="${x+30}" y2="${y+6}" stroke="var(--fout)" stroke-width="4" stroke-linecap="round"/>` }
  return FIG.wrap(o,Math.max(120,24+Math.min(n,per)*w+(n>5?10:0)),14+Math.ceil(n/per)*38,'style="max-width:380px"') };
// twee groepjes plaatjes met een plusteken ertussen
FIG.samen=(a,b,emoji)=>{ const blok=(n,x0)=>{ let o=`<rect x="${x0}" y="6" width="${Math.min(5,n)*30+16}" height="${18+Math.ceil(n/5)*32}" rx="10" class="vlak leeg"/>`; for(let k=0;k<n;k++) o+=`<text x="${x0+8+(k%5)*30}" y="${36+Math.floor(k/5)*32}" font-size="24">${emoji}</text>`; return o };
  const wa=Math.min(5,a)*30+16, h=24+Math.max(Math.ceil(a/5),Math.ceil(b/5))*32;
  return FIG.wrap(blok(a,8)+FIG.t(wa+26,h/2+8,'+',{fs:30})+blok(b,wa+44),wa+60+Math.min(5,b)*30+16,h,'style="max-width:440px"') };
// bus met kinderen; erbij > 0: er stappen kinderen in, erbij < 0: er stappen kinderen uit
FIG.bus=(binnen,erbij)=>{ const kid='🧒'; let o=`<rect x="170" y="20" width="300" height="96" rx="16" class="vlak b"/><rect x="440" y="34" width="22" height="46" rx="4" fill="#fff" opacity=".85"/>`+
  `<circle cx="215" cy="122" r="17" fill="var(--ink)"/><circle cx="420" cy="122" r="17" fill="var(--ink)"/>`;
  const uit=erbij<0?-erbij:0;   // wie uitstapt, staat vaag in de bus (die gaat er dus af)
  for(let i=0;i<binnen;i++) o+=`<text x="${182+(i%8)*31}" y="${62+Math.floor(i/8)*36}" font-size="24" ${i>=binnen-uit?'opacity=".3"':''}>${kid}</text>`;
  const n=Math.abs(erbij);
  if(erbij>0){ for(let k=0;k<n;k++) o+=`<text x="${8+(k%4)*34}" y="${60+Math.floor(k/4)*36}" font-size="26">${kid}</text>`; o+=`<path d="M138 70 h24 m-10 -10 l10 10 l-10 10" fill="none" stroke="var(--acc)" stroke-width="5" stroke-linecap="round"/>` }
  else if(erbij<0){ for(let k=0;k<n;k++) o+=`<text x="${500+(k%4)*34}" y="${60+Math.floor(k/4)*36}" font-size="26">${kid}</text>`; o+=`<path d="M474 120 h22 m-10 -10 l10 10 l-10 10" fill="none" stroke="var(--acc)" stroke-width="5" stroke-linecap="round"/>` }
  return FIG.wrap(o,640,148,'style="max-width:560px"') };
// vleksom: n plaatjes zichtbaar, de rest ligt onder een vlek
FIG.vlek=(zicht,emoji)=>{ let o=''; for(let k=0;k<zicht;k++) o+=`<text x="${12+(k%5)*32+(k>=5?0:0)}" y="${40+Math.floor(k/5)*34}" font-size="26">${emoji}</text>`;
  const x=Math.min(5,Math.max(1,zicht))*32+40;
  o+=`<path d="M${x} 30 q 20 -34 60 -14 q 40 -8 46 28 q 26 30 -10 48 q -24 26 -60 4 q -44 6 -40 -30 q -18 -20 4 -36 z" fill="#5a6170"/>`+FIG.t(x+50,64,'?',{c:'op',fs:30});
  return FIG.wrap(o,x+130,Math.max(110,24+Math.ceil(zicht/5)*34),'style="max-width:380px"') };
// splitshuisje: bovenin het getal, onderin de twee delen (null = vraagteken)
FIG.huisje=(boven,l,r)=>{ const s=x=>x==null?'?':String(x);
  const o=`<polygon points="20,70 110,8 200,70" class="vlak a"/>`+FIG.t(110,58,s(boven),{c:'op',fs:26})+
    `<rect x="20" y="70" width="90" height="64" class="vlak leeg" style="fill:var(--kaart)"/><rect x="110" y="70" width="90" height="64" class="vlak leeg" style="fill:var(--kaart)"/>`+
    FIG.t(65,112,s(l),{fs:26})+FIG.t(155,112,s(r),{fs:26});
  return FIG.wrap(o,220,142,'style="max-width:200px"') };
// dobbelstenen met ogen
FIG.dobbel=(...worpen)=>{ const P={1:[[1,1]],2:[[0,0],[2,2]],3:[[0,0],[1,1],[2,2]],4:[[0,0],[2,0],[0,2],[2,2]],5:[[0,0],[2,0],[1,1],[0,2],[2,2]],6:[[0,0],[2,0],[0,1],[2,1],[0,2],[2,2]]};
  let o=''; worpen.forEach((w,i)=>{ const x=12+i*104; o+=`<rect x="${x}" y="8" width="84" height="84" rx="14" style="fill:var(--kaart);stroke:var(--ink);stroke-width:3"/>`;
    P[w].forEach(([c,r])=>{ o+=`<circle cx="${x+18+c*24}" cy="${26+r*24}" r="8" fill="var(--ink)"/>` }) });
  return FIG.wrap(o,20+worpen.length*104,100,'style="max-width:'+(110*worpen.length)+'px"') };
// weegschaal: links en rechts een plaatje; de zware kant zakt
FIG.weegschaal=(links,rechts,zwaarLinks)=>{ const d=zwaarLinks?16:-16;
  const o=`<polygon points="160,60 145,150 175,150" fill="var(--ink)"/><line x1="40" y1="${60+d}" x2="280" y2="${60-d}" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/>`+
    `<text x="${40}" y="${50+d}" text-anchor="middle" font-size="40">${links}</text><text x="${280}" y="${50-d}" text-anchor="middle" font-size="40">${rechts}</text>`;
  return FIG.wrap(o,320,160,'style="max-width:300px"') };
// honderdveld: 10 rijen van 10; het gezochte vakje is gekleurd met een vraagteken; `hint` vakjes tonen hun getal
FIG.honderdveld=(doel,hint)=>{ const s=30; let o='';
  for(let i=1;i<=100;i++){ const c=(i-1)%10, r=Math.floor((i-1)/10), x=6+c*s, y=6+r*s; const isDoel=i===doel, toon=hint.includes(i);
    o+=`<rect x="${x}" y="${y}" width="${s}" height="${s}" class="vlak ${isDoel?'a':'leeg'}" style="${isDoel?'':'fill:var(--kaart)'}"/>`;
    if(isDoel) o+=FIG.t(x+s/2,y+21,'?',{c:'op',fs:16}); else if(toon) o+=FIG.t(x+s/2,y+20,String(i),{fs:12}) }
  return FIG.wrap(o,312,312,'style="max-width:320px"') };
// digitale klok
FIG.digitaal=(u,m)=>FIG.wrap(`<rect x="6" y="6" width="188" height="78" rx="12" fill="#1f2430"/>`+`<text x="100" y="60" text-anchor="middle" font-size="40" font-family="monospace" style="fill:#7CFC9A">${String(u).padStart(2,'0')}:${String(m).padStart(2,'0')}</text>`,200,90,'style="max-width:220px"');

const DINGEN=[['appel','appels','🍎'],['peer','peren','🍐'],['bal','ballen','⚽'],['ster','sterren','⭐'],['kuiken','kuikens','🐥'],['vis','vissen','🐟']];

// ================= NIVEAU 1 (groep 3) =================
L({id:'G01.erbij10',niv:1,dom:'G',sub:'bewerkingen',naam:'Erbijsommen tot 10 met plaatjes',verwar:['G01.eraf10'],
  uitleg:'Bij een erbijsom komt er iets bij. Tel eerst de eerste groep. Tel dan verder met de tweede groep.',
  gen(r){ const a=r.int(1,7), b=r.int(1,10-a); const [e,m,i]=r.pick(DINGEN); return {a,b,e,m,i,k:kind(r)} },
  beeld:v=>FIG.samen(v.a,v.b,v.i),
  beeldVraag:v=>`Hoeveel ${v.m} zijn het samen?`,
  vraag:v=>`${v.a} + ${v.b} = ?`,
  antw:v=>v.a+v.b,
  stappen:v=>[st(`Begin bij ${v.a}`,v.a),st(`Tel ${v.b} verder: ${Array.from({length:v.b},(_,i)=>v.a+i+1).join(', ')}`,v.a+v.b)],
  fouten:v=>zonderGelijk(v.a+v.b,[[Math.abs(v.a-v.b),'Er komt iets bij. Dan wordt het meer, niet minder.'],[v.a+v.b+1,'Eén te veel. Tel je de eerste opnieuw mee?'],[v.a+v.b-1,'Eén te weinig. Tel nog eens precies.']]),
  anders:v=>({tekst:`Spring op de getallenlijn. Begin bij ${v.a} en spring ${v.b} keer vooruit.`,svg:FIG.lijn(0,10,1,[{x:v.a,label:String(v.a)}],1)})
});
L({id:'G01.eraf10',niv:1,dom:'G',sub:'bewerkingen',naam:'Erafsommen tot 10 met plaatjes',verwar:['G01.erbij10'],
  uitleg:'Bij een erafsom gaat er iets af. Streep weg wat eraf gaat. Tel wat er overblijft.',
  gen(r){ const a=r.int(3,10), b=r.int(1,a-1); const [e,m,i]=r.pick(DINGEN); return {a,b,e,m,i} },
  beeld:v=>FIG.rij(v.a,v.i,v.b),
  beeldVraag:v=>`Er waren ${v.a} ${v.m}. ${v.b===1?`De doorgestreepte ${v.e} is weg.`:`De doorgestreepte ${v.m} zijn weg.`} Hoeveel ${v.m} zijn er over?`,
  vraag:v=>`${v.a} − ${v.b} = ?`,
  antw:v=>v.a-v.b,
  stappen:v=>[st(`Begin bij ${v.a}`,v.a),st(`Tel ${v.b} terug: ${Array.from({length:v.b},(_,i)=>v.a-i-1).join(', ')}`,v.a-v.b)],
  fouten:v=>zonderGelijk(v.a-v.b,[[v.a+v.b,'Er gaat iets af. Dan wordt het minder, niet meer.'],[v.b,'Dat is wat er weg is. De vraag is wat er over is.'],[v.a-v.b+1,'Eén te veel. Tel nog eens wat er over is.']]),
  anders:v=>({tekst:`Spring op de getallenlijn. Begin bij ${v.a} en spring ${v.b} keer terug.`,svg:FIG.lijn(0,10,1,[{x:v.a,label:String(v.a)}],1)})
});
L({id:'G01.bus',niv:1,dom:'G',sub:'bewerkingen',naam:'Bussommen: wie stapt er in en uit?',
  uitleg:'Kijk eerst hoeveel kinderen er al in de bus zitten. Stappen er kinderen in? Dan komen er kinderen bij. Stappen er kinderen uit? Dan gaan er kinderen af.',
  gen(r){ const in_=r.ja(.55); const a=r.int(2,8); const b=in_?r.int(1,Math.min(6,12-a)):r.int(1,a-1); return {a,b,in_} },
  beeld:v=>FIG.bus(v.a,v.in_?v.b:-v.b),
  beeldVraag:v=>v.in_?`Er stappen kinderen in de bus. Hoeveel kinderen zitten er nu in de bus?`:`Er stappen kinderen uit de bus. Hoeveel kinderen zitten nog in de bus?`,
  vraag:v=>v.in_?`In de bus zitten ${v.a} kinderen. Er stappen ${v.b} ${v.b===1?'kind':'kinderen'} in. Hoeveel kinderen zitten er nu in de bus?`:`In de bus zitten ${v.a} kinderen. Er ${v.b===1?'stapt 1 kind':'stappen '+v.b+' kinderen'} uit. Hoeveel kinderen zitten er nu in de bus?`,
  antw:v=>v.in_?v.a+v.b:v.a-v.b,
  stappen:v=>[st(`In de bus: ${v.a}`,v.a),st(v.in_?`Er komen ${v.b} bij: ${v.a} + ${v.b} = ${v.a+v.b}`:`Er gaan ${v.b} af: ${v.a} − ${v.b} = ${v.a-v.b}`,v.in_?v.a+v.b:v.a-v.b)],
  fouten:v=>{ const g=v.in_?v.a+v.b:v.a-v.b; return zonderGelijk(g,[[v.in_?v.a-v.b:v.a+v.b,v.in_?'Instappen betekent: er komen kinderen bij.':'Uitstappen betekent: er gaan kinderen af.'],[v.a,'Zoveel zaten er al in. Wat gebeurt er bij de halte?'],[v.b,v.in_?'Dat zijn alleen de kinderen die instappen. Tel ook de kinderen in de bus.':'Dat zijn de kinderen die uitstappen. Hoeveel zitten er nog in?'],[g+1,'Bijna. Tel nog eens precies.']]) },
  anders:v=>`Speel het na met blokjes: zet er ${v.a} neer. ${v.in_?'Leg er '+v.b+' bij.':'Haal er '+v.b+' weg.'} Hoeveel blokjes staan er nu?`
});
L({id:'G01.vlek',niv:1,dom:'G',sub:'getalbegrip',naam:'Vleksommen: wat zit onder de vlek?',verwar:['G01.splitsen'],
  uitleg:'Je weet hoeveel het samen is. Een deel zie je, een deel zit onder de vlek. Tel vanaf wat je ziet door tot het totaal.',
  gen(r){ const t=r.int(4,10), a=r.int(1,t-1); const [e,m,i]=r.pick(DINGEN); return {t,a,m,i} },
  beeld:v=>FIG.vlek(v.a,v.i),
  beeldVraag:v=>`Samen zijn het ${v.t} ${v.m}. Hoeveel ${v.m} liggen er onder de vlek?`,
  vraag:v=>`${v.a} + ? = ${v.t}`,
  antw:v=>v.t-v.a,
  stappen:v=>[st(`Je ziet er ${v.a}. Samen is ${v.t}.`),st(`Tel door van ${v.a} tot ${v.t}: dat zijn er ${v.t-v.a}`,v.t-v.a)],
  fouten:v=>zonderGelijk(v.t-v.a,[[v.t+v.a,'Je telde alles bij elkaar. Je zoekt alleen wat onder de vlek ligt.'],[v.a,'Dat zijn de plaatjes die je ziet. Wat ligt er nog onder de vlek?'],[v.t,'Dat is het totaal. Hoeveel daarvan liggen onder de vlek?'],[v.t-v.a+1,'Bijna. Begin met tellen na '+v.a+', niet bij '+v.a+'.']]),
  anders:v=>`Steek ${v.t} vingers op. Doe er ${v.a} naar beneden. Hoeveel staan er nog?`
});
L({id:'G01.huisje',niv:1,dom:'G',sub:'getalbegrip',naam:'Splitshuisjes tot 10',verwar:['G01.vlek'],
  uitleg:'In het dak staat het hele getal. Onderin staan de twee stukken. Samen zijn de twee stukken het getal in het dak.',
  gen(r){ const t=r.int(4,10), a=r.int(1,t-1), links=r.ja(); return {t,a,links} },
  vraag:v=>`Welk getal hoort in het lege kamertje?`,
  fig:v=>FIG.huisje(v.t,v.links?null:v.a,v.links?v.a:null),
  antw:v=>v.t-v.a,
  stappen:v=>[st(`In het dak: ${v.t}. Eén kamertje: ${v.a}.`),st(`${v.a} en ${v.t-v.a} is samen ${v.t}`,v.t-v.a)],
  fouten:v=>zonderGelijk(v.t-v.a,[[v.t+v.a,'Je telde het dak en het kamertje op. Samen moeten de kamertjes het dak maken.'],[v.a,'Dat getal staat al in het andere kamertje.'],[v.t-v.a+1,'Bijna. Controleer: '+v.a+' en '+(v.t-v.a+1)+' is samen '+(v.t+1)+'.']]),
  anders:v=>({tekst:`Leg ${v.t} kralen neer. Schuif er ${v.a} opzij. Hoeveel liggen er nog?`,svg:FIG.rekenrek(v.a,null)})
});
L({id:'G01.dobbel',niv:1,dom:'G',sub:'getalbegrip',naam:'Dobbelstenen: hoeveel ogen samen?',verwar:['G01.dubbel'],
  uitleg:'Op een dobbelsteen zie je de ogen in een vast patroon. Vijf ogen ken je in één keer, zonder tellen. Begin bij de grootste en tel de andere erbij.',
  gen(r){ return {a:r.int(1,6),b:r.int(1,6)} },
  vraag:v=>`Hoeveel ogen zie je samen?`,
  fig:v=>FIG.dobbel(v.a,v.b),
  antw:v=>v.a+v.b,
  stappen:v=>{ const g=Math.max(v.a,v.b),k=Math.min(v.a,v.b); return [st(`De grootste: ${g}`,g),st(`Tel ${k} verder: ${g} + ${k} = ${v.a+v.b}`,v.a+v.b)] },
  fouten:v=>zonderGelijk(v.a+v.b,[[Math.max(v.a,v.b),'Dat is maar één dobbelsteen. Tel de andere er ook bij.'],[v.a+v.b+1,'Eén te veel. Tel elk oog één keer.'],[v.a+v.b-1,'Eén te weinig. Tel nog eens.'],[2*Math.max(v.a,v.b),'Dat is het dubbele van de grootste. De andere heeft een ander aantal.']]),
  anders:v=>`Leg je vinger op elk oog en tel hardop. Of: ken je ${v.a} + ${v.b} als dubbel of bijna-dubbel?`
});
L({id:'G01.lijn20',niv:1,dom:'G',sub:'getalbegrip',naam:'De getallenlijn tot 20',
  uitleg:'Op de getallenlijn staan de getallen op volgorde. Zoek een getal dat je kent, bijvoorbeeld 10. Tel vanaf daar de streepjes.',
  gen(r){ return {x:r.pick([1,2,3,4,6,7,8,9,11,12,13,14,16,17,18,19])} },
  vraag:v=>`Bij welk getal staat de stip?`,
  fig:v=>FIG.lijn(0,20,1,[{x:v.x,label:'?'}],5),
  antw:v=>v.x,
  stappen:v=>{ const b=v.x<5?0:v.x<10?5:v.x<15?10:15; return [st(`Links van de stip staat het getal ${b}`,b),st(`Tel ${v.x-b} streepje${v.x-b===1?'':'s'} verder: ${v.x}`,v.x)] },
  fouten:v=>zonderGelijk(v.x,[[v.x+1,'Je telde het streepje waar je begon ook mee.'],[v.x-1,'Eén streepje te weinig. Tel elk streepje na het getal.'],[20-v.x,'Je telde vanaf de rechterkant. De getallen beginnen links bij 0.']]),
  anders:v=>`Zet je vinger op 0 en tel de streepjes: 1, 2, 3, … tot je bij de stip bent.`
});
L({id:'M01.zwaar',niv:1,dom:'M',sub:'eenheden',naam:'Wegen: wat is zwaarder?',
  uitleg:'Op een weegschaal zakt de zware kant naar beneden. De lichte kant gaat omhoog.',
  gen(r){ const ZWAAR=[['🍉','de watermeloen'],['🐘','de olifant'],['📚','de stapel boeken'],['🎳','de bowlingbal']], LICHT=[['🍓','de aardbei'],['🐭','de muis'],['🍃','het blaadje'],['🎈','de ballon']];
    const z=r.pick(ZWAAR), l=r.pick(LICHT), zl=r.ja(); return {l:zl?z:l,r:zl?l:z,zl,vraagZwaar:r.ja()} },
  vraag:v=>`Kijk naar de weegschaal. Wat is ${v.vraagZwaar?'zwaarder':'lichter'}?`,
  fig:v=>FIG.weegschaal(v.l[0],v.r[0],v.zl),
  opties:v=>{ const zwaar=v.zl?v.l:v.r, licht=v.zl?v.r:v.l; const goed=v.vraagZwaar?zwaar:licht, fout=v.vraagZwaar?licht:zwaar;
    return [[goed[1],true],[fout[1],false,v.vraagZwaar?'Deze kant gaat omhoog. Dat is de lichte kant.':'Deze kant zakt naar beneden. Dat is de zware kant.'],['Ze zijn even zwaar',false,'Dan zou de weegschaal recht staan. Hij staat scheef.']] },
  anders:v=>`Doe het na met je armen: wat zwaar is, trekt je arm naar beneden.`
});

// ================= NIVEAU 2 (groep 4) =================
L({id:'G02.over10',niv:2,dom:'G',sub:'bewerkingen',naam:'Plus over de 10: eerst naar 10',verwar:['G02.onder10'],
  uitleg:'Maak eerst 10 vol. Bij 8 + 5: 8 + 2 = 10, en dan nog 3 erbij: 13. Splits het tweede getal daarvoor in twee stukjes.',
  gen(r){ const a=r.int(5,9), b=r.int(11-a,9); return {a,b} },
  beeld:v=>FIG.rekenrek(10,v.a+v.b-10),
  beeldVraag:v=>`De bovenste rij is vol: dat is 10. Hoeveel kralen zijn er samen naar links geschoven?`,
  vraag:v=>`${v.a} + ${v.b} = ?`,
  antw:v=>v.a+v.b,
  stappen:v=>[st(`Splits ${v.b} in ${10-v.a} en ${v.b-(10-v.a)}`),st(`${v.a} + ${10-v.a} = 10`,10),st(`10 + ${v.b-(10-v.a)} = ${v.a+v.b}`,v.a+v.b)],
  fouten:v=>zonderGelijk(v.a+v.b,[[v.a+v.b-10,'Je vergat de 10. Eerst 10 vol, dan komt de rest erbij.'],[v.a+v.b+1,'Eén te veel. Eerst 10, dan tel je de rest erbij.'],[v.a+v.b-1,'Eén te weinig. Eerst 10, dan tel je de rest erbij.']]),
  anders:v=>({tekst:`Spring eerst naar 10, dan verder.`,svg:FIG.lijn(0,20,1,[{x:v.a,label:String(v.a)},{x:10,label:'10',k:'b'}],5)})
});
L({id:'G02.onder10',niv:2,dom:'G',sub:'bewerkingen',naam:'Min onder de 10: eerst terug naar 10',verwar:['G02.over10'],
  uitleg:'Ga eerst terug naar 10. Bij 13 − 5: 13 − 3 = 10, en dan nog 2 eraf: 8.',
  gen(r){ const a=r.int(11,17), b=r.int(a-9,9); return {a,b} },
  beeld:v=>FIG.rij(v.a,'🔵',v.b),
  beeldVraag:v=>`Er waren ${v.a} knikkers. De doorgestreepte knikkers zijn weg. Hoeveel knikkers zijn er over?`,
  vraag:v=>`${v.a} − ${v.b} = ?`,
  antw:v=>v.a-v.b,
  stappen:v=>[st(`Splits ${v.b} in ${v.a-10} en ${v.b-(v.a-10)}`),st(`${v.a} − ${v.a-10} = 10`,10),st(`10 − ${v.b-(v.a-10)} = ${v.a-v.b}`,v.a-v.b)],
  fouten:v=>zonderGelijk(v.a-v.b,[[10,'Je stopte bij 10. Daarna gaat er nog '+(v.b-(v.a-10))+' af.'],[10+v.b-v.a%10,'Je haalde het kleine cijfer van het grote af. Ga eerst terug naar 10.'],[v.a-v.b+1,'Eén te veel. Tel nog eens terug.']]),
  anders:v=>({tekst:`Spring eerst terug naar 10, dan verder.`,svg:FIG.lijn(0,20,1,[{x:v.a,label:String(v.a)},{x:10,label:'10',k:'b'}],5)})
});
L({id:'G02.blokjes',niv:2,dom:'G',sub:'bewerkingen',naam:'Plus tot 100 met tientallen en losse',verwar:['G02.tot100'],
  uitleg:'Een staaf is 10. Tel eerst de staven bij elkaar (tientallen), dan de losse blokjes (eenheden).',
  gen(r){ const t1=r.int(1,5), e1=r.int(0,5), t2=r.int(1,9-t1), e2=r.int(1,9-e1); return {a:10*t1+e1,b:10*t2+e2,t1,e1,t2,e2} },
  beeld:v=>`<div style="display:flex;gap:12px;align-items:center;max-width:460px;margin:auto">${FIG.blokjes(0,v.t1,v.e1)}<b style="font-size:28px">+</b>${FIG.blokjes(0,v.t2,v.e2)}</div>`,
  beeldVraag:v=>`Hoeveel blokjes zijn het samen? Een staaf is 10.`,
  vraag:v=>`${v.a} + ${v.b} = ?`,
  antw:v=>v.a+v.b,
  stappen:v=>[st(`Tientallen: ${10*v.t1} + ${10*v.t2} = ${10*(v.t1+v.t2)}`,10*(v.t1+v.t2)),st(`Losse: ${v.e1} + ${v.e2} = ${v.e1+v.e2}`,v.e1+v.e2),st(`Samen: ${10*(v.t1+v.t2)} + ${v.e1+v.e2} = ${v.a+v.b}`,v.a+v.b)],
  fouten:v=>zonderGelijk(v.a+v.b,[[v.t1+v.t2+v.e1+v.e2,'Je telde de staven als 1. Een staaf is 10.'],[v.a+v.b+10,'Eén tiental te veel. Tel de staven nog eens.'],[v.a+v.b-10,'Eén tiental te weinig. Tel de staven nog eens.'],[10*(v.t1+v.t2),'Je vergat de losse blokjes.']]),
  anders:v=>`Zeg het hardop: ${10*v.t1} + ${10*v.t2} is ${10*(v.t1+v.t2)}. Dan nog ${v.e1+v.e2} erbij.`
});
L({id:'G02.vlek100',niv:2,dom:'G',sub:'getalbegrip',naam:'Aanvullen tot het volgende tiental',
  uitleg:'Hoeveel moet erbij om bij het volgende tiental te komen? Bij 36 naar 40: 4. Kijk naar het laatste cijfer: 6 en 4 zijn samen 10.',
  gen(r){ const t=r.int(1,9)*10, e=r.int(1,9); return {a:t-10+e,t} },
  vraag:v=>`${v.a} + ? = ${v.t}`,
  antw:v=>v.t-v.a,
  stappen:v=>[st(`Laatste cijfer van ${v.a}: ${v.a%10}`,v.a%10),st(`${v.a%10} en ${10-v.a%10} is 10, dus ${v.a} + ${v.t-v.a} = ${v.t}`,v.t-v.a)],
  fouten:v=>zonderGelijk(v.t-v.a,[[v.a%10,'Dat is het laatste cijfer van '+v.a+'. Je zoekt wat erbij moet tot '+v.t+'.'],[v.t-v.a+10,'Je ging een tiental te ver. Het volgende tiental is '+v.t+'.'],[v.t-v.a+1,'Bijna. Controleer: '+v.a+' + '+(v.t-v.a+1)+' = '+(v.t+1)+'.']]),
  anders:v=>({tekst:`Tel door op de getallenlijn tot ${v.t}.`,svg:FIG.lijn(v.t-10,v.t,1,[{x:v.a,label:String(v.a)},{x:v.t,label:String(v.t),k:'b'}],1)})
});
L({id:'G02.honderdveld',niv:2,dom:'G',sub:'getalbegrip',naam:'Het honderdveld',
  uitleg:'In het honderdveld staan de getallen van 1 tot en met 100. Eén vakje naar rechts is 1 meer. Eén vakje naar beneden is 10 meer.',
  gen(r){ let d; do{ d=r.int(12,89) }while(d%10===0||d%10===1); return {d,buur:d+r.pick([-1,1,-10,10])} },
  vraag:v=>`Welk getal hoort in het gekleurde vakje?`,
  fig:v=>FIG.honderdveld(v.d,[v.buur,10,20,30,40,50,60,70,80,90,100]),
  antw:v=>v.d,
  stappen:v=>{ const z=v.d-v.buur; return [st(`Je ziet ${v.buur}.`),st(z===1?`Eén naar rechts: ${v.buur} + 1 = ${v.d}`:z===-1?`Eén naar links: ${v.buur} − 1 = ${v.d}`:z===10?`Eén naar beneden: ${v.buur} + 10 = ${v.d}`:`Eén naar boven: ${v.buur} − 10 = ${v.d}`,v.d)] },
  fouten:v=>{ const z=v.d-v.buur; return zonderGelijk(v.d,[[Math.abs(z)===10?v.buur+Math.sign(z):v.buur+10*Math.sign(z),{'1':'Eén vakje naar rechts is 1 meer, niet 10.','-1':'Eén vakje naar links is 1 minder, niet 10.','10':'Eén vakje naar beneden is 10 meer, niet 1.','-10':'Eén vakje naar boven is 10 minder, niet 1.'}[z]],[v.buur-z,'Je ging de andere kant op.'],[v.d+1,'Kijk welk vakje gekleurd is.']]) },
  anders:v=>`Zoek eerst de rij: alle getallen in een rij beginnen met hetzelfde tiental. Tel dan in de rij.`
});
L({id:'V02.groepjeskeer',niv:2,dom:'V',sub:'vtabel',naam:'Keersommen met groepjes',verwar:['G02.tafels'],
  uitleg:'3 × 4 betekent: 3 groepjes van 4. Tel de groepjes met sprongen: 4, 8, 12.',
  gen(r){ const g=r.int(2,5), n=r.pick([2,3,4,5,10].filter(x=>x!==g||r.ja())); const [e,m,i]=r.pick(DINGEN); return {g,n,m,i} },
  beeld:v=>FIG.groepjes(v.g,v.n,v.i),
  beeldVraag:v=>`Hoeveel ${v.m} zijn het samen?`,
  vraag:v=>`${v.g} × ${v.n} = ?`,
  antw:v=>v.g*v.n,
  stappen:v=>[st(`${v.g} groepjes van ${v.n}`),st(`Spring met ${v.n}: ${Array.from({length:v.g},(_,i)=>(i+1)*v.n).join(', ')}`,v.g*v.n)],
  fouten:v=>zonderGelijk(v.g*v.n,[[v.g+v.n,'Je deed plus. Het zijn '+v.g+' groepjes van '+v.n+': tel met sprongen van '+v.n+'.'],[v.g*v.n+v.n,'Eén groepje te veel.'],[v.g*v.n-v.n,'Eén groepje te weinig.']]),
  anders:v=>({tekst:`Teken ${v.g} rondjes en zet in elk rondje ${v.n} stippen. Tel ze.`,svg:FIG.groepjes(v.g,v.n,'⚫')})
});
L({id:'M02.digitaal',niv:2,dom:'M',sub:'tijd',naam:'Digitale klok: hele en halve uren',verwar:['M02.klok'],
  uitleg:'Op een digitale klok staan eerst de uren, dan de minuten. :00 is een heel uur. :30 is half: 7:30 is half 8.',
  gen(r){ return {u:r.int(1,11),m:r.pick([0,30])} },
  vraag:v=>`Hoe laat is het?`,
  fig:v=>FIG.digitaal(v.u,v.m),
  opties:v=>{ const g=uurTekst(v.u,v.m); return uniekOpties(g,[[v.m===30?'half '+v.u:uurTekst(v.u+1,0),v.m===30?'Half betekent: een half uur vóór het volgende uur. 7:30 is half 8.':'Er staat :00. Dat is precies '+v.u+' uur.'],[uurTekst(v.u,v.m===30?0:30),v.m===30?':30 is niet heel. Het is half.':':00 is niet half. Het is een heel uur.'],[v.m===30?uurTekst(v.u+1,0):'half '+v.u,v.m===30?'Het is nog geen '+uurTekst(v.u+1,0)+'. :30 is een half uur vóór '+uurTekst(v.u+1,0)+'.':'Half '+v.u+' staat op de klok als '+(v.u-1||12)+':30.']]) },
  anders:v=>({tekst:'Zo ziet dezelfde tijd eruit op een klok met wijzers.',svg:FIG.klok(v.u,v.m)})
});

// Wat nieuw is, telt voor bestaande leerlingen pas mee zodra het geoefend is (zie n13.js).
LDS.slice(NIEUW_BEELD_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,9) });

// Bestaande leerdoelen van groep 3 en 4 krijgen ook de opbouw van plaatje naar som.
LD['G01.plusmin'].beeld=v=>v.op==='+'?(v.a<=10&&v.b<=10?FIG.samen(v.a,v.b,v.i):''):FIG.rij(v.a,v.i,v.b);   // te veel plaatjes past niet: dan alleen de som
LD['G01.plusmin'].beeldVraag=v=>v.op==='+'?`${v.k} heeft ${v.a} ${v.m}. ${v.k} krijgt er ${v.b} bij. Hoeveel ${v.m} zijn het samen?`:`${v.k} had ${v.a} ${v.m}. De doorgestreepte ${v.m} geeft ${v.k} weg. Hoeveel ${v.m} zijn er over?`;
LD['G01.dubbel'].beeld=v=>FIG.samen(v.a,v.b,'🔵');
LD['G01.dubbel'].beeldVraag=v=>`Hoeveel knikkers zijn het samen?`;
