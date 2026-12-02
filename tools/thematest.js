// Rekenen op Niveau © 2026 Op Niveau. Browsertest van de schoolthema's (eigen huisstijl per school).
// Start eerst: python3 -m http.server 8765, dan: node tools/thematest.js   (FOTO=map → schermafdrukken)
const {chromium}=require('playwright');
const L=h=>{ const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4); return .2126*c[0]+.7152*c[1]+.0722*c[2] };
const contrast=(a,b)=>{ const x=L(a),y=L(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05) };
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(), errs=[];
  const open=async(url,w=1280,h=800)=>{ const c=await b.newContext({viewport:{width:w,height:h}}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
    const extern=[]; p.on('request',r=>{ if(!/127\.0\.0\.1/.test(r.url())&&!/^(data|blob):/.test(r.url())) extern.push(r.url()) }); await p.goto(url); await p.waitForTimeout(600); return {c,p,extern} };
  // hoofdsite: gewone huisstijl
  let {c,p}=await open('http://127.0.0.1:8765/index.html?school=geen');
  ok(!(await p.evaluate(()=>document.body.classList.contains('schoolthema'))),'hoofdsite: geen schoolthema');
  ok(await p.locator('.topnav .logo img:not(.woordmerk)').count()===0&&await p.locator('.topnav .logo img.woordmerk').count()===1,'hoofdsite: woordmerk Op Niveau, geen schoollogo');
  // alle thema's: contrast van tekstkleuren en bestanden aanwezig
  const T=await p.evaluate(()=>SCHOOLTHEMAS);
  for(const [k,t] of Object.entries(T)){
    ok(contrast(t.hoofd,'#ffffff')>=4.5&&contrast(t.hoofdDonker,'#ffffff')>=4.5,`${k}: hoofdkleur leesbaar op wit (${contrast(t.hoofd,'#ffffff').toFixed(1)}:1)`);
    ok(t.donker.every(x=>contrast(x,'#ffffff')>=4.5),`${k}: alle donkere schoolkleuren ≥ 4,5:1 op wit`);
    ok(contrast(t.hoofdDonker,t.achtergrond)>=4.5,`${k}: knopkleur leesbaar op de achtergrond`);
    for(const f of [t.logo,t.letter&&t.letter.bestand].filter(Boolean)) ok((await p.request.get('http://127.0.0.1:8765/'+f)).ok(),`${k}: ${f} bestaat`);
  }
  await c.close();
  // schoolomgeving De Kerkuil
  ({c,p}=await open('http://127.0.0.1:8765/index.html?school=KU'));
  const ext=[]; p.on('request',r=>{ if(!/127\.0\.0\.1/.test(r.url())&&!/^(data|blob):/.test(r.url())) ext.push(r.url()) });
  ok(await p.evaluate(()=>document.body.classList.contains('schoolthema')&&document.body.dataset.school==='ku'),'/dekerkuil: thema De Kerkuil actief');
  ok(await p.locator('.topnav .logo img[src="dekerkuil/logo.webp"]').count()===1&&await p.locator('.heldlogo').count()===1,'/dekerkuil: logo in kop en welkomstscherm');
  ok(await p.evaluate(()=>document.querySelector('meta[name="theme-color"]').content)==='#951b81','/dekerkuil: themakleur van de school');
  ok(/Slackey/.test(await p.evaluate(()=>getComputedStyle(document.querySelector('h1')).fontFamily)),'/dekerkuil: koppen in de schoolletter');
  ok(!/Slackey/.test(await p.evaluate(()=>getComputedStyle(document.querySelector('label')).fontFamily)),'/dekerkuil: gewone tekst blijft de rustige letter');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/thema-ku-welkom.png'});
  await p.fill('#pCode','DEMO6'); await p.fill('#pNaam','Fleur'); await p.check('#pToe'); await p.click('#pStart'); await p.waitForTimeout(800);
  await p.evaluate(()=>{ S.niv=6; S.max=6; bewaar(false); go('home') }); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>document.body.classList.contains('schoolthema')),'na inloggen (demo) blijft het thema');
  if(process.env.FOTO) await p.screenshot({path:process.env.FOTO+'/thema-ku-home.png'});
  ok(ext.length===0,'schoolomgeving laadt niets van andere partijen'+(ext.length?': '+ext.join(' '):''));
  // terug naar de hoofdsite op hetzelfde apparaat: gewone huisstijl
  await p.evaluate(()=>{ localStorage.clear() }); await p.goto('http://127.0.0.1:8765/index.html?school=geen'); await p.waitForTimeout(500);
  ok(!(await p.evaluate(()=>document.body.classList.contains('schoolthema')))&&/0C1D48/i.test(await p.evaluate(()=>document.querySelector('meta[name="theme-color"]').content)),'?school=geen: weer de gewone huisstijl');
  await c.close();
  ok(errs.length===0,'geen JavaScript-fouten'+(errs.length?': '+errs.join(' | '):''));
  await b.close(); console.log(fouten?`\n${fouten} fout(en)`:'\nAlles goed'); process.exit(fouten?1:0);
})();
