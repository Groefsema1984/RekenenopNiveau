// Rekenen op Niveau © 2026 Op Niveau. Test getal-afleiders in balans (platformadvies 12-12, V1): bij meerkeuze met getallen
// mag de vorm het antwoord niet verraden. Het goede antwoord is ongeveer de helft van de keren het grootste of kleinste getal
// (zoals bij toeval met 4 keuzes), per leerdoel tussen 15% en 85%, en misconcepties blijven als foute keuze in beeld.
// Vragen met vaste keuzes (ld.opties, zoals "Welk getal is het grootst?") tellen niet mee: daar hoort het antwoord bij de vraag.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/afleidertest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext();
  await c.addInitScript(()=>{ window.TON_ENDPOINT='' });
  await c.route(/unsplash|script\.google|supabase|op-niveau\.nl/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1200);
  const r=await p.evaluate(()=>{
    const txt=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
    const getal=s=>{ const t=txt(s).replace(/\s/g,'').replace(/\.(?=\d{3}\b)/g,'').replace(/,-$/,'').replace(',','.').replace(/^€/,''); return /^-?\d+(\.\d+)?$/.test(t)?+t:null };
    let n=0,uit=0,ldn=0,metMis=0,misKan=0; const buiten=[];
    for(const ld of LDS){ if(ld.opties||!ld.fouten) continue; let a=0,u=0;
      for(let i=0;i<40;i++){ let it; try{ it=maakItem(ld.id,{seed:13+i*7919,trede:3,vorm:'mc'}) }catch(e){ continue }
        if(!it||it.vorm!=='mc'||!it.opties||it.opties.length<4) continue; const v=it.opties.map(o=>getal(o.t)); if(v.some(x=>x===null)) continue;
        const g=v[it.opties.findIndex(o=>o.goed)]; a++; if(g===Math.max(...v)||g===Math.min(...v)) u++;
        let f=[]; try{ f=(ld.fouten(it.v)||[]).filter(x=>x[1]) }catch(e){} if(f.length){ misKan++; if(it.opties.some(o=>!o.goed&&o.fb)) metMis++ } }
      if(a>=20){ ldn++; n+=a; uit+=u; const q=u/a; if(q<.15||q>.85) buiten.push(ld.id+' '+Math.round(100*q)+'%') } }
    return {ldn,n,uit,buiten,mis:misKan?metMis/misKan:1};
  });
  const q=r.uit/r.n;
  console.log(`${r.ldn} leerdoelen, ${r.n} vragen: goed antwoord is uiterste in ${Math.round(100*q)}%`);
  ok(r.ldn>=100,'genoeg leerdoelen met getal-meerkeuze gemeten');
  ok(q>=.35&&q<=.65,'goed antwoord ongeveer de helft van de keren het grootste of kleinste getal (35-65%)');
  ok(!r.buiten.length,'geen leerdoel waar de plek het antwoord verraadt (15-85%)'+(r.buiten.length?': '+r.buiten.join(', '):''));
  ok(r.mis>=.9,'misconcepties blijven als foute keuze in beeld ('+Math.round(100*r.mis)+'% van de vragen)');
  ok(!errs.length,'geen JavaScript-fouten '+errs.join(' | '));
  await b.close();
  console.log(fouten?`\n${fouten} afleidertest(s) mislukt`:'\nAfleiders in balans'); process.exit(fouten?1:0);
})();
