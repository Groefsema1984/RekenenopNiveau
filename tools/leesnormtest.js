// Rekenen op Niveau © 2026 Op Niveau. Leesnorm per zin (kwaliteitsronde 14-12, thread 16): elke zin in de vraag is kort genoeg
// voor de groep. Groep 3-4 (niveau 1-2) hooguit 8 woorden, groep 5-6 (niveau 3-4) hooguit 12, groep 7-8 (niveau 5-6) hooguit 15.
// Tabellen, bronkaartjes en plaatjes tellen niet mee. Start eerst een webserver op poort 8765, dan: node tools/leesnormtest.js
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.route(/supabase|google|texttospeech/,r=>r.abort());await p.goto(process.argv[2]||'http://127.0.0.1:8765/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const NORM=n=>n<=2?8:n<=4?12:n<=6?15:null;const fout=[];let n=0;
 for(const ld of LDS){const max=NORM(ld.niv); if(!max) continue; const gezien=new Set();
  for(let s=1;s<=20;s++){ for(const vorm of vormen(ld)){ let it;try{it=maakItem(ld.id,{seed:s*11+3,vorm,trede:3})}catch(e){continue}
   const d=document.createElement('div'); d.innerHTML=vraagTekstVan(it)||''; d.querySelectorAll('table,.bron,.bronkop,svg,.vtabel').forEach(x=>x.replaceWith(' '));
   const t=d.textContent.replace(/\p{Extended_Pictographic}|️/gu,' ').replace(/\s+/g,' ').trim();
   for(const z of t.split(/(?<=[.?!…:])\s+/)){ n++; const w=z.split(' ').filter(x=>/\p{L}/u.test(x)||/^\d+([,.]\d+)?$/.test(x)).length; if(w>max&&!gezien.has(z)){ gezien.add(z); fout.push(ld.id+' (niveau '+ld.niv+', max '+max+', '+w+' woorden): '+z) } } }}}
 return {n,fout}});
await b.close(); r.fout.slice(0,40).forEach(x=>console.log('✗',x));
console.log('leesnorm: '+r.n+' zinnen, '+r.fout.length+' te lang'); process.exit(r.fout.length?1:0)})();
