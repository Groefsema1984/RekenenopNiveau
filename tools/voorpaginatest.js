// Voorpagina en inlogpagina: rekenenopniveau.nl opent met uitleg; Inloggen rechtsboven opent de inlogpagina (#inloggen).
// Start eerst: python3 -m http.server 8765
const {chromium}=require('playwright');
const URL='http://127.0.0.1:8765/';
let fouten=0; const ok=(c,t)=>{ console.log((c?'✓ ':'✗ ')+t); if(!c) fouten++ };
(async()=>{
  const b=await chromium.launch(); const errs=[];
  const c=await b.newContext({viewport:{width:1280,height:800}}); await c.route(/unsplash|script\.google\.com/,r=>r.abort());
  const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(600);
  const t=await p.locator('#app').innerText();
  ok(/Wat is Rekenen op Niveau/i.test(t)&&/Van groep 3 tot en met vwo 6/.test(t),'voorpagina vertelt wat het is en voor wie');
  ok(await p.locator('#hId').count()===0&&await p.locator('#wNaam').count()===0,'voorpagina toont geen inlogvelden');
  ok(await p.locator('.vpladder li').count()===12,'twaalf niveaus in beeld');
  const imgs=await p.evaluate(async()=>{ const r=[]; for(const i of document.querySelectorAll('.vpschermen img')) r.push((await fetch(i.src,{method:'HEAD'})).ok); return r });
  ok(imgs.length===6&&imgs.every(Boolean),'zes schermafbeeldingen aanwezig');
  ok(await p.locator('.vp a[href*="taalenrekenenopniveau.nl"]').count()>=2,'ouders gaan voor prijzen en aanmelden naar taalenrekenenopniveau.nl');
  ok(!/€/.test(t),'geen prijzen op de voorpagina');
  ok(await p.locator('.topnav .vpinlogknop').isVisible(),'knop Inloggen rechtsboven');
  await p.click('.topnav .vpinlogknop'); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>location.hash==='#inloggen'&&scherm==='inloggen'),'Inloggen opent de inlogpagina (#inloggen)');
  ok(await p.locator('#hId').count()===1&&await p.locator('#wNaam').count()===1,'inlogpagina: herstellen en nieuw account');
  await p.click('text=Inloggen met kaartje'); await p.waitForTimeout(300);
  ok(await p.locator('#pCode').count()===1,'kaartje van school: inlogscherm met code');
  await p.fill('#pCode','DEMO'); await p.fill('#pNaam','Sam'); await p.check('#pToe'); await p.click('#pStart'); await p.waitForTimeout(400);
  ok(await p.evaluate(()=>S&&S.demo&&scherm==='instapIntro'),'demo-code DEMO werkt nog');
  // terugknop browser
  const p2=await c.newPage(); await p2.goto(URL+'#inloggen'); await p2.waitForTimeout(400);
  ok(await p2.evaluate(()=>S&&S.naam&&scherm!=='inloggen'),'met een ingelogde leerling slaat #inloggen over');
  const c2=await b.newContext(); await c2.route(/unsplash|script\.google\.com/,r=>r.abort()); const p3=await c2.newPage(); p3.on('pageerror',e=>errs.push(e.message));
  await p3.goto(URL+'#inloggen'); await p3.waitForTimeout(400); ok(await p3.evaluate(()=>scherm==='inloggen'),'direct link #inloggen');
  await p3.goto(URL); await p3.waitForTimeout(300); await p3.click('.topnav .vpinlogknop'); await p3.waitForTimeout(200); await p3.goBack(); await p3.waitForTimeout(300);
  ok(await p3.evaluate(()=>scherm==='welkom'),'terugknop van de browser gaat naar de voorpagina');
  await p3.goto(URL+'dekerkuil/'); await p3.waitForTimeout(500);
  ok(await p3.locator('#pCode').count()===1&&await p3.locator('.vpladder').count()===0,'schoollink /dekerkuil gaat meteen naar inloggen met kaartje');
  const m=await b.newContext({viewport:{width:390,height:844}}); const pm=await m.newPage(); await m.route(/unsplash|script\.google\.com/,r=>r.abort());
  await pm.goto(URL); await pm.waitForTimeout(400);
  ok(await pm.evaluate(()=>document.documentElement.scrollWidth<=390),'telefoon: geen horizontale scroll');
  ok(await pm.locator('.topnav .vpinlogknop').isVisible(),'telefoon: Inloggen rechtsboven zichtbaar');
  ok(!errs.length,'geen fouten in de pagina'+(errs.length?': '+errs.join(' | '):''));
  await b.close(); console.log(fouten?`\n${fouten} test(s) mislukt`:'\nAlle voorpaginatests geslaagd'); process.exit(fouten?1:0);
})();
