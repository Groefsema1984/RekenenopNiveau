// Rekenen op Niveau © 2026 Op Niveau. Browsertest van de knop "Examencode maken" voor het Typen-diploma in de klas.
// De knop staat in het docentdashboard (Alle vakken) als de school Typen heeft en de code een docentcode is.
// De code komt van de functie school?app=typen. De server wordt nagebootst.
// Start eerst: python3 -m http.server 8765, dan: node tools/examencodetest.js
const {chromium}=require('playwright');
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
async function proef(b,apps,rol){
  const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); const vragen=[];
  await p.route('**/functions/v1/school**',r=>{ const u=r.request().url(), d=JSON.parse(r.request().postData()||'{}'); vragen.push([u.match(/app=([a-z]+)/)[1],d.actie]);
    const tot=new Date(Date.now()+2*3600e3).toISOString();
    const j=d.actie==='ik'?{ok:true,school:{naam:'Testschool'},rol,apps}:d.actie==='dossier'?{ok:true,klassen:['Groep 7A'],leerlingen:[]}:d.actie==='examencode'?{ok:true,examencode:'K7P2QX',verloopt:tot,uren:2}:{ok:true};
    r.fulfill({contentType:'application/json',body:JSON.stringify(j)}) });
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(700);
  await p.evaluate(async()=>{ DOC.srv=SCHOLENPLATFORM; DOC.code='TS-D-TEST'; DOC.klas=''; DOC.data={klassen:['Groep 7A'],leerlingen:[],topfouten:[],klasinst:{}}; go('docent');
    if(!document.getElementById('dossierKaart')) document.body.insertAdjacentHTML('beforeend','<div id="dossierKaart"></div>'); S=S||{}; S.srv=DOC.srv; await laadDossier() });
  await p.waitForTimeout(300); return {p,errs,vragen};
}
(async()=>{
  const b=await chromium.launch();
  let {p,errs,vragen}=await proef(b,['rekenen','typen'],'docent');
  ok(await p.locator('#typenExamen').count()===1,'school met Typen + docentcode: kaart Typediploma in de klas');
  await p.click('#typenExamen button'); await p.waitForTimeout(400);
  const t=await p.textContent('#typenExamen');
  ok(vragen.some(([a,x])=>a==='typen'&&x==='examencode'),'code wordt opgevraagd bij school?app=typen');
  ok(/K7P2QX/.test(t)&&/Geldig tot \d\d:\d\d/.test(t),'code groot in beeld met eindtijd ('+t.replace(/\s+/g,' ').slice(0,120)+')');
  ok(/Nieuwe code maken/.test(t),'daarna: knop Nieuwe code maken');
  ok(!errs.length,'geen fouten op de pagina '+errs.join(' | ')); await p.close();
  ({p,errs}=await proef(b,['rekenen'],'docent'));
  ok(await p.locator('#typenExamen').count()===0,'school zonder Typen: geen kaart'); await p.close();
  ({p,errs}=await proef(b,['rekenen','typen'],'kwaliteit'));
  ok(await p.locator('#typenExamen').count()===0,'kwaliteitscode: geen kaart (alleen de leerkracht van de groep)'); await p.close();
  await b.close(); console.log(fouten?fouten+' fout(en)':'examencodetest: alles goed'); process.exit(fouten?1:0);
})();
