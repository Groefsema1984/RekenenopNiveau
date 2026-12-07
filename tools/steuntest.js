// Rekenen op Niveau © 2026 Op Niveau. Browsertest dyslexiemodus en dyscalculiemodus (src/hulpstand.js).
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/steuntest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:900,height:900}});
  await c.addInitScript(()=>{ window.TON_ENDPOINT=''; if(!localStorage.getItem('rekenvel-v1')) localStorage.setItem('rekenvel-v1',JSON.stringify({id:'T1',code:'X',naam:'Test',klas:'groep 6',niv:4,max:4,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag:{},week:{},tijd:0,upd:Date.now()}));
    window.__gelezen=0; });
  await c.route(/unsplash|script\.google|elevenlabs|supabase/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(700);
  // standaard uit
  let r=await p.evaluate(()=>({lees:leesSteun(),reken:rekenSteun(),tijd:extraTijd(),body:document.body.className}));
  ok(!r.lees&&!r.reken&&!r.tijd,'standaard staan beide standen uit');
  // accountscherm toont de vinkjes met uitleg
  r=await p.evaluate(()=>{ go('account'); const t=document.querySelector('.steunkaart'); return {t:t?t.textContent:'',n:document.querySelectorAll('.steunkaart input[type=checkbox]').length} });
  ok(r.n===2&&/Dyslexiemodus/.test(r.t)&&/Dyscalculiemodus/.test(r.t)&&/landelijke richtlijnen/.test(r.t),'accountscherm: twee vinkjes met uitleg');
  // dyslexiemodus aan via het vinkje
  await p.click('.steunkaart input[onchange*="leessteun"]');
  r=await p.evaluate(()=>({lees:S.leessteun,body:document.body.className,tijd:extraTijd(),opgeslagen:JSON.parse(localStorage.getItem('rekenvel-v1')).leessteun}));
  ok(r.lees&&r.opgeslagen&&/leessteun/.test(r.body)&&/rustig/.test(r.body),'dyslexiemodus aan: bewaard, rustige weergave');
  ok(r.tijd,'dyslexiemodus: extra tijd bij toetsen');
  // vanzelf voorlezen bij een opgave
  r=await p.evaluate(async()=>{ window.voorlezen=()=>{ window.__gelezen++ }; startOefen({modus:'slim'}); await new Promise(z=>setTimeout(z,600)); return window.__gelezen });
  ok(r>=1,'dyslexiemodus: opgave wordt vanzelf voorgelezen');
  // dyscalculiemodus via de server (ouderportaal)
  r=await p.evaluate(()=>{ S.gezin=true; steunVanServer({lezen:true,rekenen:true}); return {reken:S.rekensteun,body:document.body.className} });
  ok(r.reken&&/rekensteun/.test(r.body),'stand uit het ouderportaal wordt overgenomen');
  r=await p.evaluate(()=>{ zetSteun('rekensteun',false); steunVanServer({lezen:true,rekenen:true}); return S.rekensteun });
  ok(!r,'zet het kind het zelf uit, dan blijft dat staan zolang de ouder niets wijzigt');
  r=await p.evaluate(()=>{ steunVanServer({lezen:true,rekenen:false}); steunVanServer({lezen:true,rekenen:true}); return S.rekensteun });
  ok(r,'wijzigt de ouder het opnieuw, dan volgt de app');
  // kortere rondes, hulpkaart en kleuren per plaatswaarde
  r=await p.evaluate(async()=>{
    startOefen({modus:'slim'}); const n=SES.n;
    const d=document.createElement('div'); d.innerHTML='<p>Reken uit: 1.234 + 56 = en 3,25 kg en 7 appels</p>'; plaatswaardeKleuren(d);
    const kleur=[...d.querySelectorAll('.pw')].map(x=>x.textContent), tekst=d.textContent;
    let it=null; for(let i=0;i<30&&!it;i++){ const x=volgende(Object.assign({},SES.ctx,{recent:[]})); if(x&&!x.rm) it=x }
    if(it){ toonItem(it); await new Promise(z=>setTimeout(z,50)) }
    const knop=document.querySelector('#qz .rmknop[onclick*="toonHulpkaart"]');
    if(knop) knop.click(); const t1=document.querySelector('#rekenmachine').textContent;
    toonHulpkaart('honderd'); const t2=document.querySelectorAll('#rekenmachine .honderdveld td').length;
    toonHulpkaart('plaats'); const t3=document.querySelector('#rekenmachine').textContent;
    return {n,kleur,tekst,knop:!!knop,t1,t2,t3};
  });
  ok(r.n===6,'dyscalculiemodus: kortere ronde (6 opgaven)');
  ok(JSON.stringify(r.kleur)==='["1.234","56"]'&&r.tekst==='Reken uit: 1.234 + 56 = en 3,25 kg en 7 appels','kleur per plaatswaarde: hele getallen gekleurd, kommagetal en tekst ongemoeid');
  ok(r.knop&&/Tafels/.test(r.t1)&&r.t2===100&&/duizendtallen/.test(r.t3),'hulpkaart: tafels, honderdveld en plaatswaarde');
  ok(!errs.length,'geen fouten in de pagina'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(fouten?`\n${fouten} fout`:'\nDyslexie- en dyscalculiemodus: alles goed'); process.exit(fouten?1:0);
})();
