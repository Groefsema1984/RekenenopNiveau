// Taal op Niveau © 2026 S. Groefsema. Browsertest van de taal-app met de nagebootste server (gs-mock.js).
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node taal/tools/apptest.js
const {chromium}=require('playwright');
const path=require('path');
const {maakServer}=require('../../tools/gs-mock.js');
const {props,bladen,ctx,post}=maakServer(path.join(__dirname,'..','server','Code.gs'));
props.DOCENT_CODE='geheim'; ctx.setup();
const acc=post({actie:'nieuw2',naam:'Anna Proef',klas:'klas 1 vwo'});
const URL='http://127.0.0.1:8765/taal/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:1180,height:820}}); const p=await c.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  let posts=0, kapot=false;
  await c.route(/script\.google\.com/,async r=>{ posts++; if(kapot) return r.fulfill({status:200,contentType:'text/html',body:'<html><body>Autorisatie is vereist om deze actie uit te voeren.</body></html>'}); const j=post(JSON.parse(r.request().postData())); await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(j)}) });
  await c.route(/unsplash/,r=>r.abort());
  const dk=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
  const dag={}; for(let i=0;i<4;i++){ const x=new Date(); x.setDate(x.getDate()-i); dag[dk(x)]=600 }
  await c.addInitScript(()=>{ window.TON_ENDPOINT='https://script.google.com/macros/s/TEST/exec' });
  await p.addInitScript(([acc,dag])=>{ if(!localStorage.getItem('taalniveau-v1')) localStorage.setItem('taalniveau-v1',JSON.stringify({id:acc.id,code:acc.code,naam:'Anna Proef',klas:'klas 1 vwo',niv:7,max:7,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag,week:{},tijd:2400,upd:Date.now()})) },[acc,dag]);
  await p.goto(URL); await p.waitForTimeout(800);
  const wk=await p.locator('.weekkaart').innerText().catch(()=>'');
  ok(/Weekdoel/.test(wk)&&/oefendag/.test(wk),'dashboard toont weekdoel en reeks: '+wk.replace(/\n+/g,' | ').slice(0,140));
  if(process.env.FOTO) await p.locator('.weekkaart').screenshot({path:process.env.FOTO+'/home.png'});
  await p.evaluate(()=>{ startOefen({modus:'slim'}); for(let k=0;k<10;k++){ const it=Q.it; onthoudBegin(it); verwerk(it,{goed:true,zeker:true,gegeven:'',juist:''}); SES.res.push(true); SES.recent.push(it.ld); if(k<9) volgendeItem() } eindeSessie() });
  await p.waitForTimeout(300);
  const uit=await p.locator('#app').innerText();
  ok(/Deze week \d+ van 45 minuten/.test(uit),'uitslag na een ronde noemt het weekdoel');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/uitslag.png'});
  await p.waitForTimeout(2500);
  ok(posts>=1&&bladen.Data.getLastRow()===2,'staat na de ronde naar de server ('+posts+' verzoeken)');
  await p.evaluate(()=>{ event({t:'fout',niveau:7,domein:'S',leerdoel:LDS.find(l=>l.niv===7).id,opgave:'x',type:'open',trede:3,gegeven:'1',juist:'2',zeker:true,misc:'Werkwoord tegenwoordige tijd: t vergeten of te veel'}); sync() });
  await p.waitForTimeout(1500);
  ok(bladen.Foutenlog.getLastRow()===2&&await p.evaluate(()=>outbox().length)===0,'fout komt in de Foutenlog, wachtrij leeg');
  await c.setOffline(true); await p.waitForTimeout(300);
  await p.evaluate(()=>{ event({t:'signaal',soort:'test'}) }); await p.waitForTimeout(300);
  ok(/Offline/.test(await p.locator('#syncStatus').innerText()),'offline-melding: '+await p.locator('#syncStatus').innerText());
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/offline.png'});
  await c.setOffline(false); await p.waitForTimeout(3000);
  ok(await p.evaluate(()=>outbox().length)===0,'weer online: alles verstuurd');
  await p.evaluate(()=>{ const l=outbox(); l.push({t:'signaal',soort:'oud',eid:'oud1',tijd:Date.now()-2*864e5}); zetOutbox(l); syncStatus='fout'; toonSync() });
  ok(/nog niet verstuurd/.test(await p.locator('#syncStatus').innerText()),'waarschuwing na een dag niet verstuurd');
  ok(await p.evaluate(()=>document.fonts.check('700 16px Raleway')),'Raleway uit de eigen map geladen');
  // server geeft een HTML-foutpagina (bijv. implementatie of toestemming): de reden is te lezen op het accountscherm
  kapot=true; await p.evaluate(()=>{ go('account') }); await p.click('button:has-text("Nu opslaan")'); await p.waitForTimeout(800);
  ok(/Reden: De server gaf geen geldig antwoord/.test(await p.locator('#app').innerText()),'reden van een mislukte opslag staat op het accountscherm');
  kapot=false; await p.evaluate(()=>{ zetOutbox([]); syncNietVoor=0 });
  // docent
  const p2=await c.newPage(); p2.on('pageerror',e=>errs.push('docent: '+e.message));
  await p2.goto(URL+'#docent'); await p2.waitForTimeout(500);
  await p2.evaluate(async()=>{ DOC.code='geheim'; DOC.data=await api('overzicht',{docentcode:'geheim'}); go('docent') });
  await p2.waitForTimeout(300);
  const tb=await p2.locator('.kaart',{hasText:'Terugblik van vandaag'}).innerText().catch(()=>'');
  ok(/Werkwoord tegenwoordige tijd/.test(tb),'docent: terugblik van vandaag');
  ok(!(await p2.locator('.servermelding').count()),'geen melding over een oude server');
  await p2.click('button:has-text("Op het bord")'); await p2.waitForTimeout(200); await p2.click('#bord >> text=Toon de uitwerking');
  const bord=await p2.locator('#bord').innerText();
  ok(/Antwoord:/.test(bord),'bordweergave met uitwerking');
  if(process.env.FOTO) await p2.screenshot({path:process.env.FOTO+'/bord.png'});
  ok(!errs.length,'geen JavaScript-fouten'+(errs.length?': '+errs.join(' / '):''));
  await b.close();
  console.log(fouten?`\n${fouten} test(s) mislukt`:'\nAlle apptests geslaagd'); process.exit(fouten?1:0);
})();
