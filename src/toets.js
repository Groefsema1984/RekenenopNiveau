// ===== Instaptoets (plaatsing) en formatieve rekentoets per niveau =====
const VAST = it => { const l=LD[it.ld]; return l.opties?'mc':(l.antw?(Math.random()<.65?'open':(l.fouten?'mc':'open')):null) };

// Nooit drie meerkeuzevragen achter elkaar (afspraak voor alle vakken): de derde wordt een open vraag
// (jonge leerlingen krijgen daar grote cijfertoetsen bij).
function nietMcVormen(ld){ return ld.antw?['open']:[] }
function maakNietMc(ld,bron){ for(const vorm of nietMcVormen(ld)){ try{ const it=maakItem(ld.id,{trede:3,vorm,bron}); if(it.vorm!=='mc') return it }catch(e){} } return null }
// vanaf: de eerste vraag die nog niet getoond is (bij doortoetsen tellen de laatste twee getoonde vragen mee)
function geenDrieMc(items,bron,vanaf=0){
  for(let i=Math.max(2,vanaf);i<items.length;i++){ if(!(items[i].vorm==='mc'&&items[i-1].vorm==='mc'&&items[i-2].vorm==='mc')) continue;
    // geen tweeling van een andere vraag in deze toets (ook geen dubbele tikvraag, 24-12)
    const bezet=new Set(items.filter((x,k)=>k!==i).flatMap(tweelingSleutels));
    const nm=(ld,b)=>{ const x=maakNietMc(ld,b); return x&&!tweelingSleutels(x).some(k=>bezet.has(k))?x:null };
    let n=nm(LD[items[i].ld],bron);
    if(!n){ for(const ld of shuffle(LDS.filter(l=>l.dom===items[i].dom&&l.niv===items[i].niv&&!l.kort))){ n=nm(ld,bron); if(n) break } }
    if(!n&&!items.some((x,k)=>k>i&&x.vorm!=='mc')){ for(const ld of shuffle(LDS.filter(l=>l.niv===items[i].niv&&!l.kort))){ n=nm(ld,bron); if(n) break } }
    if(n) items[i]=n; else { const j=items.findIndex((x,k)=>k>i&&x.vorm!=='mc'); if(j>0){ const t=items[i]; items[i]=items[j]; items[j]=t } } }
  return items;
}

const nivMax=()=>Math.max(...LDS.map(l=>l.niv));
const nivMin=()=>Math.min(...LDS.map(l=>l.niv));
// ---------- instaptoets: blokken van 4 (één per domein), trapsgewijs omhoog of omlaag ----------
function instapBlok(k){
  return DOMEINEN.map(d=>{ const l=toetsLds(k,d.id); const ld=l[Math.floor(Math.random()*l.length)]; const it=maakItem(ld.id,{trede:3,bron:'instap'}); if(!['open','mc'].includes(it.vorm)) return maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'instap'}); return it });
}
// Per vraag adaptief (trap): start op het niveau van de klas. Fout → volgende vraag één niveau lager.
// Twee keer achter elkaar goed op hetzelfde niveau → één niveau hoger. Zo komt de leerling uit op het
// niveau waar hij ongeveer 70% goed heeft. Domeinen wisselen elke vraag (G, V, M, B), 20 vragen (5 per domein).
// Plaatsing is voorzichtig: een niveau telt pas met minstens 3 vragen op dat niveau en 60% goed; een goed
// antwoord met "Twijfel" telt half (de gokkans bij meerkeuze is 25%). Bij twijfel het lagere niveau: omhoog gaat vanzelf.
const INSTAP_N = 20;
// Groep 3-4 (22-12): succes ervaren gaat voor. De toets is korter, begint op het laagste niveau en blijft bij de stof
// van de eigen groep: groep 3 krijgt groep-3-vragen, groep 4 een mix van groep 3 en 4. Pas na drie keer zeker goed achter
// elkaar gaat de toets één niveau omhoog, hooguit één niveau boven de eigen groep. Pas na twee fouten achter elkaar omlaag.
const INSTAP_JONG_N = 10;
const instapJong = klas => /^groep [34]$/.test(String(klas||''));
const instapLaagste = () => typeof instapMin==='function' ? instapMin() : nivMin();
// Plafond groep 3-4 (22-12): groep 3 krijgt alleen groep-3-stof; groep 4 mag door naar groep 5, pas na 4x zeker goed op rij op groep-4-stof.
function instapPlafond(J){ return Math.min(nivMax(),J.klas==='groep 3'?J.eigen:J.eigen+1) }
// Plaatsing groep 3-4: groep 3 hooguit de eigen groep; groep 4 alleen op groep 5 als alle vragen op groep-5-stof zeker goed waren (minstens 3).
function instapNiveauJong(niv){
  const J=SES&&SES.jong; if(!J) return niv;
  if(J.klas==='groep 4'&&niv<J.eigen&&SES.log.filter(x=>x.goed).length>=9) niv=J.eigen;   // groep 4 met 9 of 10 goed: minstens de eigen groep, ook met Twijfel (tegencontrole 31)
  if(niv<=J.eigen) return niv;
  if(J.klas==='groep 3') return J.eigen;
  const boven=SES.log.filter(x=>x.niv>J.eigen);
  return boven.length>=3&&boven.every(x=>x.goed&&x.zeker!==false)?Math.min(niv,J.eigen+1):J.eigen;
}
// Uitslag groep 3-4: korte zinnen (max 8 woorden), voorlezen kan met de knop.
function instapUitslagJong(niv){
  const g=S.plaatsing.goed, n=S.plaatsing.vragen;
  go('uitslag',{html:`<div class="wrap smal"><div class="kaart mid instapjong"><div id="qbody"><span class="eyebrow" style="color:var(--knop)">Klaar!</span><div class="nivbadge">${niv}</div>
   <h2 style="margin:6px 0">Je had er ${g} van de ${n} goed.</h2>
   <ul class="lijst" style="text-align:left"><li>${g*2>=n?'Goed gedaan!':'Fout is niet erg.'}</li><li>Je oefent nu op niveau ${niv}.</li><li>Eerst doen we het samen.</li><li>Daarna doe je het zelf.</li></ul></div>
   ${foutenLijstHtml(SES.log.filter(x=>!x.goed&&x.it),true)}
   <div class="voet" style="justify-content:center"><button class="knop zacht" onclick="voorlezen()">🔊 Lees voor</button><button class="knop groot" onclick="go('home')">Verder</button></div></div></div>`});
  setTimeout(()=>{ try{ if(document.querySelector('.instapjong')) voorlezen() }catch(e){} },500);   // groep 3-4: uitslag ook vanzelf voorlezen
}
function instapIntroJong(){
  return `<div class="wrap smal"><div class="kaart instapjong"><div id="qbody"><span class="eyebrow" style="color:var(--knop)">Instaptoets</span><h1 style="margin-top:6px">We kijken wat je al kunt.</h1>
   <ul class="lijst"><li>Je krijgt ${INSTAP_JONG_N} korte vragen.</li><li>Kies eerst een antwoord.</li><li>Weet je het zeker? Tik dan op <b>Zeker</b>.</li><li>Weet je het niet zeker? Tik dan op <b>Twijfel</b>.</li><li>Fout is niet erg. Zo leer je.</li></ul></div>
   <div class="voet"><button class="knop zacht" onclick="voorlezen()">🔊 Lees voor</button><button class="knop groot" onclick="stopVoorlezen();startInstap()">Begin</button></div></div></div>`;
}
// open vraag waar het kan (geen gokkans); jonge leerlingen (tikken) en leerdoelen zonder open vorm: meerkeuze
function instapVorm(ld){ if(ld.opties) return 'mc'; if(!ld.antw) return null; if(typeof invoerStap==='function'&&invoerStap(ld)==='tik'&&ld.fouten) return 'mc'; return 'open' }
// Begin groep 3: trede 0 onder niveau 1 (leerdoelen met `begin`). De instaptoets van groep 3 begint daar; bij fouten blijft
// de leerling daar, met twee keer goed gaat hij door naar niveau 1. Op niveau 1 zelf komen de beginleerdoelen niet terug.
const heeftBegin = () => LDS.some(l=>l.begin);
const instapMin = () => heeftBegin() ? 0 : nivMin();
// korte contextopgaven in eenvoudige taal (kort:true, n97.js) zijn om te oefenen; toetsen gebruiken de gewone toetstaal
const toetsLds = (n,d) => { const l=ldsVan(n,d); const z=l.filter(x=>!x.kort); return z.length?z:l };
function instapLds(k,d){ if(k<1){ const b=LDS.filter(l=>l.begin&&l.dom===d); return b.length?b:LDS.filter(l=>l.begin) } const l=toetsLds(k,d); const z=l.filter(x=>!x.begin); return z.length?z:l }
function instapVraag(){
  const d=DOMEINEN[SES.log.length%4].id; let l=instapLds(SES.k,d).filter(x=>!SES.gebruikt.includes(x.id)); if(!l.length) l=instapLds(SES.k,d);
  const ld=l[Math.floor(Math.random()*l.length)]; SES.gebruikt.push(ld.id);
  const vorm=instapVorm(ld); let it=maakItem(ld.id,{trede:3,bron:'instap',vorm:vorm||undefined}); if(!['open','mc'].includes(it.vorm)) it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'instap'});
  // twee meerkeuzevragen gehad? dan nu een open vraag (eerst dit leerdoel, anders een ander leerdoel)
  const vormen=SES.vormen=SES.vormen||[];
  if(it.vorm==='mc'&&vormen.slice(-2).length===2&&vormen.slice(-2).every(v=>v==='mc')){
    let n=maakNietMc(ld,'instap'); if(!n) for(const x of shuffle(l)){ n=maakNietMc(x,'instap'); if(n){ SES.gebruikt.push(x.id); break } }
    if(!n){ const alle=shuffle([...new Set(DOMEINEN.flatMap(dd=>instapLds(SES.k,dd.id)))]); for(const x of alle.filter(x=>!SES.gebruikt.includes(x.id)).concat(alle)){ n=maakNietMc(x,'instap'); if(n){ SES.gebruikt.push(x.id); break } } }
    if(n) it=n }
  // nooit twee keer dezelfde vraag in één instaptoets
  const sleutel=x=>tweelingSleutels(x).concat([vraagTekstVan(x),x.antw].join('|')),   // vormonafhankelijk: open en meerkeuze van dezelfde vraag tellen als één
   gehad=SES.vragen=SES.vragen||[];
  for(let poging=0;sleutel(it).some(k=>gehad.includes(k))&&poging<25;poging++){ const x=poging<15?LD[it.ld]:l[Math.floor(Math.random()*l.length)]; try{ const n=maakItem(x.id,{trede:3,vorm:it.vorm,bron:'instap'}); if(n.vorm===it.vorm) it=n }catch(e){} }
  // klein leerdoel (bijv. groep 3 met maar een paar plaatjes): dan een ander leerdoel van dit domein, ook in een andere vorm (maar geen derde meerkeuze)
  for(let poging=0;sleutel(it).some(k=>gehad.includes(k))&&poging<40;poging++){ const x=l[Math.floor(Math.random()*l.length)]; try{ const n=maakItem(x.id,{trede:3,bron:'instap'}); const mc3=n.vorm==='mc'&&(SES.vormen||[]).slice(-2).length===2&&(SES.vormen||[]).slice(-2).every(v=>v==='mc'); if(['open','mc'].includes(n.vorm)&&!mc3&&!sleutel(n).some(k=>gehad.includes(k))) it=n }catch(e){} }
  // nog steeds een herhaling (kleine leerdoelen bij groep 3, melding Sander 28-12): een vraag uit een ander domein van dit niveau
  if(sleutel(it).some(k=>gehad.includes(k))){ const alle=shuffle([...new Set(DOMEINEN.flatMap(dd=>instapLds(SES.k,dd.id)))]); for(let poging=0;poging<60&&sleutel(it).some(k=>gehad.includes(k));poging++){ const x=alle[poging%alle.length]; try{ const mc2=vormen.slice(-2).length===2&&vormen.slice(-2).every(v=>v==='mc'); const n=mc2?maakNietMc(x,'instap'):maakItem(x.id,{trede:3,bron:'instap'}); if(n&&(typeof TOETS_VORMEN!=='undefined'?TOETS_VORMEN:['open','mc']).concat(mc2?[n.vorm]:[]).includes(n.vorm)&&!(mc2&&n.vorm==='mc')&&!sleutel(n).some(k=>gehad.includes(k))){ it=n; SES.gebruikt.push(x.id) } }catch(e){} } }
  gehad.push(...sleutel(it)); vormen.push(it.vorm); it.instapK=SES.k;
  SES.blok=[it]; SES.bi=0;
}
function startInstap(){
  let k=Math.max(nivMin(),Math.min(STARTNIVEAU_KLAS[S.klas]||5,nivMax())); if(k===nivMin()&&heeftBegin()) k=0;   // groep 3: begin bij de beginstof
  SES={soort:'instap',titel:'Instaptoets',k,startK:k,reeks:0,gebruikt:[],log:[],res:[],i:0,n:INSTAP_N,start:Date.now()};
  if(instapJong(S.klas)){ const eigen=Math.max(nivMin(),Math.min(nivMax(),typeof startNiveau==='function'?startNiveau(S.klas):nivMin()));
    SES.jong={eigen,fout:0,klas:S.klas}; SES.n=INSTAP_JONG_N; SES.k=SES.startK=Math.max(instapLaagste(),eigen-1) }   // groep 3: de beginstof, groep 4: de stof van groep 3
  instapVraag(); volgendeItem();
}
const instapPunt = x => x.goed ? (x.zeker===false?.5:1) : 0;
function instapNiveau(log){
  // Leerroute 28-12 (keuring 16, Levitt 1971): het niveau waar de trap op uitkomt (gemiddelde van de laatste 6 vragen),
  // maar nooit boven een niveau waar de helft of meer fout was (minstens 2 vragen op dat niveau).
  const st={}; log.forEach(x=>{ st[x.niv]=st[x.niv]||[0,0]; st[x.niv][1]++; st[x.niv][0]+=x.goed?(x.zeker===false&&(x.vorm||(x.it&&x.it.vorm))==='mc'?.5:1):0 });   // goed met Twijfel telt als goed, behalve bij meerkeuze (daar is Twijfel vaak een gok; keuring 16, kwaliteitscontrole 1-1-2027)
  const laatste=log.slice(-6); let niv=Math.round(laatste.reduce((a,x)=>a+x.niv,0)/Math.max(1,laatste.length));
  const slecht=Object.keys(st).map(Number).filter(n=>st[n][1]>=2&&st[n][0]/st[n][1]<=.5&&log.some(x=>x.niv===n&&!x.goed));   // alleen Twijfel, geen fout: niet slecht (tegencontrole 31, expert-leren:2)
  if(slecht.length) niv=Math.min(niv,Math.min(...slecht));
  if(log.length&&log.every(x=>x.goed)&&typeof SES!=='undefined'&&SES&&SES.startK) niv=Math.max(niv,SES.startK);   // alles goed: nooit onder het startniveau (tegencontrole 31, tegen-3:25)
  return Math.max(instapMin(),niv);
}
// Profiel per domein: op welk niveau zit de leerling in dit domein ongeveer? Hoogste niveau waarop dit domein
// een (zeker) goed antwoord had, maar nooit hoger dan het plaatsingsniveau; een fout op of onder het plaatsingsniveau
// zonder goed antwoord daarboven = één niveau lager. Met 5 vragen per domein is dit een indicatie, geen oordeel.
function instapProfiel(log,niv){
  const p={}; DOMEINEN.forEach(d=>{ const l=log.filter(x=>x.dom===d.id); if(!l.length||l.every(x=>x.goed)){ p[d.id]=niv; return }
    const goedOp=l.filter(x=>x.goed&&(x.zeker!==false||!l.some(y=>!y.goed&&y.niv<=x.niv))).map(x=>x.niv); const foutOnder=l.filter(x=>!x.goed&&x.niv<=niv).map(x=>x.niv);
    let e=goedOp.length?Math.min(niv,Math.max(...goedOp)):niv-1;
    if(foutOnder.length&&!goedOp.some(g=>g>=Math.min(...foutOnder))) e=Math.min(e,Math.min(...foutOnder)-1);
    p[d.id]=Math.max(nivMin(),Math.min(niv,e)) });
  return p;
}
function instapAntwoord(res){
  const it=Q.it; SES.log.push({niv:it.instapK!=null?it.instapK:it.niv,dom:it.dom,ld:it.ld,goed:res.goed,zeker:res.zeker,it,res}); SES.res.push(res.goed); SES.i++;
  if(SES.jong){ const J=SES.jong;
    // groep 3-4: omhoog na 3x zeker goed op rij (4x op rij als het naar boven de eigen groep gaat), nooit boven het plafond;
    // omlaag na 2 fouten op rij. Twijfel-goed telt niet mee en breekt beide reeksen (op rij = zonder iets ertussen).
    if(res.goed&&res.zeker!==false){ J.fout=0; SES.reeks++; const nodig=SES.k>=J.eigen?4:3; if(SES.reeks>=nodig&&SES.k<instapPlafond(J)){ SES.k++; SES.reeks=0 } }
    else if(!res.goed){ SES.reeks=0; J.fout++; if(J.fout>=2&&SES.k>instapLaagste()){ SES.k--; J.fout=0 } }
    else { SES.reeks=0; J.fout=0 } }
  else if(res.goed){ SES.reeks++; if(SES.reeks>=2&&SES.k<nivMax()){ SES.k++; SES.reeks=0 } }
  else { SES.reeks=0; if(SES.k>instapMin()) SES.k--; }
  if(SES.log.length>=(SES.n||INSTAP_N)) return instapKlaar(instapNiveauJong(instapNiveau(SES.log)));
  instapVraag(); volgendeItem();
}
// Leer van je fouten: na de instaptoets kun je elke foute vraag openklikken (zo werkt het in alle vakken van Op Niveau).
function vraagTekstVan(it){ return it.vorm==='sab'?it.sab.intro:it.vorm==='koppel'?it.kvraag:it.vorm==='tik'?(typeof tikVraagMetAantal==='function'?tikVraagMetAantal(it.tik):it.tik.vraag):it.vorm==='volgorde'?it.vvraag:it.vraag }
function foutenLijstHtml(fout,jong){   // jong: groep 3-4, korte zinnen (hooguit 8 woorden)
  if(!fout.length) return '';
  return `<div class="foutenlijst">${jong?'<h3>Kijk nog eens</h3><p class="zacht klein">Tik op een vraag. Dan zie je het goede antwoord.</p>':'<h3>Leer van je fouten</h3><p class="zacht klein">Tik op een vraag. Je ziet dan het goede antwoord en waarom het zo is.</p>'}${fout.map((a,n)=>{ const it=a.it, d=DOM[it.dom]; return `<details class="kaart fout-open" style="--k:${d.k}"><summary><span class="foutnr">${n+1}</span>${esc(d.naam)} · ${esc(LD[it.ld].naam)}</summary>
   ${it.tekst?`<details><summary>Bekijk de tekst</summary><div class="leestekst">${it.tekst}</div></details>`:''}<div class="vraag">${vraagTekstVan(it)}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}
   <div class="fb fout"><p>Jouw antwoord: <b class="vrij">${esc(a.res.gegeven||'')}</b></p>${a.res.juist?`<p>Goed antwoord: <b>${esc(a.res.juist)}</b></p>`:''}${a.res.fb?`<p>${a.res.fb}</p>`:''}</div>
   <div class="anders"><span class="eyebrow" style="color:var(--knop)">Zo zit het</span>${uitwerkingHtml(it)||andersHtml(it)}</div></details>` }).join('')}</div>`;
}
// Instaptoets opnieuw (Sander 28-12, gelijk in alle vakken): met een account één keer per maand. Ging het niveau
// bij de vorige keer omhoog, dan mag het meteen weer; een ouder kan het eerder toestaan (S.instapVrij, tijd van het
// toestaan, uit het ouderportaal). Zonder account (alleen dit apparaat) en in de ontwikkelaarsmodus altijd.
const INSTAP_WACHT=30*864e5;
function instapMag(){
  const p=S.plaatsing;
  if(!p||!(S.gezin||S.pilot)||(typeof DEV!=='undefined'&&DEV)) return {mag:true};
  if(S.instapVrij&&S.instapVrij>(p.tijd||0)) return {mag:true,ouder:true};
  if(p.omhoog) return {mag:true};
  const vanaf=(p.tijd||0)+INSTAP_WACHT; return {mag:Date.now()>=vanaf,vanaf};
}
const instapVanafTekst=m=>new Date(m.vanaf).toLocaleDateString('nl-NL',{day:'numeric',month:'long'});
function instapKlaar(niv){
  oefenActief=false; const begin=niv<nivMin(); niv=Math.max(nivMin(),niv);
  // goed beantwoorde leerdoelen hoeven niet met het uitgewerkte voorbeeld te beginnen
  SES.log.forEach(x=>{ const s=ldS(x.ld); if(x.goed&&s.tr===0) S.ld[x.ld]=Object.assign({},s,{b:Math.max(s.b,x.zeker===false?20:35),n:1,tr:x.zeker===false?2:3,l:Date.now(),u:Date.now()}) });
  const vorige=S.niv, eerder=!!S.plaatsing;
  S.niv=(S.gezin||S.pilot)&&vorige>niv?vorige:niv; S.max=Math.max(S.max||0,niv);   /* met een account zakt het niveau nooit door een instaptoets (keuring 16, IP-5) */ S.rec=[]; S.recNiv=niv;
  S.plaatsCheck={niv:S.niv,n:0,g:0}; delete S.plaatsVoorstel;   // plaatsingscontrole in de eerste 20 opgaven (leerroute 28-12)
  S.plaatsing={niv,begin,tijd:Date.now(),omhoog:eerder&&S.niv>vorige,vragen:SES.log.length,goed:SES.log.filter(x=>x.goed).length,profiel:instapProfiel(SES.log,niv)};
  DOMEINEN.forEach(d=>werkDomBij(niv,d.id));
  const perNiv={}; SES.log.forEach(x=>{ perNiv[x.niv]=perNiv[x.niv]||[0,0]; perNiv[x.niv][1]++; if(x.goed) perNiv[x.niv][0]++ });
  const perDom={}; DOMEINEN.forEach(d=>{ const l=SES.log.filter(x=>x.dom===d.id); perDom[d.id]=l.length?Math.round(100*l.filter(x=>x.goed).length/l.length):'' });
  event({t:'toets',soort:'Instaptoets',niveau:niv,profiel:S.plaatsing.profiel,poging:1,totaal:Math.round(100*S.plaatsing.goed/S.plaatsing.vragen),perDomein:perDom,geslaagd:true,duurMin:Math.round((Date.now()-SES.start)/60000)});
  badgesBijwerken(); bewaar();
  if(SES.jong) return instapUitslagJong(niv);   // groep 3-4: korte uitslag
  const N=NIVEAUS[niv-1];
  go('uitslag',{html:`<div class="wrap smal"><div class="kaart mid"><span class="eyebrow" style="color:var(--knop)">Uitslag instaptoets</span><div class="nivbadge">${niv}</div>
   <h2 style="margin:6px 0">Je start op Niveau ${niv}</h2><p class="zacht">${esc(N.titel)} · ${esc(N.ref)}</p>
   ${begin?'<p>Je begint bij de eerste stappen van groep 3: tellen, getallen tot 10 en meer of minder. Gaat dat goed, dan komt de rest van Niveau 1 vanzelf.</p>':''}<p>Je maakte ${S.plaatsing.vragen} opgaven en had er ${S.plaatsing.goed} goed. ${vorige&&vorige!==niv?`Je stond eerst op Niveau ${vorige}.`:''}</p>
   <div style="text-align:left;margin:16px auto;max-width:380px">${Object.keys(perNiv).sort().map(n=>`<div class="minirij"><span>${+n<1?'Beginstof groep 3':'Niveau '+n}</span>${balk(100*perNiv[n][0]/perNiv[n][1])}<b>${perNiv[n][0]}/${perNiv[n][1]}</b></div>`).join('')}</div>
   ${DOMEINEN.some(d=>S.plaatsing.profiel[d.id]<niv)?`<div class="kaart melden" style="text-align:left"><b>Extra aandacht:</b> in ${DOMEINEN.filter(d=>S.plaatsing.profiel[d.id]<niv).map(d=>`${d.naam} (rond Niveau ${S.plaatsing.profiel[d.id]})`).join(', ')} ging het nog wat lastiger. Daar krijg je in het begin vaker opgaven van een lager niveau om de basis stevig te maken.</div>`:''}
   ${foutenLijstHtml(SES.log.filter(x=>!x.goed&&x.it))}
   <p>Vanaf nu oefen je op jouw niveau. Elk onderdeel begint met een uitgelegd voorbeeld, daarna doe je het steeds meer zelf. Staan alle vier de domeinen op 80%, dan maak je de rekentoets en ga je naar het volgende niveau.</p>
   <div class="voet" style="justify-content:center"><button class="knop groot" onclick="go('home')">Naar mijn dashboard</button></div></div></div>`});
}

// ---------- rekentoets ----------
function toetsHerkDoms(n){ // domeinen die na een niet-gehaalde toets nog moeten
  const laatste=[...S.toetsen].reverse().find(t=>t.niveau===n&&t.soort==='Rekentoets'); if(!laatste||laatste.geslaagd) return null;
  return laatste.terug&&laatste.terug.length?laatste.terug:null;
}
SCHERMEN.toetsIntro=function(p){
  const n=p.niv, herk=toetsHerkDoms(n); const alle=DOMEINEN.map(d=>d.id); const doms=herk||alle; const per=herk?Math.min(8,Math.floor(6*alle.length/herk.length)):6;
  return `<section class="foto paginakop" style="${foto('toets')};border-radius:0;min-height:240px"><div class="wrap" style="width:100%;padding-bottom:0"><button class="terug" onclick="go('home')">← Dashboard</button><span class="eyebrow" style="color:var(--acc);display:block;margin-top:10px">Niveautoets</span><h1>${herk?'Herkansing ':''}Niveau ${n}</h1></div></section>
   <div class="wrap smal"><div class="kaart">
   <p>${herk?`Je maakt alleen opgaven uit de domeinen die de vorige keer onder 80% bleven: <b>${doms.map(d=>DOM[d].naam).join(', ')}</b>.`:'Een gemengde toets over alle vier de domeinen, met open en gesloten vragen.'}</p>
   <ul class="lijst"><li>${doms.length*per} opgaven. Je krijgt pas na de toets te zien wat goed en fout was.</li><li>Gehaald als je per domein minstens 80% goed hebt. Zit je in een domein net onder die grens, dan krijg je daar 4 extra vragen. Met 70% van alle vragen in dat domein goed haal je het dan alsnog.${n<nivMax()?` Dan ga je door naar Niveau ${n+1}.`:''}</li><li>Rekenmachine alleen bij opgaven met 🧮. Pak kladpapier.</li></ul>
   <div class="voet"><button class="knop groot" onclick="startToets(${n})">Start de toets</button></div></div></div>`;
};
// Jonge leerlingen (invoer met tikken) krijgen bij trede 3 standaard meerkeuze. Heeft het leerdoel ook tikken of koppelen,
// dan komt in de niveautoets ongeveer 4 op 10 keer die vorm (bij de extra vragen na doortoetsen 7 op 10), zodat ook de lage niveaus afwisselen (24-12, melding Burgerschap).
function jongVorm(it,ld,kans=0.4){ if(!it||it.vorm!=='mc'||typeof invoerStap!=='function'||invoerStap(ld)!=='tik'||Math.random()>=kans) return it;
  const vs=(typeof nietMcVormen==='function'?nietMcVormen(ld):[]).filter(v=>v==='tik'||v==='koppel');
  for(const vorm of shuffle(vs)){ try{ const n=maakItem(ld.id,{trede:3,vorm,bron:it.bron}); if(n&&n.vorm===vorm) return n }catch(e){} } return it }
function startToets(n){
  const herk=toetsHerkDoms(n); const alle=DOMEINEN.map(d=>d.id); const doms=herk||alle; const per=herk?Math.min(8,Math.floor(6*alle.length/herk.length)):6; const items=[];
  doms.forEach(d=>{ const lds=shuffle(toetsLds(n,d)); for(let i=0;i<per;i++){ const ld=lds[i%lds.length]; let it=maakItem(ld.id,{trede:3,bron:'toets'}); if(it.vorm==='volgorde'||it.vorm==='v3'||DENKVORMEN.includes(it.vorm)) it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'toets'}); it=jongVorm(it,ld); items.push(it) } });
  // minstens 3 contextopgaven in rekentoetsstijl (als het niveau ze heeft)
  const ctxLds=shuffle(LDS.filter(l=>l.niv===n&&l.ctx&&!l.kort&&doms.includes(l.dom)));
  for(const ld of ctxLds){ if(items.filter(x=>LD[x.ld].ctx).length>=3) break; if(items.some(x=>x.ld===ld.id)) continue; const j=items.findIndex(x=>x.dom===ld.dom&&!LD[x.ld].ctx); if(j>=0){ let it=maakItem(ld.id,{trede:3,bron:'toets'}); if(!['open','mc'].includes(it.vorm)) it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'toets'}); items[j]=it } }
  if(!items.some(x=>x.vorm==='sab')){ const kan=items.map((x,i)=>i).filter(i=>LD[items[i].ld].sab); if(kan.length){ const i=kan[Math.floor(Math.random()*kan.length)]; items[i]=maakItem(items[i].ld,{trede:3,vorm:'sab',bron:'toets'}) } }
  SES={soort:'toets',titel:'Rekentoets Niveau '+n,niv:n,herk,items:geenDrieMc(shuffle(zonderTweelingen(items)),'toets'),antw:[],res:[],i:0,n:items.length,start:Date.now()};
  volgendeItem();
}
// Slaagregel met doortoetsen. Met 6 vragen per domein en 80% in álle domeinen zakte een leerling die 85% echt
// beheerst in ongeveer 2 van de 3 keer, puur door toeval. Nu: per domein 80% of meer = gehaald; tussen 60% en 80%
// (bij 6 vragen: 4 goed) = twijfel, dan 4 extra vragen in dat domein en gehaald bij 70% over alle vragen van dat domein.
// Kans om te slagen (alle 4 domeinen): echte beheersing 70% ≈ 16%, 85% ≈ 76%, 90% ≈ 92% (was 36% en 62%).
const TOETS_EXTRA = 4, TOETS_TWIJFEL = .6, TOETS_NA_EXTRA = .7;
function toetsDomeinUitslag(d){
  const l=SES.antw.filter(a=>a.it.dom===d); const g=l.filter(a=>a.res.goed).length; const p=g/Math.max(1,l.length);
  const verlengd=(SES.verlengd||[]).includes(d);
  return {n:l.length,g,p,verlengd,gehaald: verlengd ? p>=TOETS_NA_EXTRA-1e-9 : p>=DREMPEL/100-1e-9, twijfel:!verlengd&&p<DREMPEL/100-1e-9&&p>=TOETS_TWIJFEL-1e-9};
}
function toetsVerlengen(){
  const doms=SES.herk||DOMEINEN.map(d=>d.id); if(SES.verlengd) return false;
  const twijfel=doms.filter(d=>toetsDomeinUitslag(d).twijfel); SES.verlengd=twijfel; if(!twijfel.length) return false;
  const extra=[]; twijfel.forEach(d=>{ const gehad=SES.antw.filter(a=>a.it.dom===d).map(a=>a.it.ld); const lds=shuffle(toetsLds(SES.niv,d)).sort((a,b)=>gehad.filter(x=>x===a.id).length-gehad.filter(x=>x===b.id).length);
    for(let i=0;i<TOETS_EXTRA;i++){ const ld=lds[i%lds.length]; let it=maakItem(ld.id,{trede:3,bron:'toets'}); if(!['open','mc','sab','tabel'].includes(it.vorm)) it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'toets'}); it=jongVorm(it,ld,0.7); extra.push(it) } });
  SES.items=geenDrieMc(SES.items.concat(shuffle(zonderTweelingen(extra,SES.items.flatMap(tweelingSleutels)))),'toets',SES.i); SES.n=SES.items.length;
  melding(`Bijna! In ${twijfel.map(d=>DOM[d].naam).join(' en ')} zit je net onder de grens. Je krijgt nog ${extra.length} vragen om het zeker te weten.`,6000);
  return true;
}
function eindeToets(){
  if(toetsVerlengen()) return _volgendeItem();
  oefenActief=false; const n=SES.niv; const per={}; const doms=SES.herk||DOMEINEN.map(d=>d.id);
  const uit={}; doms.forEach(d=>{ uit[d]=toetsDomeinUitslag(d); per[d]=Math.round(100*uit[d].p) });
  const totaal=Math.round(100*SES.antw.filter(a=>a.res.goed).length/SES.antw.length);
  const terug=doms.filter(d=>!uit[d].gehaald); const geslaagd=!terug.length;
  const poging=S.toetsen.filter(t=>t.niveau===n&&t.soort==='Rekentoets').length+1;
  const t={eid:eid(),tijd:Date.now(),soort:'Rekentoets',niveau:n,poging,totaal,perDomein:per,verlengd:SES.verlengd||[],geslaagd,terug:geslaagd?[]:(terug.length?terug:doms),duurMin:Math.round((Date.now()-SES.start)/60000)};
  S.toetsen=S.toetsen.concat([t]);
  // foute toetsvragen gaan de foutenbank in; ook de leerdoelen worden bijgewerkt
  SES.antw.forEach(a=>verwerkStil(a.it,a.res));
  if(geslaagd){
    S.diplomas[n]={tijd:Date.now(),score:totaal,poging};
    doms.forEach(d=>{ const k=domKey(n,d); S.dom[k]=Object.assign({},S.dom[k]||{},{herk:false,st:'beheerst',u:Date.now()}) });
    if(S.niv===n&&n<nivMax()){ S.niv=n+1; S.max=Math.max(S.max||0,n+1); S.rec=[]; S.recNiv=n+1 }
  } else {
    t.terug.forEach(d=>{ ldsVan(n,d).forEach(l=>{ const x=ldS(l.id); if(x.b>75) S.ld[l.id]=Object.assign({},x,{b:75,u:Date.now()}) }); const k=domKey(n,d); S.dom[k]=Object.assign({},S.dom[k]||{},{herk:true,u:Date.now()}); werkDomBij(n,d) });
  }
  event(Object.assign({t:'toets'},t));
  badgesBijwerken(); bewaar();
  SES.uitslag=t; toonToetsUitslag();
}
function verwerkStil(it,res){ // toetsvraag: beheersing en foutenbank bijwerken zonder feedbackscherm
  const x=Object.assign({},ldS(it.ld)); x.b=rondaf(x.b+(res.goed?.15:.25)*((res.goed?100:0)-x.b),1); x.n++; x.u=Date.now(); if(x.tr===0) x.tr=res.goed?3:1; S.ld[it.ld]=x;
  if(!res.goed){ foutenbank(it,res); event({t:'fout',niveau:it.niv,domein:it.dom,leerdoel:it.ld,opgave:it.key,type:'Toets: '+(TREDE_LABEL[it.vorm]||it.vorm),trede:3,gegeven:gegevenVeilig(it,res),kz:gegevenKeuze(it,res),juist:res.juist,zeker:res.zeker,misc:misTag(res.fb)}) }
  S.aantal=(S.aantal||0)+1; if(res.goed) S.goed=(S.goed||0)+1;
}
function toonToetsUitslag(){
  const t=SES.uitslag, n=t.niveau; const fout=SES.antw.filter(a=>!a.res.goed).length;
  go('uitslag',{html:`<div class="wrap smal"><div class="kaart mid"><span class="eyebrow" style="color:var(--knop)">Rekentoets Niveau ${n}</span>
   <div class="cijfer ${t.geslaagd?'vold':''}">${t.totaal}%</div>
   <h2>${t.geslaagd?(n<nivMax()?`Gehaald! Je gaat door naar Niveau ${n+1}.`:'Gehaald! Je hebt het hoogste niveau van de app gehaald (3F-niveau).'):'Nog niet gehaald'}</h2>
   <div style="text-align:left;margin:16px auto;max-width:420px">${Object.keys(t.perDomein).map(d=>`<div class="minirij"><span>${DOM[d].kort}</span>${balk(t.perDomein[d],DOM[d].k)}<b>${t.perDomein[d]}%</b></div>`).join('')}</div>
   ${(t.verlengd||[]).length?`<p class="zacht klein">Extra vragen gehad in ${t.verlengd.map(d=>DOM[d].naam).join(', ')}. Daar telde 70% over alle vragen van dat domein.</p>`:''}
   ${t.geslaagd?'':`<p>Je gaat terug naar <b>${t.terug.map(d=>DOM[d].naam).join(', ')}</b>. Staat dat weer op 80%, dan maak je een herkansing met alleen die domeinen.</p>`}
   ${fout?`<p>Je had ${fout} ${fout===1?'vraag':'vragen'} fout. Bekijk ze nu: per vraag zie je de uitwerking en kies je zelf wat er misging.</p>`:''}
   <div class="voet" style="justify-content:center">${fout?`<button class="knop" onclick="SES.ri=0;toonReview()">Bekijk je fouten</button>`:`<button class="knop" onclick="go('home')">Naar dashboard</button>`}</div></div></div>`});
}
// na de toets: per foute vraag de uitwerking, zelf het fouttype kiezen, daarna 2 spiegelopgaven uit het zwakste onderdeel
function toonReview(){
  const fout=SES.antw.filter(a=>!a.res.goed); const a=fout[SES.ri]; if(!a) return naReview();
  const it=a.it; const d=DOM[it.dom];
  go('uitslag',{html:`<div class="wrap" id="qz"><div class="top"><h1>Fout ${SES.ri+1} van ${fout.length}</h1></div><div class="kaart" style="--k:${d.k}">
   <span class="eyebrow" style="color:${d.k}">${esc(d.naam)} · ${esc(LD[it.ld].naam)}</span>
   <div class="vraag">${it.vorm==='sab'?it.sab.intro:it.vorm==='koppel'?it.kvraag:it.vraag}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}
   <div class="fb fout"><p>Jouw antwoord: <b class="vrij">${esc(a.res.gegeven)}</b>${a.res.zeker===true?' (zeker)':a.res.zeker===false?' (twijfel)':''}</p>${a.res.juist?`<p>Goed antwoord: <b>${esc(a.res.juist)}</b></p>`:''}${a.res.fb?`<p>${a.res.fb}</p>`:''}</div>
   <div class="anders"><span class="eyebrow" style="color:var(--knop)">Uitwerking (kijkwijzer)</span>${uitwerkingHtml(it)||andersHtml(it)}</div>
   <label class="label">Wat ging er mis? Kies zelf.</label><div class="segment breed">${['Rekenfout','Begripsfout','Leesfout','Te snel gewerkt'].map(f=>`<button onclick="kiesFouttype('${f}')">${f}</button>`).join('')}</div></div></div>`});
}
function kiesFouttype(f){
  const fout=SES.antw.filter(a=>!a.res.goed); const a=fout[SES.ri]; a.fouttype=f;
  event({t:'fout',eid:a.it.key+'-ft',niveau:a.it.niv,domein:a.it.dom,leerdoel:a.it.ld,opgave:a.it.key,type:'Fouttypering na toets',trede:3,gegeven:gegevenVeilig(a.it,a.res),kz:gegevenKeuze(a.it,a.res),juist:a.res.juist,zeker:a.res.zeker,fouttype:f});
  SES.ri++; toonReview();
}
function naReview(){
  const SESTOETS=SES;
  // zwakste onderdeel: domein met laagste toetsscore, daarbinnen leerdoel met laagste beheersing
  const t=SES.uitslag; const d=Object.keys(t.perDomein).sort((a,b)=>t.perDomein[a]-t.perDomein[b])[0];
  const ld=ldsVan(t.niveau,d).sort((a,b)=>ldS(a.id).b-ldS(b.id).b)[0];
  const ctx={modus:'ld',ld:ld.id,niv:t.niveau};
  SES={soort:'oefen',ctx,titel:'Gericht oefenen: '+ld.naam,n:2,i:0,res:[],recent:[],start:{b:DOMEINEN.map(x=>domB(t.niveau,x.id))}};
  // twee spiegelopgaven (zelfde denkstap, andere getallen) van foute toetsvragen; "Zeker én fout" eerst
  const lijst=(SESTOETS.antw||[]).filter(a=>!a.res.goed&&LD[a.it.ld]).sort((a,b)=>(b.res.zeker===true)-(a.res.zeker===true));
  const gezien=new Set(); const spiegels=[]; for(const a of lijst){ if(spiegels.length>=2) break; if(gezien.has(a.it.ld)) continue; gezien.add(a.it.ld); spiegels.push(spiegelVan(a.it,'herhaal')) }
  if(spiegels.length){ SES.titel='Spiegelopgaven bij je toets'; SES.n=spiegels.length; SES.wachtrij=spiegels.slice(1); melding('Nu '+(spiegels.length===2?'2 spiegelopgaven':'een spiegelopgave')+': dezelfde denkstap als je foute toetsvragen, met andere getallen.'); toonItem(spiegels[0]); return }
  melding('Nu 2 opgaven uit het onderdeel dat nog lastig is.');
  toonItem(maakItem(ld.id,{trede:3,vorm:LD[ld.id].opties?'mc':'open',bron:'oefen'}));
}
// toets: na de laatste vraag naar de uitslag
const _volgendeItem=volgendeItem;
volgendeItem=function(){ if(SES&&SES.soort==='toets'&&SES.i>=SES.n) return eindeToets(); return _volgendeItem() };
// Instaptoets op een vaste plek: de eerste kaart onder Niveaus, in alle vakken (Sander 25-12). Korte zinnen, ook voor groep 3-4.
function instapNivNaam(n){ return typeof nivNaam==='function'?nivNaam(n):'Niveau '+n }
function instapNivKaart(){
  const p=S.plaatsing, acc=!!(S.gezin||S.pilot);
  /* met een account en al een niveau (van de ouder, de school of van vroeger) geen instaptoets: die zou het niveau kunnen laten zakken (keuring 16, IP-2) */
  if((!p||!p.tijd)&&acc&&S.niv>0) return `<div class="kaart instapniv" style="margin-bottom:18px"><span class="eyebrow" style="color:var(--knop)">Instaptoets</span><h3 style="margin:6px 0">Je zit op ${esc(instapNivNaam(S.niv))}</h3><p class="zacht">Je niveau past je ouder of school aan. Omhoog? Haal de toets van je niveau.</p></div>`;
  if(!p||!p.tijd) return `<div class="kaart instapniv" style="margin-bottom:18px"><span class="eyebrow" style="color:var(--knop)">Instaptoets</span><h3 style="margin:6px 0">Vind je niveau</h3><p class="zacht">Met de instaptoets zie je waar je begint.</p><div class="voet" style="justify-content:flex-start"><button class="knop" onclick="go('instapIntro')">Start de instaptoets</button></div></div>`;
  const d=new Date(p.tijd), dat=d.getDate()+'-'+(d.getMonth()+1)+'-'+d.getFullYear();
  return `<div class="kaart instapniv" style="margin-bottom:18px"><span class="eyebrow" style="color:var(--knop)">Instaptoets ✓</span><h3 style="margin:6px 0">Je startte op ${esc(instapNivNaam(p.niv))}</h3><p class="zacht">Gemaakt op ${dat}. Je had ${p.goed} van de ${p.vragen} goed. Omhoog? Haal de toets van je niveau.</p></div>`;
}
// ---------- Toets hervatten na herladen (kwaliteitscontrole 1-1-2027, keuze Sander) ----------
// Een niveautoets, oefentoets of instaptoets wordt na elke vraag op dit toestel bewaard (localStorage, sleutel opn-toets-<vak>),
// hoogstens één dag, zonder naam of getypte tekst buiten de toets zelf. Na herladen vraagt de app één keer of het kind verder wil.
// Weg bij de uitslag, bij Stoppen of bij elk ander scherm. De tijd van een oefentoets loopt niet door terwijl de app dicht is.
const TOETS_HERVAT={gevraagd:false};
const toetsSleutel=()=>'opn-toets-'+((typeof OPN_VAK!=='undefined'&&OPN_VAK.id)||'vak');
function toetsWis(){ try{ localStorage.removeItem(toetsSleutel()) }catch(e){} }
function toetsBewaar(){ if(!SES||!['toets','instap'].includes(SES.soort)||SES.meting||!S) return;
  try{ localStorage.setItem(toetsSleutel(),JSON.stringify({v:1,t:Date.now(),id:S.id||'',niv:S.niv||0,nT:(S.toetsen||[]).length,rest:SES.eind?Math.max(0,SES.eind-Date.now()):0,ses:SES})) }catch(e){} }
// Na herladen de vragen opnieuw opbouwen uit leerdoel, seed en vorm: JSON bewaart geen functies (zoals v.toon bij "samen 100") en
// geen RNG, dan liep de toets vast bij een fout antwoord (2e controle 1-1-2027). Velden die de toets later toevoegde blijven staan.
function toetsHerbouw(ses){ if(typeof maakItem!=='function') return;
  const bouw=o=>{ if(!o||typeof o!=='object') return o; if(Array.isArray(o)) return o.map(bouw);
    if(o.ld&&o.seed!=null&&o.vorm&&typeof LD!=='undefined'&&LD[o.ld]){ try{ const n=maakItem(o.ld,{seed:o.seed,vorm:o.vorm,trede:o.trede,bron:o.bron,beeldStap:o.beeldStap});
        if(n&&n.ld===o.ld&&n.vorm===o.vorm){ Object.keys(o).forEach(k=>{ if(!(k in n)) n[k]=o[k] }); return n } }catch(e){} return o }
    Object.keys(o).forEach(k=>{ const w=o[k]; if(w&&typeof w==='object') o[k]=bouw(w) }); return o };
  Object.keys(ses).forEach(k=>{ if(k!=='gezien'&&ses[k]&&typeof ses[k]==='object') ses[k]=bouw(ses[k]) }) }
function toetsHervat(){ let x=null; try{ x=JSON.parse(localStorage.getItem(toetsSleutel())||'null') }catch(e){}
  if(!x) return false;
  const geldig=x.v===1&&x.ses&&S&&Date.now()-x.t<864e5&&(x.id||'')===(S.id||'')&&(x.niv||0)===(S.niv||0)&&x.nT===(S.toetsen||[]).length&&['toets','instap'].includes(x.ses.soort)&&x.ses.i<x.ses.n;
  if(!geldig||!confirm('Je was bezig met de '+String(x.ses.titel||'toets').replace(/^./,c=>c.toLowerCase())+'. Wil je verder gaan waar je was?')){ toetsWis(); return false }
  SES=x.ses; toetsHerbouw(SES);
  // JSON maakt van een Set een leeg object: zet SES.gezien terug uit de vragen die al geweest zijn (2e controle 1-1-2027: anders liep de toets vast)
  if(SES.gezien&&!(SES.gezien instanceof Set)) SES.gezien=new Set((SES.items||(SES.log||[]).map(a=>a&&a.it)).concat(SES.blok||[]).filter(Boolean).flatMap(it=>typeof sleutelsVan==='function'?sleutelsVan(it):[]));
  if(SES.eind) SES.eind=Date.now()+Math.max(60000,x.rest||0);
  volgendeItem(); if(SES.eind&&typeof toetsKlokStart==='function') toetsKlokStart(); return true }
