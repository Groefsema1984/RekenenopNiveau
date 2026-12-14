// Rekenen op Niveau © 2026 Op Niveau. Test van werkbladen, IEP-resultaten en voortgangsgrafiek (server + browser).
// Start eerst: python3 -m http.server 8765, dan: node tools/werkbladtest.js   (FOTO=map → schermafdrukken, PDF=map → werkbladen als PDF)
const {chromium}=require('playwright');
const {maakServer}=require('./gs-mock.js');
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };

// ---------- server ----------
const {props,bladen,ctx,post}=maakServer();
props.DOCENT_CODE='beheer-geheim'; props.PILOT_PREFIX='KU'; props.PILOT_SCHOOL='Kindcentrum Test'; props.PILOT_EIND='2099-12-31'; ctx.pilotInstalleren();
const kaart=(g,nr)=>bladen.Codes.rijen.find(x=>x[1]===g&&x[2]===nr)[0], d5=bladen.Docenten.rijen.find(x=>x[1]==='5')[0], d6=bladen.Docenten.rijen.find(x=>x[1]==='6')[0];
const a=post({actie:'activeer',code:kaart(5,3)}), b=post({actie:'activeer',code:kaart(5,4)}), c=post({actie:'activeer',code:kaart(6,1)});
ok(a.ok&&b.ok&&c.ok,'drie leerlingen actief');
const nu=Date.now();
post({actie:'sync2',id:a.id,code:a.code,staat:{ver:2,upd:nu,niv:3,max:3,ld:{'X.zwak':{b:30,n:4,u:nu},'X.goed':{b:90,n:6,u:nu}},fb:{'X.fout':{keer:3,zf:true},'X.op':{keer:1,opgelost:true}},toetsen:[],dag:{},week:{}},events:[]});
let r=post({actie:'iep',docentcode:d5,rijen:[{id:a.id,moment:'2026-06',onderdeel:'Rekenen',niveau:'5B',score:48},{id:b.id,moment:'2026-06',niveau:'op weg naar 5a',score:''}]});
ok(r.ok&&r.bewaard===2&&bladen.IEP.getLastRow()===3,'docent groep 5 slaat IEP op (tabblad IEP wordt vanzelf gemaakt)');
ok(bladen.IEP.rijen[1][3]==='5b'&&bladen.IEP.rijen[2][3]==='op weg naar 5a','niveau netjes geschreven');
ok(!JSON.stringify(bladen.IEP.rijen).includes('Groep 5 nr'),'geen namen in het tabblad IEP');
r=post({actie:'iep',docentcode:d5,rijen:[{id:a.id,moment:'2026-06',niveau:'5b',score:49}]}); ok(r.ok&&bladen.IEP.getLastRow()===3&&bladen.IEP.rijen[1][4]===49,'zelfde toetsmoment overschrijft');
r=post({actie:'iep',docentcode:d5,rijen:[{id:a.id,moment:'2026-01',niveau:'5a',score:41}]}); ok(r.ok&&bladen.IEP.getLastRow()===4,'tweede toetsmoment erbij');
ok(!post({actie:'iep',docentcode:d5,rijen:[{id:c.id,moment:'2026-06',niveau:'6a'}]}).ok,'docent groep 5 mag niet bij groep 6');
ok(!post({actie:'iep',docentcode:d5,rijen:[{id:a.id,moment:'2026-06',niveau:'9z'}]}).ok,'onbekend niveau geweigerd');
ok(!post({actie:'iep',docentcode:d5,rijen:[{id:a.id,moment:'juni',niveau:'5a'}]}).ok,'toetsmoment moet jjjj-mm zijn');
ok(!post({actie:'iep',docentcode:'fout',rijen:[]}).ok,'foute docentcode geweigerd');
r=post({actie:'overzicht',docentcode:d5}); const la=r.leerlingen.find(l=>l['Leerling-ID']===a.id);
ok(r.iep===true&&la.IEP&&la.IEP.moment==='2026-06'&&la.IEP.niveau==='5b','overzicht geeft het laatste IEP-resultaat');
r=post({actie:'leerling',docentcode:d5,id:a.id}); ok(r.iep.length===2&&r.iep[0].moment==='2026-01','leerlingdetail geeft alle IEP-resultaten, oudste eerst');
r=post({actie:'werkbladdata',docentcode:d5,klas:'groep 5'}); const wa=r.leerlingen&&r.leerlingen.find(x=>x.id===a.id);
ok(r.ok&&r.leerlingen.length===2&&wa.niv===3&&wa.fb.length===1&&wa.fb[0].k==='X.fout'&&wa.fb[0].zf===1&&wa.zwak.length===1&&wa.zwak[0].id==='X.zwak'&&wa.iep.niveau==='5b','werkbladdata: open fouten, zwakke leerdoelen en IEP');
ok(!post({actie:'werkbladdata',docentcode:d5,klas:'groep 6'}).ok,'werkbladdata alleen voor de eigen groep');
r=post({actie:'iep',docentcode:d5,rijen:[{id:a.id,moment:'2026-01',niveau:'',score:''}]}); ok(r.ok&&r.weg===1&&bladen.IEP.getLastRow()===3,'leeg maken haalt een resultaat weg');
r=post({actie:'wis',docentcode:d5,id:a.id}); ok(r.ok&&!bladen.IEP.rijen.slice(1).some(x=>x[0]===a.id),'gegevens wissen wist ook IEP');
ctx.pilotAfsluiten(); ok(bladen.IEP.getLastRow()<=1,'pilot afsluiten wist ook IEP');

// ---------- browser ----------
(async()=>{
  const br=await chromium.launch(); const cx=await br.newContext({viewport:{width:1180,height:860}}); const p=await cx.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept()); await cx.route(/unsplash/,r=>r.abort());
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(400);
  // elk bruikbaar leerdoel geeft een werkbladopgave zonder knoppen of invulvelden
  const alle=await p.evaluate(()=>{ const mis=[]; let n=0; LDS.filter(wbBruikbaar).forEach(l=>{ for(let k=0;k<3;k++){ try{ const it=wbItem(l.id); const h=wbOpgaveHtml(it,1)+wbVoorbeeldHtml(it); n++;
      if(/<input|<button|onclick|undefined|NaN/.test(h)||!it.juist||/undefined|NaN/.test(it.juist)) mis.push(l.id+': '+(h.match(/<input|<button|onclick|undefined|NaN/)||[it.juist])[0]) }catch(e){ mis.push(l.id+': '+e.message) } } }); return {n,mis} });
  ok(alle.n>500&&!alle.mis.length,`${alle.n} werkbladopgaven gemaakt zonder fouten`+(alle.mis.length?': '+alle.mis.slice(0,5).join(' | '):''));
  ok(await p.evaluate(()=>iepNiv('5b')===3&&iepNiv('5a')===3&&iepNiv('6a')===4&&iepNiv('1F')===5&&iepNiv('op weg naar 5b')===3&&iepNiv('8b')===6&&iepNiv('xx')===0&&iepNorm('5A')==='5a'&&iepNorm('op  weg naar 1f')==='op weg naar 1F'),'IEP-niveaus omrekenen naar de app');
  // demo voor de directie
  await p.evaluate(()=>go('docentLogin')); await p.fill('#dCode','demo'); await p.click('text=Inloggen'); await p.waitForTimeout(400);
  const ov=await p.locator('#app').innerText(); ok(/toets \(lvs\)/i.test(ov)&&/\b[3-8][ab]\b/.test(ov),'klassenoverzicht toont toetskolom');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/1-klassenoverzicht.png'});
  await p.click('text=Groep 5 nr 03'); await p.waitForTimeout(400);
  ok(await p.locator('svg.vgrafiek polyline').count()===2&&await p.locator('svg.vgrafiek rect[width="10"]').count()>=2,'leerlingdetail: voortgangsgrafiek met app-lijn en IEP-punten');
  if(process.env.FOTO) await p.locator('.vgrafiek').evaluate(e=>e.closest('.kaart').scrollIntoView()),await p.screenshot({path:process.env.FOTO+'/2-voortgangsgrafiek.png'});
  await p.click('button:has-text("Werkblad")'); await p.waitForTimeout(400);
  ok(await p.locator('.wb-print .werkblad').count()===2&&await p.locator('.wb-opg').count()>=6,'werkblad voor één leerling met antwoordblad');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/3-werkblad-leerling.png',fullPage:true});
  if(process.env.PDF){ await p.emulateMedia({media:'print'}); await p.pdf({path:process.env.PDF+'/werkblad-leerling.pdf',format:'A4',printBackground:true}); await p.emulateMedia({media:'screen'}) }
  await p.evaluate(()=>go('docent')); await p.click('text=Werkbladen'); await p.waitForTimeout(300);
  await p.click('.nivkeuze.klassen button:has-text("groep 5")'); await p.waitForTimeout(400);
  ok(/Waar lopen ze vast/.test(await p.locator('#app').innerText())&&await p.locator('.wb-print .werkblad').count()===27,'werkbladen voor de hele groep: 26 leerlingen + antwoorden');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/4-werkbladen-groep.png'});
  await p.click('text=Eén werkblad voor de groep'); await p.waitForTimeout(300);
  ok(await p.locator('.wb-print .werkblad').count()===2,'één werkblad voor de groep + antwoorden');
  if(process.env.PDF){ await p.emulateMedia({media:'print'}); await p.pdf({path:process.env.PDF+'/werkblad-groep.pdf',format:'A4',printBackground:true}); await p.emulateMedia({media:'screen'}) }
  // IEP invoeren en plakken (demo)
  await p.evaluate(()=>go('docent')); await p.click('button:has-text("Toetsresultaten")'); await p.waitForTimeout(300);
  await p.click('.nivkeuze.klassen button:has-text("groep 6")'); await p.waitForTimeout(200);
  await p.click('text=Plakken uit Excel'); await p.fill('#iepPlak','1\t6b\t62\nnr 2;op weg naar 6a;55\nonzin'); await p.click('text=Overnemen in de tabel');
  ok(await p.inputValue('#iepN-0')==='6b'&&await p.inputValue('#iepS-0')==='62'&&await p.inputValue('#iepN-1')==='op weg naar 6a','plakken uit Excel vult de tabel');
  await p.fill('#iepMoment','2027-01'); await p.click('#iepOpslaan'); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>DOC.data.leerlingen.find(l=>l['Leerling-ID']==='G6-01').IEP.niveau==='6b'),'opslaan in de demo');
  // pilot met (nagebootste) server: werkbladdata en IEP opslaan
  const s2=maakServer(); s2.props.DOCENT_CODE='beheer-geheim'; s2.props.PILOT_PREFIX='KU'; s2.props.PILOT_SCHOOL='Kindcentrum Test'; s2.props.PILOT_EIND='2099-12-31'; s2.ctx.pilotInstalleren();
  const e5=s2.bladen.Docenten.rijen.find(x=>x[1]==='5')[0], ll=[1,2].map(n=>s2.post({actie:'activeer',code:s2.bladen.Codes.rijen.find(x=>x[1]===5&&x[2]===n)[0]}));
  const ld=await p.evaluate(()=>LDS.filter(l=>l.niv===3&&wbBruikbaar(l)).slice(0,2).map(l=>l.id));
  s2.post({actie:'sync2',id:ll[0].id,code:ll[0].code,staat:{ver:2,upd:Date.now(),niv:3,max:3,ld:{[ld[1]]:{b:20,n:5,u:1}},fb:{[ld[0]]:{keer:2,zf:true}},plaatsing:{niv:3,tijd:Date.now()-50*864e5},gr:{'2026-W40':{y:2.3,u:Date.now()-40*864e5}},toetsen:[]},events:[]});
  const PURL='https://script.google.com/macros/s/PILOT/exec'; await cx.route(/script\.google\.com/,async rt=>{ const j=s2.post(JSON.parse(rt.request().postData())); await rt.fulfill({status:200,contentType:'application/json',body:JSON.stringify(j)}) });
  await p.evaluate(u=>{ PILOTS.KU.url=u; DOC.data=null; go('docentLogin') },PURL); await p.fill('#dCode',e5); await p.click('text=Inloggen'); await p.waitForTimeout(600);
  await p.click('button:has-text("Toetsresultaten")'); await p.waitForTimeout(300); await p.fill('#iepN-0','5a'); await p.fill('#iepS-0','44'); await p.fill('#iepMoment','2026-06'); await p.click('#iepOpslaan'); await p.waitForTimeout(600);
  ok(s2.bladen.IEP&&s2.bladen.IEP.getLastRow()===2&&s2.bladen.IEP.rijen[1][3]==='5a','IEP opgeslagen op de server van de school');
  ok(/5a · 44/.test(await p.locator('#app').innerText()),'klassenoverzicht toont het nieuwe IEP-resultaat');
  await p.click('text=Werkbladen'); await p.waitForTimeout(600);
  const namen=await p.evaluate(()=>WB.data.map(x=>x.id+':'+wbDoelen(x,3).map(d=>d.id+'/'+d.soort).join(',')));
  ok(namen.length===2&&namen[0].includes(ld[0]+'/zeker')&&namen[0].includes(ld[1]+'/zwak'),'werkblad leerling 1: eerst de zeker-fout, dan het zwakke leerdoel');
  await p.evaluate(()=>go('docent')); await p.click('text=Groep 5 nr 01'); await p.waitForTimeout(600);
  ok(await p.locator('svg.vgrafiek polyline').count()===2,'grafiek met serverdata');
  ok(!errs.length,'geen fouten in de pagina'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
  await br.close(); console.log(fouten?`\n${fouten} test(s) mislukt`:'\nAlle werkbladtests geslaagd'); process.exit(fouten?1:0);
})();
