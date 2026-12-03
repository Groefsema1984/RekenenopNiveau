// Rekenen op Niveau © 2026 Op Niveau. Browsertest van het contactformulier en het demofilmpje.
// Start eerst: python3 -m http.server 8765, dan: node tools/contacttest.js   (FOTO=map → schermafdrukken)
const {chromium}=require('playwright');
const {maakServer}=require('./gs-mock.js');
const {props,bladen,ctx,post}=maakServer(); props.DOCENT_CODE='beheer-geheim'; ctx.setup();
const APP=process.env.APP||'http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:1180,height:820}}); const p=await c.newPage();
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
  const naarGoogle=[]; p.on('request',r=>{ if(/script\.google\.com/.test(r.url())) naarGoogle.push(r.url()) });
  await p.click('#cKnop'); ok(await p.locator('#contactForm').count()===1&&!bladen.Contact,'leeg formulier wordt niet verstuurd');
  ok(await p.locator('#cNaam').count()===0&&await p.locator('#cMail').count()===0,'geen velden voor naam of e-mailadres: de app bewaart niets');
  await p.selectOption('#cRol','leerkracht'); await p.fill('#cOnderwerp','Meedoen'); await p.fill('#cBericht','Kan onze groep 7 meedoen?');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/contact.png',fullPage:true});
  const href=await p.evaluate(()=>contactMailto({rol:'leerkracht',onderwerp:'Meedoen',bericht:'Kan onze groep 7 meedoen?'}));
  ok(/^mailto:info@/.test(href)&&/groep%207/.test(href)&&/Meedoen/.test(href),'mailprogramma opent met het bericht erin');
  await p.click('#cKnop'); await p.waitForTimeout(500);
  ok(/mailprogramma opent/i.test(await p.locator('#contactKaart').innerText()),'melding: uw mailprogramma opent');
  ok(!bladen.Contact&&naarGoogle.length===0,'niets naar de server of een Google Sheet');
  ok(!errs.length,'geen fouten in de pagina'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
  await b.close(); console.log(fouten?`\n${fouten} test(s) mislukt`:'\nAlle contact- en filmtests geslaagd'); process.exit(fouten?1:0);
})();
