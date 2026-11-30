// Rekenen op Niveau © 2026 S. Groefsema. Test van de schoolpilot in server/Code.gs (kaartcodes, geen namen, docentcode per groep, wissen).
// Draai: node tools/pilottest.js
const {maakServer}=require('./gs-mock.js');
const {ctx,bladen,props,cache,post}=maakServer();
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
props.DOCENT_CODE='beheer-geheim'; props.PILOT_PREFIX='KU'; props.PILOT_SCHOOL='Kindcentrum Test'; props.PILOT_EIND='2099-12-31';
ctx.pilotInstalleren();
const codes=bladen.Codes.rijen.slice(1);
ok(codes.length===180,'180 codes (6 groepen × 30)');
ok(codes.every(x=>/^KU-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(x[0])),'codes hebben de vorm KU-XXXX-XXXX zonder 0/O/1/I');
ok(new Set(codes.map(x=>x[0])).size===180,'alle codes uniek');
ok(codes.filter(x=>x[1]===5).map(x=>x[2]).join()===Array.from({length:30},(_,i)=>i+1).join(),'groep 5 genummerd 1 t/m 30');
const doc=bladen.Docenten.rijen.slice(1); ok(doc.length===6&&/^KU-D/.test(doc[0][0]),'6 docentcodes');
ctx.maakPilotCodes(); ok(bladen.Codes.rijen.length===181,'nogmaals draaien maakt geen dubbele codes');
// leerling
let r=post({actie:'nieuw2',naam:'Anna Test',klas:'groep 5'}); ok(!r.ok,'gewoon account maken kan niet in de pilot');
r=post({actie:'activeer',code:'KU-AAAA-AAAA'}); ok(!r.ok&&/klopt niet/.test(r.fout),'foute code geweigerd');
const c5=codes.find(x=>x[1]===5&&x[2]===7)[0];
r=post({actie:'activeer',code:c5.toLowerCase().replace(/-/g,' ')}); ok(r.ok&&r.id==='G5-07'&&r.klas==='groep 5'&&r.code===c5&&r.staat===null,'code activeren (hoofdletters/streepjes maken niet uit)');
ok(bladen.Leerlingen.rijen[1][1]==='Groep 5 nr 07','geen naam op de server, alleen groep en nummer');
const nu=Date.now(); const st={ver:2,upd:nu,naam:'Anna',klas:'groep 8',niv:3,max:3,tijd:60,aantal:3,goed:2,dom:{'3.G':{b:40,st:'oefenen',n:3,l:nu,u:nu}},fb:{},toetsen:[],dag:{},week:{}};
r=post({actie:'sync2',id:'G5-07',code:c5,staat:st,events:[{t:'fout',eid:'e1',niveau:3,domein:'G',leerdoel:'x',opgave:'o',type:'open',trede:3,gegeven:'1',juist:'2'}]});
ok(r.ok,'sync met kaartcode');
const data=JSON.stringify(bladen.Data.rijen); ok(!/Anna/.test(data)&&!/Anna/.test(JSON.stringify(bladen.Leerlingen.rijen)),'voornaam komt niet op de server');
ok(bladen.Leerlingen.rijen[1][2]==='groep 5','leerling kan zijn groep niet zelf veranderen');
r=post({actie:'activeer',code:c5}); ok(r.ok&&r.id==='G5-07'&&r.staat&&r.staat.niv===3&&r.staat.naam==='','zelfde code op een ander apparaat: voortgang terug');
// docent per groep
const d5=doc.find(x=>x[1]==='5')[0], d6=doc.find(x=>x[1]==='6')[0];
r=post({actie:'overzicht',docentcode:d5}); ok(r.ok&&r.leerlingen.length===1&&r.klassen.join()==='groep 5'&&!r.beheerder,'docent groep 5 ziet groep 5');
r=post({actie:'overzicht',docentcode:d6}); ok(r.ok&&r.leerlingen.length===0,'docent groep 6 ziet groep 5 niet');
r=post({actie:'overzicht',docentcode:d6,klas:'groep 5'}); ok(!r.ok,'docent groep 6 kan groep 5 niet opvragen');
r=post({actie:'leerling',docentcode:d6,id:'G5-07'}); ok(!r.ok,'docent groep 6 kan leerling uit groep 5 niet openen');
r=post({actie:'steminstelling',docentcode:d5}); ok(!r.ok,'stem instellen alleen door de beheerder');
r=post({actie:'overzicht',docentcode:'beheer-geheim'}); ok(r.ok&&r.beheerder&&r.klassen.length===6&&r.pilot.school==='Kindcentrum Test','beheerder ziet alle groepen');
r=post({actie:'codes',docentcode:d5}); ok(r.ok&&r.codes.length===30&&r.codes.every(x=>x.groep===5),'docent krijgt alleen de codes van zijn groep');
// code vervangen
r=post({actie:'vervangcode',docentcode:d5,id:'G5-07'}); const c5b=r.code; ok(r.ok&&c5b&&c5b!==c5,'nieuwe code voor kwijtgeraakt kaartje');
r=post({actie:'activeer',code:c5}); ok(!r.ok&&/werkt niet meer/.test(r.fout),'oude code werkt niet meer');
r=post({actie:'sync2',id:'G5-07',code:c5,events:[]}); ok(!r.ok,'oude code kan niet meer opslaan');
r=post({actie:'activeer',code:c5b}); ok(r.ok&&r.id==='G5-07','nieuwe code geeft dezelfde leerling');
r=post({actie:'extracode',docentcode:d5,groep:5}); ok(r.ok&&r.nr===31,'extra code krijgt nummer 31');
r=post({actie:'extracode',docentcode:d5,groep:6}); ok(!r.ok,'geen extra code voor een andere groep');
// wissen
r=post({actie:'wis',docentcode:d6,id:'G5-07'}); ok(!r.ok,'docent groep 6 kan niet wissen in groep 5');
r=post({actie:'wis',docentcode:d5,id:'G5-07'}); ok(r.ok,'docent wist leerling');
const alles=JSON.stringify(['Leerlingen','Data','Voortgang','Foutenlog','Toetsen','Logboek'].map(n=>bladen[n].rijen.slice(1)));
ok(!/G5-07/.test(alles),'geen spoor van de leerling meer in de bladen');
r=post({actie:'activeer',code:c5b}); ok(!r.ok,'gewiste code werkt niet meer');
// rem tegen raden
for(let i=0;i<100;i++) post({actie:'activeer',code:'KU-TIKF-OUT'+(i%9+2)});
{ const g=codes.find(x=>x[1]===4)[0]; ok(post({actie:'activeer',code:g}).ok,'100 tikfouten op de eerste dag sluiten de school niet buiten'); }
for(let i=0;i<300;i++) post({actie:'activeer',code:'KU-BBBB-BB'+String(i).padStart(2,'2').replace(/[01]/g,'2')});
const goed=codes.find(x=>x[1]===3)[0]; r=post({actie:'activeer',code:goed}); ok(!r.ok&&/te veel/.test(r.fout),'na veel foute codes even dicht');
for(const k in cache) if(k.startsWith('pfout')) delete cache[k];
r=post({actie:'activeer',code:goed}); ok(r.ok,'daarna weer open');
// einde pilot
props.PILOT_EIND='2020-01-01'; r=post({actie:'activeer',code:codes.find(x=>x[1]===4)[0]}); ok(!r.ok&&/afgelopen/.test(r.fout),'na de einddatum geen inlog');
r=post({actie:'sync2',id:'G3-01',code:goed,events:[]}); ok(!r.ok&&/afgelopen/.test(r.fout),'na de einddatum geen opslag');
ctx.pilotAfsluiten();
ok(['Leerlingen','Data','Codes','Docenten','Foutenlog'].every(n=>bladen[n].getLastRow()<=1)||bladen.Logboek.getLastRow()===2,'pilot afsluiten wist alles');
ok(bladen.Codes.getLastRow()===1&&bladen.Leerlingen.getLastRow()===1&&bladen.Docenten.getLastRow()===1,'codes, leerlingen en docentcodes leeg');
console.log(fouten?`\n${fouten} test(s) mislukt`:'\nAlle pilottests geslaagd'); process.exit(fouten?1:0);
