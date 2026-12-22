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
  // 4. contact: zonder formulierserver gaat het bericht via het mailprogramma naar info@
  ok(await p.evaluate(()=>/^mailto:info@op-niveau\.nl\?/.test(contactMailto({bericht:'Hallo',naam:'Test',onderwerp:'Vraag'}))),'contact gaat via mailto naar info@op-niveau.nl');
  ok(google===0,'geen enkel verzoek naar script.google.com ('+google+')');
  ok(!errs.length,'geen scriptfouten'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(fouten?fouten+' fout(en)':'De oude Google-server wordt nergens meer gebruikt'); process.exit(fouten?1:0);
})();
