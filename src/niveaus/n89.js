// ===== Grote ronde 22-12: redeneren over een aanpak (kerndoel PO-15A, VO-14C) en vergelijkingen (VO-10B) =====
// "Klopt deze aanpak?" en "welke som is even groot?" vragen naar het waarom achter handig rekenen, met één goed antwoord.
// Vergelijkingen op niveau 7-8: terugrekenen, bordjesmethode, balans, x aan twee kanten, controleren door invullen en een
// ongelijkheid in een context. Nieuwe leerdoelen tellen voor bestaande accounts pas mee na oefenen (sinds).
const NIEUW_AANPAK_LDS = LDS.length;

L({id:'G04.gelijkesom',niv:4,dom:'G',sub:'bewerkingen',naam:'Handig rekenen: welke som is even groot?',verwar:['G02.compenseren'],
  uitleg:'Maak je het ene getal groter, dan moet het andere evenveel kleiner. Zo blijft de som gelijk: 398 + 247 = 400 + 245.',
  gen(r){ const k=r.int(1,3), a=r.pick([100,200,300,400,500])-k, b=r.int(121,389); return {a,b,k} },
  vraag:v=>`Welke som is even groot als ${v.a} + ${v.b}?`,
  opties:v=>{ const r=v.a+v.k; return [[`${r} + ${v.b-v.k}`,true],[`${r} + ${v.b+v.k}`,false,`Je maakte allebei de getallen groter. Dan wordt de som ${2*v.k} groter.`],[`${r} + ${v.b}`,false,`Je maakte ${v.a} groter, maar haalde niets van ${v.b} af.`],[`${r} + ${v.b-2*v.k}`,false,`Je haalde ${2*v.k} van ${v.b} af. Dat is ${v.k} te veel.`]] },
  anders:v=>`Geef ${v.k} van ${v.b} aan ${v.a}. Dan wordt ${v.a} een rond getal en blijft het samen evenveel.`
});
// "Klopt deze aanpak?": een kind rekent handig, soms met een fout in het aanpassen
const AANPAK = [
  v=>({som:`${v.a} + ${v.b}`,goed:`${v.a+v.k} + ${v.b} − ${v.k}`,fout:`${v.a+v.k} + ${v.b} + ${v.k}`,uit:nl(v.a+v.b),why:`${v.a} is ${v.k} minder dan ${v.a+v.k}. Die ${v.k} haal je er daarna weer af.`}),
  v=>({som:`${v.b} − ${v.a}`,goed:`${v.b} − ${v.a+v.k} + ${v.k}`,fout:`${v.b} − ${v.a+v.k} − ${v.k}`,uit:nl(v.b-v.a),why:`Je haalde ${v.k} te veel af. Die ${v.k} tel je er weer bij.`}),
  v=>({som:`${v.c} × 9`,goed:`${v.c} × 10 − ${v.c}`,fout:`${v.c} × 10 − 9`,uit:nl(v.c*9),why:`${v.c} × 9 is één keer ${v.c} minder dan ${v.c} × 10. Haal er ${v.c} af, niet 9.`}),
  v=>({som:`${v.c} × 11`,goed:`${v.c} × 10 + ${v.c}`,fout:`${v.c} × 10 + 11`,uit:nl(v.c*11),why:`${v.c} × 11 is één keer ${v.c} meer dan ${v.c} × 10. Tel er ${v.c} bij, niet 11.`})];
L({id:'G05.klopthet',niv:5,dom:'G',sub:'bewerkingen',naam:'Klopt deze aanpak? Redeneren over handig rekenen',verwar:['G04.gelijkesom'],
  uitleg:'Bij handig rekenen maak je een getal rond. Kijk daarna goed: moet je iets terugdoen? Plus wordt dan min, of min wordt plus.',
  gen(r){ const k=r.int(1,3); return {t:r.int(0,AANPAK.length-1),k,a:r.pick([100,200,300])-k,b:r.int(421,880),c:r.int(13,48),juist:r.ja()} },
  vraag:v=>{ const p=AANPAK[v.t](v); return `Lisa rekent ${p.som} uit als ${v.juist?p.goed:p.fout}. Klopt dat?` },
  opties:v=>{ const p=AANPAK[v.t](v); return v.juist?[['Ja, dat klopt',true],['Nee, ze maakt het niet goed terug',false,`Lisa deed het goed. Reken het maar na: ${p.som} is ${p.uit}.`],['Nee, je mag een getal nooit veranderen',false,'Je mag een getal veranderen, als je het daarna weer goedmaakt.']]
    :[['Nee, ze maakt het niet goed terug',true],['Ja, dat klopt',false,p.why],['Nee, je mag een getal nooit veranderen',false,'Je mag een getal veranderen, als je het daarna weer goedmaakt. Hier gaat het terugdoen fout.']] },
  anders:v=>'Reken beide sommen echt uit. Komt er hetzelfde uit? Dan klopt de aanpak.'
});

// ---------- vergelijkingen niveau 7-8 ----------
/* balans in evenwicht: links a zakjes met ? en b blokjes, rechts u blokjes (rijen van 6) */
function balans89(a,b,u){ const blok=(x0,yb,n,k=6)=>{ let o=''; for(let i=0;i<n;i++){ const c=i%k,rij=Math.floor(i/k); o+=`<rect x="${x0+c*15}" y="${yb-13-rij*15}" width="13" height="13" rx="2" fill="var(--accent,#2b7)" stroke="var(--ink)" stroke-width="1"/>` } return o };
  let o=`<polygon points="170,92 155,190 185,190" fill="var(--ink)"/><line x1="20" y1="92" x2="320" y2="92" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/>`;
  for(let i=0;i<a;i++) o+=`<rect x="${22+i*36}" y="52" width="32" height="38" rx="8" fill="#f3e3c3" stroke="var(--ink)" stroke-width="2"/><text x="${38+i*36}" y="78" text-anchor="middle" font-size="20" font-weight="700">?</text>`;
  o+=blok(26+a*36,90,b,2)+blok(220,90,u);   /* links rijen van 2: de blokjes blijven links van het steunpunt (ronde 2-1) */
  return FIG.wrap(o,340,200,'style="max-width:320px"') }
L({id:'B07.terugrekenen',niv:7,dom:'B',sub:'formules',naam:'Terugrekenen: ik denk aan een getal',verwar:['B4.formuleterug'],
  uitleg:'Reken achteruit en doe steeds het omgekeerde: plus wordt min, keer wordt gedeeld door. Begin bij de laatste stap.',
  gen(r){ const x=r.int(3,15),a=r.int(2,6),b=r.int(2,19); return {x,a,b,u:x*a+b} },
  vraag:v=>`Ik denk aan een getal. Ik doe het keer ${v.a} en dan plus ${v.b}. Ik krijg ${v.u}. Aan welk getal dacht ik?`,
  antw:v=>v.x,
  stappen:v=>[st(`Laatste stap terug: ${v.u} − ${v.b} = ${v.u-v.b}`,v.u-v.b),st(`Dan: ${v.u-v.b} : ${v.a} = ${v.x}`,v.x),st(`Controle: ${v.x} × ${v.a} + ${v.b} = ${v.u}`)],
  fouten:v=>zonderGelijk(v.x,[[rondaf(v.u/v.a-v.b,2),'Je begon bij de eerste stap. Reken terug vanaf de laatste stap.'],[rondaf((v.u+v.b)/v.a,2),'Plus terugdoen is min, niet plus.'],[v.u-v.b,`Je vergat de laatste stap terug: nog delen door ${v.a}.`],[rondaf(v.u/v.a,2),`Je vergat eerst ${v.b} eraf te halen.`],[(v.u-v.b)*v.a,`Keer terugdoen is delen, niet keer.`],[v.x+v.b,`Je telde ${v.b} op bij het antwoord. Controleer door het in te vullen.`]]),
  anders:v=>`Schrijf de pijlen op: ? → × ${v.a} → + ${v.b} → ${v.u}. Loop de pijlen terug: − ${v.b}, dan : ${v.a}.`
});
L({id:'B07.bordjes',niv:7,dom:'B',sub:'formules',naam:'Vergelijking oplossen met de bordjesmethode',verwar:['B07.terugrekenen'],
  uitleg:'Bij 3x + 4 = 19 dek je 3x af met je hand: wat plus 4 is 19? Dat is 15. Dan: 3 keer wat is 15? Dus x = 5.',
  gen(r){ const x=r.int(2,12),a=r.int(2,7),b=r.int(1,20); return {x,a,b,u:a*x+b} },
  vraag:v=>`Los op: ${v.a}x + ${v.b} = ${v.u}. Hoeveel is x?`,
  antw:v=>v.x,
  stappen:v=>[st(`Dek ${v.a}x af: wat + ${v.b} = ${v.u}? Dus ${v.a}x = ${v.u-v.b}`,v.u-v.b),st(`${v.a} × wat = ${v.u-v.b}? Dus x = ${v.x}`,v.x),st(`Controle: ${v.a} × ${v.x} + ${v.b} = ${v.u}`)],
  fouten:v=>zonderGelijk(v.x,[[v.u-v.b,`Dat is ${v.a}x. Deel nog door ${v.a}.`],[rondaf((v.u+v.b)/v.a,2),`Je telde ${v.b} erbij. Het moet eraf.`],[rondaf(v.u/v.a-v.b,2),`Je deelde eerst. Haal eerst ${v.b} eraf.`],[v.u-v.b-v.a,`Je haalde ${v.a} eraf. ${v.a}x betekent ${v.a} keer x: delen.`],[(v.u-v.b)*v.a,`Je deed keer ${v.a}. Terug van keer is delen.`],[v.x+v.b,`Vul in: ${v.a} × ${v.x+v.b} + ${v.b} is niet ${v.u}.`]]),
  anders:v=>`Probeer getallen: x = 1 geeft ${v.a+v.b}, x = 2 geeft ${2*v.a+v.b}. Ga door tot je ${v.u} krijgt.`
});
L({id:'B07.balans',niv:7,dom:'B',sub:'formules',naam:'Vergelijking met een balans',verwar:['B07.bordjes'],
  uitleg:'Een balans in evenwicht blijft in evenwicht als je links en rechts hetzelfde weghaalt. Haal eerst de losse blokjes weg, deel dan.',
  gen(r){ const x=r.int(2,6),a=r.int(2,3),b=r.int(1,6); return {x,a,b,u:a*x+b} },
  vraag:v=>`Een balans is in evenwicht. Links liggen ${v.a} gelijke zakjes en ${v.b} ${v.b===1?'los blokje':'losse blokjes'}. Rechts liggen ${v.u} losse blokjes. Hoeveel blokjes zitten er in één zakje?`,
  fig:v=>balans89(v.a,v.b,v.u),
  antw:v=>v.x, eenheid:'blokjes',
  stappen:v=>[st(`Haal links en rechts ${v.b} ${v.b===1?'blokje':'blokjes'} weg: ${v.a} zakjes = ${v.u-v.b}`,v.u-v.b),st(`Eén zakje: ${v.u-v.b} : ${v.a} = ${v.x}`,v.x)],
  fouten:v=>zonderGelijk(v.x,[[v.u-v.b,`Dat zit in de ${v.a} zakjes samen. Deel nog door ${v.a}.`],[rondaf(v.u/v.a,2),'Haal eerst de losse blokjes weg.'],[rondaf((v.u+v.b)/v.a,2),'Je legde blokjes erbij. Haal ze links en rechts weg.'],[v.u-v.b-v.a,`Je haalde ${v.a} blokjes weg. Er zijn ${v.a} zakjes: delen.`],[v.x+v.b,'Je telde de losse blokjes bij één zakje. Die liggen los op de balans.'],[v.u,'Dat is alles rechts samen. Haal eerst de losse blokjes weg en deel dan.']]),
  anders:v=>`Stel je voor dat je ${v.b} blokjes van elke kant pakt. Wat ligt er dan nog? Verdeel dat over de ${v.a} zakjes.`
});
L({id:'B08.tweekanten',niv:8,dom:'B',sub:'formules',naam:'Vergelijking met x aan twee kanten',verwar:['B07.balans'],
  uitleg:'Haal links en rechts evenveel x weg, zodat x nog maar aan één kant staat. Los daarna op met de bordjesmethode.',
  gen(r){ let a,c,b,d,x; do{ x=r.int(2,10);c=r.int(1,4);a=c+r.int(1,4);b=r.int(1,15);d=(a-c)*x+b }while(d>60); return {x,a,b,c,d} },
  vraag:v=>`Los op: ${v.a}x + ${v.b} = ${v.c===1?'':v.c}x + ${v.d}. Hoeveel is x?`,
  antw:v=>v.x,
  stappen:v=>[st(`Haal ${v.c===1?'':v.c}x weg aan beide kanten: ${v.a-v.c===1?'':v.a-v.c}x + ${v.b} = ${v.d}`,v.a-v.c),st(`${v.a-v.c===1?'':v.a-v.c}x = ${v.d} − ${v.b} = ${v.d-v.b}`,v.d-v.b),st(`x = ${v.d-v.b} : ${v.a-v.c} = ${v.x}`,v.x)],
  fouten:v=>zonderGelijk(v.x,[[rondaf((v.d-v.b)/(v.a+v.c),2),`Je telde ${v.a}x en ${v.c===1?'':v.c}x op. Haal ${v.c===1?'':v.c}x weg aan beide kanten: dat is aftrekken.`],[rondaf((v.d+v.b)/(v.a-v.c),2),`Je telde ${v.b} erbij. Het moet eraf.`],[rondaf((v.d-v.b)/v.a,2),`Je vergat ${v.c===1?'':v.c}x weg te halen.`],[v.d-v.b,`Dat is ${v.a-v.c}x. Deel nog door ${v.a-v.c}.`]].filter(x=>v.a-v.c>1||x[0]!==v.d-v.b)),
  anders:v=>`Vul eens x = 1 in, dan x = 2. Links groeit ${v.a} per stap, rechts ${v.c}. Wanneer zijn ze gelijk?`
});
L({id:'B08.invullen',niv:8,dom:'B',sub:'formules',naam:'Een oplossing controleren door in te vullen',verwar:['B07.bordjes'],
  uitleg:'Vul het getal in op de plek van x. Komt er links en rechts hetzelfde uit? Dan is het de oplossing.',
  gen(r){ const x=r.int(2,9),a=r.int(3,8),b=r.int(2,Math.min(15,a*x-2)); return {x,a,b,u:a*x-b} },
  vraag:v=>`Welk getal is de oplossing van ${v.a}x − ${v.b} = ${v.u}? Controleer door in te vullen.`,
  opties:v=>[[String(v.x),true],[nl(rondaf((v.u-v.b)/v.a,2)),false,`Vul in: ${v.a} × ${nl(rondaf((v.u-v.b)/v.a,2))} − ${v.b} is niet ${v.u}. De ${v.b} moest erbij, niet eraf.`],[String(v.u+v.b),false,`Dat is ${v.a}x, niet x. Vul in: ${v.a} × ${v.u+v.b} is veel te groot.`],[nl(rondaf(v.u/v.a+v.b,2)),false,`Vul in: dat geeft niet ${v.u}. Tel eerst ${v.b} op en deel dan door ${v.a}.`]].filter((o,i,al)=>al.findIndex(p=>p[0]===o[0])===i),
  anders:v=>`Probeer elk antwoord: ${v.a} × het getal − ${v.b}. Welk getal geeft precies ${v.u}?`
});
L({id:'B08.ongelijkheid',niv:8,dom:'B',sub:'formules',naam:'Hoeveel kan het hooguit? Een ongelijkheid in een context',ctx:true,verwar:['B8.breakeven'],
  uitleg:'Schrijf op wat er mag: vast bedrag + prijs per stuk × aantal ≤ budget. Los op alsof het = is en rond dan naar beneden af.',
  gen(r){ let v,p,b; do{ v=r.int(2,5);p=r.pick([2,3,4,5]);b=r.int(20,45) }while((b-v)%p===0); return {v,p,b,c:r.pick([['Een bowlingbaan','€ VAST huur voor de schoenen','spelletje','spelletjes'],['De kermis','€ VAST entree','ritje','ritjes'],['Een fietsverhuur','€ VAST voor het slot','hele dag','hele dagen']])} },
  vraag:v=>`${v.c[0]} kost ${v.c[1].replace('VAST',v.v)}, plus € ${v.p} per ${v.c[2]}. Je hebt € ${v.b}. Hoeveel ${v.c[3]} kun je hooguit betalen?`,
  antw:v=>Math.floor((v.b-v.v)/v.p),
  stappen:v=>[st(`${v.v} + ${v.p} × aantal ≤ ${v.b}`),st(`${v.p} × aantal ≤ ${v.b} − ${v.v} = ${v.b-v.v}`,v.b-v.v),st(`Aantal ≤ ${v.b-v.v} : ${v.p} = ${nl(rondaf((v.b-v.v)/v.p,2))}, dus hooguit ${Math.floor((v.b-v.v)/v.p)}`,Math.floor((v.b-v.v)/v.p))],
  fouten:v=>{ const g=Math.floor((v.b-v.v)/v.p); return zonderGelijk(g,[[Math.floor(v.b/v.p),`Je vergat het vaste bedrag van € ${v.v}.`],[Math.ceil((v.b-v.v)/v.p),'Je rondde naar boven af. Dan kom je geld tekort.'],[Math.floor((v.b+v.v)/v.p),'Het vaste bedrag gaat eraf, niet erbij.'],[v.b-v.v,`Dat is het geld dat overblijft. Deel nog door ${v.p}.`],...(Math.floor(v.b/v.p)-v.v>0?[[Math.floor(v.b/v.p)-v.v,'Je haalde het vaste bedrag van het aantal af. Haal het eerst van je geld af.']]:[]),[Math.floor((v.b-v.v)/v.p)*v.p,`Dat is wat de ${v.c[3]} samen kosten. De vraag is hoeveel ${v.c[3]} het zijn.`]]) },
  anders:v=>`Haal eerst € ${v.v} van je € ${v.b} af. Hoe vaak past € ${v.p} in wat over is?`
});
LDS.slice(NIEUW_AANPAK_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,23,5) });
