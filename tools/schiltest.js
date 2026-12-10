// Rekenen op Niveau © 2026 Op Niveau. Browsertest van het startscherm "Alle vakken" (schil.js) in de schoolomgeving.
// Start eerst: python3 -m http.server 8765, dan: node tools/schiltest.js   (FOTO=map → schermafdrukken)
const {chromium}=require('playwright');
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(), errs=[];
  const nieuw=async(w,h)=>{ const c=await b.newContext({viewport:{width:w,height:h}}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); return {c,p} };
  // De Kerkuil: inloggen met een democode → opening → schil met alleen Rekenen open
  for(const [w,h,naam] of [[1280,800,'laptop'],[390,844,'telefoon']]){
    const {c,p}=await nieuw(w,h);
    await p.goto('http://127.0.0.1:8765/index.html?school=KU'); await p.waitForTimeout(500);
    await p.fill('#pCode','DEMO6'); await p.fill('#pNaam','Fleur'); await p.check('#pToe'); await p.click('#pStart'); await p.waitForTimeout(700);
    ok(await p.evaluate(()=>scherm)==='schil',`${naam}: na inloggen eerst het startscherm met alle vakken`);
    ok(await p.locator('#schilopening').count()===1,`${naam}: opening in beeld`);
    if(process.env.FOTO) await p.screenshot({path:`${process.env.FOTO}/schil-opening-${naam}.png`});
    await p.waitForTimeout(2300);
    ok(await p.locator('#schilopening').count()===0,`${naam}: opening verdwijnt vanzelf`);
    ok(await p.locator('.schilvak').count()===4,`${naam}: vier vakken zichtbaar`);
    ok(await p.locator('.schilvak.open').count()===1&&/Rekenen/.test(await p.locator('.schilvak.open').innerText()),`${naam}: alleen Rekenen open`);
    ok(await p.locator('.schilvak.open .schilring').count()===4,`${naam}: Rekenen heeft vier cirkels`);
    ok(await p.locator('.schilvak.dicht .schilring').count()===10,`${naam}: dichte vakken tonen hun onderdelen (4+3+3)`);
    const breed=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1); ok(breed,`${naam}: geen horizontaal scrollen`);
    if(process.env.FOTO) await p.screenshot({path:`${process.env.FOTO}/schil-${naam}.png`,fullPage:true});
    await p.locator('.schilvak.dicht').first().click(); await p.waitForTimeout(200);
    ok(await p.locator('#schildlg').count()===1&&/alleen|pilot/i.test(await p.locator('#schildlg').innerText()),`${naam}: dicht vak geeft uitleg over de pilot`);
    if(process.env.FOTO) await p.screenshot({path:`${process.env.FOTO}/schil-dicht-${naam}.png`});
    await p.keyboard.press('Escape'); ok(await p.locator('#schildlg').count()===0,`${naam}: uitleg sluit met Escape`);
    await p.locator('.schilvak.open').click(); await p.waitForTimeout(300);
    ok(['instapIntro','home','klasKiezen'].includes(await p.evaluate(()=>scherm)),`${naam}: Rekenen opent de rekenapp`);
    ok(await p.locator('#menu button',{hasText:'Alle vakken'}).count()===1||!(await p.evaluate(()=>S.niv)),`${naam}: menu heeft "Alle vakken"`);
    await p.evaluate(()=>{ S.niv=6; S.max=6; S.meting={voor:{tijd:Date.now(),niv:6,totaal:60,per:{},lds:[]}}; bewaar(false); go('home') }); await p.waitForTimeout(200);   // startmeting al gemaakt (anders eerst pilotMeting)
    ok(await p.evaluate(()=>scherm)==='home',`${naam}: daarna gewoon het dashboard (schil één keer per bezoek)`);
    ok(await p.locator('#menu button',{hasText:'Alle vakken'}).count()===1,`${naam}: menu heeft "Alle vakken"`);
    await p.locator('#menu button',{hasText:'Alle vakken'}).click(); await p.waitForTimeout(300);
    ok(await p.evaluate(()=>scherm)==='schil'&&await p.locator('#schilopening').count()===1,`${naam}: terug naar alle vakken`);
    await c.close();
  }
  // hoofdsite zonder school: geen schil
  { const {c,p}=await nieuw(1280,800);
    await p.goto('http://127.0.0.1:8765/index.html?school=geen'); await p.waitForTimeout(400);
    await p.evaluate(()=>{ S=nieuweStaat(); Object.assign(S,{naam:'Sam',klas:'groep 6',niv:4,max:4}); bewaar(false); go('home') }); await p.waitForTimeout(300);
    ok(await p.evaluate(()=>scherm)==='home'&&await p.locator('#menu button',{hasText:'Alle vakken'}).count()===0,'hoofdsite: geen schil, gewoon het dashboard');
    await c.close(); }
  ok(errs.length===0,'geen JavaScript-fouten'+(errs.length?': '+errs.join(' | '):''));
  await b.close(); console.log(fouten?`${fouten} fout(en)`:'Alles goed'); process.exit(fouten?1:0);
})();
