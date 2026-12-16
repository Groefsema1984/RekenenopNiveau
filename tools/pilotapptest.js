// Rekenen op Niveau © 2026 Op Niveau. Browsertest van de schoolpilot (inloggen met kaartcode, docent per groep, codekaartjes, demo).
// Start eerst: python3 -m http.server 8765, dan: node tools/pilotapptest.js   (FOTO=map → schermafdrukken, PDF=bestand → codekaartjes als PDF)
const {chromium}=require('playwright');
const {maakServer}=require('./gs-mock.js');
const {props,bladen,ctx,post}=maakServer();
props.DOCENT_CODE='beheer-geheim'; props.PILOT_PREFIX='KU'; props.PILOT_SCHOOL='Kindcentrum Test'; props.PILOT_EIND='2099-12-31'; ctx.pilotInstalleren();
const code=bladen.Codes.rijen.find(x=>x[1]===5&&x[2]===3)[0], d5=bladen.Docenten.rijen.find(x=>x[1]==='5')[0];
const URL='http://127.0.0.1:8765/index.html?school=KU', PURL='https://script.google.com/macros/s/PILOT/exec';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:1180,height:820}}); const p=await c.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  const naar=[]; await c.route(/script\.google\.com/,async r=>{ naar.push(r.request().url()); const j=post(JSON.parse(r.request().postData())); await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(j)}) });
  const extern=[]; p.on('request',r=>{ if(!/127\.0\.0\.1|script\.google\.com/.test(r.url())&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:')) extern.push(r.url()) });
  await p.addInitScript(u=>{ document.addEventListener('DOMContentLoaded',()=>{ try{ PILOTS.KU.url=u }catch(e){} }) },PURL);
  await p.goto(URL); await p.waitForTimeout(500); await p.evaluate(u=>{ PILOTS.KU.url=u; go('welkom') },PURL);
  ok(await p.locator('#pCode').count()===1&&await p.locator('#wNaam').count()===0,'schoollink toont alleen inloggen met kaartje');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/1-inloggen.png',fullPage:true});
  await p.fill('#pCode',code); await p.fill('#pNaam','Fleur'); await p.click('#pStart'); await p.waitForTimeout(300);
  ok(/vinkje/.test(await p.locator('.melding').last().innerText()),'zonder vinkje niet verder');
  await p.check('#pToe'); await p.click('#pStart'); await p.waitForTimeout(800);
  const S=await p.evaluate(()=>S); ok(S&&S.id==='G5-03'&&S.klas==='groep 5'&&S.naam==='Fleur'&&S.srv===PURL,'ingelogd als groep 5 nr 3 met voornaam op het apparaat');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/2-instaptoets.png'});
  await p.evaluate(()=>{ S.niv=3; S.max=3; bewaar(false); event({t:'fout',niveau:3,domein:'G',leerdoel:LDS.find(l=>l.niv===3).id,opgave:'x',type:'open',trede:3,gegeven:'1',juist:'2'}); return sync() }); await p.waitForTimeout(800);
  ok(bladen.Data.getLastRow()===2&&!/Fleur/.test(JSON.stringify(bladen))&&bladen.Foutenlog.getLastRow()===2,'voortgang op de server, voornaam niet');
  ok(naar.every(u=>u===PURL),'alles gaat naar de server van de school');
  await p.evaluate(()=>{ S.naam='Fleur'; go('account') }); ok(/Inlogcode/.test(await p.locator('#app').innerText())&&!/Herstelcode/.test(await p.locator('#app').innerText()),'accountscherm toont de kaartcode');
  // start- en eindmeting: één opgave per domein van één niveau hoger (plafond), groep 3-4 korter
  const mt=await p.evaluate(()=>{ const r={}; for(const n of [1,4,12]){ const l=metingLeerdoelen(n,DOMEINEN,x=>x.antw||x.opties), nv=l.map(id=>LDS.find(x=>x.id===id).niv); r[n]={n:l.length,hoger:nv.filter(v=>v===n+1).length,ander:nv.filter(v=>v!==n&&v!==n+1).length} } return r });
  ok(mt[4].n===20&&mt[4].hoger===4&&mt[4].ander===0,'meting niveau 4: 20 opgaven, 4 van niveau 5');
  ok(mt[1].n===12&&mt[1].hoger===4,'meting groep 3 (niveau 1): korter, 12 opgaven waarvan 4 van niveau 2');
  ok(mt[12].n===20&&mt[12].hoger===0,'meting hoogste niveau: geen hoger niveau');
  ok(await p.evaluate(()=>metingNaam('Voormeting')==='Startmeting'&&metingNaam('Nameting')==='Eindmeting'),'in beeld heet het startmeting en eindmeting');
  const ef=await p.evaluate(()=>{ window.DOC=window.DOC||{}; DOC.klas='groep 5'; DOC.effect={stat:{n:8,voor:50,winst:10,d:.6,beter:6},leerlingen:[]}; go('docentEffect'); return document.querySelector('#app').innerText });
  ok(/6 van 8/.test(ef)&&/geen groeimaat voor de groep/.test(ef)&&!/Groeimaat d =/.test(ef)&&/Wat dit wel en niet zegt/.test(ef)&&!/effect/i.test(ef),'docent: kleine groep krijgt groei per leerling, geen groeimaat');
  const ef2=await p.evaluate(()=>{ DOC.effect={stat:{n:24,voor:50,winst:10,d:.6,beter:19},leerlingen:[]}; go('docentEffect'); return document.querySelector('#app').innerText });
  ok(/duidelijke groei/.test(ef2)&&/Groeimaat d = 0,6/.test(ef2)&&!/effect/i.test(ef2),'docent: grote groep krijgt de groeimaat');
  await p.evaluate(()=>go('pilotInfo')); ok(/Wat wordt er opgeslagen/.test(await p.locator('#app').innerText()),'uitleg voor ouders');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/3-uitleg-ouders.png',fullPage:true});
  // ander apparaat
  const c2=await b.newContext({viewport:{width:1180,height:820}}); await c2.route(/script\.google\.com/,async r=>{ naar.push(r.request().url()); await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(post(JSON.parse(r.request().postData())))}) });
  const p2=await c2.newPage(); p2.on('pageerror',e=>errs.push(e.message)); await p2.goto(URL); await p2.waitForTimeout(400);
  await p2.evaluate(u=>{ PILOTS.KU.url=u; go('welkom') },PURL); await p2.fill('#pCode',code.toLowerCase()); await p2.fill('#pNaam','Fleur'); await p2.check('#pToe'); await p2.click('#pStart'); await p2.waitForTimeout(800);
  ok(await p2.evaluate(()=>S&&S.niv===3&&S.naam==='Fleur'),'zelfde kaartje op een andere computer: voortgang terug');
  // docent
  await p.evaluate(()=>go('docentLogin')); await p.fill('#dCode',d5); await p.click('text=Inloggen'); await p.waitForTimeout(800);
  const dt=await p.locator('#app').innerText(); ok(/Pilot Kindcentrum Test/.test(dt)&&/Groep 5 nr 03/.test(dt),'docent groep 5 ziet de leerling als nummer');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/4-docent.png'});
  await p.click('text=Codekaartjes'); await p.waitForTimeout(500);
  ok(await p.locator('.codekaartje').count()===30,'30 codekaartjes voor groep 5');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/5-codekaartjes.png'});
  await p.evaluate(()=>go('docent')); await p.click('text=Groep 5 nr 03'); await p.waitForTimeout(600);
  await p.click('text=Gegevens wissen'); await p.waitForTimeout(800);
  ok(bladen.Leerlingen.getLastRow()===1,'docent wist de leerling');
  // demo
  const c3=await b.newContext({viewport:{width:1180,height:820}}); await c3.route(/script\.google\.com/,async r=>{ naar.push(r.request().url()); await r.fulfill({status:200,contentType:'application/json',body:'{"ok":false}'}) }); await c3.route(/unsplash/,r=>r.abort());
  const p3=await c3.newPage(); p3.on('pageerror',e=>errs.push(e.message)); await p3.goto('http://127.0.0.1:8765/index.html'); await p3.waitForTimeout(400);
  const voor=naar.length; await p3.evaluate(()=>go('docentLogin')); await p3.fill('#dCode','demo'); await p3.click('text=Inloggen'); await p3.waitForTimeout(500);
  ok(/demo met verzonnen leerlingen/.test(await p3.locator('#app').innerText())&&(await p3.locator('tbody tr').count())>=50,'docentdemo met verzonnen leerlingen');
  if(process.env.FOTO) await p3.screenshot({path:process.env.FOTO+'/6-demo-docent.png'});
  await p3.click('text=Codekaartjes'); await p3.waitForTimeout(400);
  if(process.env.PDF){ await p3.emulateMedia({media:'print'}); await p3.pdf({path:process.env.PDF,format:'A4',printBackground:true}); await p3.emulateMedia({media:'screen'}); }
  await p3.evaluate(()=>go('pilotWelkom')); await p3.fill('#pCode','demo'); await p3.fill('#pNaam','Sam'); await p3.check('#pToe'); await p3.click('#pStart'); await p3.waitForTimeout(400);
  await p3.evaluate(()=>{ S.niv=3; event({t:'fout',niveau:3}); return sync() });
  ok(await p3.evaluate(()=>S.demo&&outbox().length===0&&!S.srv),'leerlingdemo stuurt geen leerlinggegevens naar een server');
  ok(extern.length===0,'geen verzoeken naar andere partijen (bijv. foto\'s)'+(extern.length?': '+extern.slice(0,3).join(', '):''));
  ok(!errs.length,'geen fouten in de pagina'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
  await b.close(); console.log(fouten?`\n${fouten} test(s) mislukt`:'\nAlle pilot-apptests geslaagd'); process.exit(fouten?1:0);
})();
