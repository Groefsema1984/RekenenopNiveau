// Rekenen op Niveau © 2026 Op Niveau. Browsertest uitgewerkt voorbeeld (fase 1) met een checkvraag die niet verplicht is
// (platformadvies 12-12, V2; Barbieri e.a. 2023). "Ik snap het, verder" gaat naar fase 2 zonder beheersing erbij of eraf.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/voorbeeldtest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:900,height:900}});
  await c.addInitScript(()=>{ window.TON_ENDPOINT=''; if(!localStorage.getItem('rekenvel-v1')) localStorage.setItem('rekenvel-v1',JSON.stringify({id:'T1',code:'X',naam:'Test',klas:'groep 6',niv:4,max:4,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag:{},week:{},tijd:0,upd:Date.now()})) });
  await c.route(/unsplash|script\.google|supabase|op-niveau\.nl/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(900);
  const ld=await p.evaluate(()=>LDS.find(l=>l.niv===4&&l.stappen&&!l.opties).id);
  const r=await p.evaluate(ld=>{ startOefen({modus:'slim'}); S.ld[ld]={b:30,n:2,tr:1,rij:0,frij:1,l:0,u:0}; const it=maakItem(ld,{vorm:'faded1',trede:1,bron:'oefen'}); toonItem(it);
    const knop=!!document.getElementById('kVerder'), check=!!document.getElementById('kCheck'), label=document.querySelector('.checkvraag').textContent;
    const i0=SES.i; voorbeeldVerder(); const x=S.ld[ld];
    return {knop,check,label,tr:x.tr,b:x.b,vs:x.vs,verder:SES.i>i0,nieuw:Q&&Q.it!==it} },ld);
  ok(r.knop&&r.check,'fase 1: knop "Ik snap het, verder" en de checkvraag blijft beschikbaar');
  ok(/hoeft niet/.test(r.label),'checkvraag staat als niet verplicht aangegeven');
  ok(r.tr===2&&r.b===30&&r.vs===1,'verder zonder checkvraag: naar fase 2, beheersing ongewijzigd, telling x.vs');
  ok(r.verder&&r.nieuw,'daarna de volgende opgave');
  // de checkvraag zelf werkt nog
  const r2=await p.evaluate(ld=>{ const it=maakItem(ld,{vorm:'faded1',trede:1,bron:'oefen'}); toonItem(it); const g=it.check.opties.findIndex(o=>o.goed); kiesOptie(g); indienen(null); return /Precies/.test(document.getElementById('qfb').textContent) },ld);
  ok(r2,'de checkvraag beantwoorden werkt zoals eerst');
  ok(!errs.length,'geen JavaScript-fouten '+errs.join(' | '));
  await b.close(); console.log(fouten?`\n${fouten} voorbeeldtest(s) mislukt`:'\nVoorbeeld met vrije checkvraag werkt'); process.exit(fouten?1:0);
})();
