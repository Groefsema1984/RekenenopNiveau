// ===== Oefentoetsen onder toetsomstandigheden: doorstroomtoets groep 8, oefentoets op 2F- en 3F-niveau =====
// (De verplichte rekentoets in het vo bestaat niet meer; daarom heten de vo-toetsen 'oefentoets op 2F/3F-niveau'.)
// Vaste tijd met klok, geen uitleg of hulp tijdens de toets, rekenmachine alleen waar dat in de echte toets mag.
// Een oefentoets verandert het niveau niet en levert geen diploma op; fouten gaan wel naar de foutenbank.
const EXAMENS=[
  {id:'doorstroom',naam:'Doorstroomtoets groep 8',ref:'1F/1S',niveaus:[5,6],n:24,min:45,rm:false,voor:'Voor groep 7 en 8',info:'Opgebouwd volgens de toetswijzer van de doorstroomtoets: ongeveer 35% getallen, 25% verhoudingen, 25% meten en meetkunde en 15% verbanden. Ongeveer een kwart zijn kale sommen, de rest contextopgaven. Je krijgt een uitslag voor 1F en voor 1S. Zonder rekenmachine; kladpapier mag.',
    verdeling:{G:.35,V:.25,M:.25,B:.15},kaalMin:.2,kaalMax:.35,refNiv:{5:'1F',6:'1S'}},
  {id:'2F',naam:'Oefentoets op 2F-niveau',ref:'2F',niveaus:[7,8],n:30,min:60,rm:true,voor:'Voor vmbo, havo en vwo onderbouw',info:'Contextopgaven op 2F-niveau. De rekenmachine mag alleen bij de opgaven met het rekenmachine-icoontje.'},
  {id:'3F',naam:'Oefentoets op 3F-niveau',ref:'3F',niveaus:[10,11,12],n:30,min:75,rm:true,voor:'Voor havo en vwo bovenbouw',info:'Contextopgaven op 3F-niveau, met formules, grafieken en procentuele verandering.'},
];
SCHERMEN.oefentoets=function(){
  const laatste=id=>(S.toetsen||[]).filter(t=>t.soort==='Oefentoets'&&t.examen===id).slice(-1)[0];
  return `<div class="wrap smal"><div class="top"><h1>Oefentoets</h1></div><p class="zacht">Oefen onder toetsomstandigheden: met een vaste tijd, zonder uitleg tussendoor en zonder hulpmiddelen. De klok is verborgen tot je hem zelf aanzet; in de laatste 5 minuten zie je hem altijd. Na afloop zie je je score per domein en bekijk je je fouten.</p>
   ${EXAMENS.map(e=>{ const l=laatste(e.id); return `<div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--knop)">${esc(e.voor)} · ${e.ref}</span><h2 style="margin:6px 0">${esc(e.naam)}</h2><p>${esc(e.info)}</p><p class="zacht klein">${e.n} opgaven · ${Math.round(e.min*(extraTijd()?1.5:1))} minuten${extraTijd()?' (met extra tijd)':''}${l?` · vorige keer ${l.totaal}% (${datumKort(l.tijd)})`:''}</p><div class="voet" style="justify-content:flex-start"><button class="knop" onclick="startOefentoets('${e.id}')">Start oefentoets</button></div></div>` }).join('')}</div>`;
};
function maakToetsItems(niveaus,n,bron,rmMag=true){
  const items=[], per=Math.ceil(n/4);
  DOMEINEN.forEach(d=>{ const lds=shuffle(LDS.filter(l=>niveaus.includes(l.niv)&&l.dom===d.id&&!l.kort).sort((a,b)=>(b.ctx?1:0)-(a.ctx?1:0)));
    for(let i=0;i<per&&lds.length;i++){ const ld=lds[i%lds.length]; let it; try{ it=maakItem(ld.id,{trede:3,bron}); if(!['open','mc'].includes(it.vorm)) it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron}) }catch(e){ continue } if(!rmMag) it.rm=false; items.push(it) } });
  return geenDrieMc(shuffle(items).slice(0,n),bron);
}
// kale opgave = rekensom zonder verhaal (doorstroomtoets: hoogstens 35% kaal, de rest context)
const isKaal = it => { if(LD[it.ld]&&LD[it.ld].kaal) return true; const t=String(it.vraag||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(); return /^(Reken uit|Welk getal|Schrijf|Hoeveel is)\b/.test(t)&&t.length<90 || t.length<45 };
// toets volgens toetswijzer: verdeling over domeinen, 1F- en 1S-opgaven door elkaar, genoeg contextopgaven
function maakToetsVolgensWijzer(e,bron){
  const per={}; let rest=e.n; DOMEINEN.forEach(d=>{ per[d.id]=Math.round(e.n*e.verdeling[d.id]); rest-=per[d.id] }); per.G+=rest;
  const slots=[]; DOMEINEN.forEach(d=>{ for(let i=0;i<per[d.id];i++) slots.push({dom:d.id,niv:e.niveaus[i%e.niveaus.length]}) });
  // een deel van de plekken wordt een kale som, alleen waar een kaal leerdoel bestaat
  const kaalDoel=Math.round(e.n*(e.kaalMin+e.kaalMax)/2), kaalMax=Math.floor(e.n*e.kaalMax);
  shuffle(slots.filter(x=>LDS.some(l=>l.kaal&&l.niv===x.niv&&l.dom===x.dom))).slice(0,kaalDoel).forEach(x=>x.kaal=true);
  const items=[]; let kaal=0;
  const maak=id=>{ let it=maakItem(id,{trede:3,bron}); if(!['open','mc'].includes(it.vorm)) it=maakItem(id,{trede:3,vorm:VAST(it),bron}); return it };
  slots.forEach(x=>{ const lds=shuffle(LDS.filter(l=>l.niv===x.niv&&l.dom===x.dom&&!l.kort)).sort((a,b)=>x.kaal?(b.kaal?1:0)-(a.kaal?1:0):(b.ctx?1:0)-(a.ctx?1:0)); let gekozen=null;
    for(const ld of lds){ if(items.some(y=>y.ld===ld.id)&&!(x.kaal&&ld.kaal&&items.filter(y=>y.ld===ld.id).length<2)) continue; let it; try{ it=maak(ld.id) }catch(err){ continue }
      if(!x.kaal&&isKaal(it)) continue; gekozen=it; break }
    if(!gekozen&&lds.length){ try{ gekozen=maak(lds[0].id) }catch(err){} }
    if(gekozen){ if(isKaal(gekozen)) kaal++; if(!e.rm) gekozen.rm=false; items.push(gekozen) } });
  return geenDrieMc(shuffle(items),bron);
}
function startOefentoets(id){
  const e=EXAMENS.find(x=>x.id===id); const items=e.verdeling?maakToetsVolgensWijzer(e,'toets'):maakToetsItems(e.niveaus,e.n,'toets',e.rm);
  SES={soort:'toets',oefentoets:e,titel:'Oefentoets '+e.naam,niv:Math.max(...e.niveaus),herk:null,items:zonderTweelingen(items),antw:[],res:[],i:0,n:items.length,start:Date.now(),eind:Date.now()+e.min*60000*(extraTijd()?1.5:1)};
  toetsKlokStart(); volgendeItem();
}
const REF_GRENS=70;   // eigen indicatiegrens per referentieniveau (geen officiële cesuur)
let toetsKlokTimer=null;
function toetsKlokStart(){ clearInterval(toetsKlokTimer); toetsKlokTimer=setInterval(toetsKlokTik,1000) }
function toetsKlokTik(){
  if(!SES||!SES.eind||scherm!=='quiz'){ clearInterval(toetsKlokTimer); return }   // gestopt of ander scherm: de klok stopt, er wordt niets bewaard (kwaliteitscontrole 1-1-2027)
  const rest=Math.max(0,SES.eind-Date.now()); const el=$('#toetsKlok');
  // De klok staat standaard verborgen (tijdsdruk kan rekenangst versterken); de leerling kan hem zelf tonen.
  // In de laatste 5 minuten is hij altijd zichtbaar.
  if(el){ const m=Math.floor(rest/60000), s=Math.floor(rest/1000)%60; const zien=S.klokZien||rest<5*60000; el.textContent=zien?`⏱ ${m}:${String(s).padStart(2,'0')}`:'⏱ Toon tijd'; el.title=zien?'Tik om de klok te verbergen':'Tik om de resterende tijd te zien'; el.classList.toggle('bijna',rest<5*60000) }
  if(rest<=0&&SES.soort==='toets'){ clearInterval(toetsKlokTimer); melding('De tijd is om.');
    // niet-gemaakte opgaven tellen als fout
    for(let i=SES.antw.length;i<SES.items.length;i++){ SES.antw.push({it:SES.items[i],res:{goed:false,gegeven:'(niet gemaakt)',juist:'',zeker:null}}); SES.res.push(false) }
    SES.i=SES.n; eindeToets() }
}
const _naRenderToets=naRender;
naRender=function(){ _naRenderToets(); try{ if(SES&&SES.eind&&SES.soort==='toets'){ const top=$('#qz .top'); if(top&&!$('#toetsKlok')) top.insertAdjacentHTML('beforeend','<button type="button" class="chip toetsklok" id="toetsKlok" onclick="S.klokZien=!S.klokZien;bewaar(false);toetsKlokTik()"></button>'); toetsKlokTik() } }catch(e){} };
const _eindeToetsGewoon=eindeToets;
eindeToets=function(){
  if(!SES||!SES.oefentoets&&!SES.meting) return _eindeToetsGewoon();
  clearInterval(toetsKlokTimer); oefenActief=false;
  const e=SES.oefentoets||SES.meting, per={};
  DOMEINEN.forEach(d=>{ const l=SES.antw.filter(a=>a.it.dom===d.id); if(l.length) per[d.id]=Math.round(100*l.filter(a=>a.res.goed).length/l.length) });
  const totaal=Math.round(100*SES.antw.filter(a=>a.res.goed).length/Math.max(1,SES.antw.length));
  const perRef={}; if(e.refNiv) Object.entries(e.refNiv).forEach(([n,ref])=>{ const l=SES.antw.filter(a=>a.it.niv===+n); if(l.length) perRef[ref]=Math.round(100*l.filter(a=>a.res.goed).length/l.length) });
  const soort=SES.meting?SES.meting.soort:'Oefentoets';
  const t={eid:eid(),tijd:Date.now(),soort,examen:e.id,niveau:SES.niv,totaal,perDomein:per,geslaagd:totaal>=DREMPEL,duurMin:Math.round((Date.now()-SES.start)/60000),terug:[]}; if(Object.keys(perRef).length) t.perRef=perRef;
  S.toetsen=S.toetsen.concat([t]); SES.antw.forEach(a=>{ if(a.it&&a.res.gegeven!=='(niet gemaakt)') verwerkStil(a.it,a.res) });
  event(Object.assign({t:'toets'},t)); bewaar();
  SES.uitslag=Object.assign({},t,{perDomein:per});
  const fout=SES.antw.filter(a=>!a.res.goed).length;
  if(SES.meting) return metingKlaar(t);
  go('uitslag',{html:`<div class="wrap smal"><div class="kaart mid"><span class="eyebrow" style="color:var(--knop)">Oefentoets ${esc(e.naam)}</span>
   <div class="cijfer ${totaal>=DREMPEL?'vold':''}">${totaal}%</div>
   <h2>${totaal>=80?'Sterk! Op dit niveau ben je klaar voor de echte toets.':totaal>=60?'Bijna. Oefen nog het onderdeel dat je lastig vindt.':'Nog even oefenen. Begin bij het onderdeel dat nog lastig is.'}</h2>
   <div style="text-align:left;margin:16px auto;max-width:420px">${Object.keys(per).map(d=>`<div class="minirij"><span>${DOM[d].kort}</span>${balk(per[d],DOM[d].k)}<b>${per[d]}%</b></div>`).join('')}</div>
   ${Object.keys(perRef).length?`<div style="text-align:left;margin:16px auto;max-width:420px"><span class="eyebrow">Per referentieniveau</span>${Object.entries(perRef).map(([r,x])=>`<div class="minirij"><span>${r}</span>${balk(x,'var(--knop)')}<b>${x}%</b></div>`).join('')}<p class="zacht klein">${perRef['1S']>=REF_GRENS?'Je beheerst 1F en zit op 1S-niveau.':perRef['1F']>=REF_GRENS?'Je beheerst 1F. Voor 1S valt nog wat te winnen.':'Oefen eerst verder op 1F-niveau.'} Dit is een indicatie: de echte doorstroomtoets maakt geen grens bekend, wij rekenen met ${REF_GRENS}% goed.</p></div>`:''}
   <p class="zacht">${SES.antw.length} opgaven in ${t.duurMin} minuten.</p>
   <div class="voet" style="justify-content:center">${fout?`<button class="knop" onclick="SES.ri=0;toonReview()">Bekijk je fouten</button>`:''}<button class="knop zacht" onclick="go('oefentoets')">Naar oefentoetsen</button></div></div></div>`});
};
