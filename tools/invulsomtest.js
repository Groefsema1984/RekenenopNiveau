// Rekenen op Niveau © 2026 Op Niveau. Invulsom (faded2): de lege stap mag het antwoord niet al laten zien (ronde 7, 14-12:
// vóór het herstel stond het bij 2352 van 3650 invulsommen in de stap). Alleen als het getal al in de vraag staat (bijv.
// "van 16:00 naar 16:38: … minuten") mag het. Start eerst een webserver op poort 8765, dan: node tools/invulsomtest.js
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.route(/supabase|google|texttospeech/,r=>r.abort());await p.goto(process.argv[2]||'http://127.0.0.1:8765/index.html');await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{let n=0;const fout=[];const zonder=h=>String(h||'').replace(/<[^>]+>/g,' ');
 for(const ld of LDS){ if(!ld.stappen) continue; for(let s=1;s<=10;s++){ let it;try{it=maakItem(ld.id,{seed:s*5+1,vorm:'faded2'})}catch(e){continue} if(it.vorm!=='faded2') continue; n++;
  const st=it.stappen[it.leeg], t=zonder(leegStapTekst(st)), x=st[1], kand=[...new Set([eur(x,true).slice(2),eur(x).slice(2),nl(x)])].map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')), re=new RegExp('(^|[^\\d,.:])('+kand.join('|')+')(?![\\d]|,\\d|:\\d)');
  const vraag=zonder(vraagTekstVan(it))+' '+zonder(it.fig);
  // fout: het getal staat er nog en niet ook al in de vraag of een eerdere stap
  const eerder=zonder(it.stappen.filter((x,i)=>i<it.leeg).map(x=>x[0]).join(' '));
  if((re.test(t)&&!re.test(vraag)&&!re.test(eerder)&&!re.test(t.replace(/….*$/,'')))) fout.push(ld.id+': "'+t.trim()+'" (in te vullen: '+nl(st[1])+')') }}
 return {n,fout}});
await b.close(); [...new Set(r.fout)].slice(0,40).forEach(x=>console.log('✗',x));
console.log('invulsom: '+r.n+' invulsommen, '+r.fout.length+' verklappen het antwoord'); process.exit(r.fout.length?1:0)})();
