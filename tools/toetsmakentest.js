// Op Niveau © 2026. Test van "Toets maken" (src/toetsmaken.js) in de browser: intake, kwaliteitscontroles, gouden toets,
// printpakket, scores, uitslag, werkbladen en de digitale toetsschil met pauze.
// Start eerst: python3 -m http.server 8765, dan: node tools/toetsmakentest.js   (FOTO=map → schermafdrukken)
const {chromium}=require('playwright');
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
const FOTO=process.env.FOTO; const foto=async(p,n)=>{ if(FOTO) await p.screenshot({path:FOTO+'/'+n+'.png',fullPage:true}) };
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}}); const fout=[];
  p.on('pageerror',e=>fout.push(e.message)); p.on('console',m=>{ if(m.type()==='error'&&!/Failed to load resource|net::/.test(m.text())) fout.push(m.text()) });
  await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(400);
  await p.evaluate(()=>go('docentLogin')); await p.fill('#dCode','demo'); await p.click('text=Inloggen'); await p.waitForTimeout(400);
  await p.click('button:has-text("Toets maken")'); await p.waitForTimeout(200);
  ok(await p.locator('h1:has-text("Toets maken")').count()===1,'knop Toets maken opent de intake');
  ok(await p.evaluate(()=>tmLdLijst().every(l=>!l.kort&&!DENKVORMEN.some(k=>l[k]))),'geen kort-opgaven en geen denkvragen in de leerdoelkeuze');
  ok(await p.locator('button:has-text("Maak de toets"):disabled').count()===1,'zonder leerdoel kun je geen toets maken');

  // veel verschillende recepten: elke toets moet door de controles komen, nooit 3 meerkeuze op rij
  const r=await p.evaluate(()=>{ const uit={toetsen:0,rood:[],mcrij:0,leeg:0}; for(let niv=1;niv<=12;niv++){ TM.niv=niv; TM.doel='blok';
      const l=tmLdLijst(); for(let k=0;k<4;k++){ TM.lds=new Set(l.slice(k*3,k*3+3).map(x=>x.id)); if(!TM.lds.size) continue; TM.tijd=[20,30,45][k%3]; TM.versies=k%2?2:1; TM.wissel={}; tmBouw(); uit.toetsen++;
        if(!TM.controle.ok) uit.rood.push(niv+': '+TM.controle.rood.map(x=>x.tekst).join(' | '));
        Object.values(TM.toets).forEach(t=>{ let rij=0; t.forEach(it=>{ if(!it) uit.leeg++; rij=it&&it.vorm==='mc'?rij+1:0; if(rij>=3) uit.mcrij++ }) }) } } return uit });
  ok(r.toetsen>=40,`${r.toetsen} toetsen samengesteld over alle niveaus`);
  ok(!r.rood.length,'alle toetsen door de controles'+(r.rood.length?': '+r.rood.slice(0,4).join(' ;; '):''));
  ok(!r.mcrij,'nooit drie meerkeuzevragen op rij'); ok(!r.leeg,'elke plek heeft een vraag');

  // intake invullen zoals een leerkracht
  await p.evaluate(()=>{ tmStart(); tmKlas('groep 5') }); const ids=await p.evaluate(()=>tmLdLijst().slice(0,3).map(l=>l.id));
  for(const id of ids) await p.locator(`.tm-lds input`).nth(await p.evaluate(i=>tmLdLijst().findIndex(l=>l.id===i),id)).check();
  await p.waitForTimeout(100); await foto(p,'1-intake');
  await p.evaluate(()=>window.scrollTo(0,600)); await p.locator('.tm-lds input').nth(5).check(); ok(await p.evaluate(()=>window.scrollY)>=500,'aanvinken springt niet naar boven'); await p.locator('.tm-lds input').nth(5).uncheck();
  ok(await p.evaluate(()=>TM.lds.size)===3,'drie leerdoelen aangevinkt');
  await p.click('text=Maak de toets'); await p.waitForTimeout(200); await foto(p,'2-concept');
  ok(await p.evaluate(()=>TM.controle.ok&&TM.plan.length===15),'groep 5, 30 minuten: 15 vragen en alle controles in orde');
  const tekst=()=>p.evaluate(()=>TM.toets.A.map(it=>tmStrip(it.vraag)+tmJuist(it)).join('|'));
  const t1=await tekst(); await p.evaluate(()=>tmBouw()); ok(await tekst()===t1,'gouden toets: dezelfde intake geeft precies dezelfde toets');
  await p.locator('.tm-vraag button:has-text("Andere vraag")').first().click(); ok(await tekst()!==t1&&(await tekst()).split('|').slice(1).join('|')===t1.split('|').slice(1).join('|'),'"Andere vraag" vervangt alleen die ene vraag');

  // rood blokkeert printen
  await p.evaluate(()=>{ TM.controle.ok=false; go('toetsConcept') }); ok(await p.locator('button:has-text("Printen op papier"):disabled').count()===1,'printen kan niet als een controle rood is');
  await p.evaluate(()=>{ TM.controle=tmControle(); go('toetsConcept') });

  // printpakket
  await p.click('text=Printen op papier'); await p.waitForTimeout(200); await foto(p,'3-print');
  ok(await p.locator('.tm-print .tm-blad').count()===4,'printpakket groep 5: toets, correctievoorschrift, toetskaart, scorelijst (geen antwoordblad)');
  ok(await p.locator('.tm-print .wb-opg').count()===15,'alle 15 vragen in de leerlingversie');
  await p.emulateMedia({media:'print'});
  ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.tm-print .wb-opg')).breakInside==='avoid'&&getComputedStyle(document.querySelector('.tm-print .tm-blad')).breakAfter==='page'),'afdruk: vraag breekt niet, elk document op een nieuwe pagina');
  ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.geenprint')).display==='none'),'afdruk: knoppen en uitleg worden niet geprint');
  const pdf=await p.pdf({format:'A4'}); const pag=(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length; ok(pag>=4&&pag<=10,`PDF van ${pag} pagina's`);
  await p.emulateMedia({media:'screen'});

  // scores op papier en uitslag
  await p.click('text=Scores invoeren na de toets'); await p.locator('.tm-cel').first().click(); ok(await p.evaluate(()=>Object.values(TM.scores)[0].s[0])===1,'een tik op een vakje is goed');
  await p.click('text=Vul proefscores in (demo)'); await p.click('text=Bekijk de uitslag'); await p.waitForTimeout(200); await foto(p,'4-uitslag');
  ok(await p.evaluate(()=>{ const u=tmUitslagData(); return u.ll.length>=8&&u.perVersie.A.alfa!=null&&u.klasLd.length===3 }),'uitslag: alfa, per leerdoel en per leerling');
  ok(await p.evaluate(()=>!JSON.stringify(TM.scores).match(/Naam|nr 0/)),'scores alleen op nummer, geen namen');
  await p.click('text=Werkblad per leerling'); await p.waitForTimeout(200); ok(await p.locator('.werkblad').count()>0,'werkbladen voor leerdoelen die nog niet lukken');

  // digitaal met versie A en B
  await p.evaluate(()=>{ TM.versies=2; tmMaak() }); await p.waitForTimeout(100);
  ok(await p.evaluate(()=>TM.controle.ok&&TM.controle.rijen.some(r=>r.c==='ab'&&r.niveau==='groen')),'versie A en B gelijkwaardig');
  await p.click('text=Digitaal klaarzetten'); await p.waitForTimeout(100); await foto(p,'5-digitaal');
  await p.click('text=Probeer als leerling'); await p.fill('#tmCode','XXXXXX'); await p.click('button:has-text("Begin")'); ok(await p.locator('text=Deze code klopt niet').count()===1,'verkeerde toetscode geweigerd');
  await p.evaluate(()=>{ document.getElementById('tmCode').value=TM.digi.code }); await p.click('button:has-text("Begin")'); await p.waitForTimeout(100); await foto(p,'6-schil');
  ok(await p.evaluate(()=>document.body.classList.contains('tm-schil-aan')&&getComputedStyle(document.querySelector('.topnav')||document.body).display!=='block'),'schil: geen menu of kop zichtbaar');
  await p.evaluate(()=>{ const it=TM.toets[TM.sch.versie][0]; if(it.vorm==='mc') tmKies(it.opties.findIndex(o=>o.goed)); else { document.getElementById('tmAntw').value=String(it.antw).replace('.',','); tmNaar(1) } });
  await p.evaluate(()=>{ Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}) });
  await p.waitForTimeout(100); await foto(p,'7-pauze'); ok(await p.locator('h1:has-text("De toets staat op pauze")').count()===1,'toets verlaten: pauze');
  ok(await p.evaluate(()=>TM.digi.sessies[TM.sch.nr].pauze&&TM.digi.sessies[TM.sch.nr].verlaten===1),'juf ziet dat de leerling de toets verliet');
  await p.fill('#tmOnt','0000'); await p.click('button:has-text("Verder")'); ok(await p.evaluate(()=>TM.sch.pauze),'verkeerde ontgrendelcode: blijft op pauze');
  await p.fill('#tmOnt',await p.evaluate(()=>TM.digi.ontgrendel)); await p.click('button:has-text("Verder")'); ok(await p.evaluate(()=>!TM.sch.pauze&&TM.sch.i===1),'juf ontgrendelt: verder bij dezelfde vraag');
  await p.evaluate(()=>go('home')); ok(await p.evaluate(()=>scherm==='toetsSchil'&&TM.sch.pauze&&TM.sch.verlaten===2),'ander scherm of terugknop tijdens de toets: pauze');
  await p.fill('#tmOnt',await p.evaluate(()=>TM.digi.ontgrendel)); await p.click('button:has-text("Verder")');
  await p.evaluate(()=>tmNaar(TM.plan.length-1)); await p.click('button:has-text("Inleveren")'); await p.click('text=Toch inleveren'); await p.waitForTimeout(100);
  ok(await p.evaluate(()=>{ const s=TM.digi.sessies[TM.sch.nr]; return s.klaar&&s.s[0]===1&&s.s.slice(1).every(x=>x===null||x===0) }),'ingeleverd en automatisch nagekeken');
  ok(await p.evaluate(()=>!document.body.classList.contains('tm-schil-aan')),'na inleveren is de schil weer uit');
  await p.click('text=Sluiten'); await p.click('text=Vul de rest van de klas met proefantwoorden'); await p.click('text=Stop de toets en bekijk de uitslag'); await p.waitForTimeout(100);
  ok(await p.evaluate(()=>{ const u=tmUitslagData(); return u.perVersie.A.n>=8&&u.perVersie.B.n>=8&&u.perVersie.B.alfa!=null }),'digitale uitslag per versie met betrouwbaarheid');
  ok(await p.locator('text=Verlaten').count()>0,'uitslag toont hoe vaak een leerling de toets verliet');

  // telefoon
  await p.setViewportSize({width:390,height:844}); for(const s of ['toetsMaken','toetsConcept','toetsUitslag']){ await p.evaluate(x=>go(x),s); ok(await p.evaluate(()=>document.documentElement.scrollWidth<=392),`telefoon: ${s} past in de breedte`) }
  ok(!fout.length,'geen fouten in de console'+(fout.length?': '+fout.slice(0,3).join(' | '):''));
  await b.close(); console.log(fouten?`\n${fouten} fout(en)`:'\nToets maken in orde'); process.exit(fouten?1:0);
})();
