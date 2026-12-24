// Test van de nieuwe vormen groep 5-8 (10-12): kleuren in de strook, tikken op de getallenlijn, de drie denkvragen,
// cijferen en staartdelen stap voor stap, en het model als plaatje. Per vorm: goed antwoord geven → goed, fout → fout met uitleg.
// Start eerst: python3 -m http.server 8765 --bind 127.0.0.1 (in de hoofdmap), dan: node tools/denkvormentest.js
const {chromium}=require('playwright');
const NIEUW=['kleur','tiklijn','kies2','nietbij','vergelijk','cijfer'];
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:820,height:1000}});
  await c.route(/unsplash|script\.google|elevenlabs|supabase|googleapis/,r=>r.abort());
  // ontwikkelaarsmodus zonder de echte code: alleen in deze test zet de vlag hem aan (de app zelf vraagt de master-code, zie apptest)
  await c.route(/\/app\.[0-9a-f]+\.js/, async r=>{ const a=await r.fetch(), t=await a.text(); await r.fulfill({response:a, body:t.replace("return gsMaster()&&v!=='0'","return v==='1'")}) });
  await c.addInitScript(()=>{ localStorage.setItem('rekenkracht-dev','1'); try{ window.speechSynthesis&&(window.speechSynthesis.speak=()=>{}) }catch(e){} });
  const p=await c.newPage(); const jsFout=[]; p.on('pageerror',e=>jsFout.push(e.message));
  await p.goto('http://127.0.0.1:8765/index.html?school=geen'); await p.waitForTimeout(1000);
  let fouten=0; const meld=m=>{ console.log('✗',m); fouten++ };
  const lds=await p.evaluate(()=>LDS.filter(l=>DENKVORMEN.some(k=>l[k])).map(l=>({id:l.id,vormen:DENKVORMEN.filter(k=>l[k])})));
  if(lds.length<20) meld('te weinig leerdoelen met nieuwe vormen: '+lds.length);
  for(const {id,vormen} of lds) for(const vorm of vormen) for(const goed of [true,false]) for(let s=0;s<3;s++){
    const r=await p.evaluate(([id,vorm,goed])=>{ S.ld={}; devItem(id,vorm); const it=Q.it; if(it.vorm!==vorm) return {fout:'vorm '+it.vorm};
      if(vorm==='kleur'){ const k=it.kleur, n=goed?k.doel:k.doel+1; for(let i=0;i<n;i++) tikKleur(i); if($$('#kleurstrook .svak.aan').length!==n) return {fout:'kleuren werkt niet'} }
      if(vorm==='tiklijn'){ const t=it.tiklijn, l=$('#tlijn').getBoundingClientRect(); const x=goed?t.doel:(t.doel-t.a<(t.b-t.a)/2?t.b:t.a);
        tikLijn({clientX:l.left+(x-t.a)/(t.b-t.a)*l.width,pointerId:1}); if($('#tpunt').hidden) return {fout:'pijl niet zichtbaar'} }
      if(vorm==='kies2'){ const k=it.kies2; const ander=[0,1,2,3,4,5].filter(i=>!k.paar.includes(i)); tikKies2(k.paar[0]); tikKies2(goed?k.paar[1]:ander[0]) }
      if(vorm==='nietbij') kiesOptie(goed?it.nietbij.fout:(it.nietbij.fout+1)%4);
      if(vorm==='vergelijk') kiesOptie(goed?it.vergelijk.juist:(it.vergelijk.juist+1)%3);
      if(vorm==='cijfer'){ const v=it.cijfer.velden; $$('.cvak').forEach(x=>{ const i=+x.dataset.i; x.value=String(v[i].juist+(!goed&&i===1?1:0)) }) }
      if(!heeftAntwoord()) return {fout:'heeftAntwoord is false'};
      indienen(true); const res=Q.res; return {goed:res.goed,fb:res.fb,tekst:$('#qfb').textContent} },[id,vorm,goed]);
    if(r.fout){ meld(`${id} ${vorm}: ${r.fout}`); continue }
    if(r.goed!==goed) meld(`${id} ${vorm}: ${goed?'goed antwoord werd fout gerekend':'fout antwoord werd goed gerekend'}`);
    if(!goed&&!r.fb) meld(`${id} ${vorm}: geen uitleg bij een fout`);
    if(/undefined|NaN|\[object/.test(r.tekst)) meld(`${id} ${vorm}: rare tekst in de feedback: ${r.tekst.slice(0,120)}`);
  }
  // model als plaatje: eerst wel, later niet, in een toets nooit
  const m=await p.evaluate(()=>{ S.ld={}; const a=maakItem('V2.procent',{vorm:'open',trede:3,bron:'oefen'}).model;
    S.ld['V2.procent']={n:20,b:90,tr:3,frij:0}; const b=maakItem('V2.procent',{vorm:'open',trede:3,bron:'oefen'}).model;
    S.ld={}; const t=maakItem('V2.procent',{vorm:'open',trede:3,bron:'toets'}).model; return [!!a,!!b,!!t] });
  if(m.join()!=='true,false,false') meld('model als plaatje: verwacht eerst wel, daarna niet, in de toets niet; kreeg '+m.join());
  // korte leeropdracht bij een nieuw leerdoel, nu ook op niveau 3-8
  const lo=await p.evaluate(()=>{ S.ld={}; S.lo={}; S.niv=5; const it=itemVoor('G05.staart'); return !!it.leeropdracht });
  if(!lo) meld('geen leeropdracht bij een nieuw leerdoel op niveau 5');
  // in een rekentoets alleen de vaste vormen
  const tv=await p.evaluate(()=>{ const v=new Set(); for(let k=0;k<6;k++){ S.niv=5; startToets(5); (SES.items||[]).forEach(x=>v.add(x.vorm)) } SES=null; return [...v] });
  if(tv.some(v=>NIEUW.includes(v))) meld('nieuwe vorm in de rekentoets: '+tv.join(','));
  if(jsFout.length) meld('JavaScript-fouten: '+jsFout.join(' | '));
  console.log(fouten?`${fouten} fout(en)`:'Nieuwe vormen groep 5-8: alles goed'); await b.close(); process.exit(fouten?1:0);
})();
