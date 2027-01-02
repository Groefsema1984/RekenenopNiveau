// ===== Leerdoelen, opgaven maken (uit generatoren), tonen en nakijken =====
// Een leerdoel heeft een generator gen(r) die nette getallen kiest. Elke opgave, spiegelvraag en toetsvraag
// wordt daaruit gemaakt met een seed; het antwoord wordt berekend (en in tools/controleer.js gecontroleerd).
const LD = {}; const LDS = [];
function L(def){
  def.rm = def.niv<=6 ? false : !!def.rm;               // rekenmachine uit op Niveau 1–6 (basisschool), daarna per leerdoel
  def.verwar = def.verwar||[];
  if(LD[def.id]) throw new Error('Dubbel leerdoel '+def.id);
  LD[def.id]=def; LDS.push(def); return def;
}
const ldsVan = (niv,dom,sub) => LDS.filter(l=>l.niv===niv&&(!dom||l.dom===dom)&&(!sub||l.sub===sub));
const subVan = (dom,id) => (SUBDOMEINEN[dom]||[]).find(s=>s.id===id)||{id,naam:id};
const eenheidVan = (ld,v) => typeof ld.eenheid==='function'?ld.eenheid(v):(ld.eenheid||'');
// eenheid bij precies 1: enkelvoud (1 week, niet 1 weken)
const ENKELVOUD = {weken:'week',minuten:'minuut',seconden:'seconde',dagen:'dag',jaren:'jaar',bezoeken:'bezoek',films:'film',personen:'persoon',flesjes:'flesje',hokjes:'hokje',stuks:'stuk',graden:'graad','graden onder nul':'graad onder nul',kinderen:'kind',bekers:'beker',zakken:'zak',dozen:'doos',pakken:'pak',keer:'keer',blokjes:'blokje'};
const antwTekst = (ld,v,x=ld.antw(v)) => { if(ld.toon) return ld.toon(x,v); let e=eenheidVan(ld,v); if(typeof x!=='number') return String(x); if(Math.abs(x)===1&&ENKELVOUD[e]) e=ENKELVOUD[e]; return e==='€'?eur(x):metDec(nl(x),rondDec(ld,v))+(e?(e==='%'||e==='°'?e:' '+e):'') };
// "Rond af op 1 decimaal" en het antwoord is heel: toon 32,0, niet 32 (grote ronde 22-12)
const rondDec = (ld,v) => { try{ const m=String(ld.vraag(v)).match(/[Rr]ond (?:je antwoord )?af op (?:(1|2|één|twee) decima|(tienden|honderdsten))/); return m?(/1|één|tienden/.test(m[1]||m[2])?1:2):0 }catch(e){ return 0 } };
const metDec = (s,d) => { if(!d||!/^[−-]?[\d.]+(,\d*)?$/.test(s)) return s; const h=(s.split(',')[1]||'').length; return h>=d?s:s+(h?'':',')+'0'.repeat(d-h) };

// welke vraagvormen kan dit leerdoel op trede 3?
// Nieuwe vormen groep 5-8 (10-12): kleuren in een strook, tikken op de getallenlijn, drie denkvragen en cijferen stap voor stap.
// Ze tellen twee keer mee, zodat ze ongeveer even vaak komen als de open vraag.
const DENKVORMEN=['kleur','tiklijn','kies2','nietbij','vergelijk','cijfer'];
const TIKVORMEN=['kleur','tiklijn','kies2','nietbij','vergelijk'];     // alleen tikken, geen typen: past ook bij de jongste leerlingen
function vormen(ld){
  const extra=DENKVORMEN.filter(k=>ld[k]).flatMap(k=>[k,k]);
  const v=[]; if(ld.opties) return ['mc'].concat(ld.sab?['sab']:[],ld.koppel?['koppel']:[],ld.v3?['v3']:[],extra);
  if(ld.antw) v.push('open','open'); if(ld.antw&&ld.fouten) v.push('mc');
  if(ld.sab) v.push('sab'); if(ld.tabel) v.push('tabel'); if(ld.volgorde&&ld.stappen) v.push('volgorde');
  if(ld.koppel) v.push('koppel'); if(ld.v3) v.push('v3');
  return v.concat(extra);
}

// Welke beeldtrede? De eerste 4 opgaven met plaatjes, tot 10 opgaven (en zolang het nog niet goed gaat) plaatje én som, daarna alleen de som.
// In toetsen altijd alleen de som: daar meten we wat het kind zelf kan.
function beeldStap(ld,bron){
  if(['toets','instap'].includes(bron)) return 3;
  const x=(typeof S!=='undefined'&&S&&S.ld&&S.ld[ld.id])||{n:0,b:0};
  if(x.n<4) return 1;
  if((x.n<10&&(x.b||0)<70)||(x.frij||0)>=2) return 2;
  return 3;
}

// ---------- opgave maken ----------
// opt: {vorm, trede, seed, bron:'oefen'|'spiegel'|'herhaal'|'toets'|'instap'}
// Getal-afleiders in balans (platformadvies 12-12, V1). Zonder sturing kwam het goede antwoord vaak in het midden
// (symmetrisch aanvullen: +1, -1, +2 ...) of juist altijd aan de rand (misconcepties aan één kant). Wie gokt op de vorm
// ("kies het middelste") scoort dan te hoog (Attali & Bar-Hillel 2003). We kiezen per vraag bij toeval hoeveel foute keuzes
// onder het goede antwoord liggen (0-3, dus de helft van de keren een uiterste, zoals bij toeval), houden misconcepties
// voorop zolang dat past (in 95% van de vragen staat er minstens één) en vullen aan met getallen aan de kant die nog nodig is. Past het niet (geen getal onder 1), dan
// zo dicht mogelijk bij het doel.
/* Eigen uitleg bij een opvul-keuze (ronde 1-1, keuring 16): eerst 10 keer / dubbel / helft, dan "bijna" alleen als het
   getal echt dichtbij ligt (hoogstens 1 stap of 20% ernaast), anders een neutrale zin. "Tel" alleen bij een leerdoel over tellen. */
function opvulUitleg(x,a,niv,stap,tellen,dec=2){
  const is=y=>Math.abs(x-rondaf(y,dec))<1e-9;   /* vergelijk met het afgeronde getal: 0,025 wordt 0,03 (keuring 16) */
  if(a&&is(a*10)) return niv<=3?'Dit is 10 keer te veel.':'Dit is 10 keer te groot. Kijk goed naar de nullen of de komma.';
  if(a&&is(a/10)) return niv<=3?'Dit is 10 keer te weinig.':'Dit is 10 keer te klein. Kijk goed naar de nullen of de komma.';
  if(a&&is(a*2)) return niv<=3?'Dit is twee keer te veel.':'Dit is twee keer zo veel als het antwoord. Telde je iets dubbel?';
  if(a&&is(a/2)) return niv<=3?'Dit is maar de helft.':'Dit is de helft van het antwoord. Vergat je een deel?';
  const r=a&&x?Math.max(Math.abs(x),Math.abs(a))/Math.min(Math.abs(x),Math.abs(a)):Infinity;
  const dicht=x*a>0&&r<=1.5+1e-9&&Math.abs(x-a)<=Math.max(stap||0,0.2*Math.abs(a))+1e-9;   /* en binnen een factor 1,5 */
  if(niv<=3) return dicht?(tellen?'Bijna. Tel nog een keer goed.':'Bijna. Kijk nog een keer goed.'):'Dat klopt niet. Kijk nog een keer goed.';
  return dicht?'Dit ligt dicht bij het antwoord. Reken rustig na.':'Dat klopt niet. Reken het nog een keer rustig na.';
}
function afleidersInBalans(misc,pool,a,r){
  const doel=r.int(0,3), uit=[]; let onder=0, boven=0;
  const past=x=>x[0]<a?onder<doel:boven<3-doel, neem=x=>{ uit.push(x); if(x[0]<a) onder++; else boven++ };
  for(const x of misc){ if(uit.length>=3) break; if(past(x)) neem(x) }
  for(const x of pool){ if(uit.length>=3) break; if(past(x)) neem(x) }
  for(const x of misc.concat(pool)){ if(uit.length>=3) break; if(!uit.includes(x)) neem(x) }
  return uit;
}
function maakItem(ldId,opt={}){
  const ld=LD[ldId]; const seed=opt.seed||nieuweSeed(); const r=RNG(seed); const v=ld.gen(r);
  const trede=opt.trede||3;
  let vorm=opt.vorm;
  if(!vorm){
    const blok=k=>typeof sjGeblokkeerd==='function'&&sjGeblokkeerd(ldId+'|'+k);
    if(trede===1&&ld.stappen&&!blok('faded1')) vorm='faded1';
    else if(trede<=2&&ld.stappen&&!blok('faded2')) vorm='faded2';
    else if(typeof invoerStap==='function'&&invoerStap(ld)==='tik'&&vormen(ld).some(x=>TIKVORMEN.includes(x)&&!blok(x))) vorm=RNG(seed+7).pick(vormen(ld).filter(x=>TIKVORMEN.includes(x)&&!blok(x)));
    else if(typeof invoerStap==='function'&&invoerStap(ld)==='tik'&&vormen(ld).includes('mc')&&!blok('mc')) vorm='mc';   // jonge leerlingen: eerst tikken, later typen
    else { let vs=vormen(ld); if(typeof sjabloonFilter==='function') vs=sjabloonFilter(ld,vs); vorm=vs[Math.floor(RNG(seed+7).f()*vs.length)] }
  }
  const it={ key:ldId+'#'+seed, ld:ldId, niv:ld.niv, dom:ld.dom, sub:ld.sub, seed, v, vorm, trede, bron:opt.bron||'oefen', rm:ld.rm, r:RNG(seed+99) };
  if(ld.proef&&typeof proefGroep==='function'){ const a=proefGroep(ldId,ld.proef); if(a){ it.proef={[ld.proef]:a}; it.pi=v&&v.proefItem&&vorm!=='volgorde'&&vorm!=='koppel'?1:0 } }   /* werkvormen meten; bij volgorde of koppel geen plaatje */
  it.vraag = ld.vraag?ld.vraag(v):'';
  if(['mc','nietbij','vergelijk','kies2'].includes(vorm)) it.vraag=keuzeOpdracht(it.vraag);   // bij keuzes niet "Schrijf" of "Vul in" (opdrachtscan 25-12)
  it.fig = ld.fig&&vorm!=='volgorde'&&vorm!=='koppel'?ld.fig(v):'';   // het plaatje hoort bij de vraag zelf, niet bij een tijdlijn of koppelvraag (25-12)
  if(!it.fig&&ld.fig&&vorm==='volgorde'&&/hieronder/.test(it.vraag)) it.fig=ld.fig(v);   /* vraagt de zin om het plaatje, dan blijft het staan (ronde 2-1) */   // het plaatje hoort bij de vraag zelf, niet bij een tijdlijn of koppelvraag (25-12)
  // Groep 3 en 4: van concreet naar abstract. Trede 1: alleen het plaatje (zonder som), trede 2: plaatje en som, trede 3: alleen de som.
  if(ld.beeld){ it.beeldStap=opt.beeldStap||beeldStap(ld,it.bron); const b=it.beeldStap<3?ld.beeld(v):'';
    if(b){ it.fig=b+it.fig; if(it.beeldStap===1&&ld.beeldVraag) it.vraag=ld.beeldVraag(v) } else it.beeldStap=3 }
  // Groep 5-8: bij breuken, procenten en verhoudingen eerst met een model (strook, dubbele getallenlijn of verhoudingstabel), daarna zonder.
  // Zelfde opbouw als de beeldtreden van groep 3-4. In toetsen nooit een model.
  if(ld.model&&['open','mc'].includes(vorm)&&!['toets','instap'].includes(it.bron)){
    const stap=opt.beeldStap||beeldStap(ld,it.bron);
    if(stap<3){ let m=null; try{ m=ld.model(v) }catch(e){} if(m){ const o=typeof m==='string'?{svg:m}:m; it.model=true;
      it.fig=`<div class="model modelplaatje"><span class="eyebrow">Model</span><div class="figuur">${o.svg}</div>${o.tekst?`<p class="klein zacht">${o.tekst}</p>`:''}</div>`+it.fig } } }
  if(ld.antw) it.antw = ld.antw(v);
  it.eenheid = eenheidVan(ld,v);
  if(vorm==='mc'){
    if(ld.opties){ const os=ld.opties(v).map((o,n)=>({n,t:o[0],goed:!!o[1],fb:o[2]||''})); it.opties=ld.vasteVolgorde?os:it.r.shuffle(os) }   // vasteVolgorde: knop A hoort bij plaatje A (ronde 27-12)
    else {
      // geen negatieve afleider als het antwoord positief is en negatieve getallen niet bij het leerdoel horen (−10 minuten, −5,67 uur)
      const f=(ld.fouten(v)||[]).filter(x=>typeof x[0]==='number'&&isFinite(x[0])&&Math.abs(x[0]-it.antw)>1e-9&&!(x[0]<0&&it.antw>0&&!ld.negatief)&&!((ld.kansMax||ld.maxAntw)&&(x[0]<0||x[0]>(ld.kansMax||ld.maxAntw)(v))));
      const uniek=[]; f.forEach(x=>{ if(!uniek.some(u=>Math.abs(u[0]-x[0])<1e-9)) uniek.push(x) });
      // te weinig misconcepties? vul aan met plausibele getallen (factor 10, of een stap ernaast)
      const a=it.antw, stap=Math.pow(10,Math.max(0,Math.floor(Math.log10(Math.abs(a)||1))-1))*(ld.dec===0?1:1);
      // op de basisschool (Niveau 1–6) bij een heel antwoord alleen hele getallen als opvulling: geen 0,2 knikkers in groep 3
      const heel=Number.isInteger(a)&&(ld.niv<=6||f.every(x=>Number.isInteger(x[0])));   // ook later: hele denkfouten = hele opvulling (geen −0,2 bij een exponent)
      // groep 3-5 (niveau 1-3) met kleine getallen: geen factor 10 (160 hokjes, 90 knikkers valt meteen af), maar bijna-goed
      const jongKlein=ld.niv<=3&&Math.abs(a)<100;
      const pool=[]; for(const x of (jongKlein?[a+stap,a-stap,a+2*stap,a-2*stap,...(a>=10?[a+10,a-10]:[]),a+3*stap,a-3*stap]:[...(ld.sub==='breuken'||ld.breukAntw?[]:[a*10,a/10]),a+stap,a-stap,a+2*stap,a*2,a-2*stap,a+3*stap,a/2,a-3*stap])){ const xr=rondaf(x,ld.dec??2); if(heel&&!Number.isInteger(xr)) continue; { const mx=ld.kansMax||ld.maxAntw; if(mx&&(xr<0||xr>mx(v))) continue; } /* kans of rooster: nooit onder 0 of boven het maximum, ook niet bij denkfouten (keuring 22-12) */ if((xr>0||a<=0)&&Math.abs(xr-a)>1e-9&&!uniek.concat(pool).some(u=>Math.abs(u[0]-xr)<1e-9||antwTekst(ld,v,u[0])===antwTekst(ld,v,xr))&&antwTekst(ld,v,xr)!==antwTekst(ld,v)) pool.push([xr,opvulUitleg(xr,a,ld.niv,heel?Math.max(1,stap):Math.pow(10,Math.floor(Math.log10(Math.abs(a)||1))-1),/\btel|turf/i.test((ld.naam||'')+' '+ld.id),ld.dec??2)]) }
      it.opties=it.r.shuffle([{n:0,t:antwTekst(ld,v),goed:true}].concat(afleidersInBalans(uniek,pool,a,it.r).map((x,j)=>({n:j+1,t:antwTekst(ld,v,x[0]),goed:false,fb:x[1]}))));
    }
  }
  if(vorm==='faded1'||vorm==='faded2'||vorm==='volgorde'){ it.stappen=ld.stappen(v) }
  if(vorm==='faded1'){ const w=ld.waarom?(typeof ld.waarom==='function'?ld.waarom(v):ld.waarom):foutAnalyseVraag(ld,v,it.r);
    it.check={vraag:w.vraag,opties:it.r.shuffle(w.opties.map((t,i)=>({t,goed:i===0})))} }
  if(vorm==='faded2'){ // één lege tussenstap: bij voorkeur niet de laatste
    // de waarde van de lege stap mag in geen latere stap staan (anders verklapt het scherm en de stem het antwoord)
    const lekt=i=>it.stappen.slice(i+1).some(t=>waardeIn(it.stappen[i][1],t[0])||cijfersIn(it.stappen[i][1],t[0]));
    // alleen een stap waarin het getal echt leeg gemaakt kan worden (niet "Onder: niets" of "past 8 keer … 8 × 25")
    const goedLeeg=i=>{ const s=it.stappen[i]; const t=leegStapTekst(s); return t.includes('…')&&!waardeIn(s[1],t) };
    const num=it.stappen.map((s,i)=>i).filter(i=>typeof it.stappen[i][1]==='number');
    const alle=num.filter(goedLeeg).length?num.filter(goedLeeg):num;
    const vraagT=String(it.vraag||'');
    const elders=i=>waardeIn(it.stappen[i][1],vraagT)||it.stappen.some((t,j)=>j!==i&&waardeIn(it.stappen[i][1],t[0])); // ook niet al in een eerdere stap (dan is invullen alleen overschrijven)
    const eerder=i=>it.stappen.slice(0,i).some(t=>waardeIn(it.stappen[i][1],t[0]));
    // voorkeur: waarde staat nergens anders; dan: niet al in een eerdere stap (latere stappen worden verborgen); dan: niet in een latere stap
    const kand=[alle.filter(i=>!elders(i)),alle.filter(i=>!eerder(i)),alle.filter(i=>!lekt(i)),alle].find(k=>k.length);
    const midden=kand.filter(i=>i<it.stappen.length-1);
    it.leeg = (midden.length&&it.r.f()<.7)?it.r.pick(midden):kand[kand.length-1];
    // ook verbergen als een latere stap het eindantwoord van de vraag toont (verklapper op scherm en in de stem)
    const eind=it.stappen.length?it.stappen[it.stappen.length-1][1]:null;
    const eindLekt=it.leeg<it.stappen.length-1&&typeof eind==='number'&&eind!==it.stappen[it.leeg][1]&&it.stappen.slice(it.leeg+1).some(t=>waardeIn(eind,t[0])||cijfersIn(eind,t[0]));
    it.verbergNa = lekt(it.leeg)||eindLekt; // stappen na de lege stap pas na het nakijken tonen
  }
  if(vorm==='volgorde'){ it.volg=it.r.shuffle(it.stappen.map((s,i)=>i)); const klaar=o=>it.volg.every((x,i)=>x===o[i]); if(klaar(it.stappen.map((s,i)=>i))||(ld.ookVolg||[]).some(klaar)) it.volg.reverse() }
  if(vorm==='sab'){ it.sab=ld.sab(v); if(typeof it.sab.juist==='number') it.antw=it.sab.juist } // sab kan eigen getallen hebben (enkelLenen): foutenlijst en toets tonen dan het goede antwoord
  if(vorm==='tabel'){ it.tab=ld.tabel(v); it.tab.leeg=it.tab.leeg.slice().sort((a,b)=>a[1]-b[1]||a[0]-b[0]) }
  if(vorm==='koppel'){ const k=ld.koppel(v,it.r); it.kvraag=k.vraag; it.paren=k.paren; it.rechts=it.r.shuffle(k.paren.map((p,i)=>i)) }
  if(vorm==='v3'){ const k=ld.v3(v); it.v3=k; it.v3volg=it.r.shuffle([0,1,2]) }
  if(ld.eenheden&&(vorm==='open')) it.eenheden=it.r.shuffle(ld.eenheden.slice());
  if(DENKVORMEN.includes(vorm)){ const k=ld[vorm](v); it[vorm]=k; it.vraag=k.vraag; it.fig=k.fig||'' }
  return it;
}
const spiegelVan = (it,bron='spiegel') => maakItem(it.ld,{trede:3,vorm:LD[it.ld].opties?'mc':(LD[it.ld].antw?'open':null),bron});

// ---------- tonen ----------
// Korte leeropdracht (alle niveaus): bij een nieuw leerdoel eerst uitleg met een uitgewerkt voorbeeld, daarna zelf proberen.
function leeropdrachtHtml(it){
  if(!it.leeropdracht) return ''; const ld=LD[it.ld]; let vb='';
  try{ const ex=maakItem(it.ld,{seed:it.seed+101,trede:3,vorm:ld.opties?'mc':'open',beeldStap:ld.beeld?2:undefined,bron:'voorbeeld'});
    if(!String(ex.vraag||'').trim()&&!ex.fig) throw 0; // geen bruikbaar voorbeeld: alleen de uitleg tonen
    const goed=ld.antw?antwTekst(ld,ex.v):((ex.opties||[]).find(o=>o.goed)||{}).t||'';
    const stp=ld.stappen&&ld.antw?`<ol class="stappen">${ld.stappen(ex.v).map(s=>`<li>${String(s[0]).replace(/\{\?\}/,s[1]!=null?antwTekst(ld,ex.v,s[1]):'')}</li>`).join('')}</ol>`:'';
    vb=`<p class="zacht klein">Kijk naar dit voorbeeld:</p><div class="vraag">${ex.vraag}</div>${ex.fig?`<div class="figuur">${ex.fig}</div>`:''}${stp}${goed?`<p><b>Het antwoord is ${goed}.</b></p>`:''}`;
  }catch(e){ vb='' }
  return `<div class="uitlegblok leeropdracht"><span class="eyebrow">Nieuw! Zo werkt het</span><p>${ld.uitleg}</p>${vb}${typeof filmBijNieuw==='function'?filmBijNieuw(it.ld):''}</div><p class="eyebrow">Nu jij!</p>`;
}
const TREDE_LABEL={faded1:'Voorbeeld',faded2:'Invulsom',open:'Zelf doen',mc:'Kies het goede antwoord',sab:'De Saboteur',tabel:'Verhoudingstabel',volgorde:'Zet in de goede volgorde',koppel:'Koppel',v3:'Drie antwoorden vergelijken',
  kleur:'Kleur in het model',tiklijn:'Tik op de getallenlijn',kies2:'Denkvraag: kies er twee',nietbij:'Denkvraag: wat hoort er niet bij?',vergelijk:'Denkvraag: zonder uitrekenen',cijfer:'Stap voor stap onder elkaar'};
// Contrast bij het uitgewerkte voorbeeld: naast de goede aanpak ook de meest gemaakte denkfout laten zien (goed én fout voorbeeld vergelijken).
function contrastHtml(it){
  try{ const ld=LD[it.ld]; if(!ld.fouten||it.antw==null) return ''; const f=ld.fouten(it.v).find(x=>x&&isFinite(x[0])&&!zelfde(x[0],it.antw,1e-9)&&x[1]); if(!f) return '';
    return `<div class="contrast"><span class="eyebrow">Zo gaat het vaak mis</span><p>Iemand anders komt uit op <b>${antwTekst(ld,it.v,f[0])}</b>. ${f[1]}</p></div>` }catch(e){ return '' }
}
const NEGSTAP={}; // kan deze stap (soort, niet waarde) negatief zijn? Zo verklapt de +/−-knop het teken niet (checkronde 17-12)
function stapKanNeg(ld,i){ const k=ld.id+'|'+i; if(k in NEGSTAP) return NEGSTAP[k]; let ja=false; for(let s=1;s<=60&&!ja;s++){ try{ const v=ld.gen(RNG(s*7919)); const st=ld.stappen&&ld.stappen(v); if(st&&st[i]&&typeof st[i][1]==='number'&&st[i][1]<0) ja=true }catch(e){} } return NEGSTAP[k]=ja }
function invoerVak(id,e,extra='',neg=false,breukIn=false){
  const pre=e==='€'?'<span class="eh">€</span>':''; const post=e&&e!=='€'?`<span class="eh">${esc(e)}</span>`:'';
  // negatieve getallen: het cijfertoetsenbord van de iPad heeft geen minteken, dus een eigen knop (blinde controle 16, 14-12)
  const min=neg?`<button type="button" class="minknop" onclick="minTik('${id}')" aria-label="Minteken ervoor of weg" title="Plus of min">+/−</button>`:''; // +/−: een wisselknop, geen vast minteken (checkronde 17-12)
  // breuk als antwoord: het iPad-toetsenbord heeft geen breukstreep
  const br=breukIn?`<button type="button" class="minknop breukknop" onclick="tekenTik('${id}','/')" aria-label="Breukstreep">/</button><button type="button" class="minknop spatieknop" onclick="spatieTik('${id}')" aria-label="Spatie">spatie</button>`:''; // telefoon-cijferbord heeft geen spatie (gemengd getal 1 1/2)
  // hoe typ je een breuk of gemengd getal? (melding 25-12: "1/1/2" werd fout gerekend)
  const tip=breukIn?'<p class="invoertip">Typ een breuk met de schuine streep (/). Bij een heel getal met een breuk zet je er een spatie tussen.</p>':'';
  return `<div class="reken">${min}${pre}<input type="text" id="${id}" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Jouw antwoord${e?' in '+esc(e):''}" ${extra}>${post}${br}</div>${tip}`;
}
/* Onleesbare invoer (geen getal): uitleg hoe het wel moet. indienen() keurt zo'n antwoord niet, de leerling past het aan. */
function onleesbaarTekst(w,it){
  w=String(w||'').trim(); const ld=it&&LD[it.ld]; const breuk=ld&&(ld.sub==='breuken'||ld.breukAntw||/\//.test(w));
  const m=w.match(/^(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)$/);
  if(m) return `Bedoel je <b class="vrij">${m[1]} ${m[2]}/${m[3]}</b>? Zet dan een spatie tussen ${m[1]} en ${m[2]}/${m[3]}.`;
  if(breuk) return 'Typ een breuk met de schuine streep (/), zoals teller/noemer. Bij een heel getal met een breuk zet je er een spatie tussen.';
  return '';
}
/* Waarde van de invoer. Bij een schaalvraag ("Vul in: 1 : …", ld.schaalIn) telt ook "1 : 10000" of "1 op 10000" (keuring 25-12). */
/* Vraagt de opdracht om één vorm, dan eerst een melding bij de andere vorm (keuring 25-12, R6): "als breuk" -> geen kommagetal, "als kommagetal" -> geen breuk. */
/* Woord of eenheid achter het getal (ronde 28-12): "7 m" bij een vraag in cm en "12 niet" mogen niet stil goed tellen. */
const EENH_SOORT={mm:'l',cm:'l',dm:'l',m:'l',dam:'l',hm:'l',km:'l',mg:'g',g:'g',kg:'g',ton:'g',ml:'v',cl:'v',dl:'v',l:'v',hl:'v','mm²':'a','cm²':'a','dm²':'a','m²':'a','km²':'a',ha:'a',are:'a','mm³':'i','cm³':'i','dm³':'i','m³':'i',sec:'t',min:'t',uur:'t',dag:'t',week:'t',maand:'t',jaar:'t',euro:'e',cent:'e','km/u':'s','m/s':'s'};
const EENH_WOORD={meter:'m',millimeter:'mm',centimeter:'cm',decimeter:'dm',kilometer:'km',gram:'g',kilo:'kg',kilogram:'kg',milligram:'mg',liter:'l',milliliter:'ml',centiliter:'cl',deciliter:'dl',hectoliter:'hl',seconde:'sec',seconden:'sec',s:'sec',minuut:'min',minuten:'min',uren:'uur',u:'uur',dagen:'dag',weken:'week',maanden:'maand',jaren:'jaar',hectare:'ha','€':'euro',eur:'euro',euros:'euro',centen:'cent'};
const eenhNorm=u=>{ u=String(u||'').toLowerCase().replace(/2$/,'²').replace(/3$/,'³').replace(/'s$/,'s'); return EENH_WOORD[u]||u };
const STAART_OK=/^(stuks?|keer|x|procent|graden|punten?|personen|mensen|kinderen|leerlingen|euro's)$/i;
function staartMelding(w,it){
  w=String(w||'').trim(); const m=w.match(/^[€\s-]*[\d.,\s\/½¼¾]*\d\s*([a-zA-Z²³µ][a-zA-Z²³\/'0-9]*(?:\s+[a-zA-Z][a-zA-Z']*)*)\s*$/); if(!m) return '';
  const eig=it?String((it.vorm==='sab'?((it.sab&&it.sab.eenheid)??it.eenheid):it.vorm==='open'?it.eenheid:'')||'').trim():'';   /* eigen eenheid van de vraag (ronde 1-1): die telt altijd */
  const staart=m[1].trim().toLowerCase().replace(/^(km|kilometer)\s+per\s+uur$/,'km/u').replace(/^(m|meter)\s+per\s+seconde$/,'m/s').replace(/^vierkante\s+(milli|centi|deci|kilo)?meter$/,(x,p)=>({milli:'mm',centi:'cm',deci:'dm',kilo:'km'}[p]||'m')+'²').replace(/^kubieke\s+(milli|centi|deci)?meter$/,(x,p)=>({milli:'mm',centi:'cm',deci:'dm'}[p]||'m')+'³'), woorden=staart.split(/\s+/);
  if(eig&&(staart===eig.toLowerCase()||eenhNorm(staart)===eenhNorm(eig))) return '';
  if(woorden.some(x=>/^(niet|geen|nee|ja|ok[eé]?|of|en|ongeveer|denk|weet)$/.test(x))) return 'Typ alleen het getal, met de eenheid als die erbij hoort.';
  const q=String((it&&it.vraag)||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ');
  if(woorden.length>2) return 'Typ alleen het getal, met de eenheid als die erbij hoort.';
  const u=eenhNorm(woorden[0]);
  if(EENH_SOORT[u]){
    if(eig==='%') return 'De vraag vraagt om procenten. Typ alleen het getal.';   /* "100 euro" bij procenten (ronde 2-1) */
    if(woorden.length>1&&!STAART_OK.test(woorden[1])&&!new RegExp('\\b'+woorden[1].slice(0,4),'i').test(q)) return 'Typ alleen het getal, met de eenheid als die erbij hoort.';
    const e2=eenhNorm(eig.toLowerCase());
    if(EENH_SOORT[e2]){ if(u===e2) return ''; return `Je typte <b>${esc(woorden[0])}</b>, maar de vraag vraagt om <b>${esc(e2==='euro'?'euro':e2==='sec'?'seconden':e2==='min'?'minuten':eig)}</b>. Reken om, of typ alleen het getal.` }
    const inVraag=[...q.matchAll(/(?:^|[\s(\d])(km\/u|m\/s|[a-zA-Z]+[²³]?)(?=[\s.,?:;)!]|$)/g)].map(x=>eenhNorm(x[1])).filter(x=>EENH_SOORT[x]);
    const zin=(q.replace(/([.?!:])\s+/g,'$1\n').split('\n').filter(z=>/\?|…/.test(z)).pop()||'');
    const gevr=[...zin.matchAll(/(?:hoeveel|in|op|per|aantal|=\s*…?)\s+(km\/u|m\/s|[a-zA-Z]+[²³]?)/gi)].map(x=>eenhNorm(x[1])).filter(x=>EENH_SOORT[x]);
    const zinEenh=[...zin.matchAll(/(?:…|\.\.\.|\?)\s*(km\/u|m\/s|[a-zA-Z]+[²³]?)(?=[\s.,?:;)!]|$)/g)].map(x=>eenhNorm(x[1])).filter(x=>EENH_SOORT[x]);
    const doel=(gevr.find(x=>EENH_SOORT[x]===EENH_SOORT[u])||zinEenh.find(x=>EENH_SOORT[x]===EENH_SOORT[u]));
    if(doel&&doel!==u&&!(doel==='euro'&&u==='euro')) return `Je typte <b class="vrij">${esc(woorden[0])}</b>, maar de vraag vraagt om <b>${esc(doel==='euro'?'euro':doel==='sec'?'seconden':doel==='min'?'minuten':doel)}</b>. Reken om, of typ alleen het getal.`;
    const hv=[...zin.matchAll(/hoeveel\s+(km\/u|m\/s|[a-zA-Z]+[²³]?)/gi)].map(x=>eenhNorm(x[1])).filter(x=>EENH_SOORT[x]);
    if(!doel&&hv.length&&!hv.includes(u)) return `Je typte <b class="vrij">${esc(woorden[0])}</b>, maar de vraag vraagt om <b>${esc(hv[0]==='sec'?'seconden':hv[0]==='min'?'minuten':hv[0])}</b>. Typ alleen het getal.`;
    if(!doel&&!inVraag.includes(u)&&inVraag.some(x=>EENH_SOORT[x]===EENH_SOORT[u])) return `Je typte <b class="vrij">${esc(woorden[0])}</b>. Die eenheid staat niet in de vraag. Kijk welke eenheid er gevraagd wordt, of typ alleen het getal.`;
    return '';
  }
  if(woorden.every(x=>STAART_OK.test(x)||(x.length>=3&&new RegExp('\\b'+x.slice(0,Math.min(4,x.length)),'i').test(q)))) return '';
  if(typeof getalUitWoord==='function'&&getalUitWoord(w)!=null) return '';
  return 'Typ alleen het getal, met de eenheid als die erbij hoort.';
}
function vakWaarde(w){   /* een vakje in tabel of cijferen: "acht" telt als 8, "16 niet" telt niet als 16 (ronde 2-1) */
  const n=typeof getalUitWoord==='function'?getalUitWoord(w):null; return n!=null?n:/\b(niet|geen|of)\b/i.test(String(w||''))?NaN:parseGetal(w) }
function vormMelding(w,it){
  if(!it) return ''; if(['open','faded2','sab'].includes(it.vorm)){ const sm=staartMelding(w,it); if(sm) return sm }
  if(it.vorm!=='open') return ''; const q=String(it.vraag||'').replace(/<[^>]+>/g,' '); w=String(w||'').trim();
  if(/als breuk/i.test(q)&&/[.,]\d/.test(w)&&!/\//.test(w)) return 'Schrijf je antwoord als breuk, met de schuine streep (/).';
  if(/als kommagetal/i.test(q)&&/\//.test(w)) return 'Schrijf je antwoord als kommagetal, met een komma.';
  return '';
}
/* Opdracht passend bij keuzes: "Schrijf X als kommagetal." wordt "Welk kommagetal is X?", "Vul in: 1 : …" wordt "Kies: 1 : …". */
function keuzeOpdracht(q){
  return String(q)
    .replace(/Schrijf (.+?) als kommagetal\./,'Welk kommagetal is $1?')
    .replace(/Schrijf (?:dat|het) als kommagetal\./,'Welk kommagetal is dat?')
    .replace(/Schrijf (?:dat|het) als gewoon getal\./,'Welk gewoon getal is dat?')
    .replace(/Schrijf dit getal helemaal uit \(zonder het woord (\w+)\)\./,'Welk getal is dit, helemaal uitgeschreven zonder het woord $1?')
    .replace(/^Schrijf als één macht van (\d+):/,'Je schrijft dit als één macht van $1:')
    .replace(/Reken uit en schrijf als breuk:/,'Reken uit en kies de breuk:')
    .replace(/Reken uit en schrijf in wetenschappelijke notatie:/,'Reken uit in wetenschappelijke notatie:')
    .replace(/Vul in: /g,'Kies: ');
}
function invoerWaarde(w,it){ const ld=it&&LD[it.ld];
  if(ld&&ld.datumMaand){ const d=String(w||'').trim().match(/^(\d{1,2})\s*[\/-]\s*(\d{1,2})$/); if(d) return +d[2]===ld.datumMaand(it.v)?+d[1]:-1 }   /* datum als 21/10 of 21-10 (ronde 27-12) */
  const m=ld&&ld.schaalIn&&String(w||'').trim().match(/^1\s*(?::|op)\s*(.+)$/i); return parseGetal(m?m[1]:w) }
function tekenTik(id,t){ const i=document.getElementById(id); if(!i||(typeof Q!=='undefined'&&Q.klaar)) return; if(!i.value.includes(t)) i.value+=t; i.dispatchEvent(new Event('input',{bubbles:true})); i.focus() }
function spatieTik(id){ const i=document.getElementById(id); if(!i||(typeof Q!=='undefined'&&Q.klaar)) return; if(!/ $/.test(i.value)&&i.value.trim()!=='') i.value=i.value.trim()+' '; i.dispatchEvent(new Event('input',{bubbles:true})); i.focus() }
function minTik(id){ const i=document.getElementById(id); if(!i||(typeof Q!=='undefined'&&Q.klaar)) return; i.value=/^[−-]/.test(i.value)?i.value.replace(/^[−-]\s*/,''):'−'+i.value; i.dispatchEvent(new Event('input',{bubbles:true})); i.focus() }
// enkelvoud bij 1: "1 graad", "1 stuk", "er zit er al 1 in" (figuurkeuring 22-12)
const enkelvoud = h => h.replace(/(^|[^\d.,])([−-]?1) graden\b/g,'$1$2 graad').replace(/(^|[^\d.,])1 stukken\b/g,(m,p)=>p+'1 stuk').replace(/zitten er al 1 in\b/g,'zit er al 1 in');
function itemHtml(it){ return enkelvoud(itemHtml0(it)) }
function itemHtml0(it){
  const ld=LD[it.ld]; let h=''; const neg=ld.sub==='negatief'||!!ld.negatief; const breukIn=x=>(ld.sub==='breuken'||ld.breukAntw)&&typeof x==='number'&&!Number.isInteger(x)&&!ld.dec2&&!ld.geenBreuk;
  const vraag=`<div class="vraag">${it.vraag}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}`;
  switch(it.vorm){
    case 'open':
      h=vraag;
      if(it.eenheden) h+=`<div class="reken"><input type="text" id="antw" inputmode="decimal" autocomplete="off"><select id="eenh" style="max-width:130px"><option value="">eenheid</option>${it.eenheden.map(e=>`<option>${esc(e)}</option>`).join('')}</select></div>`;
      else h+=invoerVak('antw',it.eenheid,'',neg,breukIn(it.antw));
      break;
    case 'mc':
      h=vraag+`<div class="opties">${it.opties.map((o,i)=>`<button class="optie" data-i="${i}" onclick="kiesOptie(${i})"><span class="l">${rekenLabels(vraag,it.opties)[i]}</span><span>${o.t}</span></button>`).join('')}</div>`;
      break;
    case 'faded1':
      h=`<div class="uitlegblok"><span class="eyebrow">Zo werkt het</span><p>${ld.uitleg}</p>${modelHtml(it)||vormModel(it)}</div>`+vraag+
        `<ol class="stappen">${it.stappen.map(s=>`<li>${s[0]}</li>`).join('')}</ol>`+contrastHtml(it)+
        `<div class="checkvraag"><b>Checkvraag</b> <span class="zacht klein">(mag, hoeft niet)</span>: ${esc(it.check.vraag)}</div><div class="opties">${it.check.opties.map((o,i)=>`<button class="optie" data-i="${i}" onclick="kiesOptie(${i})"><span class="l">${'ABC'[i]}</span><span>${esc(o.t)}</span></button>`).join('')}</div>`;
      break;
    case 'faded2':
      h=vraag+`<ol class="stappen">${it.stappen.filter((s,i)=>!(it.verbergNa&&i>it.leeg)).map((s,i)=>i===it.leeg?`<li class="leegstap">${s[2]?leegStapTekst(s).replace(new RegExp('…\\s*'+String(s[2]).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}])','u'),'…'):leegStapTekst(s)}<div style="margin-top:8px">${invoerVak('antw',s[2]||'','',neg&&stapKanNeg(ld,it.leeg),breukIn(s[1]))}</div></li>`:`<li>${s[0]}</li>`).join('')}</ol><p class="zacht klein">Vul de lege stap in.</p>`;
      break;
    case 'sab':
      h=`<div class="vraag">${it.sab.intro||it.vraag}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}<p class="zacht">Eén stap bevat een denkfout. Tik op de foute stap en verbeter hem.</p>`+
        `<div class="sabstappen">${it.sab.stappen.map((s,i)=>`<button class="sabstap" data-i="${i}" onclick="kiesSab(${i})"><span class="nr">${i+1}</span><span>${s}</span></button>`).join('')}</div>`+
        `<div id="sabverb" hidden><label class="label">${esc(it.sab.vraag||'Wat is het juiste antwoord?')}</label>${invoerVak('antw',it.sab.eenheid??it.eenheid,'',neg)}</div>`;
      break;
    case 'tabel':
      h=vraag+`<div class="tabelwrap">${vtabelHtml(it.tab.kop,it.tab.rijen.map((c,ci)=>c.map((x,ri)=>it.tab.leeg.some(l=>l[0]===ci&&l[1]===ri)?null:x)),true)}</div><p class="zacht klein">Vul de lege vakjes in.</p>`;
      break;
    case 'volgorde':
      h=vraag+`<p class="zacht">Tik de stappen aan in de goede volgorde.${LD[it.ld].volgTip?' '+LD[it.ld].volgTip:''}</p><div class="volgorde" id="volgBron">${it.volg.map(i=>`<button class="vstap" data-i="${i}" onclick="tikVolg(${i})">${it.stappen[i][0]}</button>`).join('')}</div><ol class="stappen" id="volgDoel"></ol><button class="knop zacht klein" onclick="wisVolg()">Opnieuw</button>`;
      break;
    case 'koppel':
      h=`<div class="vraag">${it.kvraag}</div><p class="zacht">${koppelUitleg(koppelKoppen(it))}</p><div class="koppelgrid"><div><div class="kopkop">${koppelKoppen(it)[0]}</div>${it.paren.map((p,i)=>`<button class="kp links" data-i="${i}" onclick="tikKop('l',${i})">${p[0]}</button>`).join('')}</div><div><div class="kopkop">${koppelKoppen(it)[1]}</div>${it.rechts.map(i=>`<button class="kp rechts" data-i="${i}" onclick="tikKop('r',${i})">${it.paren[i][1]}</button>`).join('')}</div></div>`;
      break;
    case 'kleur': { const k=it.kleur;
      h=vraag+`<div class="kleurstrook" id="kleurstrook"><div class="strook">${Array.from({length:k.n},(_,i)=>`<button class="svak" data-i="${i}" onclick="tikKleur(${i})" aria-label="Stuk ${i+1}"></button>`).join('')}</div>${k.schaal?`<div class="strookschaal">${k.schaal.map(x=>`<span>${x}</span>`).join('')}</div>`:''}</div><p class="zacht klein">Tik op een stuk om het te kleuren. Nog een keer tikken maakt het weer wit.</p>`;
      break; }
    case 'tiklijn': { const t=it.tiklijn; let st='';
      for(let k=0;k<=t.n;k++){ const lab=t.labels[k]; st+=`<i class="${lab!=null?'groot':''}" style="left:${100*k/t.n}%">${lab!=null?`<span>${lab}</span>`:''}</i>` }
      h=vraag+`<div class="tlijn" id="tlijn" tabindex="0" role="slider" aria-label="Getallenlijn: tik waar het getal staat" onpointerdown="tikLijn(event)" onkeydown="tikLijnToets(event)"><div class="tas"></div>${st}<b class="tpunt" id="tpunt" hidden>▼</b><b class="tpunt goed" id="tgoed" hidden>▲</b></div><p class="zacht klein">Tik op de lijn. Je mag nog verschuiven tot je kiest.</p>`;
      break; }
    case 'kies2':
      h=vraag+`<div class="opties tegels">${it.kies2.getallen.map((g,i)=>`<button class="optie tegel" data-i="${i}" onclick="tikKies2(${i})">${g.t}</button>`).join('')}</div><p class="zacht klein">Tik twee getallen aan.</p>`;
      break;
    case 'nietbij':
      h=vraag+`<div class="opties tegels twee">${it.nietbij.kaarten.map((k,i)=>`<button class="optie tegel" data-i="${i}" onclick="kiesOptie(${i})">${k}</button>`).join('')}</div>`;
      break;
    case 'vergelijk': { const g=it.vergelijk;
      h=vraag+`<div class="vgl"><div class="vkaart"><span class="eyebrow">Links</span><b>${g.links}</b></div><div class="vkaart"><span class="eyebrow">Rechts</span><b>${g.rechts}</b></div></div><div class="opties tegels drie">${VGL_KEUZES.map((t,i)=>`<button class="optie tegel" data-i="${i}" onclick="kiesOptie(${i})">${t}</button>`).join('')}</div>`;
      break; }
    case 'cijfer':
      h=vraag+`<div class="cijferblok">${it.cijfer.html}</div><p class="zacht klein">${it.cijfer.tip||'Vul elk vakje in.'}</p>`;
      break;
    case 'v3':
      h=`<div class="vraag">${it.v3.vraag}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}<label class="label">Stap 1 · Schrijf kort hoe jij het aanpakt</label><textarea id="eigen" rows="3" placeholder="Mijn aanpak…"></textarea><div id="v3deel2" hidden></div>`;
      break;
  }
  return h;
}

// ---------- interactie per vorm (houdt de keuze bij in Q.keuze) ----------
let Q=null; // {it, keuze, ...}
function kiesOptie(i){ if(Q.klaar) return; Q.keuze=i; $$('.optie').forEach(b=>b.classList.toggle('kies',+b.dataset.i===i)) }
function kiesSab(i){ if(Q.klaar) return; Q.sabStap=i; $$('.sabstap').forEach(b=>b.classList.toggle('kies',+b.dataset.i===i)); const v=$('#sabverb'); v.hidden=false; setTimeout(()=>$('#antw').focus(),50) }
function tikVolg(i){ if(Q.klaar) return; Q.volg=Q.volg||[]; if(Q.volg.includes(i)) return; Q.volg.push(i); $(`.vstap[data-i="${i}"]`).disabled=true; $('#volgDoel').insertAdjacentHTML('beforeend',`<li>${Q.it.stappen[i][0]}</li>`) }
function wisVolg(){ if(Q.klaar) return; Q.volg=[]; $$('.vstap').forEach(b=>b.disabled=false); $('#volgDoel').innerHTML='' }
function tikKop(kant,i){
  if(Q.klaar) return; Q.paar=Q.paar||{};
  if(kant==='l'){ Q.links=i; $$('.kp.links').forEach(b=>b.classList.toggle('kies',+b.dataset.i===i)); return }
  if(Q.links==null) return;
  for(const k in Q.paar) if(Q.paar[k]===i) delete Q.paar[k];
  Q.paar[Q.links]=i; Q.links=null; tekenKoppel();
}
// Koppelvragen (Sander 25-12): op een telefoon staan de twee rijtjes onder elkaar, dus elk rijtje krijgt een kopje
// ("Oorzaak" / "Gevolg"), gehaald uit de vraag "Koppel elke oorzaak aan het gevolg." Lukt dat niet, dan algemene kopjes.
function kopUitVraag(v){ const s=String(v||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  /* de laatste zin die met Koppel begint, ook midden in de vraag (keuring 16 SR31) */
  const m=[...s.matchAll(/(?:^|[.!?] )Koppel (?:elke?|iedere?|het|de|alle) (.+?) aan (?:het |de |een |haar |zijn |hun )?(.+?)(?=[.(?]|$)/gi)].pop(); if(!m) return null;
  const kort=x=>{ x=x.replace(/^(?:goede|juiste|bijbehorende) /i,'').split(/ (?:die|dat|waar|waarin|over|op|in|van|met|bij|voor|om|en) /)[0].trim();
    return x&&x.split(' ').length<=3&&!/^(?:wat|wie|hoe|waar|welke?)\b/i.test(x)?x[0].toUpperCase()+x.slice(1):null };
  const l=kort(m[1]), r=kort(m[2]); return l?[l,r||'Hoort erbij']:null }
function koppelKoppen(it){ if(it.kop) return it.kop; return (typeof kopTitels==='function'?kopTitels(it):null)||kopUitVraag(it.kvraag)||['Kies eerst','Hoort erbij'] }
function koppelUitleg(k){ return k[0]==='Kies eerst'?'Tik eerst iets aan. Tik dan wat erbij hoort.':`Tik eerst iets aan bij <b>${k[0]}</b>. Tik dan wat erbij hoort.` }
// elk paar: eigen kleur én hetzelfde cijfer in beide vakjes (ook voor wie kleuren slecht ziet); geen groen of rood, dat is goed/fout
const KOPPEL_KLEUR=['#B35F00','#1B6FB0','#6F4FC9','#B0287A','#7A4E22','#0C1D48'];
function zonderHtmlKp(b){ const c=b.cloneNode(true); c.querySelectorAll('.kb').forEach(x=>x.remove()); return c.textContent.trim() }   /* alleen het paarcijfer weg, niet de getallen van het antwoord (keuring 16 SR30) */
function tekenKoppel(){
  const kl=KOPPEL_KLEUR;
  $$('.kp').forEach(b=>{b.style.borderColor='';b.classList.remove('kies');b.querySelector('.kb')?.remove();b.removeAttribute('aria-label')});
  Object.entries(Q.paar).forEach(([l,r],n)=>{ const c=kl[+l%kl.length]; const bl=$(`.kp.links[data-i="${l}"]`), br=$(`.kp.rechts[data-i="${r}"]`); [bl,br].forEach(b=>{b.style.borderColor=c;b.insertAdjacentHTML('afterbegin',`<i class="kb" style="background:${c}" aria-hidden="true">${+l+1}</i>`)}); bl.setAttribute('aria-label',zonderHtmlKp(bl)+', paar '+(+l+1)); br.setAttribute('aria-label',zonderHtmlKp(br)+', paar '+(+l+1)) });
}

// --- nieuwe vormen: kleuren, tikken op de getallenlijn, twee kiezen, cijferen ---
const VGL_KEUZES=['Links is groter','Ze zijn even groot','Rechts is groter'];
function tikKleur(i){ if(Q.klaar) return; Q.aan=Q.aan||[]; Q.aan=Q.aan.includes(i)?Q.aan.filter(x=>x!==i):Q.aan.concat([i]); $$('#kleurstrook .svak').forEach(b=>b.classList.toggle('aan',Q.aan.includes(+b.dataset.i))) }
function zetLijnPunt(id,p){ const e=$('#'+id); if(!e) return; e.hidden=false; e.style.left=(100*Math.max(0,Math.min(1,p)))+'%' }
function tikLijn(e){ if(Q.klaar) return; const l=$('#tlijn'); const r=l.getBoundingClientRect(); const p=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)); const t=Q.it.tiklijn;
  Q.tx=t.a+p*(t.b-t.a); zetLijnPunt('tpunt',p);
  if(!Q.lijnSleep){ Q.lijnSleep=true; const mv=ev=>{ if(!Q.klaar&&(ev.buttons||ev.pointerType==='touch')) tikLijn(ev) }; l.addEventListener('pointermove',mv); try{ l.setPointerCapture(e.pointerId) }catch(x){} } }
function tikLijnToets(e){ if(Q.klaar||!['ArrowLeft','ArrowRight'].includes(e.key)) return; e.preventDefault(); const t=Q.it.tiklijn, d=(t.b-t.a)/(t.n*4);
  Q.tx=Math.max(t.a,Math.min(t.b,(Q.tx??(t.a+t.b)/2)+(e.key==='ArrowRight'?d:-d))); zetLijnPunt('tpunt',(Q.tx-t.a)/(t.b-t.a)) }
function tikKies2(i){ if(Q.klaar) return; Q.k2=Q.k2||[]; if(Q.k2.includes(i)) Q.k2=Q.k2.filter(x=>x!==i); else { Q.k2.push(i); if(Q.k2.length>2) Q.k2.shift() }
  $$('.tegel').forEach(b=>b.classList.toggle('kies',Q.k2.includes(+b.dataset.i))) }
// cijferen: één vakje per cijfer (of per regel); na een cijfer door naar het volgende vakje
function cvak(i,breed=false){ return `<input type="text" class="cvak${breed?' breed':''}" data-i="${i}" inputmode="numeric" autocomplete="off" ${breed?'':'maxlength="1"'} aria-label="Vakje ${i+1}" oninput="cvakVerder(this)">` }
function cvakVerder(el){ if(el.classList.contains('breed')||el.value.length<1) return; const n=$(`.cvak[data-i="${+el.dataset.i+1}"]`); if(n&&!n.value) n.focus() }

// is er iets ingevuld? (voordat Zeker/Twijfel werkt)
function heeftAntwoord(){
  const it=Q.it;
  switch(it.vorm){
    case 'mc': case 'faded1': return Q.keuze!=null;
    case 'open': case 'faded2': return ($('#antw').value.trim()!=='') && (!it.eenheden||$('#eenh').value);
    case 'sab': return Q.sabStap!=null && $('#antw').value.trim()!=='';
    case 'tabel': return $$('.tvak').every(x=>x.value.trim()!=='');
    case 'volgorde': return (Q.volg||[]).length===it.stappen.length;
    case 'koppel': return Object.keys(Q.paar||{}).length===it.paren.length;
    case 'v3': return true;
    case 'kleur': return (Q.aan||[]).length>0;
    case 'tiklijn': return Q.tx!=null;
    case 'kies2': return (Q.k2||[]).length===2;
    case 'nietbij': case 'vergelijk': return Q.keuze!=null;
    case 'cijfer': return $$('.cvak').every(x=>x.value.trim()!=='');
  }
  return true;
}
const zelfde = (a,b,tol=1e-6) => typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<=tol+1e-9*Math.abs(b);

// nakijken → {goed, gegeven, juist, fb (html), misconceptie}
function nakijk(){
  const it=Q.it, ld=LD[it.ld]; const tol=typeof ld.tol==='function'?ld.tol(it.v):(ld.tol||1e-6); let goed=false, gegeven='', fb='', mis='', juistX=null;
  switch(it.vorm){
    case 'open': {
      const x=(v=>isNaN(v)&&getalUitWoord($('#antw').value)!=null&&!GETAL_IN_LETTERS.test(String(it.vraag||''))?getalUitWoord($('#antw').value):v)(invoerWaarde($('#antw').value,it)) /* vijf = 5 */; gegeven=$('#antw').value+(it.eenheden?' '+$('#eenh').value:'');
      goed=zelfde(x,it.antw,tol)||(typeof ld.ookGoed==='function'&&ld.ookGoed(it.v).some(y=>zelfde(x,y,1e-6)));   /* ook goed: met π = 3,14 of met de afgeronde tussenstap (ronde 2-1) */
      if(goed&&it.eenheden&&$('#eenh').value!==it.eenheid){ goed=false; fb=`Het getal klopt, maar de eenheid niet. Het moet <b>${esc(it.eenheid)}</b> zijn.`; mis='eenheid' }
      if(!goed&&!fb&&isNaN(x)) fb=onleesbaarTekst($('#antw').value,it)||'Vul een getal in. Je mag een komma of een punt gebruiken.';
      if(!goed&&!fb&&ld.fouten){ const m=ld.fouten(it.v).find(f=>zelfde(x,f[0],tol)); if(m){ fb=m[1]; mis=m[2]||'misconceptie' } }
      if(!goed&&!fb&&ld.afronding&&zelfde(rondaf(x,0),rondaf(it.antw,0),.5)) fb='Je zit er dichtbij. Let op het afronden.';
      break; }
    case 'mc': case 'faded1': {
      const o=(it.vorm==='mc'?it.opties:it.check.opties)[Q.keuze]; goed=o.goed; gegeven=o.t.replace(/<[^>]+>/g,'');
      if(!goed){ fb=o.fb||''; mis=o.fb?'misconceptie':'' }
      $$('.optie').forEach((b,i)=>{ const oo=(it.vorm==='mc'?it.opties:it.check.opties)[i]; if(oo.goed) b.classList.add('goed'); else if(i===Q.keuze) b.classList.add('fout') });
      break; }
    case 'faded2': {
      const s=it.stappen[it.leeg]; const x=(v=>isNaN(v)&&getalUitWoord($('#antw').value)!=null&&!GETAL_IN_LETTERS.test(String(it.vraag||''))?getalUitWoord($('#antw').value):v)(invoerWaarde($('#antw').value,it)) /* vijf = 5 */; gegeven=$('#antw').value; const laatste=it.leeg===it.stappen.length-1||zelfde(s[1],it.antw); goed=zelfde(x,s[1],laatste?tol:Math.min(tol,Math.max(.0005,Math.abs(s[1])*.001)));
      if(!goed) fb=`In deze stap hoort <b>${nl(s[1])}</b>.`;
      break; }
    case 'sab': {
      const x=(v=>isNaN(v)&&getalUitWoord($('#antw').value)!=null&&!GETAL_IN_LETTERS.test(String(it.vraag||''))?getalUitWoord($('#antw').value):v)(invoerWaarde($('#antw').value,it)) /* vijf = 5 */; const stapGoed=Q.sabStap===it.sab.fout; const dp=(String(it.sab.juist).split('.')[1]||'').length, dpX=(String(x).split('.')[1]||'').length; const valGoed=zelfde(x,it.sab.juist,tol)||(x!==null&&dp<=2&&dpX>=dp+2&&!/€|euro/i.test(JSON.stringify(it.sab)+String(it.vraag||''))&&zelfde(rondaf(x,dp),it.sab.juist,1e-6));   /* afronden telt alleen bij een lang exact antwoord, nooit bij geld (ronde 28-12) */ // exact antwoord telt ook als de afronding klopt
      gegeven='stap '+(Q.sabStap+1)+': '+$('#antw').value; goed=stapGoed&&valGoed;
      $$('.sabstap').forEach((b,i)=>{ if(i===it.sab.fout) b.classList.add('goed'); else if(i===Q.sabStap) b.classList.add('fout') });
      if(!stapGoed) fb=`De denkfout zit in stap ${it.sab.fout+1}. ${it.sab.uitleg} Het goede antwoord is <b>${nl(it.sab.juist)}</b>.`;
      else if(!valGoed) fb=`Goed gezien: stap ${it.sab.fout+1} is fout. ${it.sab.uitleg} Maar je verbetering klopt nog niet. Het goede antwoord is <b>${nl(it.sab.juist)}</b>.`;   /* keuring 16, 25-12 */
      else fb=it.sab.uitleg;
      break; }
    case 'tabel': {
      const vakken=$$('.tvak'); let alle=true; const lijst=it.tab.leeg.map(([c,r])=>it.tab.rijen[c][r]);
      vakken.forEach((x,i)=>{ const ok=zelfde(vakWaarde(x.value),lijst[i],tol); x.classList.add(ok?'goed':'fout'); if(!ok) alle=false });
      goed=alle; gegeven=vakken.map(x=>x.value).join(' | ');
      if(!goed) fb='Niet alle vakjes kloppen. De goede waarden: '+lijst.map(x=>nl(x)).join(', ')+'.';
      break; }
    case 'volgorde': {
      goed=Q.volg.every((x,i)=>x===i)||(ld.ookVolg||[]).some(o=>Q.volg.every((x,i)=>x===o[i]));   /* ook een andere goede volgorde (ronde 2-1) */
      gegeven=Q.volg.map(x=>x+1).join('-');
      if(!goed) fb='De goede volgorde staat hieronder in de uitwerking.';
      break; }
    case 'koppel': {
      goed=it.paren.every((p,i)=>Q.paar[i]===i); gegeven=JSON.stringify(Q.paar);
      $$('.kp.links').forEach(b=>{ const i=+b.dataset.i; b.classList.add(Q.paar[i]===i?'goed':'fout') });
      if(!goed){ fb='Goede paren: '+it.paren.map(p=>`${p[0]} ↔ ${p[1]}`).join(' · '); const w=it.paren.filter((p,i)=>Q.paar[i]!==i&&p[2]).map(p=>p[2]); if(w.length) fb+='<br>'+w.join(' ') }
      break; }
    case 'kleur': { const k=it.kleur, n=(Q.aan||[]).length; goed=n===k.doel; gegeven=`${n} van de ${k.n} stukken`; juistX=`${k.doel} van de ${k.n} stukken`;
      $('#kleurstrook').classList.add(goed?'goed':'fout'); if(!goed) fb=`Je kleurde ${n} van de ${k.n} stukken. ${k.uitleg}`; else fb=k.uitleg;
      break; }
    case 'tiklijn': { const t=it.tiklijn; goed=Math.abs(Q.tx-t.doel)<=t.tol+1e-9; gegeven='ongeveer '+nl(rondaf(Q.tx,t.dec??2)); juistX=t.doelTekst;
      $('#tpunt').classList.add(goed?'goed':'fout'); if(!goed){ zetLijnPunt('tgoed',(t.doel-t.a)/(t.b-t.a)); fb=t.uitleg }
      break; }
    case 'kies2': { const k=it.kies2, g=Q.k2.map(i=>k.getallen[i]); const som=g[0].w+g[1].w; goed=Math.abs(som-k.doel)<1e-9;
      gegeven=g.map(x=>x.t).join(' en '); juistX=k.paar.map(i=>k.getallen[i].t).join(' en ');
      $$('.tegel').forEach(b=>{ const i=+b.dataset.i; if(k.paar.includes(i)) b.classList.add('goed'); else if(Q.k2.includes(i)) b.classList.add('fout') });
      fb=goed?k.uitleg:`${g[0].t} + ${g[1].t} = ${k.toon(som)}. Dat is ${som>k.doel?'meer':'minder'} dan ${k.toon(k.doel)}. ${k.uitleg}`; if(!goed&&k.mis&&Math.abs(som-k.mis[0])<1e-9){ fb=`${g[0].t} + ${g[1].t} = ${k.toon(som)}. ${k.mis[1]} ${k.uitleg}`; mis='misconceptie' }
      break; }
    case 'nietbij': { const k=it.nietbij; goed=Q.keuze===k.fout; gegeven=String(k.kaarten[Q.keuze]).replace(/<[^>]+>/g,''); juistX=String(k.kaarten[k.fout]).replace(/<[^>]+>/g,'');
      $$('.tegel').forEach(b=>{ const i=+b.dataset.i; if(i===k.fout) b.classList.add('goed'); else if(i===Q.keuze) b.classList.add('fout') }); fb=k.uitleg;
      break; }
    case 'vergelijk': { const k=it.vergelijk; goed=Q.keuze===k.juist; gegeven=VGL_KEUZES[Q.keuze]; juistX=VGL_KEUZES[k.juist];
      $$('.tegel').forEach(b=>{ const i=+b.dataset.i; if(i===k.juist) b.classList.add('goed'); else if(i===Q.keuze) b.classList.add('fout') }); fb=k.reden;
      break; }
    case 'cijfer': { const k=it.cijfer, vak=$$('.cvak'); let eerste=-1;
      vak.forEach(x=>{ const i=+x.dataset.i, ok=zelfde(vakWaarde(x.value),k.velden[i].juist,1e-9); x.classList.add(ok?'goed':'fout'); if(!ok&&(eerste<0||i<eerste)) eerste=i });
      goed=eerste<0; gegeven=vak.sort((a,b)=>a.dataset.i-b.dataset.i).map(x=>x.value).join(' '); juistX=k.juist;
      if(!goed){ fb=`<b>Hier ging het mis:</b> ${k.velden[eerste].uitleg}`; mis=k.velden[eerste].mis||'' }
      break; }
  }
  if(juistX!=null) return {goed,gegeven,juist:juistX,fb,mis};
  const juist = it.vorm==='sab'?antwTekstVrij(it.sab.juist,it.sab.eenheid??it.eenheid):it.vorm==='faded2'?nl(it.stappen[it.leeg][1]):(it.vorm==='mc'||it.vorm==='faded1')?((it.vorm==='mc'?it.opties:it.check.opties).find(o=>o.goed).t.replace(/<[^>]+>/g,'')):(it.antw!=null?antwTekst(ld,it.v):'');
  return {goed,gegeven,juist,fb,mis};
}
const antwTekstVrij=(x,e)=> e==='€'?eur(x):nl(x)+(e?(e==='%'?'%':' '+e):'');

// uitwerking van een opgave (stappen) en andere uitleg
// Invulsom: in de lege stap mag de uitkomst niet al staan (ronde 7: bij 2 van de 3 invulsommen stond hij er wel).
// Haal het getal na het laatste = of ≈ weg; staat er geen =, dan het laatste voorkomen van het getal.
function cijfersIn(x,tekst){ // zelfde cijfers met een andere komma of als macht: 4136 in "€ 41,36", 11 in "10¹¹" (checkronde 17-12)
  if(typeof x!=='number'||!isFinite(x)||Math.abs(x)<10) return false;
  const c=String(rondaf(Math.abs(x),4)).replace('.','').replace(/^0+/,''); if(c.length<2) return false;
  const t=String(tekst).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,m=>' '+[...m].map(k=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(k)).join('')+' ').replace(/(\d)[.,](?=\d)/g,'$1').replace(/<[^>]+>/g,' ');
  return new RegExp('(^|\\D)0*'+c+'(\\D|$)').test(t);
}
function waardeIn(x,tekst){ // staat getal x (als 7, 7,00, € 7 of 70 cent) los in de tekst?
  if(typeof x!=='number') return false;
  const kand=[...new Set([eur(x,true).slice(2),eur(x).slice(2),nl(x),x<1&&x>0?nl(rondaf(x*100,2))+' cent':null].filter(Boolean))];
  const w='('+kand.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')';
  return new RegExp('(^|[^\\d,.])'+w+'(?![\\d]|,\\d)').test(String(tekst).replace(/<[^>]*>/g,' '));
}
function leegStapTekst(s){
  const t=String(s[0]).replace(/\{\?\}|…|\.\.\./,''); if(typeof s[1]!=='number') return t;
  const x=s[1], kand=[...new Set([eur(x,true).slice(2),eur(x).slice(2),nl(x),x<1&&x>0?nl(rondaf(x*100,2))+' cent':null].filter(Boolean))].sort((a,b)=>b.length-a.length);
  const w='('+kand.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')';
  const re=new RegExp('(^|[^\\d,.])'+w+'(?![\\d]|,\\d)(?![\\s\\S]*(^|[^\\d,.])'+w+'(?![\\d]|,\\d))');
  const leeg=u=>u.replace(re,'$1…');
  const i=Math.max(t.lastIndexOf('='),t.lastIndexOf('≈'));
  if(i>=0){ const staart=t.slice(i+1); if(re.test(staart)) return t.slice(0,i+1)+leeg(staart);
    if(!re.test(t)) return t.slice(0,i+1)+' …' }   // getal staat vóór het = (bijv. 6 × 2 = 12 met 2 in te vullen): dat getal weghalen
  return re.test(t)?leeg(t):t;
}
function uitwerkingHtml(it){ return enkelvoud(uitwerkingHtml0(it)) }   /* 1 graad, 1 stuk: ook in de uitleg (ronde 1-1) */
function uitwerkingHtml0(it){
  const ld=LD[it.ld]; if(it.vorm==='sab') return `<ol class="stappen klein">${(it.sab.goed||[]).map(s=>`<li>${s}</li>`).join('')}</ol>`;
  if(!ld.stappen) return '';
  return `<ol class="stappen klein">${ld.stappen(it.v).map(s=>`<li>${s[0].replace(/\{\?\}/,s[1]!=null?nl(s[1]):'')}</li>`).join('')}</ol>`;
}
// in het uitgewerkte voorbeeld: het plaatje uit de andere uitleg (strook, balk, getallenlijn) als model
function vormModel(it){ const ld=LD[it.ld]; if(!ld.anders) return ''; let a; try{ a=ld.anders(it.v) }catch(e){ return '' } return a&&a.svg?`<div class="model"><span class="eyebrow">Model</span><div class="figuur">${a.svg}</div></div>`:'' }
// extra model bij de uitleg: een dubbele getallenlijn uit de verhoudingstabel van het leerdoel
function modelHtml(it){
  const ld=LD[it.ld]; if(!ld.tabel) return '';
  let t; try{ t=ld.tabel(it.v) }catch(e){ return '' }
  if(!t||!t.rijen||t.rijen.length<2||t.rijen[0].length!==2||!t.rijen.every(c=>typeof c[0]==='number'&&c[0]>=0)) return '';
  const kol=t.rijen.slice().sort((a,b)=>a[0]-b[0]);
  return `<div class="model"><span class="eyebrow">Model: dubbele getallenlijn</span><div class="figuur">${FIG.dubbel(t.kop,kol)}</div><p class="klein zacht">Boven en onder horen bij elkaar. Wat je boven doet (× of :), doe je ook onder.</p></div>`;
}
function andersHtml(it){ return enkelvoud(andersHtml0(it)) }   /* 1 graad, 1 stuk: ook in de uitleg (ronde 1-1) */
function andersHtml0(it){
  const ld=LD[it.ld]; if(!ld.anders) return typeof document!=='undefined'&&document.querySelector('#qbody .modelsteun')?'':`<p>${ld.uitleg}</p>`;   // de regel staat al boven de vraag: niet twee keer dezelfde tekst (melding Engels 27-12)
  const a=ld.anders(it.v); const o=typeof a==='string'?{tekst:a}:a;
  if(o.tekst===ld.uitleg&&!o.svg&&!o.tabel) return typeof document!=='undefined'&&document.querySelector('#qbody .modelsteun')?'':`<p>${ld.uitleg}</p>`;   // anders = uitleg: zelfde regel als zonder anders (keuring 16 r2)
  return `<p>${o.tekst}</p>${o.svg?`<div class="figuur">${o.svg}</div>`:''}${o.tabel?`<div class="tabelwrap">${vtabelHtml(o.tabel.kop,o.tabel.rijen)}</div>`:''}${o.svg?'':modelHtml(it)}`;
}
// Zelfuitleg bij het uitgewerkte voorbeeld: "Een klasgenoot kwam op X. Wat ging er mis?"
// De leerling koppelt een fout antwoord aan de denkfout erachter (uit fouten(v) van het leerdoel).
function foutAnalyseVraag(ld,v,r){
  const schoon=t=>String(t||'').replace(/<[^>]+>/g,'').trim();
  let f=[]; try{ f=(ld.fouten?ld.fouten(v):[]).filter(x=>typeof x[0]==='number'&&isFinite(x[0])&&schoon(x[1])) }catch(e){}
  const juist=ld.antw?ld.antw(v):null;
  f=f.filter((x,i)=>!zelfde(x[0],juist)&&f.findIndex(y=>schoon(y[1])===schoon(x[1]))===i);
  if(!f.length) return {vraag:'Welke stap uit de uitwerking is het belangrijkst om niet te vergeten?',opties:[schoon(ld.stappen(v).slice(-2)[0][0]).slice(0,120),'Het antwoord netjes afronden op hele getallen.','De getallen uit de vraag optellen.']};
  /* niet de denkfout die al in het rode vak 'Zo gaat het vaak mis' staat: dan staat het antwoord al in beeld (ronde 1-1) */
  let c=null; try{ c=(ld.fouten(v)||[]).find(x=>x&&isFinite(x[0])&&!zelfde(x[0],juist,1e-9)&&x[1]) }catch(e){}
  if(c){ const rest=f.filter(x=>schoon(x[1])!==schoon(c[1])); if(!rest.length) return {vraag:'Welke stap uit de uitwerking is het belangrijkst om niet te vergeten?',opties:[schoon(ld.stappen(v).slice(-2)[0][0]).slice(0,120),'Het antwoord netjes afronden op hele getallen.','De getallen uit de vraag optellen.']}; f=rest }
  const k=r.pick(f); const eh=typeof ld.eenheid==='string'?ld.eenheid:'';
  const waarde=eh==='€'?eur(k[0]):nl(rondaf(k[0],Math.abs(k[0])<1?4:2))+(eh&&eh!=='€'?(eh==='%'||eh==='°'?'':' ')+eh:'');
  const andere=f.filter(x=>x!==k).map(x=>schoon(x[1]));
  const vul=['Er ging niets mis: dat antwoord is ook goed.','Je mag het antwoord alleen schatten, dus het maakt niet uit.','Er is alleen een tikfout gemaakt bij het overschrijven.'];
  return {vraag:`Stel: je komt bij deze opgave op ${waarde}. Welke denkfout heb je dan gemaakt?`,opties:[schoon(k[1])].concat(andere.slice(0,2)).concat(vul).slice(0,3)};
}

/* Keuzeletters (keuring 16, 27-12; gelijk in de zes motorvakken). Staan er losse letters in het plaatje (svg-tekst), in een
   tabelcel of in de keuzes zelf ("Toren C", "B", "Land A"), dan krijgen de keuzeknoppen cijfers, zodat knop A nooit "Toren C" is. */
function keuzeLabels(html, opties){
  /* Keuzeletters A-F botsen niet met letters die in de vraag of de keuzes al iets betekenen (keuring 16 punt 6, 27-12):
     een letter in de tekening of een tabel, "woord + losse letter" (Standpunt A, Tekst B, Land C, Spreker A, "A:"),
     of een keuze met een losse letter ("B, want", "Alleen A klopt"). Dan cijfers. Het Engelse lidwoord ("A dog") telt niet. */
  const h=String(html||''), kaal=t=>String(t==null?'':t).replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ');
  const los=/^\s*(?:[A-F]|(?![Vv]itamines?\s)[\p{L}]+\s+[A-F])\s*$/u;
  const naamLetter=/(?:^|[^\p{L}])(?![Vv]itamines?\s)[\p{L}]{3,}\s+[A-F](?![\p{L}\p{N}'’-])/u;
  const losInZin=/^\s*(?:[B-F]|A(?=\s*[,.:;)!?]|\s+(?:en|of|klopt|kloppen|is|zijn|want|heeft|zegt)\b))(?=\s*$|[\s,.:;)!?])/u;   // keuze begint met een losse letter
  const dubbelpunt=/(?:^|\s)[A-F]:/;
  if(/<svg[\s\S]*>\s*[A-F]\s*<\/text>/.test(h)) return '123456';
  if(/<t[dh][^>]*>\s*(?:[\p{L}]+\s+)?[A-F]\s*<\/t[dh]>/u.test(h)) return '123456';
  const tekst=kaal(h); if(naamLetter.test(tekst)||dubbelpunt.test(tekst)) return '123456';
  if(Array.isArray(opties)&&opties.some(o=>{ const t=kaal(o&&o.t!==undefined?o.t:o); return los.test(t)||losInZin.test(t)||naamLetter.test(t)||dubbelpunt.test(t) })) return '123456';
  return 'ABCDEF';
}
function rekenLabels(html,opties){
  /* Rekenen: botsen de keuzeletters en zijn de keuzes zelf getallen, dan P-U in plaats van cijfers (ronde 28-12: knop 3 met antwoord 6) */
  const l=keuzeLabels(html,opties); if(l!=='123456') return l;
  const kaal=t=>String(t==null?'':t).replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ');
  const getalKeus=Array.isArray(opties)&&opties.length&&opties.every(o=>/^[\s€−\-\d.,\/:%²³a-z]*\d[\s€\d.,\/:%²³a-z]*$/.test(kaal(o&&o.t!==undefined?o.t:o).trim()));
  const PU=/<text[^>]*>\s*[P-U]\s*<\/text>|<t[dh][^>]*>\s*(?:[\p{L}]+\s+)?[P-U]\s*<\/t[dh]>|(?:^|[^\p{L}])[\p{L}]{3,}\s+[P-U](?![\p{L}\p{N}])/u;
  return getalKeus&&!PU.test(String(html||''))&&!PU.test(kaal(html))?'PQRSTU':l;
}
