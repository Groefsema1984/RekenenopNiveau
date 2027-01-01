// ===== Grote ronde 22-12: ruimtelijk inzicht groep 5-8 (kerndoel PO-14A) =====
// Plaatsbepaling in een rooster, een route volgen, spiegelen, bouwsels (plattegrond met getallen), aanzichten,
// bouwplaat van een kubus en coördinaten. Figuren zijn SVG zonder letters A-D (die botsen met de keuzeletters).
// Nieuwe leerdoelen tellen voor bestaande accounts pas mee na oefenen (sinds).
const NIEUW_RUIMTE_LDS = LDS.length;
const VORM91 = ['ster','cirkel','driehoek','vierkant','ruit','hart'];
const vormSvg91 = (vorm,cx,cy,k) => { const c=`class="vlak ${k}"`;
  if(vorm==='cirkel') return `<circle cx="${cx}" cy="${cy}" r="13" ${c}/>`;
  if(vorm==='vierkant') return `<rect x="${cx-12}" y="${cy-12}" width="24" height="24" ${c}/>`;
  if(vorm==='driehoek') return `<path d="M${cx} ${cy-14} L${cx+14} ${cy+11} L${cx-14} ${cy+11} Z" ${c}/>`;
  if(vorm==='ruit') return `<path d="M${cx} ${cy-15} L${cx+12} ${cy} L${cx} ${cy+15} L${cx-12} ${cy} Z" ${c}/>`;
  if(vorm==='hart') return `<path d="M${cx} ${cy+13} C${cx-20} ${cy} ${cx-12} ${cy-16} ${cx} ${cy-6} C${cx+12} ${cy-16} ${cx+20} ${cy} ${cx} ${cy+13} Z" ${c}/>`;
  let p=''; for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, r=i%2?6:15; p+=(i?'L':'M')+(cx+r*Math.cos(a)).toFixed(1)+' '+(cy+r*Math.sin(a)).toFixed(1)+' ' } return `<path d="${p}Z" ${c}/>` };
// rooster met kolom- en rijnummers (rij 1 onderaan); items [{x,y,vorm|tekst}], opties: spiegel (lijn na kolom), stip
const rooster91 = (K,R,items,o={}) => { const s=44,L=34,T=10, W=L+K*s+10, H=T+R*s+30; let g='';
  for(let i=0;i<=K;i++) g+=`<line x1="${L+i*s}" y1="${T}" x2="${L+i*s}" y2="${T+R*s}" class="rast"/>`;
  for(let j=0;j<=R;j++) g+=`<line x1="${L}" y1="${T+j*s}" x2="${L+K*s}" y2="${T+j*s}" class="rast"/>`;
  if(o.nummers!==false){ for(let i=1;i<=K;i++) g+=FIG.t(L+(i-.5)*s,T+R*s+22,String(i),{fs:14,c:'zacht'}); for(let j=1;j<=R;j++) g+=FIG.t(L-14,T+(R-j+.5)*s+5,String(j),{fs:14,c:'zacht'}) }
  if(o.spiegel) g+=`<line x1="${L+o.spiegel*s}" y1="${T-6}" x2="${L+o.spiegel*s}" y2="${T+R*s+6}" stroke="var(--ink)" stroke-width="3" stroke-dasharray="6 4"/>`;
  items.forEach((it,n)=>{ const cx=L+(it.x-.5)*s, cy=T+(R-it.y+.5)*s; g+=it.tekst?FIG.t(cx,cy+6,it.tekst,{fs:17}):vormSvg91(it.vorm,cx,cy,it.k||['t0','t1','t2','t3'][n%4]) });
  return FIG.wrap(g,W,H) };
const cap91 = s => s[0].toUpperCase()+s.slice(1);
const lw91 = s => (['vierkant','hart'].includes(s)?'het ':'de ')+s;

L({id:'M03.rooster',niv:3,dom:'M',sub:'meetkunde',naam:'Plaats in een rooster: kolom en rij',
  uitleg:'Een kolom gaat van boven naar beneden. Een rij gaat van links naar rechts. Zoek eerst de kolom, dan de rij.',
  gen(r){ let x,y; do{ x=r.int(1,5); y=r.int(1,4) }while(x===y||y>4||x>4&&y>4); const vs=r.shuffle(VORM91.slice()).slice(0,4);
    const items=[{x,y,vorm:vs[0]},{x:y,y:x,vorm:vs[1]},{x:x===6?x-1:x+1,y,vorm:vs[2]},{x,y:y===1?2:y-1,vorm:vs[3]}];
    return {x,y,items:items.filter(i=>i.x>=1&&i.x<=6&&i.y>=1&&i.y<=5)} },
  vraag:v=>`Welke vorm staat in kolom ${v.x}, rij ${v.y}?`,
  fig:v=>rooster91(6,5,v.items),
  opties:v=>[[cap91(v.items[0].vorm),true]].concat(v.items.slice(1).map((it,i)=>[cap91(it.vorm),false,i===0?'Je verwisselde kolom en rij. De kolom staat onderaan, de rij aan de zijkant.':'Je zat één vakje mis. Tel de kolommen en rijen nog eens precies.'])),
  anders:v=>`Zet je vinger onderaan op kolom ${v.x}. Ga dan omhoog tot rij ${v.y}.`
});
L({id:'M04.route',niv:4,dom:'M',sub:'meetkunde',naam:'Een route volgen in een rooster',verwar:['M03.rooster'],
  uitleg:'Lees de route stap voor stap. Eerst opzij (links of rechts), dan omhoog of omlaag. Tel de hokjes.',
  gen(r){ let sx,sy,a,b; do{ sx=r.int(1,3); sy=r.int(3,4); a=r.int(2,4); b=r.int(1,2) }while(sx+a>7||sy+b>6||sx+b>7||sy+a>6||sy-b<1||a===b);
    const vs=r.shuffle(VORM91.slice()).slice(0,4);
    return {sx,sy,a,b,items:[{x:sx+a,y:sy+b,vorm:vs[0]},{x:sx+b,y:sy+a,vorm:vs[1]},{x:sx+a,y:sy-b,vorm:vs[2]},{x:sx+a,y:sy,vorm:vs[3]},{x:sx,y:sy,tekst:'S'}]} },
  vraag:v=>`Je start bij S. Je gaat ${v.a} hokjes naar rechts en ${v.b} omhoog. Welke vorm staat daar?`,
  fig:v=>rooster91(7,6,v.items,{nummers:false}),
  opties:v=>[[cap91(v.items[0].vorm),true],[cap91(v.items[1].vorm),false,`Je verwisselde de stappen. Eerst ${v.a} naar rechts, dan ${v.b} omhoog.`],[cap91(v.items[2].vorm),false,'Je ging omlaag. Omhoog is naar boven.'],[cap91(v.items[3].vorm),false,`Je ging alleen naar rechts. Ga daarna nog ${v.b} omhoog.`]],
  anders:v=>`Zet je vinger op S. Tel ${v.a} hokjes naar rechts. Tel dan ${v.b} hokjes naar boven.`
});
L({id:'M04.spiegel',niv:4,dom:'M',sub:'meetkunde',maxAntw:()=>10,naam:'Spiegelen in een rooster',verwar:['M03.symmetrie'],
  uitleg:'Het spiegelbeeld staat even ver van de lijn, aan de andere kant. Tel de hokjes tot de lijn.',
  gen(r){ const m=r.int(4,6), c=r.int(Math.max(1,m-3),m-1), y=r.int(1,4); return {m,c,y,vorm:r.pick(VORM91)} },
  vraag:v=>`De stippellijn is een spiegel. In welke kolom komt het spiegelbeeld van ${lw91(v.vorm)}?`,
  fig:v=>rooster91(10,4,[{x:v.c,y:v.y,vorm:v.vorm}],{spiegel:v.m}),
  antw:v=>2*v.m+1-v.c, eenheid:'',
  stappen:v=>[st(`Van kolom ${v.c} tot de spiegel: ${v.m-v.c+1} hokjes`,v.m-v.c+1),st(`Aan de andere kant ${v.m-v.c+1} hokjes: kolom ${2*v.m+1-v.c}`,2*v.m+1-v.c)],
  fouten:v=>zonderGelijk(2*v.m+1-v.c,[[2*v.m-v.c,'Je telde één hokje te weinig. Tel elk hokje tot de spiegel mee.'],[2*v.m+2-v.c,'Je telde één hokje te veel. Het spiegelbeeld staat even ver van de lijn.'],[v.m+1,'Je zette de vorm direct naast de spiegel. Hij staat even ver weg als het origineel.'],[v.c+v.m,`Je schoof de vorm ${v.m} hokjes op. Bij spiegelen tel je vanaf de lijn.`],[v.c,'Dat is de kolom van de vorm zelf. Zoek het spiegelbeeld aan de andere kant.'],[v.m,'Dat is de kolom vlak voor de spiegel. Het spiegelbeeld staat aan de andere kant.']]),
  anders:v=>`Tel hoeveel hokjes ${lw91(v.vorm)} van de stippellijn af staat. Tel daarna even veel hokjes aan de andere kant.`
});
// bouwsel: plattegrond met het aantal blokjes per toren; voorkant onderaan
const bouwsel91 = (h,voor=true) => { const s=46,L=20,T=10,R=h.length,K=h[0].length; let g='';
  h.forEach((rij,j)=>rij.forEach((n,i)=>{ g+=`<rect x="${L+i*s}" y="${T+j*s}" width="${s}" height="${s}" class="vlak ${n?'leeg':''}" style="${n?'':'fill:none;stroke:var(--zacht)'}"/>`+(n?FIG.t(L+(i+.5)*s,T+(j+.5)*s+7,String(n),{fs:20}):'') }));
  if(voor) g+=FIG.t(L+K*s/2,T+R*s+24,'voorkant',{fs:14,c:'zacht'});
  return FIG.wrap(g,L*2+K*s,T+R*s+34,'style="max-width:260px"') };
L({id:'M05.bouwsel',niv:5,dom:'M',sub:'meetkunde',naam:'Blokjes tellen met een plattegrond',verwar:['M2.inhoud'],
  uitleg:'Op de plattegrond staat in elk vakje hoeveel blokjes er op elkaar staan. Tel alle getallen bij elkaar op.',
  gen(r){ let h; do{ h=[0,1].map(()=>[0,1,2].map(()=>r.int(0,4))) }while(h.flat().filter(Boolean).length<4||Math.max(...h.flat())<3); return {h} },
  vraag:v=>'Dit is de plattegrond van een bouwsel. Hoeveel blokjes zijn het samen?',
  fig:v=>bouwsel91(v.h,false),
  antw:v=>v.h.flat().reduce((a,b)=>a+b,0), eenheid:'blokjes',
  stappen:v=>[st(`Achter: ${v.h[0].filter(Boolean).join(' + ')} = ${v.h[0].reduce((a,b)=>a+b,0)}`,v.h[0].reduce((a,b)=>a+b,0)),st(`Voor: ${v.h[1].filter(Boolean).join(' + ')} = ${v.h[1].reduce((a,b)=>a+b,0)}`,v.h[1].reduce((a,b)=>a+b,0)),st(`Samen: ${v.h.flat().reduce((a,b)=>a+b,0)}`,v.h.flat().reduce((a,b)=>a+b,0))],
  fouten:v=>{ const n=v.h.flat().filter(Boolean).length, m=Math.max(...v.h.flat()); return zonderGelijk(v.h.flat().reduce((a,b)=>a+b,0),[[n,'Dat is het aantal torens. Het getal zegt hoeveel blokjes er op elkaar staan.'],[m,'Dat is de hoogste toren. Tel alle torens op.'],[v.h.flat().reduce((a,b)=>a+b,0)-v.h[0].reduce((a,b)=>a+b,0),'Dat is alleen de voorste rij. Tel de achterste rij ook mee.'],[v.h.flat().reduce((a,b)=>a+b,0)-v.h[1].reduce((a,b)=>a+b,0),'Dat is alleen de achterste rij. Tel de voorste rij ook mee.'],[n*m,'Niet elke toren is even hoog. Tel de getallen op.']]) },
  anders:v=>'Elk getal is een toren van blokjes. Tel de torens één voor één bij elkaar op.'
});
const rijTekst91 = a => a.slice(0,-1).join(', ')+' en '+a[a.length-1];
L({id:'M05.vooraanzicht',niv:5,dom:'M',sub:'meetkunde',naam:'Vooraanzicht van een bouwsel',verwar:['M05.bouwsel'],
  uitleg:'Van voren zie je per kolom alleen de hoogste toren. Torens erachter die lager zijn, zie je niet.',
  gen(r){ let h,o; do{ h=[0,1].map(()=>[0,1,2].map(()=>r.int(1,4)));
      const voor=[0,1,2].map(i=>Math.max(h[0][i],h[1][i])), som=[0,1,2].map(i=>h[0][i]+h[1][i]), zij=[Math.max(...h[0]),Math.max(...h[1])], rij=h[1].slice();
      o={voor,som,rij,omgekeerd:voor.slice().reverse()} }while(new Set([o.voor,o.som,o.rij,o.omgekeerd].map(rijTekst91)).size<4); return {h,o} },
  vraag:v=>'Je kijkt van voren naar dit bouwsel. Hoe hoog zie je de torens, van links naar rechts?',
  fig:v=>bouwsel91(v.h),
  opties:v=>[[rijTekst91(v.o.voor),true],[rijTekst91(v.o.som),false,'Je telde de torens achter elkaar op. Van voren zie je alleen de hoogste.'],[rijTekst91(v.o.rij),false,'Je keek alleen naar de voorste rij. Een hogere toren erachter zie je ook.'],[rijTekst91(v.o.omgekeerd),false,'Je las van rechts naar links. Begin links.']],
  anders:v=>'Kijk per kolom naar de twee getallen. Het grootste getal is wat je van voren ziet.'
});
// bouwplaat 1-4-1: rij van 4 vlakken, één vlak erboven (kolom i) en één eronder (kolom j)
const bouwplaat91 = v => { const s=46,L=12,T=12; let g=''; const vak=(x,y,n,k)=>`<rect x="${L+x*s}" y="${T+y*s}" width="${s}" height="${s}" class="vlak ${k}" style="stroke:var(--ink);stroke-width:2"/>`+FIG.t(L+(x+.5)*s,T+(y+.5)*s+7,String(n),{fs:20});
  for(let x=0;x<4;x++) g+=vak(x,1,v.n[x],v.n[x]===v.x?'a':'leeg'); g+=vak(v.i,0,v.n[4],v.n[4]===v.x?'a':'leeg')+vak(v.j,2,v.n[5],v.n[5]===v.x?'a':'leeg');
  return FIG.wrap(g,L*2+4*s,T*2+3*s,'style="max-width:300px"') };
L({id:'M06.bouwplaat',niv:6,dom:'M',sub:'meetkunde',naam:'Bouwplaat van een kubus: wat komt tegenover elkaar?',verwar:['M05.vooraanzicht'],
  uitleg:'Kijk naar de rij van vier vlakken. Het eerste en het derde vlak van die rij komen tegenover elkaar. Het tweede en het vierde ook. Het vlak erboven komt tegenover het vlak eronder.',
  gen(r){ const n=r.shuffle([1,2,3,4,5,6]); const i=r.int(0,3), j=r.int(0,3); const x=r.pick(n); return {n,i,j,x} },
  vraag:v=>`Je vouwt deze bouwplaat tot een kubus. Welk getal komt tegenover ${v.x}?`,
  fig:v=>bouwplaat91(v),
  opties:v=>{ const p=v.n.indexOf(v.x), t=[2,3,0,1,5,4][p], tegen=v.n[t]; const buren=v.n.filter(k=>k!==v.x&&k!==tegen);
    const r=RNG(v.x*31+v.i*7+v.j); return [[String(tegen),true]].concat(r.shuffle(buren).slice(0,3).map(k=>[String(k),false,`Vlak ${k} komt naast ${v.x} na het vouwen, niet tegenover. Een kubus heeft maar één vlak tegenover elk vlak.`])) },
  anders:v=>'Vouw in gedachten de rij van vier tot een ring. Het vlak twee plekken verder komt tegenover. Boven en onder komen tegenover elkaar.'
});
const PUNT91 = ['P','Q','R','S'];
L({id:'M06.coordinaten',niv:6,dom:'M',sub:'meetkunde',naam:'Coördinaten aflezen: eerst opzij, dan omhoog',verwar:['M03.rooster'],
  uitleg:'Bij een punt (4, 2) ga je eerst 4 naar rechts en dan 2 omhoog. Het eerste getal is opzij, het tweede is omhoog.',
  gen(r){ let a,b; do{ a=r.int(1,7); b=r.int(1,7) }while(a===b||Math.abs(a-b)<2); const pl=[[a,b],[b,a],[a,b+2>7?b-2:b+2],[a+2>7?a-2:a+2,b]]; const lab=r.shuffle(PUNT91.slice()); return {a,b,pl,lab} },
  vraag:v=>`Welk punt ligt op (${v.a}, ${v.b})?`,
  fig:v=>{ const s=34,L=30,T=12,N=8; let g=''; for(let i=0;i<=N;i++){ g+=`<line x1="${L+i*s}" y1="${T}" x2="${L+i*s}" y2="${T+N*s}" class="rast"/><line x1="${L}" y1="${T+i*s}" x2="${L+N*s}" y2="${T+i*s}" class="rast"/>`+FIG.t(L+i*s,T+N*s+20,String(i),{fs:13,c:'zacht'})+(i?FIG.t(L-12,T+(N-i)*s+5,String(i),{fs:13,c:'zacht'}):'') }
    g+=`<line x1="${L}" y1="${T+N*s}" x2="${L+N*s}" y2="${T+N*s}" class="ax"/><line x1="${L}" y1="${T}" x2="${L}" y2="${T+N*s}" class="ax"/>`;
    v.pl.forEach(([x,y],n)=>{ g+=`<circle cx="${L+x*s}" cy="${T+(N-y)*s}" r="6" fill="var(--acc)"/>`+FIG.t(L+x*s,T+(N-y)*s-12,v.lab[n],{fs:16}) }); return FIG.wrap(g,L+N*s+30,T+N*s+30) },
  opties:v=>[[v.lab[0],true],[v.lab[1],false,`Je verwisselde de getallen. Ga eerst ${v.a} naar rechts, dan ${v.b} omhoog.`],[v.lab[2],false,'Tel de hokjes omhoog nog eens precies.'],[v.lab[3],false,'Tel de hokjes opzij nog eens precies.']],
  anders:v=>`Begin bij 0. Loop ${v.a} streepjes naar rechts. Klim dan ${v.b} streepjes omhoog.`
});
LDS.slice(NIEUW_RUIMTE_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,23,5) });
