// Rekenen op Niveau © 2026 Op Niveau. Lengtecheck tekstkeuzes (vaste regel register, thread 16): bij meerkeuze met zinnen of
// woordgroepen mag het goede antwoord niet opvallen doordat het het langst is. Grens: hooguit 40% van alle vragen en geen
// leerdoel waar het (bijna) altijd zo is. "Duidelijk het langst" = het enige langste en minstens 25% langer dan de rest.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/lengtetest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:8765/index.html?schil=0';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext();
  await c.addInitScript(()=>{ window.TON_ENDPOINT='' });
  await c.route(/unsplash|script\.google|supabase|op-niveau\.nl/,r=>r.abort());
  const p=await c.newPage(); await p.goto(URL); await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>{ const txt=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
    let n=0,lang=0; const perLd={}, nLd={};
    for(const ld of LDS){ for(let i=0;i<12;i++){ let it; try{ it=maakItem(ld.id,{seed:77+i*7919,trede:3,vorm:'mc'}) }catch(e){ continue }
      if(!it||!it.opties||it.opties.length<3) continue; const L=it.opties.map(o=>txt(o.t).length); if(Math.max(...L)<12) continue;
      n++; nLd[ld.id]=(nLd[ld.id]||0)+1; const g=it.opties.findIndex(o=>o.goed), m=Math.max(...L);
      if(L[g]===m&&L.filter(x=>x===m).length===1&&m>=1.25*Math.max(...L.filter((x,j)=>j!==g))){ lang++; perLd[ld.id]=(perLd[ld.id]||0)+1 } } }
    return {n,lang,top:Object.keys(perLd).filter(k=>nLd[k]>=6&&perLd[k]>=0.8*nLd[k])} });
  const pct=r.n?Math.round(100*r.lang/r.n):0;
  ok(r.n>50,`genoeg meerkeuzevragen met tekstkeuzes gemeten (${r.n})`);
  ok(pct<=40,`goed antwoord duidelijk het langst bij ${pct}% (grens 40%)`);
  ok(!r.top.length,'geen leerdoel waar het goede antwoord (bijna) altijd het langst is'+(r.top.length?': '+r.top.join(' '):''));
  await b.close(); if(fouten){ console.log(fouten+' fout(en)'); process.exit(1) } console.log('Lengtecheck geslaagd');
})();
