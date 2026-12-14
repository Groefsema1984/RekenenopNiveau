// Rekenen op Niveau © 2026 Op Niveau. Browsertest van de demoklas: met ?demoklas=CODE ziet een schoolleider de proefleerlingen
// van de eigen democode terug in het docentendashboard. De server wordt nagebootst.
// Start eerst: python3 -m http.server 8765, dan: node tools/demoklastest.js
const {chromium}=require('playwright');
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(800);
  const staat=await p.evaluate(()=>{ const s=devStaat(3); s.klas='groep 6'; s.upd=Date.now(); delete s.naam; delete s.id; return s });
  let verzoek=null, leeg=false;
  await p.route('**/functions/v1/app**',r=>{ verzoek=JSON.parse(r.request().postData()||'{}');
    r.fulfill({contentType:'application/json',body:JSON.stringify({ok:true,klas:'Demoklas',tot:Date.now()+9e8,leerlingen:leeg?[]:[{nr:1,staat},{nr:2,staat:{niv:2,upd:Date.now()}}]})}) });
  await p.goto('http://127.0.0.1:8765/index.html?demoklas=abcd-efgh'); await p.waitForTimeout(1500);
  const t=await p.textContent('body');
  ok(verzoek&&verzoek.actie==='demoklas'&&verzoek.democode==='ABCD-EFGH','vraagt de demoklas op met de democode');
  ok(!/demoklas=/.test(p.url()),'de democode verdwijnt uit de adresbalk');
  ok(/Proefleerling 1/.test(t)&&/Proefleerling 2/.test(t)&&/Demoklas/.test(t),'toont de proefleerlingen genummerd in de Demoklas');
  ok(!/server is ouder/.test(t)&&!/Analyse van de vragen/.test(t),'geen servermelding en geen knoppen die een docentcode nodig hebben');
  ok(!/Prijzen|Aanmelden/.test(t),'geen Prijzen of Aanmelden in beeld (menu en voettekst)');
  await p.click('text=Proefleerling 1'); await p.waitForTimeout(600);
  ok(/Proefleerling 1/.test(await p.textContent('body'))&&/Voortgangsgrafiek/i.test(await p.textContent('body')),'detail van een proefleerling opent');
  ok(!/herstelcode/.test(await p.textContent('body')),'geen lege herstelcode bij een proefleerling');
  leeg=true; await p.goto('http://127.0.0.1:8765/index.html?demoklas=abcd-efgh'); await p.waitForTimeout(1200);
  ok(/nog niemand geoefend/.test(await p.textContent('body')),'lege demoklas legt uit wat je moet doen');
  ok(!errs.length,'geen scriptfouten '+errs.join(' | '));
  await b.close(); console.log(fouten?`\ndemoklastest: ${fouten} fout`:'\ndemoklastest: alles goed'); process.exit(fouten?1:0);
})();
