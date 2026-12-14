// ===== Strategieën: handig rekenen (compenseren, splitsen, aanvullen, ankers) =====
// Bij hoofdrekenen gaat het niet alleen om het antwoord, maar om een handige aanpak kiezen. Deze leerdoelen vragen
// welke berekening hetzelfde oplevert of welke aanpak het handigst is. De foute opties zijn echte denkfouten
// (verkeerd compenseren, maar één deel vermenigvuldigen, delen door het percentage).
const NIEUW_STRATEGIE_LDS=LDS.length;

L({id:'G02.compenseren',niv:2,dom:'G',sub:'bewerkingen',naam:'Handig rekenen: compenseren',verwar:['G02.tot100'],
  uitleg:'Maak van een lastig getal een mooi tiental en verbeter daarna. 38 + 47: maak van 38 een 40. Je deed er 2 bij, dus haal je er straks 2 af: 40 + 47 − 2.',
  gen(r){ const k=r.pick([1,2]); const a=r.int(2,6)*10-k; let b; do{ b=r.int(21,49) }while(b%10===0); return {a,b,k,t:a+k} },
  vraag:v=>`Welke som geeft hetzelfde antwoord als <b>${v.a} + ${v.b}</b>?`,
  opties:v=>uniekOpties(`${v.t} + ${v.b} − ${v.k}`,[
    [`${v.t} + ${v.b} + ${v.k}`,`Je maakte ${v.a} eerst ${v.k} groter. Dan moet je er straks ${v.k} weer afhalen, niet erbij doen.`],
    [`${v.t} + ${v.b} − ${10-v.k}`,`Je haalde ${10-v.k} eraf. Je had ${v.a} net ${v.k} groter gemaakt. Haal er dus ${v.k} af.`],
    [`${v.t} + ${v.b+v.k}`,`Je deed bij allebei de getallen ${v.k} erbij. Dan wordt het antwoord ${2*v.k} te groot.`]]),
  anders:v=>`Denk aan geld: ${v.a} euro is bijna ${v.t} euro. Je rekent met ${v.t} en geeft daarna ${v.k} euro terug: ${v.t} + ${v.b} = ${v.t+v.b}, en ${v.t+v.b} − ${v.k} = ${v.a+v.b}.`
});
L({id:'G03.splitskeer',niv:3,dom:'G',sub:'bewerkingen',naam:'Handig rekenen: keer met splitsen',verwar:['G03.keer'],
  uitleg:'6 × 48 is lastig. 48 is 50 − 2. Dan is 6 × 48 = 6 × 50 − 6 × 2. Let op: ook de 2 moet keer 6.',
  gen(r){ const a=r.int(3,9); const m=r.pick([1,2]); const t=r.int(3,9)*10; return {a,m,t,b:t-m} },
  vraag:v=>`Welke som geeft hetzelfde antwoord als <b>${v.a} × ${v.b}</b>?`,
  opties:v=>uniekOpties(`${v.a} × ${v.t} − ${v.a} × ${v.m}`,[
    [`${v.a} × ${v.t} − ${v.m}`,`Je haalde maar ${v.m} eraf. Je hebt ${v.a} keer ${v.m} te veel gerekend, dus er moet ${v.a} × ${v.m} af.`],
    [`${v.a} × ${v.t-10} + ${10-v.m}`,`De ${10-v.m} moet ook keer ${v.a}. Je vergat één deel te vermenigvuldigen.`],
    [`${v.a} × ${v.t} + ${v.a} × ${v.m}`,`${v.b} is kleiner dan ${v.t}. Dus moet het stukje eraf, niet erbij.`]]),
  anders:v=>`Teken ${v.a} rijen van ${v.t} stippen. Bij ${v.b} haal je uit elke rij ${v.m} stip(pen) weg: dat zijn ${v.a} × ${v.m} = ${v.a*v.m} stippen. ${v.a} × ${v.t} = ${v.a*v.t}, min ${v.a*v.m} is ${v.a*v.b}.`
});
L({id:'G03.aanvullen',niv:3,dom:'G',sub:'bewerkingen',naam:'Handig rekenen: aanvullen bij aftrekken',verwar:['G03.cijferen'],
  uitleg:'Liggen twee getallen dicht bij elkaar, zoals 502 − 497? Tel dan van het kleine getal naar het grote: van 497 naar 500 is 3, van 500 naar 502 is 2. Samen 5.',
  gen(r){ const h=r.int(3,9)*100; const k=r.int(1,6), m=r.int(1,6); return {h,k,m,a:h+k,b:h-m} },
  vraag:v=>`Wat is de handigste manier om <b>${v.a} − ${v.b}</b> uit te rekenen?`,
  opties:v=>uniekOpties(`Aanvullen: van ${v.b} naar ${v.a} tellen`,[
    [`Onder elkaar cijferen met lenen`,`Dat kan, maar met lenen over de nul gaat het vaak mis. De getallen liggen dicht bij elkaar, dus tellen van ${v.b} naar ${v.a} is veel sneller: ${v.k+v.m}.`],
    [`Rijgen: eerst ${v.h-100} eraf, dan ${100-v.m} eraf`,`Dat kan wel, maar het zijn grote stappen met veel kans op fouten. Aanvullen is hier in één keer klaar: ${v.k+v.m}.`],
    [`Optellen: ${v.a} + ${v.b}`,`Bij min mag je niet optellen. Je zoekt het verschil tussen de twee getallen.`]]),
  anders:v=>({tekst:`Op de getallenlijn: van ${v.b} naar ${v.h} is ${v.m}, van ${v.h} naar ${v.a} is ${v.k}. Het verschil is ${v.m} + ${v.k} = ${v.k+v.m}.`,svg:FIG.lijn(v.h-10,v.h+10,1,[{x:v.b,label:String(v.b)},{x:v.h,label:String(v.h)},{x:v.a,label:String(v.a)}],5)})
});
L({id:'V05.anker',niv:5,dom:'V',sub:'procent',naam:'Handig rekenen: procenten met een ankerbreuk',verwar:['V1.procent'],
  uitleg:'Sommige procenten zijn een makkelijke breuk. 50% = de helft (: 2), 25% = een kwart (: 4), 20% = een vijfde (: 5), 10% = een tiende (: 10).',
  gen(r){ const [p,d]=r.pick([[50,2],[25,4],[20,5],[10,10]]); const a=d*r.int(6,24); return {p,d,a} },
  vraag:v=>`Hoe reken je handig <b>${v.p}% van ${v.a}</b> uit?`,
  opties:v=>uniekOpties(`${v.a} : ${v.d}`,[
    [`${v.a} : ${v.p}`,`Je deelde door het percentage. ${v.p}% betekent ${v.p} van de 100, dat is 1/${v.d} deel. Dus deel je door ${v.d}.`],
    [`${v.a} − ${v.p}`,`Procent is een deel van het getal, geen getal dat je eraf haalt.`],
    [`${v.a} × ${v.d}`,`Een deel van iets is kleiner dan het geheel. Je moet delen, niet vermenigvuldigen.`]]),
  anders:v=>`${v.p}% = ${v.p}/100 = 1/${v.d}. Dus ${v.p}% van ${v.a} is ${v.a} : ${v.d} = ${v.a/v.d}.`
});

LDS.slice(NIEUW_STRATEGIE_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,10,29,12); l.strategie=true });
