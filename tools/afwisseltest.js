// Rekenen op Niveau © 2026 Op Niveau. Browsertest afwisselregel (standaardroutine vraagvormen): in een oefenronde nooit meer dan
// twee meerkeuzevragen achter elkaar, als het leerdoel ook een andere vorm heeft.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/afwisseltest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:900,height:900}});
  await c.addInitScript(()=>{ window.TON_ENDPOINT=''; if(!localStorage.getItem('rekenvel-v1')) localStorage.setItem('rekenvel-v1',JSON.stringify({id:'T1',code:'X',naam:'Test',klas:'klas 1',niv:7,max:7,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag:{},week:{},tijd:0,upd:Date.now()})) });
  await c.route(/unsplash|script\.google/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(700);
  const r=await p.evaluate(()=>{ const uit=[]; let meng=0;
    for(const niv of [...new Set(LDS.map(l=>l.niv))]){
      // alleen leerdoelen die naast meerkeuze nog een vorm hebben; de rest mag (en moet) meerkeuze blijven
      const lds=LDS.filter(l=>l.niv===niv&&vormen(l).includes('mc')&&vormen(l).some(v=>v!=='mc'));
      if(!lds.length) continue; meng+=lds.length; S.niv=niv; SES={soort:'oefen',vormen:[]};
      for(let i=0;i<150;i++){ const l=lds[i%lds.length]; S.ld[l.id]={n:20,b:60,tr:3,u:Date.now()}; uit.push(itemVoor(l.id).vorm) } uit.push('|') }
    // jonge leerling (tikfase): ook dan geen drie keer meerkeuze als er een tikvorm is
    const jong=LDS.filter(l=>l.niv<=2&&vormen(l).includes('mc')&&vormen(l).some(v=>['koppel','volgorde','tik','twee'].includes(v)));
    const tik=[]; SES={soort:'oefen',vormen:[]}; for(let i=0;i<60&&jong.length;i++){ const l=jong[i%jong.length]; S.ld[l.id]={n:0,b:0,tr:3}; tik.push(itemVoor(l.id).vorm) }
    return {uit,meng,tik,jong:jong.length} });
  const s=r.uit.join(',');
  ok(r.meng>0,'leerdoelen met meer vormen: '+r.meng);
  ok(!/(^|,)mc,mc,mc(,|$)/.test(s),'oefenronde: nooit drie keer meerkeuze achter elkaar');
  const tel={}; r.uit.filter(x=>x!=='|').forEach(x=>tel[x]=(tel[x]||0)+1);
  console.log('  vormen: '+Object.entries(tel).map(([k,v])=>k+' '+v).join(', '));
  if(r.jong) ok(!/(^|,)mc,mc,mc(,|$)/.test(r.tik.join(',')),'tikfase (groep 3-4): nooit drie keer meerkeuze ('+r.jong+' leerdoelen met tikvorm)');
  ok(!errs.length,'geen JavaScript-fouten '+errs.join(' | '));
  await b.close();
  console.log(fouten?`\n${fouten} afwisseltest(s) mislukt`:'\nAfwisselregel werkt'); process.exit(fouten?1:0);
})();
