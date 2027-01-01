// ===== Kerndoelen-advies 24-12, punt 2: data met een boodschap (PO-12A, 18A) en strategiekeuze (PO-10A, 11A, 10B) =====
// Groep 6-8 (niveau 4-6). Grafieken kunnen een boodschap sturen: een as die niet bij 0 begint, een gekozen periode,
// een kop die niet past. Daarnaast: kies een aanpak (uit je hoofd, op papier, rekenmachine, schatten), controleer een
// uitkomst met een schatting, en lees een breuk als getal, deling en verhouding. Alleen verzonnen gegevens.
// Nieuwe leerdoelen tellen voor bestaande accounts pas mee na oefenen (sinds).
const NIEUW_DATA_LDS = LDS.length;
const MND88 = ['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'];

/* ---------- data met een boodschap ---------- */
const KOPPEL88 = [['Klas A','Klas B','punten in de quiz'],['Team Rood','Team Blauw','doelpunten dit seizoen'],['Club Noord','Club Zuid','gelezen boeken'],['Kraam 1','Kraam 2','verkochte loten']];
L({id:'B05.asnul',niv:5,dom:'B',sub:'grafieken',kd:['PO-18A'],naam:'Een grafiek die misleidt: de as begint niet bij 0',
  uitleg:'Kijk altijd waar de as begint. Begint hij niet bij 0, dan lijkt een klein verschil groot.',
  gen(r){ const d=r.int(2,5), a=r.int(5,9)*10+r.int(0,5); return {a,d,b:a+d,y0:a-d,i:r.int(0,KOPPEL88.length-1),z:r.int(0,2)} },
  vraag:v=>{ const [x,y]=KOPPEL88[v.i]; return `De staaf van ${y} is twee keer zo lang als die van ${x}. Heeft ${y} twee keer zoveel?` },
  fig:v=>{ const [x,y,e]=KOPPEL88[v.i]; return FIG.staaf([x,y],[v.a,v.b],{ymin:v.y0,ymax:v.b+v.d,ys:v.d,yl:e}) },
  opties:v=>{ const [x,y]=KOPPEL88[v.i]; const goed=[`Nee, ${y} heeft er maar ${v.d} meer`,`Nee, het verschil is maar ${v.d}`,`Nee, ${y} heeft ${v.b} en ${x} heeft ${v.a}`][v.z||0]; return [[goed,true],['Ja, de staaf is twee keer zo lang',false,`De as begint bij ${v.y0}, niet bij 0. Lees de getallen af: ${v.a} en ${v.b}.`],[`Nee, ${x} heeft er meer`,false,`De staaf van ${y} is hoger. Lees de getallen af: ${v.a} en ${v.b}.`],['Dat kun je niet zien',false,`Je kunt het wel zien. Lees de getallen op de as af: ${v.a} en ${v.b}.`]] },
  anders:v=>`Zoek waar de as begint: bij ${v.y0}. Lees daarna van elke staaf het getal af. Wat is het verschil?`
});
const KOPTREND88 = [['De bieb','bezoekers'],['Het zwembad','zwemmers'],['De fietsenstalling','fietsen'],['Het buurthuis','bezoekers']];
const VORM88 = ['stijgt','daalt','gelijk','piek'];
const reeks88 = (vorm,r) => { const b=r.int(4,6)*10, p=r.int(1,4); return [0,1,2,3,4,5].map(i=> vorm==='stijgt'?b+i*8+r.int(0,2) : vorm==='daalt'?b+48-i*8-r.int(0,2) : vorm==='gelijk'?b+20+r.int(-2,2) : b+(i===p?r.int(40,48):r.int(0,10))) };
L({id:'B04.kopgrafiek',niv:4,dom:'B',sub:'grafieken',kd:['PO-18A'],naam:'Welke kop past bij deze grafiek?',
  uitleg:'Kijk naar de lijn van links naar rechts. Gaat hij omhoog, omlaag of blijft hij gelijk? Is er één hoge piek?',
  gen(r){ const vorm=r.pick(VORM88); return {vorm,i:r.int(0,KOPTREND88.length-1),y:reeks88(vorm,r)} },
  fig:v=>{ const [,e]=KOPTREND88[v.i]; return FIG.grafiek([{punten:v.y.map((w,k)=>[k,w])}],{xmin:0,xmax:5,xs:1,ymin:0,ymax:120,ys:20,xlab:k=>MND88[k+2],xl:'maand',yl:e}) },
  vraag:v=>`${KOPTREND88[v.i][0]} telde zes maanden de ${KOPTREND88[v.i][1]} per maand. Welke kop past bij de grafiek?`,
  opties:v=>{ const [w,e]=KOPTREND88[v.i]; const kop={stijgt:`Steeds meer ${e}`,daalt:`Steeds minder ${e}`,gelijk:`Elke maand ongeveer evenveel ${e}`,piek:`Eén drukke maand voor ${w.toLowerCase()}`};
    const fb={stijgt:'Dan zou de lijn steeds omhoog gaan.',daalt:'Dan zou de lijn steeds omlaag gaan.',gelijk:'Dan zou de lijn ongeveer vlak blijven.',piek:'Dan zou er één hoog punt uitsteken.'};
    return VORM88.map(f=>f===v.vorm?[kop[f],true]:[kop[f],false,fb[f]+' Volg de lijn van links naar rechts.']) },
  anders:v=>'Leg je vinger op het eerste punt en schuif naar rechts. Gaat je vinger omhoog, omlaag of blijft hij gelijk?'
});
const NIETZIEN88 = [
  ['verkochte ijsjes','Je ziet niet waarom er op die dag veel ijsjes zijn verkocht.'],
  ['bezoekers van de speeltuin','Je ziet niet hoe oud de bezoekers waren.'],
  ['geleende boeken','Je ziet niet welke boeken er zijn geleend.']];
L({id:'B06.nietzien',niv:6,dom:'B',sub:'grafieken',kd:['PO-18A'],naam:'Wat laat deze grafiek niet zien?',
  uitleg:'Een grafiek laat alleen de getallen zien die erin staan. Waarom iets gebeurt of wie het deed, staat er niet in.',
  gen(r){ const w=[0,1,2,3,4].map(()=>r.int(2,9)*10); let mx; do{ for(let i=0;i<5;i++) w[i]=r.int(2,9)*10; mx=Math.max(...w) }while(w.filter(x=>x===mx).length>1); return {w,i:r.int(0,NIETZIEN88.length-1)} },
  fig:v=>FIG.staaf(['ma','di','wo','do','vr'],v.w,{ymin:0,ymax:100,ys:20,yl:NIETZIEN88[v.i][0]}),
  vraag:v=>`De grafiek toont de ${NIETZIEN88[v.i][0]} van maandag tot en met vrijdag. Wat kun je <b>niet</b> uit de grafiek halen?`,
  opties:v=>{ const dag=['maandag','dinsdag','woensdag','donderdag','vrijdag'], top=dag[v.w.indexOf(Math.max(...v.w))];
    return [[NIETZIEN88[v.i][1].replace(/^Je ziet niet /,'').replace(/^./,c=>c.toUpperCase()).replace(/\.$/,''),true],
      [`Op welke dag het meest`,false,`Dat kun je wel zien: de hoogste staaf is ${top}.`],
      [`Hoeveel het er op dinsdag waren`,false,`Dat kun je wel aflezen: op dinsdag ${v.w[1]}.`],
      [`Hoeveel het er die vijf dagen samen waren`,false,`Dat kun je wel uitrekenen: tel de vijf staven op.`]] },
  anders:v=>'Bekijk elke keuze. Kun je het antwoord aflezen of uitrekenen met de getallen in de grafiek? Zo niet, dan laat de grafiek het niet zien.'
});
L({id:'B06.periode',niv:6,dom:'B',sub:'grafieken',kd:['PO-18A'],naam:'Een gekozen periode: welke maanden pakte de maker?',
  uitleg:'Wie maar een deel van de grafiek laat zien, kan een andere boodschap geven. Kijk altijd naar het hele jaar.',
  gen(r){ let y,s; do{ s=r.int(0,8); y=[]; let w=r.int(70,90); for(let i=0;i<12;i++){ if(i>s&&i<=s+3) w+=r.int(4,8); else if(i>0) w-=r.int(2,6); y.push(w) } }while(Math.min(...y)<10||Math.max(...y)>110||!uniekeStijging88(y,s)); return {y,s,c:r.pick(['abonnees van de schoolkrant','leden van de sportclub','bezoekers van de website'])} },
  fig:v=>FIG.grafiek([{punten:v.y.map((w,k)=>[k,w])}],{xmin:0,xmax:11,xs:1,ymin:0,ymax:120,ys:20,xlab:k=>MND88[k],xl:'maand',yl:v.c.split(' ')[0]}),
  vraag:v=>`Een folder zegt: "Steeds meer ${v.c}!" De maker liet maar vier maanden zien. Welke vier maanden?`,
  opties:v=>{ const per=s=>`Van ${MAANDEN[s]} tot en met ${MAANDEN[s+3]}`; const k=[]; for(const x of [0,8,4,2,6,1,7,3,5]){ if(k.length<3&&[v.s,...k].every(y=>Math.abs(x-y)>=2)) k.push(x) }
    return [[per(v.s),true]].concat(k.map(x=>[per(x),false,'In die maanden gaat de lijn niet steeds omhoog. Zoek vier maanden waarin hij elke maand stijgt.'])) },
  anders:v=>'Zoek in de grafiek een stuk waar de lijn vier maanden lang steeds omhoog gaat. Over het hele jaar gaat hij vooral omlaag.'
});
/* precies één stuk van vier maanden dat steeds stijgt */
function uniekeStijging88(y,s){ let n=0; for(let t=0;t<=8;t++){ if(y[t]<y[t+1]&&y[t+1]<y[t+2]&&y[t+2]<y[t+3]) n++ } return n===1&&y[s]<y[s+1]&&y[s+1]<y[s+2]&&y[s+2]<y[s+3] }

/* ---------- strategiekeuze en controleren ---------- */
const AANPAK88 = [
  v=>({vraag:`Je wilt precies weten hoeveel ${v.r1} ${v.op} ${v.r2} is. Welke aanpak is het snelst?`,goed:0}),
  v=>({vraag:`Je hebt € 20. Je koopt iets van ${eur(v.p[0])}, iets van ${eur(v.p[1])} en iets van ${eur(v.p[2])}. Je wilt alleen snel weten of € 20 genoeg is. Welke aanpak past het best?`,goed:3}),
  v=>({vraag:`Je wilt precies weten hoeveel ${v.g1} × ${v.g2} is. Een rekenmachine mag. Wat is het snelst en het zekerst?`,goed:2}),
  v=>({vraag:`Je wilt precies weten hoeveel ${v.k1} × ${v.k2} is. Een rekenmachine mag niet. Welke aanpak past het best?`,goed:1})];
/* getallen die je echt op papier uitrekent: geen tiental, geen 25 of 50, niet net naast een honderdtal */
function papier88(r){ let k1,k2; do{ k1=r.int(213,689); k2=r.int(23,67) }while(k2%5===0||k2%11===0||[0,1,9].includes(k1%10)||k1%100<12||k1%100>88); return {k1,k2} }
const AANPAKNAAM88 = ['Precies uit je hoofd','Op papier','Rekenmachine','Schatten'];   /* schatten doe je ook in je hoofd: 'precies' maakt het verschil (ronde 1-1) */
L({id:'G04.aanpak',niv:4,dom:'G',sub:'bewerkingen',kd:['PO-15A'],naam:'Welke aanpak kies je: uit je hoofd, op papier, rekenmachine of schatten?',
  uitleg:'Makkelijke getallen reken je uit je hoofd. Moeilijke getallen op papier, of met de rekenmachine als dat mag. Wil je alleen weten of het ongeveer klopt? Dan schat je.',
  gen(r){ const [r1,op,r2]=r.pick([[25,'×',4],[300,'+',500],[1000,'−',1],[50,'×',6],[700,'−',200],[20,'×',30]]);
    return {t:r.int(0,AANPAK88.length-1),r1,op,r2,p:[r.pick([3.95,4.95,5.10]),r.pick([4.10,5.95,6.20]),r.pick([2.85,3.90,4.15])],g1:r.int(3812,9876),g2:r.int(27,89),...papier88(r)} },
  vraag:v=>AANPAK88[v.t](v).vraag,
  opties:v=>{ const g=AANPAK88[v.t](v).goed;
    const reden={0:'Dit kun je makkelijk uit je hoofd. Dat gaat het snelst.',1:'De rekenmachine mag niet. Uit je hoofd is te moeilijk. Dus op papier.',2:'De getallen zijn groot en een rekenmachine mag. Dat is het snelst en het zekerst.',3:`Je hoeft het niet precies te weten. Rond af: € ${v.p.map(Math.round).join(' + € ')} = € ${v.p.map(Math.round).reduce((x,y)=>x+y,0)}. Dat is minder dan € 20.`}[g];
    return AANPAKNAAM88.map((n,i)=>i===g?[n,true]:[n,false,g===2&&i===1?'Op papier kan ook. Met de rekenmachine gaat het sneller en zekerder.':g===3&&i===0?'Precies uitrekenen hoeft hier niet. Schatten gaat sneller. '+reden:reden]) },
  anders:v=>'Stel twee vragen. Moet het precies? Zijn de getallen makkelijk? Mag de rekenmachine?'
});
L({id:'G05.kanhet',niv:5,dom:'G',sub:'bewerkingen',kd:['PO-15A'],naam:'Kan dat kloppen? Een uitkomst controleren met een schatting',verwar:['G05.klopthet'],
  uitleg:'Rond de getallen af en reken uit je hoofd. Ligt de uitkomst daar dicht bij? Dan kan hij kloppen.',
  gen(r){ let a,b; do{ a=r.int(2,9)*10+r.pick([-1,1,-2,2]); b=r.int(2,9)*10+r.pick([-1,1,2]) }while(a<11||b<11); return {a,b,f:r.pick([1,10,0.1])} },
  vraag:v=>`Tim rekent ${v.a} × ${v.b} uit. Hij krijgt ${nl(rondaf(v.a*v.b*v.f,1))}. Kan dat kloppen? Schat eerst.`,
  opties:v=>{ const s=Math.round(v.a/10)*10*Math.round(v.b/10)*10, why=`Schat: ${Math.round(v.a/10)*10} × ${Math.round(v.b/10)*10} = ${nl(s)}.`;
    const g={1:0,10:1,0.1:2}[v.f];
    const o=[['Ja, het kan kloppen'],['Nee, het is ongeveer 10 keer te groot'],['Nee, het is ongeveer 10 keer te klein'],['Dat kun je zonder rekenmachine niet weten']];
    return o.map((x,i)=>i===g?[x[0],true]:[x[0],false,i===3?'Dat kan wel. '+why+' Vergelijk dat met de uitkomst van Tim.':why+' Vergelijk dat met de uitkomst van Tim.']) },
  anders:v=>`Rond ${v.a} af op een tiental, en ${v.b} ook. Vermenigvuldig die ronde getallen. Hoeveel nullen heeft de uitkomst?`
});
const BREUK88 = [[1,2,'0,5'],[1,4,'0,25'],[3,4,'0,75'],[1,5,'0,2'],[2,5,'0,4'],[3,5,'0,6'],[4,5,'0,8'],[3,10,'0,3'],[7,10,'0,7']];
L({id:'G05.breukdrie',niv:5,dom:'G',sub:'breuken',naam:'Een breuk als getal, als deling en als verhouding',
  uitleg:'3/4 kun je op drie manieren lezen: als deling (3 : 4), als getal (0,75) en als verhouding (3 op de 4).',
  gen(r){ return {i:r.int(0,BREUK88.length-1),fout:r.int(0,2)} },
  vraag:v=>{ const [a,b]=BREUK88[v.i]; return `Welke hoort <b>niet</b> bij de breuk ${a}/${b}?` },
  opties:v=>{ const [a,b,d]=BREUK88[v.i];
    const fout=[[`${b} : ${a}`,`De teller komt eerst: ${a}/${b} is ${a} : ${b}.`],[`${a},${b}`,`${a}/${b} is niet ${a},${b}. Reken ${a} : ${b} = ${d}.`],[`${b} op de ${a}`,`Andersom: ${a} op de ${b}.`]][v.fout];
    const goed=[[`${a} : ${b}`,'Dat hoort er wel bij: een breuk is een deling.'],[d,`Dat hoort er wel bij: ${a} : ${b} = ${d}.`],[`${a} op de ${b}`,'Dat hoort er wel bij: een breuk is ook een verhouding.']];
    return [[fout[0],true]].concat(goed.map(x=>[x[0],false,x[1]])) },
  anders:v=>{ const [a,b]=BREUK88[v.i]; return `Lees ${a}/${b} hardop als "${a} gedeeld door ${b}". Reken het uit. Klopt elke keuze daarmee?` }
});
LDS.slice(NIEUW_DATA_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,25,5) });
