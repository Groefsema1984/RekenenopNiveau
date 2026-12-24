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
  await p.addInitScript(seed=>{ let t=seed>>>0; Math.random=function(){ t=(t+0x6D2B79F5)>>>0; let r=Math.imul(t^(t>>>15),1|t); r^=r+Math.imul(r^(r>>>7),61|r); return ((r^(r>>>14))>>>0)/4294967296 } },+(process.env.SEED||2412));   // vaste seed (keuring 16 R1): elke run dezelfde ronde, SEED=n voor een andere
  await p.goto(URL); await p.waitForTimeout(700);
  const r=await p.evaluate(()=>{ const uit=[]; let meng=0;
    for(const niv of [...new Set(LDS.map(l=>l.niv))]){
      // alleen leerdoelen die naast meerkeuze nog een vorm hebben; de rest mag (en moet) meerkeuze blijven
      const lds=LDS.filter(l=>l.niv===niv&&vormen(l).includes('mc')&&nietMcVormen(l).length>0);   // na het sjabloonfilter echt een andere vorm
      if(!lds.length) continue; meng+=lds.length; S.niv=niv; SES={soort:'oefen',vormen:[]};
      for(let i=0;i<150;i++){ const l=lds[i%lds.length]; S.ld[l.id]={n:20,b:60,tr:3,u:Date.now()}; const it=itemVoor(l.id); vormGetoond(it); uit.push(it.vorm) } uit.push('|') }
    // jonge leerling (tikfase): ook dan geen drie keer meerkeuze als er een tikvorm is
    const jong=LDS.filter(l=>l.niv<=2&&vormen(l).includes('mc')&&vormen(l).some(v=>['koppel','volgorde','tik','twee'].includes(v)));
    const tik=[]; SES={soort:'oefen',vormen:[]}; for(let i=0;i<60&&jong.length;i++){ const l=jong[i%jong.length]; S.ld[l.id]={n:0,b:0,tr:3}; const it=itemVoor(l.id); vormGetoond(it); tik.push(it.vorm) }
    return {uit,meng,tik,jong:jong.length} });
  const s=r.uit.join(',');
  ok(r.meng>0,'leerdoelen met meer vormen: '+r.meng);
  ok(!/(^|,)mc,mc,mc(,|$)/.test(s),'oefenronde: nooit drie keer meerkeuze achter elkaar');
  const tel={}; r.uit.filter(x=>x!=='|').forEach(x=>tel[x]=(tel[x]||0)+1);
  console.log('  vormen: '+Object.entries(tel).map(([k,v])=>k+' '+v).join(', '));
  if(r.jong) ok(!/(^|,)mc,mc,mc(,|$)/.test(r.tik.join(',')),'tikfase (groep 3-4): nooit drie keer meerkeuze ('+r.jong+' leerdoelen met tikvorm)');
  // instaptoets en niveautoets: nooit drie meerkeuzevragen achter elkaar, nooit twee keer dezelfde vraag
  const reeks=await p.evaluate(()=>{ const kopie=JSON.parse(JSON.stringify(S)); const uit={};
    const klassen=Object.keys(STARTNIVEAU_KLAS).filter(k=>/groep [3478]/.test(k));
    for(const klas of klassen) for(let ronde=0;ronde<5;ronde++){ S.klas=klas; S.ld={}; startInstap(); const v=[]; let n=0;
      const N=SES.n||INSTAP_N; while(n<N){ v.push(Q.it.vorm); instapAntwoord({goed:n%2===0,zeker:true}); n++ }
      if(new Set(SES.vragen).size!==SES.vragen.length) return klas+': dubbele vraag: '+SES.vragen.filter((x,i,a)=>a.indexOf(x)!==i).join(' # ');
      const s=v.join(','); if(/mc,mc,mc/.test(s)) return klas+': '+s; uit[klas]=s }
    for(const n of [...new Set(LDS.map(l=>l.niv))]){ startToets(n); const s=SES.items.map(x=>x.vorm).join(','); if(/mc,mc,mc/.test(s)) return 'toets '+n+': '+s }
    S=kopie; bewaar(false); go('home'); return uit });
  ok(reeks&&typeof reeks==='object','instaptoets en niveautoets: nooit drie keer meerkeuze, geen dubbele vraag '+JSON.stringify(reeks).slice(0,300));
  // echte oefenronde (24-12): elke getoonde vraag telt, ook spiegel-, herhaal-, onderhoud- en succesvragen
  const ronde=await p.evaluate(()=>{ const kopie=JSON.parse(JSON.stringify(S)); const fout=[]; let totaal=0, spiegels=0, bronnen={}; const tussen={n:0,eigen:0,zonderLabel:0,teVaak:0,meegeteld:0}, tweeling=[];
    const nivs=[...new Set(LDS.map(l=>l.niv))];
    const mcAlleen=niv=>LDS.filter(l=>l.niv===niv&&!l.oefen&&!l.film&&nietMcVormen(l).length===0); let ldRondes=0;
    for(const niv of nivs) for(let r=0;r<7;r++){   // r 0-3: slimme ronde; r 4-6: één leerdoel oefenen dat alleen meerkeuze kan (keuring 16)
      const ldR=r>=4?mcAlleen(niv)[r-4]:null; if(r>=4&&!ldR) continue; if(ldR) ldRondes++;
      S.niv=niv; S.max=Math.max(S.max||niv,niv); S.ld={}; S.fb={};
      // wat voorgeschiedenis: beheerste leerdoelen (voor succes en onderhoud) en open fouten (voor herhaal)
      LDS.filter(l=>l.niv<=niv).forEach((l,i)=>{ if(i%3===0) S.ld[l.id]={n:20,b:90,tr:3,u:Date.now()-20*864e5,l:Date.now()-20*864e5}; else if(i%3===1) S.ld[l.id]={n:6,b:50,tr:3,u:Date.now()} });
      // uitleg vooraf (intro) overslaan: die is geen vraag
      const intro=()=>{ try{ if(typeof INTRO_IT!=='undefined'&&INTRO_IT&&!(Q&&Q.klaar===false&&Q.it)){ const x=INTRO_IT; INTRO_IT=null; (typeof _toonItemIntro==='function'?_toonItemIntro:toonItem)(x) } }catch(e){} };
      Q=null; startOefen(ldR?{modus:'ld',ld:ldR.id,niv}:{modus:'slim',n:30}); intro(); const v=[]; let stap=0; const ronde=[]; let sinds=99;
      while(SES&&SES.soort==='oefen'&&Q&&Q.it&&stap<80){ stap++; const it=Q.it; v.push(it.vorm); (window._bv=window._bv||[]).push(it.vorm+':'+it.bron+':'+it.ld+':'+(SES.vormen||[]).slice(-3).join('/')); bronnen[it.bron||'?']=(bronnen[it.bron||'?']||0)+1; if(it.bron==='spiegel') spiegels++;
        { const k=tweelingSleutels(it); if(it.bron!=='spiegel'&&k.some(x=>ronde.includes(x))) tweeling.push(it.bron+':'+it.ld+':'+k[0]); ronde.push(...k); }
        if(ldR){ if(it.tussen){ tussen.n++; if(sinds<2) tussen.teVaak++; sinds=0; if(it.bron!=='succes'&&!/Even iets anders/.test(quizHtml())) tussen.zonderLabel++ } else { tussen.eigen++; sinds++ } }
        if(it.vorm==='faded1'&&typeof voorbeeldVerder==='function'){ voorbeeldVerder(); intro(); if(Q.it===it) break; continue }
        Q.klaar=true; const goed=Math.random()<.55, res={goed,zeker:Math.random()<.5,gegeven:'',juist:''};
        try{ verwerk(it,res) }catch(e){} if(it.bron!=='spiegel'){ if(!it.tussen) SES.res.push(goed); SES.recent.push(it.ld) }
        toonFeedback(it,res);
        if(document.querySelector('button[onclick="naarSpiegel()"]')) naarSpiegel(); else naVraag(); intro();
        if(document.querySelector('#scherm .eind, .eindscherm')||!Q||Q.it===it) break }
      totaal+=v.length; const s=v.join(','); if(/(^|,)mc,mc,mc(,|$)/.test(s)) fout.push('niveau '+niv+': '+window._bv.slice(-v.length).join(',').replace(/^.*?((?:[^,]*,){3}mc:[^,]*,mc:[^,]*,mc:[^,]*).*$/,'$1')) }
    S=kopie; bewaar(false); go('home'); return {fout,totaal,spiegels,bronnen,ldRondes,tussen,tweeling} });
  ok(ronde.totaal>200,'echte oefenrondes gespeeld: '+ronde.totaal+' vragen, '+ronde.spiegels+' spiegelvragen, '+ronde.ldRondes+' rondes één leerdoel (alleen meerkeuze), bronnen '+JSON.stringify(ronde.bronnen));
  ok(!ronde.fout.length,'echte oefenronde (ook spiegel, herhaal, onderhoud, succes): nooit drie keer meerkeuze '+ronde.fout.slice(0,2).join(' | ').slice(0,400));
  const t=ronde.tussen; ok(t.n<=Math.ceil(t.eigen/2)+ronde.ldRondes&&!t.teVaak&&!t.zonderLabel,'één leerdoel: tussenvragen hoogstens 1 op 3, met het label "Even iets anders" ('+JSON.stringify(t)+')');
  ok(!ronde.tweeling.length,'geen tweelingvraag in een ronde, ook niet als succesvraag na de noodrem '+ronde.tweeling.slice(0,3).join(' | '));
  ok(!errs.length,'geen JavaScript-fouten '+errs.join(' | '));
  await b.close();
  console.log(fouten?`\n${fouten} afwisseltest(s) mislukt`:'\nAfwisselregel werkt'); process.exit(fouten?1:0);
})();
