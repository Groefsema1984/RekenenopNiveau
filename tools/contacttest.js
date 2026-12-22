// Rekenen op Niveau © 2026 Op Niveau. Browsertest van het contactformulier en het demofilmpje.
// Start eerst: python3 -m http.server 8765, dan: node tools/contacttest.js   (FOTO=map → schermafdrukken)
const {chromium}=require('playwright');
const {maakServer}=require('./gs-mock.js');
const {props,bladen,ctx,post}=maakServer(); props.DOCENT_CODE='beheer-geheim'; ctx.setup();
const APP=process.env.APP||'http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:1180,height:820}}); await c.addInitScript(()=>{ window.RON_GS_TEST='https://script.google.com/macros/s/TEST/exec' });  /* de oude Google-server is uit; deze test bootst hem na (gs-mock) */ const p=await c.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  let serverAan=true;
  await c.route(/script\.google\.com/,async r=>{ if(!serverAan) return r.abort(); const j=post(JSON.parse(r.request().postData())); await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(j)}) });
  await c.route(/unsplash/,r=>r.abort());
  await p.goto(APP); await p.waitForTimeout(400);
  // demofilmpje
  ok(await p.locator('#filmpje video').count()===1,'het filmpje staat direct op de voorpagina');
  const film=await p.evaluate(async()=>{ const v=document.querySelector('#filmpje video'); const src=v.querySelector('source').src; const r=await fetch(src,{method:'HEAD'}); return {mp4:r.ok, poster:(await fetch(v.poster,{method:'HEAD'})).ok} });
  ok(film.mp4&&film.poster,'filmbestand en posterbeeld zijn er');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/film.png'});
  // contact via de voettekst
  ok(await p.locator('footer a[href="https://op-niveau.nl/contact.html"]').count()===1,'Contact in de voettekst gaat naar op-niveau.nl');
  await p.evaluate(()=>go('contact')); await p.waitForTimeout(300);
  ok(await p.locator('#contactForm').count()===1,'contactformulier (voor scholen en leerkrachten) werkt nog');
  await p.click('#cKnop'); ok(await p.locator('#contactForm').count()===1&&!bladen.Contact,'leeg formulier wordt niet verstuurd');
  await p.selectOption('#cRol','ouder'); await p.fill('#cNaam','Petra de Vries'); await p.fill('#cMail','petra@voorbeeld.nl'); await p.fill('#cOnderwerp','Aanmelden');
  await p.fill('#cBericht','Hoe kan mijn dochter meedoen?');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/contact.png',fullPage:true});
  await p.waitForTimeout(3100); await p.click('#cKnop'); await p.waitForTimeout(600);
  ok(/Bedankt voor uw bericht/.test(await p.locator('#app').innerText()),'bedankt-melding na versturen');
  const rij=bladen.Contact&&bladen.Contact.rijen[1]; ok(rij&&rij[1]==='rekenen'&&rij[2]==='ouder'&&rij[4]==='petra@voorbeeld.nl'&&/dochter/.test(rij[6]),'bericht staat in het tabblad Contact');
  // robot die alles direct invult: niets in de Sheet, wel "bedankt"
  await p.evaluate(()=>go('contact')); await p.selectOption('#cRol','anders'); await p.fill('#cNaam','Bot'); await p.fill('#cMail','bot@x.nl'); await p.fill('#cBericht','spam spam'); await p.evaluate(()=>{ document.querySelector('#cWebsite').value='http://spam' });
  await p.waitForTimeout(3100); await p.click('#cKnop'); await p.waitForTimeout(500);
  ok(bladen.Contact.getLastRow()===2,'verborgen veld ingevuld: bericht wordt niet bewaard');
  // geen verbinding: aanbod om te mailen met de tekst erin
  serverAan=false; await p.evaluate(()=>go('contact')); await p.selectOption('#cRol','leerkracht'); await p.fill('#cNaam','Juf Anna'); await p.fill('#cMail','anna@school.nl'); await p.fill('#cBericht','Kan onze groep 7 meedoen?');
  await p.click('#cKnop'); await p.waitForTimeout(600);
  const m=await p.locator('#contactKaart a[href^="mailto:"]').getAttribute('href').catch(()=>'');
  ok(/^mailto:/.test(m||'')&&/groep%207/.test(m),'zonder server: mailprogramma met het bericht erin');
  ok(!errs.length,'geen fouten in de pagina'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
  await b.close(); console.log(fouten?`\n${fouten} test(s) mislukt`:'\nAlle contact- en filmtests geslaagd'); process.exit(fouten?1:0);
})();
