// Rekenen op Niveau © 2026 Op Niveau. Browsertest groepsoverzicht en rapporten (weekrapport, vierwekenrapport, ijkmomenten)
// in de demo van het docentendashboard (verzonnen leerlingen, niets naar een server).
// Start eerst een webserver in de map van de repo (python3 -m http.server 8765), draai dan: node tools/rapporttest.js
const {chromium}=require('playwright');
let fouten=0; const ok=(v,t)=>{ if(!v){ fouten++; console.log('✗ '+t) } else console.log('✓ '+t) };
(async()=>{
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:1100,height:900}});
  await c.route(/unsplash|script\.google|supabase/,r=>r.abort());
  const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8765/index.html?school=KU'); await p.waitForTimeout(800);
  await p.evaluate(()=>docentDemo()); await p.waitForTimeout(500);
  ok(await p.locator('#grOverzicht .grpaneel').count()===4,'groepsoverzicht: vier grafieken (Algemeen, Rekenen, Taal, Begrijpend lezen)');
  ok(await p.locator('#grOverzicht .grtegels > div').count()===4,'groepsoverzicht: vier tegels');
  ok(await p.locator('.rapportkaart .rknoppen').count()===3,'rapportenkaart: weekrapport, vierwekenrapport en ijkmomenten');
  // gemiddelde in de tegel klopt met de gegevens
  const t=await p.evaluate(()=>{ const ll=DOC.dossier.leerlingen, w=ll.map(l=>grLeerling(l,'rekenen')).filter(x=>x!=null); return [nl(w.reduce((a,b)=>a+b,0)/w.length,1), document.querySelectorAll('#grOverzicht .grtegels .getal')[1].textContent] });
  ok(t[0]===t[1],'tegel Rekenen = gemiddelde van de leerlingen ('+t[1]+')');
  await p.evaluate(()=>{ DOC.klas='groep 5'; go('docent') });
  ok(await p.locator('#grOverzicht svg[aria-label="Leerlingen per niveau"]').count()===4,'één groep: verdeling over de niveaus');
  await p.evaluate(()=>rapportOpen('week',rNuWeek()));
  ok(await p.locator('.rapportblad').count()===1 && /Weekrapport groep 5/.test(await p.locator('.rapportblad h1').textContent()),'weekrapport van één groep');
  ok(await p.locator('.rapportblad > .tabelwrap .rtabel tbody tr').count()===26,'weekrapport: rij per leerlingnummer');
  const kd=await p.evaluate(()=>{ const e=document.querySelector('.rkerndoelen'); return e?e.innerText:'' });
  ok(/Kerndoelen en referentieniveau/.test(kd)&&/RW-PO-10A/.test(kd)&&/NL-PO-/.test(kd)&&/Rekenen/.test(kd)&&/Taal/.test(kd),'weekrapport: kerndoelen per vak (Rekenen en Taal)');
  ok(/op weg naar 1F|1F|1S|2F/.test(kd),'weekrapport: referentieniveau staat erbij');
  ok(!(await p.locator('.rapportblad').textContent()).includes('Groep 5 nr'),'weekrapport zonder namen');
  const actie=await p.locator('.rapportblad .ractie').textContent();
  ok(/Instructiegroepje: leerlingnummers \d/.test(actie)&&/denkfout/.test(actie),'weekrapport: actie voor deze week met instructiegroepje (nummers + denkfout)');
  ok(/Werkte het\? Vorige week was het voorstel: leerlingnummers \d/.test(actie)&&/(maakten? \d+ van de \d+|geen van de \d+)/.test(actie),'weekrapport: werkte het (groepje van vorige week en hoeveel de fout nog maakten)');
  ok(await p.evaluate(()=>{ const o=DOC.data.topmiscWeken; DOC.data.topmiscWeken=Object.assign({},o,{week:'2020-01-06'}); const h=rActieHtml(DOC.dossier.klassen[0],DOC.dossier.leerlingen.filter(l=>l.klas===DOC.dossier.klassen[0]),rPlus(rNuWeek(),-1),rNuWeek()); DOC.data.topmiscWeken=o; return !/Werkte het/.test(h) }),'werkte het alleen als de serverweek klopt');
  ok(await p.evaluate(()=>{ const ll=DOC.dossier.leerlingen.filter(l=>l.klas==='groep 5'), s=rSterk(ll,rPlus(rNuWeek(),-1),rNuWeek()); return s.length>0&&s.length<=6 }),'sterke groei: hooguit zes leerlingen met een plusje');
  ok(await p.evaluate(()=>{ const ll=JSON.parse(JSON.stringify(DOC.dossier.leerlingen.slice(0,3))); ll[0].vakken.natuur={n:3,p:20,od:2,x:{niv:5,lg:7,pj:4}}; ll[1].vakken.natuur={n:2,p:0}; const h=dossierXHtml(ll,DOSSIER_VAKKEN.filter(([id])=>ll.some(l=>l.vakken[id]))); return /Meer per vak/.test(h)&&/gelezen teksten/.test(h)&&/proefjes gedaan/.test(h)&&/<td>7<\/td>/.test(h)&&/<td>4<\/td>/.test(h)&&!/<td>5<\/td>/.test(h) }),'meer per vak: N&T gelezen teksten en proefjes, alleen bekende sleutels');
  ok(await p.evaluate(()=>{ const ll=JSON.parse(JSON.stringify(DOC.dossier.leerlingen.slice(0,2))); ll[0].vakken.geschiedenis={n:5,p:10,x:{niv:6}}; const h=dossierXHtml(ll,[['geschiedenis','Geschiedenis']]); return /niveau in de app/.test(h)&&/<td>6<\/td>/.test(h) }),'meer per vak: eigen niveau Geschiedenis');
  ok(await p.evaluate(()=>dossierXHtml(DOC.dossier.leerlingen,[['rekenen','Rekenen']])===''),'meer per vak: geen tabel als geen vak extra getallen stuurt');
  ok(await p.evaluate(()=>{ const g=rGroepje('groep 5'); return !g||g.nummers.every(n=>DOC.dossier.leerlingen.some(l=>l.klas==='groep 5'&&l.nummer===n)) }),'instructiegroepje bevat alleen leerlingen van die groep');
  await p.evaluate(()=>{ DOC.klas=''; rapportOpen('week',rNuWeek()) });
  ok(await p.locator('.rapportblad').count()===6,'weekrapport alle groepen: één blad per groep');
  await p.evaluate(()=>rapportOpen('vier',rNuWeek()));
  ok(await p.locator('.rapportblad > .tabelwrap:not(.rkerndoelen) .rtabel tbody tr').count()===6 && await p.locator('.rkerndoelen .rtabel tbody tr').count()===6 && await p.locator('.rapportblad .grpaneel').count()===4,'vierwekenrapport: tabel per groep en grafieken');
  await p.evaluate(()=>rapportOpen('ijk',''));
  ok(await p.locator('.rapportblad .rtabel').count()===4,'rapport ijkmomenten: tabel per vak');
  // ijkmomenten instellen (demo: alleen in het geheugen)
  await p.evaluate(()=>{ RAP.bewerk=true; go('docent') });
  await p.locator('.ijkrij .ijkt').last().fill('Na de kerstvakantie'); await p.locator('.ijkrij .ijkd').last().fill('2027-01-11');
  await p.evaluate(()=>ijkOpslaan());
  ok(await p.evaluate(()=>DOC.dossier.ijkmomenten.length===5&&DOC.dossier.ijkmomenten.some(m=>m.titel==='Na de kerstvakantie')),'ijkmoment toegevoegd');
  ok(await p.evaluate(()=>rWeekNr('2026-12-07')===50&&rWeekNr('2027-01-04')===1&&rMaandag(new Date(2026,11,13))==='2026-12-07'),'weeknummers en maandagen kloppen');
  ok(!errs.length,'geen fouten in de pagina'+(errs.length?': '+errs.join(' | '):''));
  await b.close(); console.log(fouten?fouten+' fout(en)':'Alle rapporttests geslaagd'); process.exit(fouten?1:0);
})();
