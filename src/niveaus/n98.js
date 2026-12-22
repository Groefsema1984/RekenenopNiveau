// ===== Groep 5 t/m 8 (niveau 3-6): modellen, kleuren en tikken, denkvragen en cijferen stap voor stap =====
// Advies "Wat leren we van Junior Einstein", vervolg groep 5-8 (akkoord Sander 10-12-2026):
// 1. Modellen als plaatje bij breuken, procenten en verhoudingen: eerst met strook, dubbele getallenlijn of
//    verhoudingstabel, daarna zonder (zelfde opbouw als de beeldtreden van groep 3-4, zie `model` in vraag.js).
// 2. Kleuren en tikken in het model: "Kleur 3/4 van de strook", "Tik waar 0,7 op de getallenlijn staat".
// 3. Drie denkvragen: "Kies 2 getallen die samen 100 zijn", "Welke hoort er niet bij?" en "Welke is groter? Zonder uitrekenen."
// 4. Cijferen en staartdelen stap voor stap: het kind vult per kolom of per stap in en ziet bij een fout welke stap misging.
const NIEUW_G58_LDS=LDS.length;

// ---------- 1. modellen bij bestaande leerdoelen ----------
// Verhoudingstabel met lege vakjes (…) als model. Het vakje met het antwoord is altijd leeg.
// Een volle kolom die hetzelfde begint als een kolom met een leeg vakje (bijvoorbeeld 5% en p = 5) laten we weg: anders staat het antwoord er al.
function vtabModelRijen(ld,v){ const t=ld.tabel(v); const leeg=(ci,ri)=>t.leeg.some(l=>l[0]===ci&&l[1]===ri); const zoek=t.rijen.filter((c,ci)=>c.some((x,ri)=>leeg(ci,ri))).map(c=>c[0]);
  return t.rijen.map((c,ci)=>c.map((x,ri)=>leeg(ci,ri)?null:x)).filter(c=>!(c.every(x=>x!==null)&&zoek.includes(c[0]))) }
const vtabModel = ld => v => ({svg:vtabelHtml(ld.tabel(v).kop,vtabModelRijen(ld,v)),tekst:'Wat je boven doet, doe je ook onder.'});
['V03.tabel','V03.recept','V03.kaart','V04.schaal','V04.verhouding','V1.vtabel','V2.vtabel','V2.procent','V06.procentstijging'].forEach(id=>{ if(LD[id]&&LD[id].tabel) LD[id].model=vtabModel(LD[id]) });
// strook in n gelijke stukken, t stukken gekleurd, het geheel erboven
const breukModel = (t,n,geheel) => ({svg:FIG.balk(Array.from({length:n},(_,i)=>({w:1,label:'',k:i<t?'a':'zacht'})),geheel),tekst:`Verdeel ${geheel} in ${n} gelijke stukken. Kijk eerst hoe groot 1 stuk is.`});
// dubbele getallenlijn: boven procent, onder het getal; ? is wat je zoekt
const procentModel = (p,geheel,onder) => ({svg:FIG.dubbel(['procent',onder],[[p,null],[100,geheel]]),tekst:'De hele lijn is 100%. Zoek eerst een handig stuk, zoals 10% of 50%.'});
// G1.breukvan en G04.breukvan: de strook was altijd te zien; nu alleen als model in het begin, daarna de kale vraag
LD['G1.breukvan'].model=v=>breukModel(v.t,v.n,nl(v.tot)); delete LD['G1.breukvan'].fig;
LD['G04.breukvan'].model=v=>breukModel(v.t,v.n,`${v.tot} ${v.m}`); delete LD['G04.breukvan'].fig;
LD['V1.procent'].model=v=>v.vraagNaar==='nieuw'?{svg:FIG.dubbel(['procent','euro'],[[v.p,''],[100-v.p,null],[100,v.x]]),tekst:`De hele lijn is 100%. Je betaalt nog ${100-v.p}%. Reken eerst ${v.p}% uit.`}:procentModel(v.p,v.x,'euro'); // vraagteken bij wat je betaalt, niet alleen bij de korting (figuurkeuring 22-12)
LD['V05.anker'].model=v=>procentModel(v.p,v.a,'getal');
LD['V06.procentvan'].model=v=>procentModel(v.p,v.g,'getal');
LD['V04.korting'].model=v=>{ const n=v.k==='helft'?2:4; return {svg:FIG.balk(Array.from({length:n},(_,i)=>({w:1,label:i===0?'korting':'',k:i===0?'zacht':'a'})),`€ ${v.p}`),tekst:`Verdeel € ${v.p} in ${n} gelijke stukken.`} };
LD['V1.verdelen'].model=v=>({svg:FIG.balk(Array.from({length:v.a+v.b},(_,i)=>({w:1,label:'',k:i<v.a?'a':'b',onder:i===0?v.n1:i===v.a?v.n2:''})),eur(v.tot)),tekst:`${v.a} ${v.a===1?'stuk':'stukken'} voor ${v.n1} en ${v.b} voor ${v.n2}. Alle stukken zijn even groot.`});
LD['V03.perstuk'].model=v=>({svg:vtabelHtml(['aantal','prijs (€)'],[[v.a,v.a*v.p],[1,null],[v.b,null]]),tekst:'Reken eerst terug naar 1.'});
LD['G2.breukkomma'].geenBreuk=true; // gevraagd is een kommagetal of procent: geen /-knop (figuurkeuring 22-12)
LD['G2.breukkomma'].model=v=>({svg:FIG.strook(v.t,v.n)+(v.naar==='procent'?FIG.lijn(0,100,100/v.n,[],v.n):FIG.lijn(0,1,1/v.n,[],v.n)),tekst:v.naar==='procent'?'De hele strook is 100%.':'De hele strook is 1.'});

// ---------- 2. kleuren in de strook ----------
function kleurBreukLD(id,niv,naam,paren,maal){
  L({id,niv,dom:'G',sub:'breuken',naam,verwar:['G03.breuk'],
    uitleg:'De noemer (onder de streep) zegt in hoeveel gelijke delen je het geheel verdeelt. De teller (boven de streep) zegt hoeveel van die delen je neemt. Heeft de strook meer stukken? Kijk dan eerst hoeveel stukken bij één deel horen.',
    gen(r){ const [t,b]=r.pick(paren); let m=r.pick(maal); while(b*m>12) m--; return {t,b,m,n:b*m,doel:t*m} },
    vraag:v=>`Een strook heeft ${v.n} gelijke stukken. Hoeveel stukken kleur je voor ${breuk(v.t,v.b)} van de strook?`,
    fig:v=>FIG.strook(0,v.n),
    antw:v=>v.doel,
    stappen:v=>[st(`${v.n} stukken : ${v.b} = ${v.m} ${v.m===1?'stuk':'stukken'} per deel`,v.m>1?v.m:undefined),st(`${breuk(v.t,v.b)} is ${v.t} × ${v.m} = ${v.doel} stukken`,v.doel)],
    fouten:v=>[[v.t,v.m>1?`Je nam de teller (${v.t}). Maar de strook heeft ${v.n} stukken, niet ${v.b}. Bij ${breuk(1,v.b)} horen ${v.m} stukken.`:'Kijk nog eens naar de teller.'],[v.n-v.doel,'Dat is het deel dat wit blijft.'],[v.b,'Dat is de noemer. Die zegt in hoeveel delen je verdeelt, niet hoeveel je kleurt.']],
    anders:v=>({tekst:`Zet een streep na elke ${v.m} ${v.m===1?'stuk':'stukken'}. Dan heb je ${v.b} gelijke delen. Kleur er ${v.t}.`,svg:FIG.balk(Array.from({length:v.b},(_,i)=>({w:1,label:`${v.m}`,k:i<v.t?'a':'zacht'})),`${v.n} stukken`)}),
    kleur:v=>({n:v.n,doel:v.doel,vraag:`Kleur <b>${breuk(v.t,v.b)}</b> van de strook.`,uitleg:`De strook heeft ${v.n} stukken. ${breuk(1,v.b)} is ${v.m} ${v.m===1?'stuk':'stukken'}, dus ${breuk(v.t,v.b)} is ${v.doel} stukken.`})
  });
}
kleurBreukLD('G03.kleurbreuk',3,'Kleur een breuk van de strook',[[1,2],[1,4],[3,4],[1,3],[2,3],[1,5],[2,5],[3,5]],[1,1,2]);
kleurBreukLD('G04.kleurbreuk',4,'Kleur een breuk: meer stukken dan de noemer',[[1,2],[3,4],[2,3],[1,3],[2,5],[3,5],[4,5],[1,6],[5,6],[3,8]],[2,2,3,4]);
L({id:'V05.kleurprocent',niv:5,dom:'V',sub:'procent',naam:'Kleur een percentage van de strook',verwar:['V1.procent'],
  uitleg:'De hele strook is 100%. Reken eerst uit hoeveel procent één stuk is. Daarna weet je hoeveel stukken je kleurt.',
  gen(r){ const n=r.pick([4,5,10,20]); const stap=100/n; const k=r.int(1,n-1); return {n,p:k*stap,doel:k} },
  vraag:v=>`Een strook van 100% heeft ${v.n} gelijke stukken. Hoeveel stukken kleur je voor ${v.p}%?`,
  fig:v=>FIG.strook(0,v.n,'100%'),
  antw:v=>v.doel,
  stappen:v=>[st(`1 stuk is 100% : ${v.n} = ${nl(100/v.n)}%`,100/v.n),st(`${v.p}% : ${nl(100/v.n)}% = ${v.doel} stukken`,v.doel)],
  fouten:v=>[[v.p/10,v.n===10?'':`Dat klopt alleen als de strook 10 stukken heeft. Deze strook heeft er ${v.n}.`],[v.n-v.doel,'Dat is het deel dat wit blijft.'],[v.p,'Dat is het percentage, niet het aantal stukken.']].filter(f=>f[1]),
  anders:v=>`Eén stuk is 100% : ${v.n} = ${nl(100/v.n)}%. Tel dan door: ${Array.from({length:Math.min(v.doel,6)},(_,i)=>nl((i+1)*100/v.n)+'%').join(', ')}${v.doel>6?', …':''}.`,
  kleur:v=>({n:v.n,doel:v.doel,vraag:`Kleur <b>${v.p}%</b> van de strook.`,schaal:['0%','50%','100%'],uitleg:`Eén stuk is ${nl(100/v.n)}%. Voor ${v.p}% kleur je ${v.doel} van de ${v.n} stukken.`})
});

// ---------- 2b. tikken op de getallenlijn ----------
// lijn van a tot b in n gelijke stukken; labels: {streepje: tekst}; doel; tol = hoe ver je ernaast mag tikken
function tikLijnLD(def,maak){
  L(Object.assign({dom:'G',
    gen:maak,
    vraag:v=>`Welk getal hoort bij de pijl?`,
    fig:v=>FIG.lijn(v.a,v.b,(v.b-v.a)/v.n,[{x:v.doel,label:'▼'}],v.elke),
    antw:v=>v.doel,
    stappen:v=>[st(`Van ${nl(v.a)} tot ${nl(v.a+v.elke*(v.b-v.a)/v.n)} zijn ${v.elke} stukken, dus één streepje is ${nl((v.b-v.a)/v.n)}`,rondaf((v.b-v.a)/v.n,6)),st(`De pijl staat bij ${v.doelTekst}${v.doelTekst!==nl(v.doel)?' = '+nl(v.doel):''}`,v.doel)],
    fouten:v=>{ const s=(v.b-v.a)/v.n; return [[rondaf(v.doel+s,6),'Tel de streepjes nog eens vanaf het begin. Je zit er één streepje naast.'],[rondaf(v.doel-s,6),'Tel de streepjes nog eens vanaf het begin. Je zit er één streepje naast.'],[rondaf(v.a+(v.doel-v.a)/s,6),`Je telde de streepjes, maar elk streepje is ${nl(s)}, niet 1.`]] },
    anders:v=>`Kijk eerst hoeveel één streepje is: ${nl((v.b-v.a)/v.n)}. ${v.doelTekst} ligt ${v.uitlegPlek}.`,
    tiklijn:v=>{ const s=(v.b-v.a)/v.n, labels={}; for(let k=0;k<=v.n;k+=v.elke) labels[k]=nl(rondaf(v.a+k*s,6));
      return {a:v.a,b:v.b,n:v.n,labels,doel:v.doel,tol:v.tol,dec:v.dec,doelTekst:v.doelTekst,vraag:`Tik op de getallenlijn waar <b>${v.doelTekst}</b> staat.`,
        uitleg:`Eén streepje is ${nl(s)}. ${v.doelTekst} ligt ${v.uitlegPlek}. Kijk naar het groene pijltje.`} }
  },def));
}
const plekTekst = (doel,s,a) => { const k=(doel-a)/s; return Math.abs(k-Math.round(k))<1e-9?`precies op het streepje van ${nl(doel)}`:`tussen ${nl(rondaf(a+Math.floor(k)*s,6))} en ${nl(rondaf(a+Math.ceil(k)*s,6))}` };
tikLijnLD({id:'G03.tiklijn',niv:3,sub:'getalbegrip',naam:'Getallen tot 1000 op de getallenlijn',verwar:['G03.plaatswaarde'],
  uitleg:'Kijk eerst hoeveel één streepje is: tel de stukken tussen twee getallen die erbij staan. Ligt je getal precies tussen twee streepjes? Dan zit het in het midden.'},
  r=>{ const groot=r.ja(.5); const a=0,b=1000,n=groot?10:20,elke=groot?5:10; const doel=r.stap(50,950,50); return {a,b,n,elke,doel,tol:groot?25:18,dec:0,doelTekst:nl(doel),uitlegPlek:plekTekst(doel,(b-a)/n,a)} });
tikLijnLD({id:'G04.tiklijn',niv:4,sub:'komma',naam:'Kommagetallen op de getallenlijn',verwar:['G04.kommageld'],dec:1,
  uitleg:'Tussen 0 en 1 liggen tienden: 0,1 en 0,2 en zo verder tot 0,9. Kijk eerst hoeveel één streepje is.'},
  r=>{ const twee=r.ja(.4); const b=twee?2:1,n=twee?20:10; let doel; do{ doel=rondaf(r.int(1,n-1)/10,1) }while(doel===1); return {a:0,b,n,elke:10,doel,tol:.03,dec:2,doelTekst:nl(doel),uitlegPlek:plekTekst(doel,.1,0)} });
const LIJN_BREUKEN=[[1,2],[1,4],[3,4],[1,5],[2,5],[3,5],[4,5],[1,10],[3,10],[7,10],[9,10]];
tikLijnLD({id:'G05.tiklijn',niv:5,sub:'breuken',naam:'Breuken en kommagetallen op de getallenlijn',verwar:['G2.breukkomma','G05.kommavergelijk'],dec:2,
  uitleg:'Een breuk is ook een getal op de getallenlijn. 1/4 ligt op een kwart van de weg van 0 naar 1, dus bij 0,25. Reken de breuk om naar een kommagetal als dat helpt.'},
  r=>{ const [t,n]=r.pick(LIJN_BREUKEN); const alsBreuk=r.ja(.6); const doel=t/n; return {a:0,b:1,n:10,elke:10,doel,tol:.025,dec:2,doelTekst:alsBreuk?`${t}/${n}`:nl(doel),
    uitlegPlek:(alsBreuk?`(dat is ${nl(doel)}) `:'')+plekTekst(doel,.1,0)} });
tikLijnLD({id:'G06.tiklijn',niv:6,sub:'getalbegrip',naam:'Grote getallen, honderdsten en negatieve getallen op de getallenlijn',verwar:['G06.midden'],negatief:true,dec:2,
  uitleg:'Kijk eerst waar de lijn begint en eindigt, en hoeveel één streepje is. Onder nul tel je naar links: −3 ligt links van −2.'},
  r=>{ const soort=r.pick(['groot','honderdste','negatief']);
    if(soort==='groot'){ const a=r.int(1,8)*1000, b=a+1000; const doel=a+r.stap(50,950,50); return {a,b,n:10,elke:5,doel,tol:25,dec:0,doelTekst:nl(doel),uitlegPlek:plekTekst(doel,100,a)} }
    if(soort==='honderdste'){ const doel=rondaf(r.int(1,19)/100,2); return {a:0,b:.2,n:20,elke:10,doel,tol:.004,dec:3,doelTekst:nl(doel),uitlegPlek:plekTekst(doel,.01,0)} }
    let doel; do{ doel=r.int(-9,9) }while(doel===0); return {a:-10,b:10,n:20,elke:10,doel,tol:.25,dec:1,doelTekst:nl(doel),uitlegPlek:plekTekst(doel,1,-10)} });

// ---------- 3. denkvragen ----------
// 3a. Kies twee getallen die samen ... zijn. Er is precies één goed paar; één afleider past bij de bekende denkfout.
// schaal: getallen in hele eenheden (100 = 1,00), toon: zo staat het getal in beeld
function kies2LD(def,maak){
  L(Object.assign({dom:'G',sub:'bewerkingen',
    gen(r){ for(let poging=0;poging<50;poging++){ const g=maak(r); const lijst=[g.a,g.doel-g.a].concat(g.extra); if(new Set(lijst).size!==lijst.length) continue;
        let paren=0; for(let i=0;i<lijst.length;i++) for(let j=i+1;j<lijst.length;j++) if(lijst[i]+lijst[j]===g.doel) paren++;
        if(paren!==1) continue; const volg=r.shuffle(lijst.map((w,i)=>i)); return Object.assign(g,{lijst:volg.map(i=>lijst[i]),paar:[volg.indexOf(0),volg.indexOf(1)]}) }
      throw new Error('kies2: geen unieke opgave') },
    vraag:v=>`Welk getal hoort bij <b>${v.toon(v.a)}</b> om samen <b>${v.toon(v.doel)}</b> te maken?`,
    antw:v=>rondaf((v.doel-v.a)/v.schaal,4),
    stappen:v=>{ const t=v.sprong, a1=Math.ceil((v.a+1)/t)*t-v.a, rest=v.doel-v.a-a1;
      return [st(`Vul ${v.toon(v.a)} aan tot ${v.toon(v.a+a1)}: dat is ${v.toon(a1)} erbij`,rondaf(a1/v.schaal,4)),st(`Van ${v.toon(v.a+a1)} naar ${v.toon(v.doel)} is ${v.toon(rest)}`,rondaf(rest/v.schaal,4)),st(`Samen erbij: ${v.toon(a1)} + ${v.toon(rest)} = ${v.toon(a1+rest)}`,rondaf((a1+rest)/v.schaal,4))] },
    fouten:v=>[[rondaf(v.mis/v.schaal,4),`Kijk goed: ${v.toon(v.a)} + ${v.toon(v.mis)} = ${v.toon(v.a+v.mis)}, niet ${v.toon(v.doel)}. Het laatste cijfer (dat geen 0 is) vult aan tot 10, de cijfers ervoor maar tot 9.`],
      [rondaf((v.doel-v.a-v.sprong)/v.schaal,4),`Tel na: ${v.toon(v.a)} + ${v.toon(v.doel-v.a-v.sprong)} = ${v.toon(v.doel-v.sprong)}. Dat is ${v.toon(v.sprong)} te weinig.`],
      [rondaf((v.doel+v.a)/v.schaal,4),`Je hebt ${v.toon(v.a)} bij ${v.toon(v.doel)} opgeteld. Je zoekt wat er nog bij moet: ${v.toon(v.a)} + … = ${v.toon(v.doel)}.`]],
    anders:v=>`Vul eerst aan tot een rond getal: ${v.toon(v.a)} + ${v.toon(Math.ceil((v.a+1)/v.sprong)*v.sprong-v.a)} = ${v.toon(Math.ceil((v.a+1)/v.sprong)*v.sprong)}. Daarna is de rest makkelijk.`,
    kies2:v=>({getallen:v.lijst.map(w=>({w,t:v.toon(w)})),doel:v.doel,paar:v.paar,toon:v.toon,mis:[v.a+v.mis,'Dat is de bekende valkuil: elk cijfer los aanvullen tot 10 geeft er één te veel.'],
      vraag:`Kies twee getallen die samen <b>${v.toon(v.doel)}</b> zijn.`,uitleg:`${v.toon(v.lijst[v.paar[0]])} + ${v.toon(v.lijst[v.paar[1]])} = ${v.toon(v.doel)}.`})
  },def));
}
// valkuil bij aanvullen: 100 − 35 → 75 (de eenheden en tientallen elk tot 10 aanvullen); in eenheden: doel + sprong − a
const k2Toon = schaal => w => nl(rondaf(w/schaal,4));
kies2LD({id:'G03.samen',niv:3,naam:'Denkvraag: welke twee zijn samen 100?',verwar:['G03.aanvullen'],
  uitleg:'Twee getallen die samen 100 zijn: de eenheden maken samen 10, en de tientallen samen 90. Dus 35 + 65 = 100, niet 35 + 75.'},
  r=>{ let a; do{ a=r.int(11,89) }while(a%10===0); const doel=100; const mis=110-a; const extra=[mis]; while(extra.length<4){ const x=r.int(11,89); if(x!==a&&x!==doel-a&&!extra.includes(x)) extra.push(x) }
    return {a,doel,mis,extra,schaal:1,sprong:10,toon:k2Toon(1)} });
kies2LD({id:'G04.samen',niv:4,naam:'Denkvraag: welke twee zijn samen 1000?',verwar:['G04.groot'],
  uitleg:'Twee getallen die samen 1000 zijn: de tientallen maken samen 10 tientallen, de honderdtallen samen 9. Dus 350 + 650 = 1000, niet 350 + 750.'},
  r=>{ let a; do{ a=r.int(11,89)*10 }while(a%100===0); const doel=1000; const mis=1100-a; const extra=[mis]; while(extra.length<4){ const x=r.int(11,89)*10; if(x!==a&&x!==doel-a&&!extra.includes(x)&&x%100) extra.push(x) }
    return {a,doel,mis,extra,schaal:1,sprong:100,toon:k2Toon(1)} });
kies2LD({id:'G05.samen',niv:5,sub:'komma',naam:'Denkvraag: welke twee kommagetallen zijn samen 1?',verwar:['G05.kommavergelijk'],dec:2,
  uitleg:'Twee kommagetallen die samen 1 zijn: de honderdsten maken samen 10 honderdsten, de tienden samen 9. Dus 0,35 + 0,65 = 1, niet 0,35 + 0,75.'},
  r=>{ let a; do{ a=r.int(11,89) }while(a%10===0); const doel=100; const mis=110-a; const extra=[mis]; while(extra.length<4){ const x=r.int(11,89); if(x!==a&&x!==doel-a&&!extra.includes(x)&&x%10) extra.push(x) }
    return {a,doel,mis,extra,schaal:100,sprong:10,toon:k2Toon(100)} });
kies2LD({id:'G06.samen',niv:6,sub:'komma',naam:'Denkvraag: welke twee kommagetallen zijn samen 10?',verwar:['G06.kommaminus'],dec:1,
  uitleg:'Twee kommagetallen die samen 10 zijn: de tienden maken samen 1 hele, de helen samen 9. Dus 3,7 + 6,3 = 10, niet 3,7 + 7,3.'},
  r=>{ let a; do{ a=r.int(11,89) }while(a%10===0); const doel=100; const mis=110-a; const extra=[mis]; while(extra.length<4){ const x=r.int(11,89); if(x!==a&&x!==doel-a&&!extra.includes(x)&&x%10) extra.push(x) }
    return {a,doel,mis,extra,schaal:10,sprong:10,toon:k2Toon(10)} });

// 3b. Welke hoort er niet bij? Drie kaarten zijn evenveel waard, één niet. De vreemde eend is een bekende denkfout.
function nietBijLD(def,maak){
  L(Object.assign({dom:'G',
    gen(r){ const g=maak(r); const volg=r.shuffle([0,1,2,3]); return {kaarten:volg.map(i=>g.kaarten[i]),waarden:volg.map(i=>g.waarden[i]),fout:volg.indexOf(3),reden:g.reden,waarde:g.waarden[0]} },
    vraag:v=>`Drie van deze vier zijn evenveel waard. Welke hoort er niet bij?`,
    opties:v=>v.kaarten.map((k,i)=>[k,i===v.fout,i===v.fout?'':`Deze is ${nl(v.waarde)}, net als twee andere. ${v.reden}`]),
    anders:v=>`Reken elke kaart om naar hetzelfde soort getal. ${v.reden}`,
    nietbij:v=>({kaarten:v.kaarten,fout:v.fout,vraag:'Drie van deze vier zijn evenveel waard. Welke hoort er <b>niet</b> bij?',
      uitleg:`${v.kaarten.filter((k,i)=>i!==v.fout).join(', ').replace(/, ([^,]*)$/,' en $1')} zijn allemaal ${nl(v.waarde)}. ${v.reden}`})
  },def));
}
const KEER_PAREN={12:[[2,6],[3,4],[1,12]],16:[[2,8],[4,4],[1,16]],18:[[2,9],[3,6],[1,18]],20:[[2,10],[4,5],[1,20]],24:[[3,8],[4,6],[2,12]],30:[[3,10],[5,6],[2,15]],36:[[4,9],[6,6],[3,12]],40:[[4,10],[5,8],[2,20]]};
nietBijLD({id:'G03.nietbij',niv:3,sub:'bewerkingen',naam:'Denkvraag: welke som hoort er niet bij?',verwar:['G03.keer','G03.splitskeer'],
  uitleg:'Reken elke som uit, of kijk slim: 3 × 8 en 6 × 4 zijn hetzelfde, want 6 is het dubbele van 3 en 4 de helft van 8.'},
  r=>{ const P=+r.pick(Object.keys(KEER_PAREN)); const p=r.shuffle(KEER_PAREN[P]); let x,y; do{ x=r.int(2,9); y=r.int(2,9) }while(x*y===P||Math.abs(x*y-P)>4);
    return {kaarten:p.map(([a,b])=>`${a} × ${b}`).concat([`${x} × ${y}`]),waarden:[P,P,P,x*y],reden:`${x} × ${y} = ${x*y}.`} });
nietBijLD({id:'G04.nietbij',niv:4,sub:'bewerkingen',naam:'Denkvraag: welke deelsom hoort er niet bij?',verwar:['G04.deelsom'],
  uitleg:'Bij delen mag je beide getallen even vaak verdubbelen of halveren: 48 : 6 = 24 : 3 = 16 : 2. De uitkomst blijft hetzelfde.'},
  r=>{ const q=r.int(3,9); const ds=r.shuffle([2,3,4,5,6,7,8,9]).slice(0,3); let d2,x; do{ d2=r.int(2,9); x=r.int(3,9) }while(x===q||ds.includes(d2)&&x===q);
    return {kaarten:ds.map(d=>`${q*d} : ${d}`).concat([`${x*d2} : ${d2}`]),waarden:[q,q,q,x],reden:`${x*d2} : ${d2} = ${x}.`} });
// breuk, kommagetal en procent; de vreemde eend is een bekende denkfout
const NB_BREUKEN5=[[1,2],[1,4],[3,4],[1,5],[2,5],[3,5],[4,5],[1,10],[3,10]], NB_BREUKEN6=[[1,8],[3,8],[5,8],[7,8],[1,20],[3,20],[7,20],[9,20],[3,25]];
function nbBreuk(r,lijst){
  const [t,n]=r.pick(lijst); const w=t/n; const [k,k2]=r.shuffle([2,3,4,5].filter(k=>n*k<=50));
  const proc=Math.abs(100*w-Math.round(100*w))<1e-9?nl(100*w)+'%':null;
  let gelijk=[breuk(t,n),breuk(t*k,n*k)].concat(k2?[breuk(t*k2,n*k2)]:[]); const komma=Math.abs(w*1000-Math.round(w*1000))<1e-9?nl(w):null;
  if(komma) gelijk.push(komma); if(proc) gelijk.push(proc); gelijk=r.shuffle(gelijk).slice(0,3);
  const vals=[[breuk(t+1,n+1),`${breuk(t+1,n+1)} is niet gelijk aan ${breuk(t,n)}: je mag niet bij teller en noemer hetzelfde getal optellen, alleen vermenigvuldigen.`,(t+1)/(n+1)],
    [nl(t/10),`${nl(t/10)} is niet gelijk aan ${breuk(t,n)}: de teller is niet zomaar het aantal tienden.`,t/10],
    [`${t}${n}%`,`${t}${n}% is niet gelijk aan ${breuk(t,n)}: je mag de teller en de noemer niet achter elkaar zetten.`,+(`${t}${n}`)/100]].filter(x=>Math.abs(x[2]-w)>1e-9&&x[2]<=1.5);
  const [kaart,reden,wv]=r.pick(vals);
  return {kaarten:gelijk.concat([kaart]),waarden:[w,w,w,wv],reden};
}
nietBijLD({id:'G05.nietbij',niv:5,sub:'breuken',naam:'Denkvraag: breuk, kommagetal of procent: welke hoort er niet bij?',verwar:['G2.breukkomma'],
  uitleg:'Een breuk, een kommagetal en een procent kunnen hetzelfde getal zijn: 1/4 = 0,25 = 25%. Reken alles om naar hetzelfde soort getal, dan zie je welke anders is.'},
  r=>nbBreuk(r,NB_BREUKEN5));
nietBijLD({id:'G06.nietbij',niv:6,sub:'breuken',naam:'Denkvraag: lastige breuken: welke hoort er niet bij?',verwar:['G2.breukkomma'],
  uitleg:'Reken alles om naar een kommagetal. Een breuk deel je: 3/8 = 3 : 8 = 0,375. Een procent deel je door 100: 37,5% = 0,375.'},
  r=>nbBreuk(r,NB_BREUKEN6));

// 3c. Welke is groter? Zonder uitrekenen. Het antwoord volgt uit de echte waarden; de reden legt uit hoe je het ziet zonder te rekenen.
function vergelijkLD(def,maak){
  L(Object.assign({dom:'G',sub:'bewerkingen',
    gen(r){ const g=maak(r); const om=r.ja(.5); const [L1,R1,wl,wr]=om?[g.r,g.l,g.wr,g.wl]:[g.l,g.r,g.wl,g.wr]; return {links:L1,rechts:R1,wl,wr,reden:g.reden} },
    vraag:v=>`Welke is groter? Reken het niet uit, maar kijk slim.<br>Links: <b>${v.links}</b>.<br>Rechts: <b>${v.rechts}</b>.`,
    opties:v=>{ const j=vglJuist(v); return VGL_KEUZES.map((t,i)=>[t,i===j,i===j?'':v.reden]) },
    anders:v=>v.reden,
    vergelijk:v=>({links:v.links,rechts:v.rechts,juist:vglJuist(v),vraag:'Welke is groter? Reken het <b>niet</b> uit, maar kijk slim.',reden:v.reden})
  },def));
}
const vglJuist = v => Math.abs(v.wl-v.wr)<1e-9?1:v.wl>v.wr?0:2;
vergelijkLD({id:'G03.vergelijk',niv:3,naam:'Denkvraag: welke som is groter, zonder uitrekenen?',verwar:['G03.cijferen'],
  uitleg:'Vergelijk de getallen in de twee sommen. Is één getal meer en het andere evenveel minder? Dan is de uitkomst bij plus hetzelfde.'},
  r=>{ const a=r.int(21,79),b=r.int(21,79),k=r.int(1,5); const soort=r.pick(['gelijk','meer','min']);
    if(soort==='gelijk') return {l:`${a} + ${b}`,r:`${a+k} + ${b-k}`,wl:a+b,wr:a+b,reden:`${a+k} is ${k} meer dan ${a}, en ${b-k} is ${k} minder dan ${b}. Dat heft elkaar op: ze zijn even groot.`};
    if(soort==='meer') return {l:`${a} + ${b}`,r:`${a} + ${b+k}`,wl:a+b,wr:a+b+k,reden:`Het eerste getal is hetzelfde. ${b+k} is meer dan ${b}, dus ${a} + ${b+k} is groter.`};
    const g=a+b+20; return {l:`${g} − ${b}`,r:`${g} − ${b+k}`,wl:g-b,wr:g-b-k,reden:`Je begint bij hetzelfde getal. Bij ${g} − ${b+k} haal je er meer af, dus blijft er minder over. ${g} − ${b} is groter.`} });
vergelijkLD({id:'G04.vergelijk',niv:4,naam:'Denkvraag: keer en delen vergelijken, zonder uitrekenen',verwar:['G04.deelsom'],
  uitleg:'Bij keer: verdubbel je het ene getal en halveer je het andere, dan blijft de uitkomst hetzelfde. Bij delen: deel je door een groter getal, dan wordt de uitkomst kleiner.'},
  r=>{ const soort=r.pick(['dubbel','meer','delen']);
    if(soort==='dubbel'){ const a=r.int(3,15),b=r.int(2,9)*2; return {l:`${a} × ${b}`,r:`${2*a} × ${b/2}`,wl:a*b,wr:a*b,reden:`${2*a} is het dubbele van ${a}, en ${b/2} is de helft van ${b}. Verdubbelen en halveren heft elkaar op: ze zijn even groot.`} }
    if(soort==='meer'){ const a=r.int(11,29),b=r.int(3,9); return {l:`${a} × ${b}`,r:`${a+1} × ${b}`,wl:a*b,wr:(a+1)*b,reden:`${a+1} × ${b} is ${b} meer dan ${a} × ${b}: je hebt één groepje van ${b} extra.`} }
    const d=r.int(2,6),k=r.int(1,3),n=d*(d+k)*r.int(2,4); return {l:`${n} : ${d}`,r:`${n} : ${d+k}`,wl:n/d,wr:n/(d+k),reden:`Je verdeelt hetzelfde getal. Over meer groepjes verdelen geeft kleinere groepjes, dus ${n} : ${d} is groter.`} });
vergelijkLD({id:'G05.vergelijk',niv:5,sub:'komma',naam:'Denkvraag: rekenen met kommagetallen vergelijken, zonder uitrekenen',verwar:['G05.keersom'],
  uitleg:'Keer een getal kleiner dan 1 maakt het kleiner. Keer een getal groter dan 1 maakt het groter. Keer 0,5 is hetzelfde als delen door 2.'},
  r=>{ const soort=r.pick(['half','kleiner','groter']); const a=r.int(12,96)*2;
    if(soort==='half') return {l:`0,5 × ${a}`,r:`${a} : 2`,wl:a/2,wr:a/2,reden:`0,5 is de helft. De helft van ${a} nemen is hetzelfde als ${a} delen door 2: ze zijn even groot.`};
    const f=r.pick([0.9,0.8,0.99]); if(soort==='kleiner') return {l:`${nl(f)} × ${a}`,r:`${a}`,wl:f*a,wr:a,reden:`${nl(f)} is kleiner dan 1. Keer een getal kleiner dan 1 wordt de uitkomst kleiner dan ${a}.`};
    const g=r.pick([1.1,1.2,1.5]); return {l:`${nl(g)} × ${a}`,r:`${a}`,wl:g*a,wr:a,reden:`${nl(g)} is groter dan 1. Keer een getal groter dan 1 wordt de uitkomst groter dan ${a}.`} });
vergelijkLD({id:'G06.vergelijk',niv:6,sub:'breuken',naam:'Denkvraag: breuken en procenten vergelijken, zonder uitrekenen',verwar:['G2.breukkomma','V06.procentvan'],
  uitleg:'Maak het vergelijkbaar: van hetzelfde getal is een groter deel ook meer. Weet ook: 40% van 80 is hetzelfde als 80% van 40.'},
  r=>{ const soort=r.pick(['wissel','breukproc','derde']);
    if(soort==='wissel'){ const [p,q]=r.pick([[40,80],[20,50],[30,60],[25,40],[10,90]]); return {l:`${p}% van ${q}`,r:`${q}% van ${p}`,wl:p*q/100,wr:p*q/100,reden:`${p}% van ${q} is ${p} × ${q} : 100, en ${q}% van ${p} is ${q} × ${p} : 100. Dat is hetzelfde: ze zijn even groot.`} }
    const g=r.pick([60,80,120,200,240]);
    if(soort==='breukproc'){ const [t,n,p]=r.pick([[3,4,70],[3,4,80],[1,2,45],[1,2,55],[2,5,35],[2,5,45],[1,4,30],[1,4,20]]); const w=100*t/n;
      return {l:`${breuk(t,n)} van ${g}`,r:`${p}% van ${g}`,wl:t*g/n,wr:p*g/100,reden:`${breuk(t,n)} is ${nl(w)}%. Van hetzelfde getal ${g} is ${nl(Math.max(w,p))}% meer dan ${nl(Math.min(w,p))}%.`} }
    return {l:`${breuk(1,3)} van ${g*3/2}`,r:`30% van ${g*3/2}`,wl:g/2,wr:.3*g*3/2,reden:`${breuk(1,3)} is ongeveer 33%. Dat is meer dan 30%, dus ${breuk(1,3)} van ${g*3/2} is groter.`} });

// ---------- 4. cijferen en staartdelen stap voor stap ----------
const cijfersVan = n => String(n).split('').map(Number);
const PLAATS=['eenheden','tientallen','honderdtallen','duizendtallen','tienduizendtallen'];
// optellen en aftrekken onder elkaar: één vakje per cijfer van de uitkomst, van rechts naar links invullen
function onderElkaar(a,b,op){
  const u=op==='+'?a+b:a-b, n=String(Math.max(a,u)).length, da=cijfersVan(a), db=cijfersVan(b), du=cijfersVan(u);
  const pad=(d)=>Array(n-d.length).fill(null).concat(d);
  const A=pad(da),B=pad(db),U=pad(du); const velden=[]; let over=0;
  for(let k=0;k<du.length;k++){ const c=n-1-k, x=A[c]||0, y=B[c]||0; let tekst;
    if(op==='+'){ const s=x+y+over; tekst=`${PLAATS[k]}: ${x} + ${y}${over?' + 1 (onthouden)':''} = ${s}. Je schrijft ${s%10} op${s>=10?' en onthoudt 1':''}.`; over=s>=10?1:0 }
    else { const xx=x-over; const leen=xx<y;
      if(xx<0) tekst=`${PLAATS[k]}: hier staat 0 en je hebt er al 1 uitgeleend. Leen 10 van de ${PLAATS[k+1]}: 10 − 1 = 9, en 9 − ${y} = ${9-y}.`;
      else tekst=`${PLAATS[k]}: ${over?`${x} − 1 (uitgeleend) = ${xx}. `:''}${leen?`${xx} − ${y} kan niet, dus je leent 10 van de ${PLAATS[k+1]}: ${xx+10} − ${y} = ${xx+10-y}.`:`${xx} − ${y} = ${xx-y}.`}`;
      over=leen?1:0 }
    velden.push({juist:U[c],uitleg:tekst,mis:op==='+'?'onthouden':'lenen'}) }
  const rij=(d,teken='')=>`<tr><td class="op">${teken}</td>${d.map(x=>`<td>${x==null?'':x}</td>`).join('')}</tr>`;
  const html=`<table class="cftab">${op==='+'?`<tr class="onth"><td></td>${Array(n).fill(0).map((_,c)=>`<td>${c<n-1?'<input class="conth" maxlength="1" inputmode="numeric" aria-label="Onthouden">':''}</td>`).join('')}</tr>`:''}${rij(A)}${rij(B,op)}<tr class="uit"><td></td>${U.map((x,c)=>`<td>${x==null?'':cvak(n-1-c)}</td>`).join('')}</tr></table>`;
  return {html,velden,juist:nl(u),tip:op==='+'?'Begin rechts bij de eenheden. Het kleine vakje bovenaan is voor wat je onthoudt.':'Begin rechts bij de eenheden. Kan het niet? Leen dan 10 van de kolom ernaast.'};
}
function cijferLD(def){ L(Object.assign({dom:'G',sub:'bewerkingen'},def)) }
cijferLD({id:'G03.cijferplus',niv:3,naam:'Onder elkaar optellen, kolom voor kolom',verwar:['G03.cijferen'],
  uitleg:'Zet de getallen precies onder elkaar: eenheden onder eenheden. Begin rechts. Is een kolom samen 10 of meer? Schrijf dan alleen het laatste cijfer op en onthoud 1 voor de kolom links ervan.',
  gen(r){ let a,b; do{ a=r.int(120,789); b=r.int(110,689) }while(a+b>=1000||((a%10)+(b%10)<10&&(Math.floor(a/10)%10)+(Math.floor(b/10)%10)<10)); return {a,b} },
  vraag:v=>`Reken uit onder elkaar: <b>${v.a} + ${v.b}</b>`,
  antw:v=>v.a+v.b,
  stappen:v=>onderElkaar(v.a,v.b,'+').velden.map(x=>st(x.uitleg,x.juist)).concat([st(`Uitkomst: ${v.a} + ${v.b} = ${v.a+v.b}`,v.a+v.b)]),
  fouten:v=>{ const zonder=+cijfersVan(v.a).map((x,i)=>(x+cijfersVan(v.b)[i])%10).join(''); return [[zonder,'Je bent vergeten wat je moest onthouden. Schrijf het kleine 1-tje boven de volgende kolom.'],[v.a+v.b+10,'Je hebt een 1-tje te veel onthouden.'],[v.a+v.b-10,'Je bent een 1-tje vergeten bij de tientallen.']] },
  anders:v=>`Splits: ${Math.floor(v.a/100)*100} + ${Math.floor(v.b/100)*100} = ${(Math.floor(v.a/100)+Math.floor(v.b/100))*100}, ${v.a%100} + ${v.b%100} = ${v.a%100+v.b%100}. Samen ${v.a+v.b}.`,
  cijfer:v=>Object.assign(onderElkaar(v.a,v.b,'+'),{vraag:`Reken uit onder elkaar: <b>${v.a} + ${v.b}</b>`})
});
cijferLD({id:'G04.cijfermin',niv:4,naam:'Onder elkaar aftrekken met lenen, kolom voor kolom',verwar:['G1.cijferen','G03.cijferen'],
  uitleg:'Zet de getallen precies onder elkaar en begin rechts. Is het bovenste cijfer kleiner dan het onderste? Leen dan 10 van de kolom links ervan. Daar staat dan 1 minder.',
  gen(r){ let a,b; do{ a=r.int(1200,9800); b=r.int(150,a-100) }while(!String(a).split('').reverse().some((x,i)=>+x<+(String(b).split('').reverse()[i]||0))); return {a,b} },
  vraag:v=>`Reken uit onder elkaar: <b>${nl(v.a)} − ${nl(v.b)}</b>`,
  antw:v=>v.a-v.b,
  stappen:v=>onderElkaar(v.a,v.b,'−').velden.map(x=>st(x.uitleg,x.juist)).concat([st(`Uitkomst: ${nl(v.a)} − ${nl(v.b)} = ${nl(v.a-v.b)}`,v.a-v.b)]),
  fouten:v=>{ const A=String(v.a).split('').reverse(), B=String(v.b).split('').reverse(); const kvg=+A.map((x,i)=>Math.abs(+x-(+B[i]||0))).reverse().join(''); return [[kvg,'Je hebt in een kolom het kleine cijfer van het grote afgehaald. Dat mag niet: het bovenste getal gaat voor. Leen 10 van de kolom ernaast.'],[v.a-v.b+10,'Je bent vergeten dat er na het lenen 1 minder staat in de kolom links.'],[v.a-v.b-10,'Je hebt één keer te veel geleend. Leen alleen als het bovenste cijfer kleiner is.'],[v.a-v.b+100,'Je bent bij de honderdtallen vergeten dat je had geleend.']] },
  anders:v=>`Rijg: ${nl(v.a)} − ${Math.floor(v.b/100)*100} = ${nl(v.a-Math.floor(v.b/100)*100)}, daarna nog − ${v.b%100} = ${nl(v.a-v.b)}.`,
  cijfer:v=>Object.assign(onderElkaar(v.a,v.b,'−'),{vraag:`Reken uit onder elkaar: <b>${nl(v.a)} − ${nl(v.b)}</b>`})
});
cijferLD({id:'G05.cijferkeer',niv:5,naam:'Onder elkaar vermenigvuldigen, regel voor regel',verwar:['G05.keersom','G03.keer'],
  uitleg:'Vermenigvuldig eerst met de eenheden van het onderste getal. Dan met de tientallen: dat is een getal met een nul erachter. Tel de twee regels op.',
  gen(r){ let a,b; do{ a=r.int(23,98); b=r.int(13,89) }while(a%10===0||b%10===0); return {a,b,e:b%10,t:b-b%10} },
  vraag:v=>`Reken uit onder elkaar: <b>${v.a} × ${v.b}</b>`,
  antw:v=>v.a*v.b,
  stappen:v=>[st(`${v.a} × ${v.e} = ${v.a*v.e}`,v.a*v.e),st(`${v.a} × ${v.t} = ${v.a*v.t}`,v.a*v.t),st(`${v.a*v.e} + ${v.a*v.t} = ${v.a*v.b}`,v.a*v.b)],
  fouten:v=>[[v.a*v.e+v.a*(v.t/10),`Bij de tweede regel reken je ${v.a} × ${v.t}, niet ${v.a} × ${v.t/10}. Vergeet de nul niet.`],[v.a*v.e,'Je bent de tweede regel vergeten.'],[(v.a%10)*v.e+(v.a-v.a%10)*v.t,'Je hebt alleen eenheden met eenheden en tientallen met tientallen vermenigvuldigd. Elk deel moet met elk deel.']],
  anders:v=>({tekst:`Splits ${v.b} in ${v.t} en ${v.e}. ${v.a} × ${v.t} = ${v.a*v.t} en ${v.a} × ${v.e} = ${v.a*v.e}. Samen ${v.a*v.b}.`}),
  cijfer:v=>({vraag:`Reken uit onder elkaar: <b>${v.a} × ${v.b}</b>`,juist:nl(v.a*v.b),tip:'Vul de regels van boven naar beneden in. Het grijze stukje zegt wat je uitrekent.',
    html:`<table class="cftab keer"><tr><td class="op"></td><td class="r">${v.a}</td><td></td></tr><tr><td class="op">×</td><td class="r">${v.b}</td><td></td></tr><tr class="uit"><td></td><td class="r">${cvak(0,true)}</td><td class="zacht klein">${v.a} × ${v.e}</td></tr><tr><td></td><td class="r">${cvak(1,true)}</td><td class="zacht klein">${v.a} × ${v.t}</td></tr><tr class="uit"><td class="op">+</td><td class="r">${cvak(2,true)}</td><td class="zacht klein">samen</td></tr></table>`,
    velden:[{juist:v.a*v.e,uitleg:`Eerste regel: ${v.a} × ${v.e} = ${v.a*v.e}.`},{juist:v.a*v.t,uitleg:`Tweede regel: ${v.a} × ${v.t} = ${v.a*v.t}. Let op de nul: het zijn tientallen.`,mis:'nul vergeten'},{juist:v.a*v.b,uitleg:`Tel de regels op: ${v.a*v.e} + ${v.a*v.t} = ${v.a*v.b}.`}]})
});
// staartdeling: per stap het deeltal, hoe vaak past het, het aftrekgetal en de rest
function staartStappen(a,d){
  const c=cijfersVan(a); let i=0, deel=0; while(deel<d) deel=deel*10+c[i++];
  const stappen=[]; for(;;){ const q=Math.floor(deel/d), p=q*d, rest=deel-p; stappen.push({deel,q,p,rest,erbij:null}); if(i>=c.length) break; const nieuw=rest*10+c[i]; stappen[stappen.length-1].erbij=c[i]; i++; deel=nieuw }
  return stappen;
}
function staartCijfer(a,d){
  const s=staartStappen(a,d); const velden=[]; let rijen='';
  s.forEach((x,k)=>{
    let r='';
    if(k===0) r+=`<span>Begin met <b>${x.deel}</b>.</span>`;
    else { r+=`<span>Haal de ${s[k-1].erbij} erbij:</span> ${cvak(velden.length,true)}`; velden.push({juist:x.deel,uitleg:`Achter de rest ${s[k-1].rest} zet je de ${s[k-1].erbij}. Dat wordt ${x.deel}.`}) }
    r+=` <span>Hoe vaak past ${d} in ${k===0?x.deel:'dit getal'}?</span> ${cvak(velden.length,true)}`; velden.push({juist:x.q,uitleg:`${d} past ${x.q} keer in ${x.deel}, want ${x.q} × ${d} = ${x.p}${x.q<9?` en ${x.q+1} × ${d} = ${(x.q+1)*d} is te veel`:''}.${x.q===0?' Past het er niet in? Schrijf dan een 0 in de uitkomst.':''}`,mis:'hoe vaak'});
    r+=` <span>Keer ${d}:</span> ${cvak(velden.length,true)}`; velden.push({juist:x.p,uitleg:`${x.q} × ${d} = ${x.p}.`});
    r+=` <span>Eraf, dan blijft over:</span> ${cvak(velden.length,true)}`; velden.push({juist:x.rest,uitleg:`${x.deel} − ${x.p} = ${x.rest}.`});
    rijen+=`<li>${r}</li>` });
  const q=a/d; rijen+=`<li class="slot"><span>De uitkomst (de cijfers achter elkaar):</span> ${cvak(velden.length,true)}</li>`; velden.push({juist:q,uitleg:`Zet de cijfers van "hoe vaak" achter elkaar: ${s.map(x=>x.q).join(' ')} → ${q}.`});
  return {html:`<div class="cfstaart"><ol>${rijen}</ol></div>`,velden,juist:nl(q),tip:'Werk van boven naar beneden. Elke stap: hoe vaak past het, keer, eraf, volgende cijfer erbij.'};
}
function staartLD(def,maak){
  cijferLD(Object.assign({sub:'bewerkingen',
    gen:maak,
    vraag:v=>`Reken uit met een staartdeling: <b>${nl(v.a)} : ${v.d}</b>`,
    antw:v=>v.a/v.d,
    stappen:v=>staartStappen(v.a,v.d).map(x=>st(`${v.d} past ${x.q} keer in ${x.deel}: ${x.q} × ${v.d} = ${x.p}, over ${x.rest}${x.erbij!=null?`, haal de ${x.erbij} erbij`:''}`,x.q)).concat([st(`Uitkomst: ${nl(v.a)} : ${v.d} = ${nl(v.a/v.d)}`,v.a/v.d)]),
    fouten:v=>{ const q=String(v.a/v.d), f=[[v.a/v.d+1,'Kijk bij elke stap of het aftrekgetal niet te groot of te klein is.'],[v.a/v.d*10,'Je hebt een cijfer te veel in de uitkomst. Begin met het eerste stuk waar de deler in past.']];
      if(/0/.test(q.slice(1))) f.unshift([+q.replace(/0/g,''),'Je bent een 0 in de uitkomst vergeten. Past de deler er niet in na het erbij halen? Dan schrijf je een 0 op.']); return f },
    anders:v=>`Happend delen: ${v.d} × ${Math.floor(v.a/v.d/10)*10} = ${v.d*Math.floor(v.a/v.d/10)*10}. Er blijft ${nl(v.a-v.d*Math.floor(v.a/v.d/10)*10)} over, en dat is nog ${v.a/v.d-Math.floor(v.a/v.d/10)*10} keer ${v.d}.`,
    cijfer:v=>Object.assign(staartCijfer(v.a,v.d),{vraag:`Reken uit met een staartdeling: <b>${nl(v.a)} : ${v.d}</b>`})
  },def));
}
staartLD({id:'G05.staart',niv:5,naam:'Staartdeling stap voor stap',verwar:['G04.deelsom','G03.rest'],
  uitleg:'Bij een staartdeling deel je cijfer voor cijfer. Kijk hoe vaak de deler past, reken uit hoeveel dat is, haal het eraf en haal het volgende cijfer erbij. Past de deler er niet in? Schrijf dan een 0.'},
  r=>{ const d=r.int(3,9); let q; do{ q=r.int(21,199) }while(q*d<100||q*d>999); return {a:q*d,d} });
staartLD({id:'G06.staart',niv:6,naam:'Staartdeling door een getal van twee cijfers',verwar:['G05.staart','G2.delenrest'],
  uitleg:'Delen door een getal van twee cijfers gaat net zo. Schat eerst: hoe vaak past 24 in 98? Ongeveer 100 : 25 = 4 keer. Reken het na: 4 × 24 = 96, dat past.'},
  r=>{ const d=r.int(12,25); let q; do{ q=r.int(12,299) }while(q*d<500||q*d>9999); return {a:q*d,d} });

LDS.slice(NIEUW_G58_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,10,20) });
