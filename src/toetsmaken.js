// Op Niveau © 2026. "Toets maken" in de docentenmodule (PROTOTYPE). De leerkracht vult een korte intake in, kiest leerdoelen
// en krijgt een toets die door de kwaliteitscontroles van ToetsCirkel gaat (toetskwaliteit.js). Daarna printen (vijf
// documenten) of digitaal afnemen in een toetsschil, met automatische analyse per leerdoel en per vraag.
// Anoniem door ontwerp: leerlingen zijn nummers, er gaat niets naar de server. Alles staat alleen in het geheugen van de pagina.
let TM=null;
const TM_DOELEN=[['blok','Kijken of een blok beheerst wordt'],['herhalen','Oudere stof herhalen'],['start','Beginsituatie van een nieuw blok']];
const tmLeeg=()=>({klas:'',niv:3,doel:'blok',lds:new Set(),tijd:30,versies:1,groot:false,rm:false,voorlees:false,wissel:{},toets:null,plan:null,controle:null,toon:'A',scores:null,digi:null,sch:null,docs:{leerling:true,antwoordblad:true,correctie:true,kaart:true,scorelijst:true}});
const tmStrip=h=>String(h==null?'':h).replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const tmNivNaam=n=>n<=6?'Groep '+(n+2):'Niveau '+n;
const tmFase=()=>TM.niv<=2?1:TM.niv<=4?2:TM.niv<=6?3:4;
const tmKanOpen=ld=>!!ld.antw&&!ld.eenheden;
const tmKanMc=ld=>!!(ld.opties||ld.fouten);
// geen korte taalladder-opgaven en geen denkvragen (kleuren, tikken, welke hoort er niet bij): die zijn om te oefenen, niet om te toetsen
const tmToetsbaar=ld=>!!(ld&&ld.gen&&ld.vraag&&!ld.kort&&!ld.oefen&&!DENKVORMEN.some(k=>ld[k])&&(tmKanOpen(ld)||tmKanMc(ld)));
function tmHash(s){ let h=2166136261; for(const c of String(s)){ h^=c.charCodeAt(0); h=Math.imul(h,16777619) } return (h>>>0)||1 }
function tmLdLijst(){ const n=TM.niv, nivs=TM.doel==='herhalen'&&n>1?[n-1,n]:[n];
  return DOMEINEN.flatMap(d=>LDS.filter(l=>nivs.includes(l.niv)&&l.dom===d.id&&tmToetsbaar(l)&&tmCapaciteit(l.id)>=6)) }   // minstens 6 verschillende vragen, anders valt er weinig te toetsen
function tmAantal(){ return Math.max(1,Math.floor(TM.tijd/TK.GRENS(TM.niv).min)) }
function tmNummers(){ const d=DOC.data; const n=d&&d.leerlingen?d.leerlingen.filter(l=>l.Klas===TM.klas).length:0; return Array.from({length:n||24},(_,i)=>i+1) }
const tmVersieVan=nr=>TM.versies===2&&nr%2===0?'B':'A';
const tmRecept=()=>[TM.niv,[...TM.lds].sort().join('+'),TM.tijd,TM.versies,TM.doel].join('|');

// opnieuw tekenen zonder naar boven te springen als je op hetzelfde scherm blijft (aanvinken, andere vraag, scores)
function tmGa(naam,p){ const zelfde=scherm===naam, y=window.scrollY; go(naam,p); if(zelfde) window.scrollTo(0,y) }
function tmStart(){ const d=DOC.data; if(!d) return go('docentLogin');
  const k=DOC.klas||(d.klassen||[])[0]||''; TM=Object.assign(tmLeeg(),{klas:k,niv:startNiveau(String(k).toLowerCase())||3}); TM.docs.antwoordblad=TM.niv>=4; tmGa('toetsMaken') }
function tmZet(sleutel,waarde){ TM[sleutel]=waarde; if(sleutel==='niv'||sleutel==='doel'){ const ok=new Set(tmLdLijst().map(l=>l.id)); TM.lds=new Set([...TM.lds].filter(id=>ok.has(id))) } if(sleutel==='niv') TM.docs.antwoordblad=waarde>=4; tmGa('toetsMaken') }
function tmKlas(k){ TM.klas=k; tmZet('niv',startNiveau(String(k).toLowerCase())||TM.niv) }
function tmLd(id,aan){ TM.lds[aan?'add':'delete'](id); tmGa('toetsMaken') }
function tmDomein(dom,aan){ tmLdLijst().filter(l=>l.dom===dom).forEach(l=>TM.lds[aan?'add':'delete'](l.id)); tmGa('toetsMaken') }

// ---------- de toets samenstellen ----------
// Elk leerdoel krijgt evenveel vragen. Per leerdoel wisselen open vragen en meerkeuze af (ongeveer 1 op 3 meerkeuze) en
// nooit drie meerkeuzevragen op rij. De getallen hangen af van het recept: dezelfde intake geeft precies dezelfde toets.
// Hoeveel verschillende vragen kan een leerdoel maken? Sommige leerdoelen in groep 3 hebben maar een paar varianten.
const TM_CAP={};
function tmCapaciteit(id){ if(TM_CAP[id]!=null) return TM_CAP[id]; const ld=LD[id], vorm=tmKanOpen(ld)?'open':'mc', gezien=new Set();
  for(let i=1;i<=120&&gezien.size<40;i++){ try{ gezien.add(tmStrip(maakItem(id,{trede:3,vorm,bron:'toets',seed:tmHash(id+'|cap|'+i)}).vraag)) }catch(e){} }
  return TM_CAP[id]=gezien.size }
function tmPlan(){
  const lds=tmLdLijst().filter(l=>TM.lds.has(l.id)), n=tmAantal(), k=lds.length; if(!k) return [];
  // evenveel vragen per leerdoel, maar nooit meer dan het leerdoel verschillende vragen heeft (voor alle versies samen)
  const max=lds.map(l=>Math.floor(tmCapaciteit(l.id)*.7/TM.versies)), per=lds.map(()=>0); let over=n;
  while(over>0){ let erbij=false; lds.forEach((l,i)=>{ if(over>0&&per[i]<max[i]){ per[i]++; over--; erbij=true } }); if(!erbij) break }
  // leerdoelen die alleen meerkeuze kennen, mogen niet zo veel vragen hebben dat drie meerkeuze op rij onvermijdelijk wordt
  const alleenMc=lds.map(l=>!tmKanOpen(LD[l.id])), som=f=>per.reduce((t,x,i)=>t+(f(i)?x:0),0);
  for(let keer=0;keer<200&&som(i=>alleenMc[i])>2*(som(i=>!alleenMc[i])+1);keer++){
    const i=per.reduce((b,x,j)=>alleenMc[j]&&(b<0||x>per[b])?j:b,-1); per[i]--;
    const o=per.reduce((b,x,j)=>!alleenMc[j]&&per[j]<max[j]&&(b<0||x<per[b])?j:b,-1); if(o>=0) per[o]++ }
  const pos=[]; lds.forEach((l,i)=>{ for(let j=0;j<per[i];j++) pos.push({ld:l.id}) });
  // vorm: ongeveer 1 op 3 meerkeuze. Is er een leerdoel dat alleen meerkeuze kent, dan zijn de andere vragen open.
  const mcNodig=alleenMc.some((x,i)=>x&&per[i]); let c=0;
  pos.forEach(p=>{ const ld=LD[p.ld]; p.vorm=!tmKanOpen(ld)?'mc':!tmKanMc(ld)||mcNodig?'open':(c++%3===1?'mc':'open') });
  for(let i=2;i<pos.length;i++) if(pos[i].vorm==='mc'&&pos[i-1].vorm==='mc'&&pos[i-2].vorm==='mc'){ const j=[i-1,i,i-2].find(x=>tmKanOpen(LD[pos[x].ld])); if(j!=null) pos[j].vorm='open' }
  // leerdoel kan alleen meerkeuze: haal de eerstvolgende open vraag naar voren, zodat er nooit drie meerkeuzevragen op rij staan
  const rest=pos.slice(), uit=[];
  while(rest.length){ const twee=uit.length>=2&&uit[uit.length-1].vorm==='mc'&&uit[uit.length-2].vorm==='mc'; let k=0;
    if(twee&&rest[0].vorm==='mc'){ const j=rest.findIndex(x=>x.vorm==='open'); if(j>=0) k=j }
    uit.push(rest.splice(k,1)[0]) }
  return uit }
function tmPlat(it,nr,p){ if(!it) return {nr,ld:p.ld,vorm:p.vorm,tekst:'',antw:'',max:1};
  return {nr,ld:it.ld,vorm:it.vorm,tekst:tmStrip(it.vraag),opties:it.vorm==='mc'?it.opties.map(o=>({t:tmStrip(o.t),goed:o.goed})):null,antw:it.vorm==='mc'?'':tmStrip(antwTekst(LD[it.ld],it.v)),max:1} }
function tmItem(p,versie,i,bezet){ const w=TM.wissel[i]||0;
  for(let poging=0;poging<40;poging++){ const seed=tmHash(tmRecept()+'|'+versie+'|'+i+'|'+w+'|'+poging);
    try{ const it=maakItem(p.ld,{trede:3,vorm:p.vorm,bron:'toets',seed}); if(it.vorm!==p.vorm) continue;
      const t=tmPlat(it,i+1,p).tekst; if(!bezet.has(t)){ bezet.add(t); return it } }catch(e){} }
  return null }
function tmBouw(){ TM.plan=tmPlan(); TM.toets={}; const bezet=new Set();
  (TM.versies===2?['A','B']:['A']).forEach(v=>{ TM.toets[v]=TM.plan.map((p,i)=>tmItem(p,v,i,bezet)) });
  TM.controle=tmControle() }
function tmControle(){ const namen={}; TM.lds.forEach(id=>namen[id]=LD[id].naam); const versies={};
  Object.entries(TM.toets).forEach(([v,l])=>versies[v]=l.map((it,i)=>tmPlat(it,i+1,TM.plan[i])));
  return TK.controleer({niv:TM.niv,tijd:TM.tijd,lds:[...TM.lds],namen,versies}) }
function tmMaak(){ if(!TM.lds.size) return melding('Kies eerst minstens één leerdoel.'); TM.wissel={}; TM.toon='A'; TM.scores=null; TM.digi=null; tmBouw(); tmGa('toetsConcept') }
function tmWissel(i){ TM.wissel[i]=(TM.wissel[i]||0)+1; const bezet=new Set();
  Object.values(TM.toets).forEach(l=>l.forEach((it,j)=>{ if(it&&j!==i) bezet.add(tmPlat(it,j+1,TM.plan[j]).tekst) }));
  Object.keys(TM.toets).forEach(v=>{ TM.toets[v][i]=tmItem(TM.plan[i],v,i,bezet) }); TM.controle=tmControle(); tmGa('toetsConcept') }
function tmJuist(it){ if(!it) return '–'; if(it.vorm==='mc'){ const i=it.opties.findIndex(o=>o.goed); return 'ABCD'[i]+' ('+tmStrip(it.opties[i].t)+')' } return tmStrip(antwTekst(LD[it.ld],it.v)) }
function tmDenkfouten(it){ if(!it) return []; const ld=LD[it.ld];
  if(it.vorm==='mc') return it.opties.map((o,i)=>!o.goed&&o.fb?'ABCD'[i]+': '+tmStrip(o.fb):'').filter(Boolean);
  try{ return (ld.fouten?ld.fouten(it.v):[]).filter(f=>typeof f[0]==='number'&&isFinite(f[0])&&f[1]).slice(0,3).map(f=>nl(f[0])+': '+tmStrip(f[1])) }catch(e){ return [] } }

// ---------- scherm 1: intake ----------
SCHERMEN.toetsMaken=function(){
  const d=DOC.data; if(!d||!TM) return SCHERMEN.docentLogin();
  const lijst=tmLdLijst(), n=tmAantal(), k=TM.lds.size, g=TK.GRENS(TM.niv);
  const stap=(nr,titel,inhoud,uitleg)=>`<div class="kaart tm-stap"><div class="tm-stapnr">${nr}</div><div><h3>${titel}</h3>${uitleg?`<p class="klein zacht">${uitleg}</p>`:''}${inhoud}</div></div>`;
  const keuze=(naam,waarde,huidig,label,type='radio')=>`<label class="${huidig?'aan':''}"><input type="${type}" name="tm${naam}" ${huidig?'checked':''} onchange="tmZet('${naam}',${typeof waarde==='string'?`'${waarde}'`:type==='checkbox'?'this.checked':waarde})"> ${label}</label>`;
  const doms=DOMEINEN.map(dm=>{ const l=lijst.filter(x=>x.dom===dm.id); if(!l.length) return ''; const alle=l.every(x=>TM.lds.has(x.id));
    return `<div class="tm-dom">${esc(dm.naam)} <label class="klein zacht"><input type="checkbox" ${alle?'checked':''} onchange="tmDomein('${dm.id}',this.checked)"> alles</label></div>
      <div class="tm-lds">${l.map(x=>`<label><input type="checkbox" ${TM.lds.has(x.id)?'checked':''} onchange="tmLd('${esc(x.id)}',this.checked)"> <span>${esc(x.naam)}${x.niv!==TM.niv?` <small class="zacht">(${esc(tmNivNaam(x.niv).toLowerCase())})</small>`:''}</span></label>`).join('')}</div>` }).join('');
  const per=k?Math.floor(n/k):0;
  const tijdTekst=!k?'':k>n?`<p class="tm-let">Je hebt ${k} leerdoelen gekozen en er passen ${n} vragen in ${TM.tijd} minuten. Kies minder leerdoelen of meer tijd.</p>`:per<3?`<p class="tm-let">Dat zijn ${per} ${per===1?'vraag':'vragen'} per leerdoel. Met minder dan 3 vragen is de uitslag per leerling onzeker.</p>`:`<p class="klein zacht">${n} vragen, ongeveer ${per} per leerdoel.</p>`;
  return `<div class="wrap"><div class="top"><button class="terug" onclick="go('docent')">← Klassenoverzicht</button><h1>Toets maken</h1><span class="chip zacht">Prototype</span></div>
   <p class="zacht" style="max-width:68ch">Zes vragen, daarna staat je toets klaar. Elke toets gaat eerst door dezelfde kwaliteitscontroles. Er wordt niets over leerlingen opgeslagen: in de toets staan alleen nummers.</p>
   ${stap(1,'Vak en groep',`<p style="margin:0 0 8px"><b>Rekenen</b></p><div class="nivkeuze klassen">${(d.klassen||[]).map(x=>`<button class="${TM.klas===x?'aan':''}" onclick="tmKlas('${esc(x)}')">${esc(x)}</button>`).join('')}</div>
     <label class="klein">Niveau van de toets <select onchange="tmZet('niv',+this.value)">${Array.from({length:12},(_,i)=>i+1).map(x=>`<option value="${x}" ${x===TM.niv?'selected':''}>${tmNivNaam(x)}</option>`).join('')}</select></label>`,'Vooringevuld vanuit je groep. Je kunt ook een ander niveau kiezen, bijvoorbeeld voor een leerling die verder is.')}
   ${stap(2,'Waarvoor is de toets?',`<div class="tm-keuzes">${TM_DOELEN.map(([id,t])=>keuze('doel',id,TM.doel===id,t)).join('')}</div>`,TM.doel==='herhalen'?'Je ziet hieronder ook de leerdoelen van het niveau ervoor.':'')}
   ${stap(3,'Welke leerdoelen?',doms||'<p>Voor dit niveau zijn geen leerdoelen gevonden.</p>',`${k} gekozen. Vink aan wat je wilt toetsen.`)}
   ${stap(4,'Hoeveel tijd?',`<div class="tm-keuzes">${[20,30,45].map(x=>keuze('tijd',x,TM.tijd===x,x+' minuten')).join('')}</div>${tijdTekst}`,`Voor ${tmNivNaam(TM.niv).toLowerCase()} rekenen we ${nl(g.min)} minuut per vraag.`)}
   ${stap(5,'Hoeveel versies?',`<div class="tm-keuzes">${keuze('versies',1,TM.versies===1,'Eén versie')}${keuze('versies',2,TM.versies===2,'Versie A en B')}</div>`,'Met A en B maken buren een andere toets met dezelfde leerdoelen en andere getallen.')}
   ${stap(6,'Aanpassingen',`<div class="tm-keuzes">${keuze('groot',0,TM.groot,'Grotere letter en meer regelafstand','checkbox')}${keuze('rm',0,TM.rm,'Rekenmachine mag','checkbox')}${keuze('voorlees',0,TM.voorlees,'Voorlezen mag (digitaal)','checkbox')}</div>`)}
   <div class="voet" style="justify-content:flex-start"><button class="knop vol" onclick="tmMaak()" ${k?'':'disabled'}>Maak de toets</button></div></div>`;
};

// ---------- scherm 2: concept met toetskaart en controles ----------
function tmControlesHtml(){ const c=TM.controle;
  return `<ul class="tm-ctrl">${c.rijen.map(r=>`<li><span class="tm-bol ${r.niveau}" aria-label="${r.niveau}"></span><div>${esc(r.naam)}${r.meldingen.map(m=>`<small>${esc(m)}</small>`).join('')}</div></li>`).join('')}</ul>` }
function tmKaartRijen(){ const l=TM.plan; return [...TM.lds].map(id=>({id,nrs:l.map((p,i)=>p.ld===id?i+1:0).filter(Boolean)})).filter(x=>x.nrs.length||true) }
SCHERMEN.toetsConcept=function(){
  if(!TM||!TM.toets) return SCHERMEN.docent();
  const c=TM.controle, v=TM.toon, l=TM.toets[v];
  const tabs=TM.versies===2?`<div class="nivkeuze" style="margin:0 0 12px">${['A','B'].map(x=>`<button class="${v===x?'aan':''}" onclick="TM.toon='${x}';tmGa('toetsConcept')">Versie ${x}</button>`).join('')}</div>`:'';
  const vragen=l.map((it,i)=>{ const ld=LD[TM.plan[i].ld];
    if(!it) return `<div class="kaart tm-vraag"><div class="tm-vkop"><b class="tm-nr">${i+1}</b><span class="chip">${esc(ld.naam)}</span><button class="knop zacht klein" onclick="tmWissel(${i})">Andere vraag</button></div><p class="tm-let">Hier kon geen vraag gemaakt worden.</p></div>`;
    return `<div class="kaart tm-vraag"><div class="tm-vkop"><b class="tm-nr">${i+1}</b><span class="chip">${esc(ld.naam)}</span><span class="klein zacht">${it.vorm==='mc'?'meerkeuze':'open'}</span><button class="knop zacht klein" onclick="tmWissel(${i})">Andere vraag</button></div>
      <div class="vraag">${wbSchoon(it.vraag)}</div>${it.fig?`<div class="figuur">${wbSchoon(it.fig)}</div>`:''}
      ${it.vorm==='mc'?`<ol type="A" class="tm-opties">${it.opties.map(o=>`<li class="${o.goed?'goed':''}">${wbSchoon(o.t)}${o.goed?' ✓':''}</li>`).join('')}</ol>`:`<p class="klein" style="margin:6px 0 0">Antwoord: <b>${esc(tmJuist(it))}</b></p>`}</div>` }).join('');
  const kaart=`<table class="tm-tabel klein"><thead><tr><th>Leerdoel</th><th>Vragen</th></tr></thead><tbody>${tmKaartRijen().map(r=>`<tr><td>${esc(LD[r.id].naam)}</td><td>${r.nrs.length} <small class="zacht">(${r.nrs.join(', ')||'–'})</small></td></tr>`).join('')}</tbody></table>
    <p class="klein zacht" style="margin:8px 0 0">${tmNivNaam(TM.niv)} · ${TM.tijd} minuten · ${l.length} vragen · ${TM.versies===2?'versie A en B':'één versie'}</p>`;
  const knop=(t,f,vol)=>`<button class="knop ${vol?'vol':''}" onclick="${f}" ${c.ok?'':'disabled'}>${t}</button>`;
  return `<div class="wrap"><div class="top"><button class="terug" onclick="tmGa('toetsMaken')">← Intake aanpassen</button><h1>Je toets</h1><span class="chip zacht">Prototype</span></div>
   <div class="tm-raster"><div>${tabs}${vragen}</div>
   <aside><div class="kaart"><h3 style="margin-top:0">Toetskaart</h3>${kaart}</div>
    <div class="kaart" style="margin-top:14px"><h3 style="margin-top:0">Kwaliteitscontroles</h3>${tmControlesHtml()}
     <p class="klein ${c.ok?'zacht':'tm-let'}" style="margin:10px 0 0">${c.ok?(c.oranje.length?'Oranje is een signaal: je kunt door, maar kijk er even naar.':'Alle controles zijn groen.'):'Los eerst de rode punten op. Kies "Andere vraag" of pas de intake aan.'}</p></div>
    <div class="kaart" style="margin-top:14px"><h3 style="margin-top:0">Hoe neem je de toets af?</h3>
     <div style="display:flex;flex-direction:column;gap:8px">${knop('Printen op papier',"tmGa('toetsPrint')",true)}${knop('Digitaal klaarzetten','tmDigitaal()')}</div></div></aside></div></div>`;
};

// ---------- scherm 3: het printpakket ----------
function tmBlad(soort,titel,sub,inhoud,extra=''){ return `<section class="werkblad tm-blad ${extra}"><div class="wb-kop"><div><b>Rekenen op <span>Niveau</span></b><small>${soort}</small></div><div class="wb-wie"><b>${titel}</b>${sub?'<br><small>'+sub+'</small>':''}</div>${soort==='Toets'?'<div class="wb-naam">Nummer: <span></span><br><small>Datum: ____________</small></div>':''}</div>${inhoud}</section>` }
function tmLeerlingHtml(v){ const l=TM.toets[v], lds=[...TM.lds].map(id=>LD[id]);
  const instr=(TM.rm?'Je mag een rekenmachine gebruiken. ':'Je mag geen rekenmachine gebruiken. ')+'Schrijf je berekening ernaast. '+(TM.niv>=4&&TM.docs.antwoordblad?'Schrijf je antwoorden op het antwoordblad.':'Schrijf je antwoord op de lijn of zet een kruisje in het hokje.');
  return tmBlad('Toets',esc(tmNivNaam(TM.niv))+(TM.versies===2?' · versie '+v:''),TM.tijd+' minuten',
    `<div class="tm-voorblad"><p style="margin:0 0 4px"><b>Dit laat je zien:</b></p><ul>${lds.map(x=>'<li>'+esc(x.naam)+'</li>').join('')}</ul><p class="klein" style="margin:6px 0 0">${instr}</p></div>
     <div class="tm-opgaven">${l.map((it,i)=>it?wbOpgaveHtml(it,i+1):'').join('')}</div><p class="tm-einde">Einde van de toets. Kijk je antwoorden nog een keer na.</p>`,`tm-g${tmFase()} ${TM.groot?'tm-groot':''}`) }
function tmAntwoordbladHtml(v){ const l=TM.toets[v];
  return tmBlad('Antwoordblad',esc(tmNivNaam(TM.niv))+(TM.versies===2?' · versie '+v:''),'Nummer: ______',`<table class="tm-tabel tm-ab"><tbody>${l.map((it,i)=>`<tr><td><b>${i+1}</b></td><td>${it&&it.vorm==='mc'?it.opties.map((o,j)=>`<span class="tm-rondje">${'ABCD'[j]}</span>`).join(' '):'<span class="tm-lijn"></span>'+(it&&it.eenheid?' '+esc(it.eenheid):'')}</td></tr>`).join('')}</tbody></table>`,`tm-g${tmFase()}`) }
function tmCorrectieHtml(v){ const l=TM.toets[v];
  return tmBlad('Correctievoorschrift','Voor de leerkracht',esc(tmNivNaam(TM.niv))+(TM.versies===2?' · versie '+v:''),
   `<p class="klein">Elke vraag is 1 punt. Bij een fout antwoord staat erbij welke denkfout er vaak achter zit, zodat je weet wat je kunt nabespreken.</p>
    <table class="tm-tabel klein"><thead><tr><th>Nr</th><th>Leerdoel</th><th>Goed antwoord</th><th>Veelgemaakte fouten en de denkfout erachter</th></tr></thead><tbody>
    ${l.map((it,i)=>`<tr><td><b>${i+1}</b></td><td>${esc(LD[TM.plan[i].ld].naam)}</td><td><b>${esc(tmJuist(it))}</b></td><td>${tmDenkfouten(it).map(esc).join('<br>')||'<span class="zacht">–</span>'}</td></tr>`).join('')}</tbody></table>`) }
function tmToetskaartHtml(){ const c=TM.controle, l=TM.plan;
  return tmBlad('Toetskaart','Verantwoording van de toets',esc(tmNivNaam(TM.niv))+' · '+new Date().toLocaleDateString('nl-NL'),
   `<table class="tm-tabel klein"><thead><tr><th>Leerdoel</th><th>Domein</th><th>Niveau</th><th>Vragen</th><th>Punten</th></tr></thead><tbody>
    ${tmKaartRijen().map(r=>{ const ld=LD[r.id]; return `<tr><td>${esc(ld.naam)}</td><td>${esc(DOM[ld.dom].naam)}</td><td>${esc(tmNivNaam(ld.niv))}</td><td>${r.nrs.join(', ')}</td><td>${r.nrs.length}</td></tr>` }).join('')}
    <tr><td colspan="3"><b>Totaal</b></td><td>${l.length} vragen</td><td><b>${l.length}</b></td></tr></tbody></table>
    <p class="klein"><b>Doel:</b> ${esc((TM_DOELEN.find(x=>x[0]===TM.doel)||[])[1]||'')}. <b>Tijd:</b> ${TM.tijd} minuten. <b>Versies:</b> ${TM.versies===2?'A en B, met dezelfde leerdoelen en vraagvormen en andere getallen':'één'}. <b>Aanpassingen:</b> ${[TM.groot?'grotere letter':'',TM.rm?'rekenmachine':'',TM.voorlees?'voorlezen':''].filter(Boolean).join(', ')||'geen'}.</p>
    <p class="klein" style="margin-bottom:4px"><b>Kwaliteitscontroles</b> (zelfde regels als ToetsCirkel):</p>
    <table class="tm-tabel klein"><tbody>${c.rijen.map(r=>`<tr><td>${r.niveau==='groen'?'In orde':r.niveau==='oranje'?'Signaal':'Niet in orde'}</td><td>${esc(r.naam)}${r.meldingen.length?'<br><small>'+r.meldingen.map(esc).join('<br>')+'</small>':''}</td></tr>`).join('')}</tbody></table>
    <p class="klein zacht">De betrouwbaarheid (Cronbachs alfa) en de kwaliteit per vraag (p-waarde, Rit) volgen na de afname, als je de scores invoert.</p>`) }
function tmScorelijstHtml(v){ const l=TM.toets[v], nrs=tmNummers().filter(nr=>tmVersieVan(nr)===v);
  return tmBlad('Scorelijst','Voor de leerkracht',esc(tmNivNaam(TM.niv))+(TM.versies===2?' · versie '+v:''),
   `<p class="klein">Zet per leerlingnummer een 1 (goed) of 0 (fout). Tik de scores daarna in bij "Scores invoeren" voor de analyse.</p>
    <table class="tm-tabel tm-sl"><thead><tr><th>Nr</th>${l.map((_,i)=>`<th>${i+1}</th>`).join('')}<th>Tot.</th></tr></thead><tbody>${nrs.map(nr=>`<tr><td><b>${nr}</b></td>${l.map(()=>'<td></td>').join('')}<td></td></tr>`).join('')}</tbody></table>`) }
SCHERMEN.toetsPrint=function(){
  if(!TM||!TM.toets||!TM.controle.ok) return SCHERMEN.toetsConcept();
  const vs=Object.keys(TM.toets), D=TM.docs;
  const vink=(k,t)=>`<label class="klein"><input type="checkbox" ${D[k]?'checked':''} onchange="TM.docs.${k}=this.checked;tmGa('toetsPrint')"> ${t}</label>`;
  let html=''; if(D.leerling) vs.forEach(v=>html+=tmLeerlingHtml(v)); if(D.antwoordblad) vs.forEach(v=>html+=tmAntwoordbladHtml(v)); if(D.correctie) vs.forEach(v=>html+=tmCorrectieHtml(v)); if(D.kaart) html+=tmToetskaartHtml(); if(D.scorelijst) vs.forEach(v=>html+=tmScorelijstHtml(v));
  return `<div class="wrap geenprint"><div class="top"><button class="terug" onclick="tmGa('toetsConcept')">← Terug naar de toets</button><h1>Printen</h1></div>
   <div class="kaart" style="margin:0 0 14px"><p style="margin-top:0">Het hele pakket in één keer. Elk document begint op een nieuwe pagina en een vraag loopt nooit over twee pagina's.</p>
    <div class="wb-opties">${vink('leerling','Toets voor de leerlingen')}${vink('antwoordblad','Antwoordblad')}${vink('correctie','Correctievoorschrift')}${vink('kaart','Toetskaart')}${vink('scorelijst','Scorelijst')}</div>
    <div class="voet" style="justify-content:flex-start"><button class="knop vol" onclick="window.print()">Afdrukken</button><button class="knop zacht" onclick="tmScoresStart()">Scores invoeren na de toets</button></div></div>
   <h2 class="sectie">Voorbeeld van de afdruk</h2></div><div class="wb-print tm-print">${html}</div>`;
};

// ---------- scherm 4a: scores invoeren (papier) ----------
function tmScoresStart(){ if(!TM.scores){ TM.scores={}; tmNummers().forEach(nr=>TM.scores[nr]={nr,versie:tmVersieVan(nr),s:TM.plan.map(()=>null),verlaten:0,bron:'papier'}) } tmGa('toetsScores') }
function tmCel(nr,i){ const s=TM.scores[nr].s; s[i]=s[i]===null?1:s[i]===1?0:null; const b=document.getElementById('c'+nr+'_'+i); if(b){ b.className='tm-cel'+(s[i]===1?' g':s[i]===0?' f':''); b.textContent=s[i]===1?'1':s[i]===0?'0':'' } }
function tmRijGoed(nr){ TM.scores[nr].s=TM.scores[nr].s.map(()=>1); tmGa('toetsScores') }
function tmProefscores(){ tmSimuleer(Object.keys(TM.scores).map(Number),false); tmGa('toetsScores') }
SCHERMEN.toetsScores=function(){
  if(!TM||!TM.scores) return SCHERMEN.docent(); const n=TM.plan.length;
  const rijen=Object.values(TM.scores).map(r=>`<tr><th>${r.nr}${TM.versies===2?' <small class="zacht">'+r.versie+'</small>':''}</th>${r.s.map((x,i)=>`<td><button id="c${r.nr}_${i}" class="tm-cel${x===1?' g':x===0?' f':''}" onclick="tmCel(${r.nr},${i})" aria-label="Nummer ${r.nr} vraag ${i+1}">${x===1?'1':x===0?'0':''}</button></td>`).join('')}<td><button class="knop zacht klein" onclick="tmRijGoed(${r.nr})">alles goed</button></td></tr>`).join('');
  return `<div class="wrap"><div class="top"><button class="terug" onclick="tmGa('toetsPrint')">← Printen</button><h1>Scores invoeren</h1></div>
   <p class="zacht" style="max-width:70ch">Tik per leerlingnummer op een vakje: één keer is goed (1), twee keer is fout (0), drie keer maakt het weer leeg. Een leerling die niet meedeed, laat je leeg. Namen zijn niet nodig.</p>
   <div class="kaart tabelwrap"><table class="tm-score"><thead><tr><th>Nr</th>${TM.plan.map((_,i)=>`<th>${i+1}</th>`).join('')}<th></th></tr></thead><tbody>${rijen}</tbody></table></div>
   <div class="voet" style="justify-content:flex-start"><button class="knop vol" onclick="tmGa('toetsUitslag')">Bekijk de uitslag</button><button class="knop zacht" onclick="tmProefscores()">Vul proefscores in (demo)</button></div>
   <p class="klein zacht">${n} vragen · de scores blijven op dit apparaat.</p></div>`;
};

// ---------- scherm 4b: digitaal klaarzetten ----------
function tmDigitaal(){ if(!TM.controle.ok) return; const r=RNG(tmHash(tmRecept()+Date.now())), t='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  TM.digi={code:Array.from({length:6},()=>t[Math.floor(r.f()*t.length)]).join(''),ontgrendel:String(1000+Math.floor(r.f()*9000)),sessies:{},open:true};
  TM.scores=null; tmGa('toetsDigitaal') }
function tmSimuleer(nrs,digitaal){ // proefantwoorden voor de demo: sterke en zwakke leerlingen, moeilijke en makkelijke vragen
  nrs.forEach(nr=>{ const r=RNG(tmHash(tmRecept()+'|ll|'+nr)), th=(r.f()+r.f()+r.f()-1.5)*1.6, v=tmVersieVan(nr);
    const s=TM.plan.map((p,i)=>{ const b=(RNG(tmHash(tmRecept()+'|v|'+i)).f()-.6)*2.2; return r.f()<1/(1+Math.exp(-(1.5*th-b)))?1:0 });
    const rij={nr,versie:v,s,verlaten:digitaal&&r.f()<.12?1:0,bron:digitaal?'digitaal':'papier',klaar:true};
    if(digitaal) TM.digi.sessies[nr]=rij; else TM.scores[nr]=rij }) }
function tmDigiStop(){ TM.digi.open=false; TM.scores={}; Object.values(TM.digi.sessies).forEach(r=>TM.scores[r.nr]=r); tmGa('toetsUitslag') }
SCHERMEN.toetsDigitaal=function(){
  if(!TM||!TM.digi) return SCHERMEN.docent(); if(tmLuister||document.body.classList.contains('tm-schil-aan')) tmSchilUit(); const D=TM.digi, nrs=tmNummers();
  const status=nr=>{ const s=D.sessies[nr]; if(!s) return '<span class="zacht">nog niet begonnen</span>'; if(s.klaar) return '<b style="color:#2E7D4F">ingeleverd</b>'+(s.verlaten?` <span class="tm-let">· ${s.verlaten}× verlaten</span>`:'');
    if(s.pauze) return `<b class="tm-let">op pauze, toets verlaten (${s.verlaten}×)</b>`; return `bezig · ${s.s.filter(x=>x!==null).length} van ${TM.plan.length}` };
  const klaar=Object.values(D.sessies).filter(s=>s.klaar).length;
  return `<div class="wrap"><div class="top"><button class="terug" onclick="tmGa('toetsConcept')">← Terug naar de toets</button><h1>Digitale toets</h1><span class="chip zacht">Prototype</span></div>
   <div class="tm-raster"><div>
    <div class="kaart"><p style="margin-top:0">Laat de leerlingen in de app op <b>Toets</b> tikken en deze code typen, met hun nummer:</p><div class="tm-code">${D.code}</div>
     <p class="klein zacht">De toets opent schermvullend, zonder menu, oefenknoppen of uitleg${TM.voorlees?'; voorlezen staat aan':''}. Verlaat een leerling de toets, dan gaat die op pauze. Jij geeft de leerling weer toegang met de ontgrendelcode <b>${D.ontgrendel}</b>.</p>
     <p class="klein zacht">Echt vergrendelen kan op de iPad (toetsmodus van de app, volgt) en op Chromebooks die de school beheert. In de browser ziet de app wel dat een leerling wegklikt, maar kan dat niet tegenhouden.</p></div>
    <h2 class="sectie">Klas · ${klaar} van ${nrs.length} ingeleverd</h2>
    <div class="kaart tabelwrap"><table><thead><tr><th>Nummer</th>${TM.versies===2?'<th>Versie</th>':''}<th>Status</th></tr></thead><tbody>${nrs.map(nr=>`<tr><td><b>${nr}</b></td>${TM.versies===2?`<td>${tmVersieVan(nr)}</td>`:''}<td>${status(nr)}</td></tr>`).join('')}</tbody></table></div></div>
   <aside><div class="kaart"><h3 style="margin-top:0">Proberen</h3><p class="klein">Bekijk zelf hoe de toets er voor een leerling uitziet. Klik tijdens de toets een ander tabblad aan om de pauze te zien.</p>
     <div style="display:flex;flex-direction:column;gap:8px"><button class="knop vol" onclick="tmSchilOpen()">Probeer als leerling</button><button class="knop zacht" onclick="tmSimuleer(tmNummers().filter(nr=>!(TM.digi.sessies[nr]&&TM.digi.sessies[nr].klaar)),true);tmGa('toetsDigitaal')">Vul de rest van de klas met proefantwoorden</button>
     <button class="knop" onclick="tmDigiStop()" ${klaar?'':'disabled'}>Stop de toets en bekijk de uitslag</button></div></div></aside></div></div>`;
};

// ---------- de toetsschil voor de leerling ----------
let tmLuister=null;
function tmSchilOpen(){ TM.sch={fase:'code',nr:null,versie:'A',i:0,a:[],fout:''}; tmGa('toetsSchil') }
function tmSchilAan(){ document.body.classList.add('tm-schil-aan'); const s=TM.sch;
  try{ const p=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen(); if(p&&p.then) p.then(()=>{ s.fs=true }).catch(()=>{}) }catch(e){}
  if(!tmLuister){ tmLuister={vis:()=>{ if(document.hidden) tmVerlaat() },blur:()=>tmVerlaat(),fs:()=>{ if(!document.fullscreenElement&&TM.sch&&TM.sch.fs){ TM.sch.fs=false; tmVerlaat() } }};
    document.addEventListener('visibilitychange',tmLuister.vis); window.addEventListener('blur',tmLuister.blur); document.addEventListener('fullscreenchange',tmLuister.fs) } }
function tmSchilUit(){ document.body.classList.remove('tm-schil-aan');
  if(tmLuister){ document.removeEventListener('visibilitychange',tmLuister.vis); window.removeEventListener('blur',tmLuister.blur); document.removeEventListener('fullscreenchange',tmLuister.fs); tmLuister=null }
  try{ if(document.fullscreenElement) document.exitFullscreen() }catch(e){} }
function tmSessie(){ const s=TM.sch; if(!s.nr) return; const oud=TM.digi.sessies[s.nr]||{verlaten:0};
  TM.digi.sessies[s.nr]={nr:s.nr,versie:s.versie,s:TM.plan.map((p,i)=>s.a[i]==null||s.a[i]===''?null:tmGoed(TM.toets[s.versie][i],s.a[i])),verlaten:s.verlaten||oud.verlaten||0,pauze:!!s.pauze,klaar:s.fase==='klaar',bron:'digitaal'} }
function tmVerlaat(){ const s=TM&&TM.sch; if(!s||s.fase!=='vraag'||s.pauze||scherm!=='toetsSchil') return; tmBewaarAntw(); s.pauze=true; s.verlaten=(s.verlaten||0)+1; tmSessie(); tmGa('toetsSchil') }
function tmSchilStart(){ const s=TM.sch, code=($('#tmCode').value||'').trim().toUpperCase(), nr=+($('#tmNr').value||0);
  if(!TM.digi.open||code!==TM.digi.code){ s.fout='Deze code klopt niet. Kijk nog eens op het bord.'; return tmGa('toetsSchil') }
  if(!tmNummers().includes(nr)){ s.fout='Vul je nummer in.'; return tmGa('toetsSchil') }
  if(TM.digi.sessies[nr]&&TM.digi.sessies[nr].klaar){ s.fout='Nummer '+nr+' heeft de toets al ingeleverd.'; return tmGa('toetsSchil') }
  Object.assign(s,{fase:'vraag',nr,versie:tmVersieVan(nr),i:0,a:TM.plan.map(()=>null),fout:'',verlaten:0,pauze:false}); tmSchilAan(); tmSessie(); tmGa('toetsSchil') }
function tmBewaarAntw(){ const s=TM.sch, el=document.getElementById('tmAntw'); if(el) s.a[s.i]=el.value }
function tmNaar(i){ tmBewaarAntw(); const s=TM.sch; s.i=Math.max(0,Math.min(TM.plan.length-1,i)); s.check=false; tmSessie(); tmGa('toetsSchil') }
function tmKies(j){ const s=TM.sch; s.a[s.i]=j; tmSessie(); tmGa('toetsSchil') }
function tmOntgrendel(){ const s=TM.sch; if(($('#tmOnt').value||'').trim()===TM.digi.ontgrendel){ s.pauze=false; s.fout=''; tmSchilAan(); tmSessie() } else s.fout='Deze code klopt niet.'; tmGa('toetsSchil') }
function tmInleveren(zeker){ tmBewaarAntw(); const s=TM.sch, leeg=s.a.filter(x=>x==null||x==='').length;
  if(leeg&&!zeker){ s.check=true; return tmGa('toetsSchil') } s.fase='klaar'; tmSessie(); tmSchilUit(); tmGa('toetsSchil') }
function tmGoed(it,a){ if(!it||a==null||a==='') return 0; if(it.vorm==='mc') return it.opties[a]&&it.opties[a].goed?1:0;
  const ld=LD[it.ld], tol=typeof ld.tol==='function'?ld.tol(it.v):(ld.tol||1e-6);
  if(typeof it.antw==='number'){ const x=parseGetal(String(a)); return zelfde(x,it.antw,tol)?1:0 }
  const n=x=>String(x).toLowerCase().replace(/\s+/g,' ').trim(); return n(a)===n(it.antw)||n(a)===n(tmStrip(antwTekst(ld,it.v)))?1:0 }
SCHERMEN.toetsSchil=function(){
  const s=TM&&TM.sch; if(!s) return SCHERMEN.docent();
  if(s.fase==='code') return `<div class="tm-schil"><div class="kaart" style="max-width:420px;margin:40px auto"><h1 style="margin-top:0">Toets</h1>
    <label>Toetscode<br><input type="text" id="tmCode" class="invoer" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase;letter-spacing:.15em" value="${esc(TM.digi.code)}"></label>
    <p class="klein zacht" style="margin:2px 0 10px">Voor het proberen staat de code er al.</p>
    <label>Je nummer<br><input type="text" id="tmNr" class="invoer" inputmode="numeric" value="${tmNummers().find(nr=>!TM.digi.sessies[nr])||1}"></label>
    ${s.fout?`<p class="tm-let">${esc(s.fout)}</p>`:''}<div class="voet" style="justify-content:flex-start"><button class="knop vol" onclick="tmSchilStart()">Begin</button><button class="knop zacht" onclick="tmGa('toetsDigitaal')">Terug</button></div></div></div>`;
  if(s.fase==='klaar'){ const r=TM.digi.sessies[s.nr], l=TM.toets[s.versie]; const goedLd=[...TM.lds].filter(id=>{ const i=TM.plan.map((p,j)=>p.ld===id?j:-1).filter(j=>j>=0); return i.length&&i.filter(j=>r.s[j]===1).length/i.length>=.8 });
    return `<div class="tm-schil"><div class="kaart" style="max-width:520px;margin:40px auto;text-align:center"><h1 style="margin-top:0">Klaar!</h1><p>Je hebt de toets ingeleverd.</p>
      ${goedLd.length?`<p><b>Dit kun je al:</b></p><ul style="text-align:left">${goedLd.map(id=>'<li>'+esc(LD[id].naam)+'</li>').join('')}</ul>`:''}<p class="zacht">Je juf of meester bekijkt de rest met je.</p>
      <button class="knop vol" onclick="TM.sch=null;tmGa('toetsDigitaal')">Sluiten</button><p class="klein zacht">(In het echt gaat het kind terug naar de app. ${l.length} vragen.)</p></div></div>` }
  if(s.pauze) return `<div class="tm-schil"><div class="kaart tm-pauze"><div style="font-size:44px">⏸</div><h1>De toets staat op pauze</h1><p>Je bent uit de toets gegaan. Vraag je juf of meester om verder te gaan.</p>
    <label class="klein">Code van de juf of meester<br><input type="text" id="tmOnt" class="invoer" inputmode="numeric" style="max-width:160px;text-align:center"></label>${s.fout?`<p class="tm-let">${esc(s.fout)}</p>`:''}
    <div class="voet" style="justify-content:center"><button class="knop vol" onclick="tmOntgrendel()">Verder</button></div><p class="klein zacht">Proberen: de code staat op het scherm van de juf (${TM.digi.ontgrendel}).</p></div></div>`;
  const l=TM.toets[s.versie], it=l[s.i], a=s.a[s.i], laatste=s.i===l.length-1;
  const dots=l.map((_,i)=>`<button class="tm-dot ${s.a[i]!=null&&s.a[i]!==''?'gemaakt':''} ${i===s.i?'nu':''}" onclick="tmNaar(${i})" aria-label="Vraag ${i+1}">${i+1}</button>`).join('');
  const inv=it.vorm==='mc'?`<div class="opties">${it.opties.map((o,j)=>`<button class="optie ${a===j?'gekozen':''}" onclick="tmKies(${j})"><b>${'ABCD'[j]}</b> ${o.t}</button>`).join('')}</div>`
    :`<div class="tm-invoer"><input type="text" id="tmAntw" class="invoer" inputmode="decimal" autocomplete="off" value="${esc(a==null?'':a)}" aria-label="Je antwoord" onkeydown="if(event.key==='Enter')tmNaar(${s.i+1})">${it.eenheid?' <span>'+esc(it.eenheid)+'</span>':''}</div>`;
  const check=s.check?`<div class="kaart tm-let" style="margin-top:14px">Je hebt ${s.a.filter(x=>x==null||x==='').length} vragen nog niet gemaakt. <button class="knop klein" onclick="tmInleveren(true)">Toch inleveren</button> <button class="knop zacht klein" onclick="TM.sch.check=false;tmGa('toetsSchil')">Verder maken</button></div>`:'';
  return `<div class="tm-schil"><div class="tm-schilbalk"><b>Nummer ${s.nr}</b><span class="zacht">Vraag ${s.i+1} van ${l.length}</span></div><div class="tm-dots">${dots}</div>
   <div class="kaart"><div class="vraag">${it.vraag}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}${inv}</div>
   <div class="tm-nav"><button class="knop zacht" onclick="tmNaar(${s.i-1})" ${s.i?'':'disabled'}>← Vorige</button>${laatste?`<button class="knop vol" onclick="tmInleveren(false)">Inleveren</button>`:`<button class="knop vol" onclick="tmNaar(${s.i+1})">Volgende →</button>`}</div>${check}</div>`;
};

// ---------- scherm 5: uitslag per leerdoel, per leerling en per vraag ----------
function tmUitslagData(){
  const rijen=Object.values(TM.scores||{}).filter(r=>r.s.some(x=>x!==null)), plan=TM.plan;
  const perVersie={}; Object.keys(TM.toets).forEach(v=>{ const m=rijen.filter(r=>r.versie===v).map(r=>r.s.map(x=>x||0)); perVersie[v]={n:m.length,alfa:TK.alfa(m),items:m.length?TK.itemanalyse(m,plan.map(()=>1)):[]} });
  const lds=[...TM.lds].map(id=>({id,idx:plan.map((p,i)=>p.ld===id?i:-1).filter(i=>i>=0)}));
  const ll=rijen.map(r=>({nr:r.nr,versie:r.versie,verlaten:r.verlaten||0,tot:r.s.reduce((t,x)=>t+(x||0),0),ld:Object.fromEntries(lds.map(x=>[x.id,x.idx.length?x.idx.reduce((t,i)=>t+(r.s[i]||0),0)/x.idx.length:null]))}));
  const klasLd=lds.map(x=>{ const f=ll.map(l=>l.ld[x.id]).filter(v=>v!=null); const tel={beheerst:0,bijna:0,'nog niet':0}; f.forEach(v=>tel[TK.beheersing(v)]++);
    return {id:x.id,n:x.idx.length,gem:f.length?f.reduce((t,v)=>t+v,0)/f.length:null,tel,onzeker:x.idx.length<3} });
  return {rijen,perVersie,ll,klasLd} }
function tmWerkbladen(soort){ TM.wbSoort=soort; tmGa('toetsWerkblad') }
SCHERMEN.toetsUitslag=function(){
  if(!TM||!TM.scores) return SCHERMEN.docent(); const U=tmUitslagData(), n=U.ll.length;
  const terug=TM.digi?`<button class="terug" onclick="tmGa('toetsDigitaal')">← Digitale toets</button>`:`<button class="terug" onclick="tmGa('toetsScores')">← Scores</button>`;
  if(!n) return `<div class="wrap"><div class="top">${terug}<h1>Uitslag</h1></div><p>Er zijn nog geen scores ingevoerd.</p></div>`;
  const pct=x=>x==null?'–':Math.round(x*100)+'%', bol=f=>{ const b=TK.beheersing(f); return `<span class="tm-b ${b.replace(' ','')}" title="${b}" aria-label="${b}"></span>` };
  const gem=U.ll.reduce((t,l)=>t+l.tot,0)/n/TM.plan.length;
  const vs=Object.entries(U.perVersie).filter(([,x])=>x.n);
  const betr=vs.map(([v,x])=>{ const b=TK.betrouwbaarheid(x.alfa); return `<div><small>Betrouwbaarheid${vs.length>1?' versie '+v:''}</small><span class="getal">${x.alfa==null?'–':nl(x.alfa,2)}</span><small>${b}</small></div>` }).join('');
  const uitleg=vs.map(([v,x])=>TK.BETR_UITLEG[TK.betrouwbaarheid(x.alfa)]).filter((x,i,a)=>a.indexOf(x)===i).join(' ');
  const nogNiet=U.klasLd.filter(x=>x.tel['nog niet']>0).sort((a,b)=>b.tel['nog niet']-a.tel['nog niet']);
  const advies=nogNiet.length?nogNiet.map(x=>{ const helft=x.tel['nog niet']>=n/2; return `<li><b>${esc(LD[x.id].naam)}</b>: ${x.tel['nog niet']} van de ${n} ${helft?'leerlingen. Herhaal dit met de hele groep.':'leerlingen. Neem ze apart in een instructiegroepje.'}${x.onzeker?' <span class="zacht">(onzeker: minder dan 3 vragen)</span>':''}</li>` }).join(''):'<li>Iedereen beheerst de leerdoelen of zit er dichtbij.</li>';
  const items=vs.map(([v,x])=>x.items.map(q=>({v,q}))).flat();
  return `<div class="wrap"><div class="top">${terug}<h1>Uitslag</h1><span class="chip zacht">Prototype</span></div>
   <div class="statstrook" style="margin:6px 0 10px"><div><small>Leerlingen</small><span class="getal">${n}</span></div><div><small>Gemiddeld goed</small><span class="getal">${pct(gem)}</span></div>${betr}</div>
   <p class="klein zacht" style="max-width:75ch">${esc(uitleg)} Er staat geen cijfer bij: de toets laat zien wat al lukt en waar je mee verder kunt.</p>
   <h2 class="sectie">Per leerdoel</h2><div class="kaart tabelwrap"><table><thead><tr><th>Leerdoel</th><th>Gemiddeld</th><th>Beheerst</th><th>Bijna</th><th>Nog niet</th></tr></thead><tbody>
    ${U.klasLd.map(x=>`<tr><td>${esc(LD[x.id].naam)}${x.onzeker?' <small class="tm-let">onzeker</small>':''}</td><td>${pct(x.gem)}</td><td>${x.tel.beheerst}</td><td>${x.tel.bijna}</td><td><b>${x.tel['nog niet']}</b></td></tr>`).join('')}</tbody></table></div>
   <div class="kaart" style="margin-top:14px"><h3 style="margin-top:0">Wat kun je nu doen?</h3><ul>${advies}</ul>
    <div class="voet" style="justify-content:flex-start"><button class="knop vol" onclick="tmWerkbladen('leerling')" ${nogNiet.length?'':'disabled'}>Werkblad per leerling</button><button class="knop zacht" onclick="tmWerkbladen('groep')" ${nogNiet.length?'':'disabled'}>Eén werkblad voor de groep</button></div></div>
   <h2 class="sectie">Per leerling</h2><p class="klein zacht">● beheerst (80% of meer) · ◐ bijna (50% of meer) · ○ nog niet</p>
   <div class="kaart tabelwrap"><table><thead><tr><th>Nr</th>${TM.versies===2?'<th>Versie</th>':''}${[...TM.lds].map(id=>`<th class="klein">${esc(LD[id].naam)}</th>`).join('')}<th>Goed</th>${TM.digi?'<th>Verlaten</th>':''}</tr></thead><tbody>
    ${U.ll.sort((a,b)=>a.nr-b.nr).map(l=>`<tr><td><b>${l.nr}</b></td>${TM.versies===2?`<td>${l.versie}</td>`:''}${[...TM.lds].map(id=>`<td>${bol(l.ld[id])}</td>`).join('')}<td>${l.tot} / ${TM.plan.length}</td>${TM.digi?`<td>${l.verlaten?`<b class="tm-let">${l.verlaten}×</b>`:'–'}</td>`:''}</tr>`).join('')}</tbody></table></div>
   <h2 class="sectie">Per vraag</h2><p class="klein zacht">p = deel van de leerlingen dat de vraag goed had. Rit = of leerlingen die de toets goed maken, deze vraag ook goed hebben (vanaf 0,30 goed). Een vraag met een keurmerk mag vaker terugkomen.</p>
   <div class="kaart tabelwrap"><table><thead><tr>${vs.length>1?'<th>Versie</th>':''}<th>Nr</th><th>Leerdoel</th><th>p</th><th>Rit</th><th>Rir</th><th>Signaal</th></tr></thead><tbody>
    ${items.map(({v,q})=>`<tr>${vs.length>1?`<td>${v}</td>`:''}<td><b>${q.nr}</b></td><td>${esc(LD[TM.plan[q.nr-1].ld].naam)}</td><td>${q.p==null?'–':nl(q.p,2)}</td><td>${q.rit==null?'–':nl(q.rit,2)}</td><td>${q.rir==null?'–':nl(q.rir,2)}</td><td class="klein">${q.oordeel[0]==='keurmerk'?'<b style="color:#2E7D4F">keurmerk</b>':q.oordeel[0]==='herschrijven'?'<b class="tm-let">nakijken: '+esc(q.oordeel[1])+'</b>':esc(q.signalen.join('; '))||'<span class="zacht">–</span>'}</td></tr>`).join('')}</tbody></table></div></div>`;
};
SCHERMEN.toetsWerkblad=function(){
  if(!TM||!TM.scores) return SCHERMEN.docent(); const U=tmUitslagData(); let bladen='';
  const bruikbaar=id=>wbBruikbaar(LD[id]);
  if(TM.wbSoort==='groep'){ const doelen=U.klasLd.filter(x=>x.tel['nog niet']>0&&bruikbaar(x.id)).sort((a,b)=>b.tel['nog niet']-a.tel['nog niet']).slice(0,3).map(x=>({id:x.id}));
    bladen=wbBlad(TM.klas||tmNivNaam(TM.niv),'Oefenblad na de toets',doelen).html }
  else U.ll.sort((a,b)=>a.nr-b.nr).forEach(l=>{ const doelen=[...TM.lds].filter(id=>l.ld[id]!=null&&l.ld[id]<.8&&bruikbaar(id)).sort((a,b)=>l.ld[a]-l.ld[b]).slice(0,3).map(id=>({id}));
    if(doelen.length) bladen+=wbBlad('Nummer '+l.nr,tmNivNaam(TM.niv)+' · oefenblad na de toets',doelen).html });
  return `<div class="wrap geenprint"><div class="top"><button class="terug" onclick="tmGa('toetsUitslag')">← Uitslag</button><h1>Werkbladen na de toets</h1></div>
   <div class="kaart" style="margin:0 0 14px"><p style="margin-top:0">${TM.wbSoort==='groep'?'Eén werkblad met de leerdoelen die de meeste leerlingen nog niet beheersen.':'Per leerling een werkblad met de leerdoelen die nog niet of bijna lukken (hoogstens drie). Leerlingen die alles beheersen, krijgen geen blad.'} Met uitgewerkt voorbeeld en nieuwe getallen.</p>
    <div class="voet" style="justify-content:flex-start"><button class="knop vol" onclick="window.print()">Afdrukken</button></div></div><h2 class="sectie">Voorbeeld van de afdruk</h2></div>
   <div class="wb-print">${bladen||'<p class="wrap">Geen werkbladen nodig.</p>'}</div>`;
};
// Tijdens de toets kan een leerling niet weg via de terugknop van de browser of een ander scherm: dat telt als verlaten.
{ const _go=go; go=function(naam,p){ const s=TM&&TM.sch;
  if(s&&s.fase==='vraag'&&naam!=='toetsSchil'){ if(!s.pauze){ try{ tmBewaarAntw() }catch(e){} s.pauze=true; s.verlaten=(s.verlaten||0)+1; tmSessie() } naam='toetsSchil' }
  return _go(naam,p) } }
