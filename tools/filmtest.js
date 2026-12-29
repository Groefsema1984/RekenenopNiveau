// Rekenen op Niveau © 2026 Op Niveau. Browsertest uitlegfilmpjes (src/films.js): lijst en koppeling komen van
// op-niveau.nl/uitleg/films (hier nagebootst). Na 2 fouten op hetzelfde leerdoel een kaartje met "Bekijk de uitleg"
// (1x per dag per leerdoel), het filmpje staat meteen als beeld en speelt met één tik, daarna een makkelijkere vraag. Bekeken blijft lokaal.
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/filmtest.js
const {chromium}=require('playwright');
const URL='http://127.0.0.1:8765/index.html';
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:900,height:900}});
  await c.addInitScript(()=>{ window.TON_ENDPOINT=''; if(!localStorage.getItem('rekenvel-v1')) localStorage.setItem('rekenvel-v1',JSON.stringify({id:'T1',code:'X',naam:'Test',klas:'groep 6',niv:4,max:4,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag:{},week:{},tijd:0,upd:Date.now()})) });
  await c.route(/unsplash|script\.google/,r=>r.abort());
  let leerdoel=null; const serververzoeken=[];
  await c.route(/op-niveau\.nl\/uitleg\/films\//,async r=>{ const u=r.request().url();
    if(/films\.json$/.test(u)) return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify([
      {id:'g6-test',vak:'rekenen',groep:6,titel:'Testfilm groep 6'},{id:'g3-test',vak:'rekenen',groep:3,titel:'Testfilm groep 3'},{id:'t-taal',vak:'taal',groep:6,titel:'Taalfilm'}])});
    if(/koppeling\.json$/.test(u)) return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({rekenen:{'g6-test':[leerdoel,'BESTAAT.NIET'],'g3-test':[leerdoel]},taal:{'t-taal':[leerdoel]}})});
    return r.fulfill({status:404,body:''}) });
  await c.route(/supabase|functions\/v1/,r=>{ serververzoeken.push(r.request().postData()||''); r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'}) });
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  // leerdoel van niveau 4 (groep 6) met uitleg kiezen vóór de app de lijst laadt
  await p.goto(URL); await p.waitForTimeout(300);
  leerdoel=await p.evaluate(()=>LDS.find(l=>l.niv===4&&l.uitleg&&l.stappen).id);
  await p.reload(); await p.waitForTimeout(2200);
  const home=await p.evaluate(()=>({kaart:(document.getElementById('filmKaart')||{}).textContent||'',films:FILMS&&FILMS.lijst.length,perLd:FILMS&&(FILMS.perLd[Object.keys(FILMS.perLd)[0]]||[]).length}));
  ok(/Uitlegfilmpjes/.test(home.kaart)&&/1 filmpjes bij jouw niveau|filmpjes bij jouw niveau/.test(home.kaart),'beginscherm: kaart uitlegfilmpjes zodra de lijst er is');
  ok(home.films===2,'alleen filmpjes van Rekenen, niet van Taal');
  const r=await p.evaluate(ld=>{
    startOefen({modus:'slim'});
    const fout={goed:false,zeker:true,gegeven:'1',juist:'2'};
    const it=maakItem(ld,{trede:3,bron:'oefen'}); toonItem(it); verwerk(it,fout); toonFeedback(it,fout);
    const na1=!!document.querySelector('#qfb .filmkaart');
    const it2=maakItem(ld,{trede:3,bron:'oefen'}); Q={it:it2,keuze:null,klaar:false}; go('quiz'); verwerk(it2,fout); toonFeedback(it2,fout);
    const kaart=document.querySelector('#qfb .filmkaart'); const tekst=kaart?kaart.textContent:'';
    const it3=maakItem(ld,{trede:3,bron:'oefen'}); Q={it:it3,keuze:null,klaar:false}; go('quiz'); verwerk(it3,fout); toonFeedback(it3,fout);
    const na3=!!document.querySelector('#qfb .filmkaart');
    return {na1,kaart:!!kaart,video:!!(kaart&&kaart.querySelector('video.filmvideo[poster]')),tekst,na3,gekozen:filmVoorLd(ld).id};
  },leerdoel);
  ok(!r.na1,'na 1 fout nog geen filmkaartje');
  ok(r.kaart&&r.video&&!/Bekijk de uitleg/.test(r.tekst),'na 2 fouten op hetzelfde leerdoel: kaartje met het filmpje meteen als beeld (geen knop)');
  ok(!r.na3,'hoogstens 1x per dag per leerdoel');
  ok(r.gekozen==='g6-test','bij meer films: de groep die het dichtst bij het niveau ligt');
  await p.evaluate(ld=>{ const it=maakItem(ld,{trede:3,bron:'oefen'}); Q={it,keuze:null,klaar:false}; go('quiz'); localStorage.removeItem('opn-films-rekenen');
    const f=filmNaFout; SES.ldFout={}; const fout={goed:false,zeker:true,gegeven:'1',juist:'2'}; toonFeedback(it,fout); toonFeedback(it,fout) },leerdoel);
  await p.evaluate(()=>document.querySelector('#qfb .filmkaart video').dispatchEvent(new Event('play'))); await p.waitForTimeout(300);
  const v=await p.evaluate(()=>{ const k=document.querySelector('#qfb .filmkaart'); const vid=k&&k.querySelector('video'); return {open:!!vid&&!document.getElementById('filmLaag'),src:vid&&vid.querySelector('source').src,track:vid&&vid.querySelector('track').src,probeer:!!(k&&[...k.querySelectorAll('.filmna:not([hidden]) button')].some(b=>/Probeer/.test(b.textContent)))} });
  ok(v.open,'filmpje staat meteen als beeld in de feedback en speelt met één tik, zonder venster');
  ok(/op-niveau\.nl\/uitleg\/films\/rekenen\/g6-test\.mp4$/.test(v.src||'')&&/g6-test\.vtt$/.test(v.track||''),'film en ondertitels van op-niveau.nl');
  ok(v.probeer,'knop om daarna zelf een vraag te proberen');
  ok(/default/.test(await p.evaluate(()=>document.querySelector('#qfb .filmkaart track').outerHTML)),'groep 5 en hoger: ondertitels standaard aan');
  const ot=await p.evaluate(()=>{ const was=S.niv, ls=S.leessteun; S.niv=1; S.leessteun=false; const uit=!filmOndertitel(); S.leessteun=true; const aan=filmOndertitel(); S.niv=was; S.leessteun=ls; return {uit,aan} });
  ok(ot.uit&&ot.aan,'groep 3-4: ondertitels standaard uit, in de dyslexiemodus wel aan');
  await p.evaluate(()=>document.querySelector('#qfb .filmkaart video').dispatchEvent(new Event('play')));
  await p.evaluate(()=>[...document.querySelectorAll('#qfb .filmkaart button')].find(b=>/Probeer/.test(b.textContent)).click()); await p.waitForTimeout(300);
  const na=await p.evaluate(()=>({dicht:!document.getElementById('filmLaag'),bron:Q.it.bron,trede:Q.it.trede,ld:Q.it.ld,label:document.getElementById('app').textContent,lokaal:JSON.parse(localStorage.getItem('opn-films-rekenen')||'{}'),staat:JSON.stringify(S)}));
  ok(na.dicht&&na.bron==='film'&&na.trede===2&&na.ld===leerdoel,'na het filmpje: makkelijkere vraag van hetzelfde leerdoel');
  ok(/Na het filmpje/.test(na.label),'label "Na het filmpje · probeer het zelf"');
  ok(na.lokaal.b&&na.lokaal.b['g6-test']===1,'bekeken staat alleen op dit apparaat');
  ok(!/g6-test|opn-films/.test(na.staat),'niets over filmpjes in de staat die naar de server gaat');
  const beh=await p.evaluate(ld=>{ document.getElementById('filmLaag')&&filmSluit(); const bew=localStorage.getItem('opn-films-rekenen'); localStorage.removeItem('opn-films-rekenen'); SES.ldFout={}; const was=S.ld[ld]; S.ld[ld]=Object.assign({},ldS(ld),{hd:Date.now()+864e5});
    const it=maakItem(ld,{trede:3,bron:'oefen'}); const k=filmNaFout(it)+filmNaFout(it); const it2=maakItem(ld,{trede:3,bron:'onderhoud'}); S.ld[ld]=was; SES.ldFout={}; const k2=filmNaFout(it2)+filmNaFout(it2); localStorage.setItem('opn-films-rekenen',bew); return !k&&/<details/.test(k2)&&/Hulp: bekijk/.test(k2) },leerdoel);
  ok(beh,'geen filmkaartje bij een leerdoel dat al eens beheerst was (expertise-omkering); bij een fout in de herhaling het filmpje achter een hulpknop (Sander 29-12)');
  // nieuw leerdoel: knop bij de leeropdracht
  const nieuw=await p.evaluate(ld=>{ const it=maakItem(ld,{trede:3,bron:'nieuw'}); it.leeropdracht=true; return leeropdrachtHtml(it) },leerdoel);
  ok(/<video class="filmvideo"/.test(nieuw)&&!/Bekijk ook/.test(nieuw),'bij een nieuw leerdoel: filmpje meteen als beeld bij de leeropdracht');
  // bibliotheek: eigen niveau bovenaan
  await p.evaluate(()=>go('films')); await p.waitForTimeout(200);
  const bib=await p.evaluate(()=>({kop:document.querySelector('#app .kaart .kaartkop').textContent,eerste:document.querySelector('#app .filmtegel').textContent,meer:document.querySelectorAll('#app details.kaart').length,bekeken:/✓ bekeken/.test(document.getElementById('app').textContent)}));
  ok(/Bij jouw niveau/.test(bib.kop)&&/groep 6/.test(bib.kop)&&/Testfilm groep 6/.test(bib.eerste),'bibliotheek: filmpjes van het eigen niveau bovenaan');
  ok(bib.meer===1&&bib.bekeken,'bibliotheek: andere groepen om door te bladeren, bekeken gemarkeerd');
  // niet beschikbaar: geen kaart en geen fouten
  const c2=await b.newContext(); await c2.addInitScript(()=>{ window.TON_ENDPOINT=''; localStorage.setItem('rekenvel-v1',JSON.stringify({id:'T1',code:'X',naam:'Test',klas:'groep 6',niv:4,max:4,ver:2,ld:{},dom:{},fb:{},toetsen:[],diplomas:{},badges:[],dag:{},week:{},tijd:0,upd:Date.now()})) });
  await c2.route(/unsplash|script\.google|supabase|functions\/v1/,r=>r.abort()); await c2.route(/op-niveau\.nl/,r=>r.fulfill({status:404,body:''}));
  const p2=await c2.newPage(); const errs2=[]; p2.on('pageerror',e=>errs2.push(e.message)); await p2.goto(URL); await p2.waitForTimeout(2200);
  const leeg=await p2.evaluate(ld=>{ startOefen({modus:'slim'}); const it=maakItem(ld,{trede:3,bron:'oefen'}); toonItem(it); const fout={goed:false,zeker:true,gegeven:'1',juist:'2'}; toonFeedback(it,fout); toonFeedback(it,fout);
    return {films:FILMS,kaart:!!document.querySelector('.filmkaart')} },leerdoel);
  ok(leeg.films===false&&!leeg.kaart&&!errs2.length,'filmpjes niet te laden: geen kaartje, geen fouten');
  ok(!errs.length,'geen JavaScript-fouten '+errs.join(' | '));
  await b.close();
  console.log(fouten?`\n${fouten} filmtest(s) mislukt`:'\nUitlegfilmpjes werken'); process.exit(fouten?1:0);
})();
