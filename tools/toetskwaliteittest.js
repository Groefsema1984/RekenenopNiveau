// Op Niveau © 2026. Test van de kwaliteitsregels voor "Toets maken" (src/toetskwaliteit.js), zonder browser.
// De eerste blokken zijn de testgevallen van ToetsCirkel (test_betrouwbaarheid.py, test_keurmerk.py): dezelfde invoer
// moet hier precies dezelfde uitkomst geven. Start: node tools/toetskwaliteittest.js
const TK=require('../src/toetskwaliteit.js');
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
const gelijk=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

// ---------- Cronbachs alfa (ToetsCirkel test_betrouwbaarheid.py) ----------
ok(TK.alfa(Array.from({length:8},(_,i)=>[i,i,i]))===1,'alfa: perfecte samenhang geeft 1');
ok(TK.alfa(Array.from({length:7},(_,i)=>[i,i]))===null,'alfa: minder dan 8 leerlingen geeft niets');
ok(TK.alfa(Array(9).fill([1]))===null,'alfa: één vraag geeft niets');
ok(TK.alfa(Array(9).fill([1,1]))===null,'alfa: geen spreiding geeft niets');
const m=[[1,1,1],[1,1,0],[1,0,0],[0,0,0],[1,1,1],[0,1,0]]; const m12=m.concat(m);
ok(TK.alfa(m12)===0.68,'alfa: bekend voorbeeld 1,5 x (1 - 0,6667 / 1,4667) = 0,68');
ok(gelijk([.85,.7,.65,.3,null].map(TK.betrouwbaarheid),['goed','voldoende','matig','laag','niet te berekenen']),'betrouwbaarheid volgens COTAN-grenzen');
ok(gelijk(TK.kleineLeerdoelen([{nr:1,leerdoel:'A',max:2},{nr:2,leerdoel:'A',max:1},{nr:3,leerdoel:'B',max:2},{nr:4,leerdoel:'B',max:2},{nr:5,leerdoel:'B',max:1},{nr:6,leerdoel:'',max:5}]).map(a=>[a.leerdoel,a.vragen]),[['A',[1,2]]]),'kleine leerdoelen: minder dan 3 vragen of 4 punten');

// ---------- keurmerk (ToetsCirkel test_keurmerk.py) ----------
const v=(p,rit,n=20)=>({p,rit,n});
ok(TK.oordeel(v(.6,.45))[0]==='keurmerk','keurmerk bij p 0,6 en Rit 0,45');
ok(gelijk(TK.oordeel(v(.6,.45,6)),['','']),'te weinig leerlingen: geen oordeel');
ok(gelijk(TK.oordeel(v(.6,.2)),['','']),'niet slecht, maar geen keurmerk');
ok(TK.oordeel(v(.2,.4))[1].includes('te moeilijk'),'te moeilijk');
ok(TK.oordeel(v(.95,.1))[1].includes('te makkelijk'),'te makkelijk');
ok(TK.oordeel(v(.5,-.2))[1].includes('negatieve Rit'),'negatieve Rit');
ok(gelijk(TK.oordeel({}),['','']),'zonder afname geen oordeel');

// ---------- itemanalyse ----------
const ia=TK.itemanalyse(m12,[1,1,1]);
ok(ia.length===3&&ia[0].p===0.67&&ia[0].n===12,'p-waarde per vraag');
ok(ia.every(x=>x.rit>0&&x.rir!=null&&x.rir<x.rit),'Rit positief en Rir lager dan Rit');
ok(TK.itemanalyse([[1,0],[1,1],[1,0]],[1,1])[0].rit===null,'minder dan 5 leerlingen: geen Rit');
const omgekeerd=[[0,1,1],[0,1,1],[1,0,0],[1,0,0],[0,1,1],[1,0,0]];
ok(TK.itemanalyse(omgekeerd,[1,1,1])[0].signalen.some(s=>s.includes('negatieve Rit')),'negatieve Rit wordt gemeld');

// ---------- controles op een samengestelde toets ----------
const vr=(nr,ld,vorm,tekst,antw,opties)=>({nr,ld,vorm,tekst,antw,opties});
const mc=(nr,ld,tekst)=>vr(nr,ld,'mc',tekst,'',[{t:'12',goed:true},{t:'21',goed:false},{t:'13',goed:false}]);
const basis=()=>({niv:3,tijd:20,lds:['a','b'],namen:{a:'Optellen',b:'Aftrekken'},versies:{A:[vr(1,'a','open','Reken uit: 3 + 4','7'),mc(2,'a','Hoeveel is 6 + 6?'),vr(3,'a','open','Reken uit: 5 + 5','10'),vr(4,'a','open','Reken uit: 8 + 1','9'),vr(5,'b','open','Reken uit: 9 - 4','5'),mc(6,'b','Hoeveel is 20 - 8?'),vr(7,'b','open','Reken uit: 7 - 2','5'),vr(8,'b','open','Reken uit: 6 - 3','3')]}});
let r=TK.controleer(basis()); ok(r.ok&&!r.oranje.length,'goede toets: alles groen');
let t=basis(); t.versies.A[0].vorm='mc'; t.versies.A[0].opties=[{t:'7',goed:true},{t:'8',goed:false}]; t.versies.A[2]=mc(3,'a','Hoeveel is 5 + 7?');
r=TK.controleer(t); ok(!r.ok&&r.rood.some(x=>x.c==='mcrij'),'drie meerkeuzevragen op rij is rood');
t=basis(); t.versies.A[3]=Object.assign({},t.versies.A[2],{nr:4}); r=TK.controleer(t); ok(!r.ok&&r.rood.some(x=>x.c==='dubbel'),'dubbele vraag is rood');
t=basis(); t.versies.A[1].opties[1].goed=true; r=TK.controleer(t); ok(!r.ok&&r.rood.some(x=>x.c==='een'),'twee goede antwoorden is rood');
t=basis(); t.tijd=10; r=TK.controleer(t); ok(!r.ok&&r.rood.some(x=>x.c==='tijd'),'te veel vragen voor de tijd is rood');
t=basis(); t.tijd=45; r=TK.controleer(t); ok(r.ok&&r.oranje.some(x=>x.c==='tijd'),'veel tijd over is oranje');
t=basis(); t.lds.push('c'); r=TK.controleer(t); ok(!r.ok&&r.rood.some(x=>x.c==='dekking'),'gekozen leerdoel zonder vragen is rood');
t=basis(); t.versies.A=t.versies.A.slice(0,6); r=TK.controleer(t); ok(r.oranje.some(x=>x.c==='klein'&&x.tekst.includes('Aftrekken')),'leerdoel met 2 vragen is onzeker (oranje)');
t=basis(); t.versies.A[2].tekst='Je hebt 10 knikkers. Hoeveel knikkers heb je?'; r=TK.controleer(t); ok(r.oranje.some(x=>x.c==='verraad'),'antwoord in de vraag is oranje');
t=basis(); t.versies.A[0].tekst='Reken uit: 17 + 4'; r=TK.controleer(t); ok(!r.oranje.some(x=>x.c==='verraad'),'7 in 17 telt niet als verraden');
t=basis(); t.versies.A[0].tekst=Array(45).fill('woord').join(' '); r=TK.controleer(t); ok(r.oranje.some(x=>x.c==='lees'),'te lange vraag voor de groep is oranje');
t=basis(); t.versies.A[0].antw='undefined'; r=TK.controleer(t); ok(!r.ok&&r.rood.some(x=>x.c==='nummer'),'kapotte waarde is rood');
t=basis(); t.versies.B=t.versies.A.map(x=>Object.assign({},x,{tekst:x.tekst+' '})); t.versies.B.forEach((x,i)=>x.tekst=x.tekst.replace(/\d+/,n=>String(+n+i+1))); r=TK.controleer(t); ok(r.ok,'gelijkwaardige versie B is groen');
t.versies.B[0].ld='b'; r=TK.controleer(t); ok(!r.ok&&r.rood.some(x=>x.c==='ab'),'versie B met een ander leerdoel is rood');
t=basis(); t.versies.B=t.versies.A.map(x=>Object.assign({},x)); r=TK.controleer(t); ok(!r.ok&&r.rood.some(x=>x.c==='ab'&&x.tekst.includes('hetzelfde')),'versie B met dezelfde vragen is rood');
ok(TK.controleer(basis()).rijen.length===9&&TK.controleer(t).rijen.length===10,'controlelijst toont A/B alleen bij twee versies');

console.log(fouten?`\n${fouten} fout(en)`:'\nAlle kwaliteitsregels in orde'); process.exit(fouten?1:0);
