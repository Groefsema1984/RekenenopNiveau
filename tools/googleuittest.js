// Rekenen op Niveau © 2026 Op Niveau. De oude Google Apps Script-server (naam + inschrijfcode, Google Sheet) is uit.
// Deze test controleert dat de app nergens meer naar script.google.com gaat en dat elke oude route netjes dicht is:
// geen herstelcode-inlog, oude docentcodes geweigerd, oude leerlingaccounts blijven op het apparaat, contact via mail.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/googleuittest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:1180,height:820}});
  let google=0; await c.route(/script\.google\.com|googleusercontent\.com/,r=>{ google++; return r.abort() });
  await c.route(/unsplash|supabase/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  // 1. inlogpagina op school: alleen het kaartje, geen naam, inschrijfcode of herstelcode
  await p.goto(URL+'#school'); await p.waitForTimeout(900);
  ok(await p.evaluate(()=>scherm==='inloggen'),'#school opent de inlogpagina');
  ok(await p.locator('#hId').count()===0&&await p.locator('#wNaam').count()===0&&await p.locator('#wCode').count()===0,'geen velden voor naam, inschrijfcode of herstelcode');
  ok(/kaartje van je leerkracht/.test(await p.locator('#app').innerText()),'de inlogpagina wijst naar het kaartje van school');
  // 2. een oude docentcode (zonder letters van een school) wordt geweigerd, zonder verzoek naar Google
  await p.evaluate(()=>go('docentLogin')); await p.waitForTimeout(300);
  ok(await p.locator('#dCode').count()===1,'het docentinlogveld staat er (voor scholenplatformcodes)');
  await p.fill('#dCode','geheim'); await p.evaluate(()=>docentIn()); await p.waitForTimeout(400);
  ok(/kennen we niet/.test(await p.evaluate(()=>[...document.querySelectorAll('.melding')].map(d=>d.textContent).join(' '))),'oude docentcode: duidelijke melding');
  ok(await p.evaluate(()=>scherm)!=='docent','oude docentcode opent geen docentenscherm');
  // 3. een oud leerlingaccount van de Google-server (zonder S.srv) blijft op het apparaat
  await p.evaluate(()=>{ localStorage.setItem('rekenvel-v1',JSON.stringify({id:'K1-K7QM',code:'123456',naam:'Sam',klas:'groep 6',niv:4,max:4,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{}})) });
  await p.goto(URL); await p.waitForTimeout(900);
  ok(await p.evaluate(()=>!!S&&S.id==='K1-K7QM'),'oud account opent gewoon op dit apparaat');
  ok(/Alleen op dit apparaat/.test(await p.evaluate(()=>syncLabel())),'oud account: "Alleen op dit apparaat"');
  await p.evaluate(async()=>{ planSync(0,true); await sync() }); await p.waitForTimeout(600);
  ok(await p.evaluate(()=>syncStatus!=='fout'),'opslaan geeft geen foutmelding');
  // 4. uitloggen bij een oud account waarschuwt eerlijk dat de voortgang weg is
  const vragen=[]; p.on('dialog',d=>{ vragen.push(d.message()); d.dismiss() });
  await p.evaluate(()=>uitloggen()); await p.waitForTimeout(300);
  ok(vragen.length===1&&/voortgang weg/.test(vragen[0])&&/niet meer terughalen/.test(vragen[0]),'uitloggen: eerlijke waarschuwing dat de voortgang weg is');
  ok(await p.evaluate(()=>!!S&&S.id==='K1-K7QM'),'uitloggen geannuleerd: voortgang blijft staan');
  await p.evaluate(()=>go('account')); await p.waitForTimeout(300);
  ok(!/Herstelcode/.test(await p.locator('#app').innerText())&&/alleen op dit apparaat/.test(await p.locator('#app').innerText()),'accountscherm: geen herstelcode, wel "alleen op dit apparaat"');
  ok(!/Nu opslaan/.test(await p.locator('#app').innerText()),'accountscherm: geen knop "Nu opslaan" zonder server');
  // 4b. koppellink over een oud account: de waarschuwing zegt dat de oude voortgang voorgoed weg is
  vragen.length=0; await p.evaluate(()=>go('gezinKoppel')); await p.waitForTimeout(300);
  if(await p.locator('#gzCode').count()){ await p.fill('#gzCode','ABCD-EFGH'); await p.evaluate(()=>gezinStart()); await p.waitForTimeout(300) }
  ok(vragen.length===1&&/alleen op dit apparaat/.test(vragen[0])&&/voorgoed weg/.test(vragen[0]),'koppellink over een oud account: waarschuwt dat de oude voortgang voorgoed weg is'+(vragen[0]?'':' (geen vraag)'));
  ok(await p.evaluate(()=>!!S&&!S.gezin),'koppelen geannuleerd: oude voortgang blijft staan');
  // 5. contact: zonder formulierserver gaat het bericht via het mailprogramma naar info@ (productiepad)
  await p.evaluate(()=>{ window._mails=[]; openMail=u=>window._mails.push(u); go('contact') }); await p.waitForTimeout(300);
  ok(await p.locator('#cMail').count()===0&&/Open mijn mailprogramma/.test(await p.locator('#cKnop').innerText()),'contactformulier: geen e-mailveld, knop opent het mailprogramma');
  ok(/eigen mailprogramma/.test(await p.locator('#contactKaart').innerText()),'privacytekst past bij mailen');
  await p.selectOption('#cRol','ouder'); await p.fill('#cNaam','Test'); await p.fill('#cBericht','Een vraag over de app.');
  await p.click('#cKnop'); await p.waitForTimeout(200); await p.click('#cKnop'); await p.waitForTimeout(200);
  const mails=await p.evaluate(()=>window._mails);
  ok(mails.length===2&&mails.every(u=>/^mailto:info@op-niveau\.nl\?/.test(u)&&/Een%20vraag/.test(u)),'contact opent mailto naar info@op-niveau.nl met het bericht');
  ok(await p.locator('#mailHint').count()===1,'de hint staat er één keer, ook na opnieuw klikken');
  // 6. mastercode zonder oude server: ontwikkelaarsmodus aan, geen oud docentoverzicht
  const MC='test-master-code-1234', mz='00112233445566778899aabbccddeeff';
  const mh=require('crypto').pbkdf2Sync(MC,Buffer.from(mz,'hex'),310000,32,'sha256').toString('hex');
  const klaar=async(pg,f)=>{ for(let i=0;i<120;i++){ try{ if(await pg.evaluate(f)) return true }catch(e){} await pg.waitForTimeout(250) } return false };
  const c3=await b.newContext({serviceWorkers:'block'}); await c3.route(/\/app\.[0-9a-f]+\.js/,async r=>{ const a=await r.fetch(), t=await a.text(); await r.fulfill({response:a,body:t.replace(/(GS_MASTER = \{ zout:')[0-9a-f]+('.*?hash:')[0-9a-f]+'/,(_,x,y)=>x+mz+y+mh+"'")}) }); let google3=0; await c3.route(/script\.google\.com/,r=>{ google3++; return r.abort() }); await c3.route(/unsplash|supabase/,r=>r.abort());
  const p3=await c3.newPage(); p3.on('pageerror',e=>errs.push('master: '+e.message));
  await p3.goto(URL+'#docent'); await p3.waitForTimeout(500);
  await p3.evaluate(([z,h])=>{ GS_MASTER.zout=z; GS_MASTER.hash=h },[mz,mh]);
  await p3.fill('#dCode',MC); await p3.evaluate(()=>docentIn()); await p3.waitForTimeout(3000);
  await klaar(p3,()=>typeof DEV!=='undefined'&&gsMaster()&&DEV);
  ok(await p3.evaluate(()=>gsMaster()&&DEV),'master: ontwikkelaarsmodus staat aan');
  ok(await p3.evaluate(()=>scherm!=='docent'),'master: geen oud docentoverzicht van de Google-server');
  ok(google3===0,'master: geen verzoek naar script.google.com');
  await c3.close();
  ok(google===0,'geen enkel verzoek naar script.google.com ('+google+')');
  ok(!errs.length,'geen scriptfouten'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(fouten?fouten+' fout(en)':'De oude Google-server wordt nergens meer gebruikt'); process.exit(fouten?1:0);
})();
