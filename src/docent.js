// Niveau ten opzichte van het leerjaar (rekenexpert 14-12): niveau = groep - 2; 5 richting 1F, 6 richting 1S,
// 7-8 vo-niveau (richting 2F), 9-12 havo/vwo (richting 3F). Boven of onder pas bij een heel niveau verschil.
// Nooit "heeft 1S gehaald" of "loopt achter": de app oefent, het is geen referentietoets.
function leerjaarTekst(niv,groep){
  const n=Math.floor(+niv); if(!(n>=1)) return '';
  const wat=n<=6?'niveau groep '+(n+2)+(n===5?' (richting 1F)':n===6?' (richting 1S)':''):n<=8?'vo-niveau (richting 2F)':'havo/vwo-niveau (richting 3F)';
  // alleen bij een gewone groep ("groep 6", "groep 6B") vergelijken met het leerjaar; een plusgroep of gemengde groep ("Plusgroep 1S groep 7-8") niet
  const m=String(groep||'').trim().match(/^groep\s*([3-8])[a-z]?$/i); let rel='';
  if(m){ const v=n-(+m[1]-2); rel=v>=1?'boven het leerjaar':v<=-1?'onder het leerjaar':'op het leerjaar'; }
  return 'Oefent op '+wat+(rel?' · '+rel:'');
}
// ===== Docentendashboard: klassenoverzicht, leerlingdetail, hardnekkige fouten, klasinstellingen en export =====
let DOC={code:'',data:null,klas:''};
function metStaat(st,f){ const oud=S; S=Object.assign(nieuweStaat(),st); try{ return f() } finally { S=oud } }

SCHERMEN.docentLogin=function(){
  if(gsMaster()&&gsMasterCode()&&serverModus()&&!DOC.data&&!DOC.masterBezig){ DOC.masterBezig=true; setTimeout(()=>masterIn(gsMasterCode(),true),0) }
  return `<div class="wrap" style="max-width:520px"><div class="kaart"><span class="eyebrow" style="color:var(--knop)">Docent</span><h2 style="margin:6px 0 10px">Docentendashboard</h2>
   ${serverModus()?`<label class="label">Docentcode</label><input type="password" id="dCode" autocomplete="off" autocapitalize="off" onkeydown="if(event.key==='Enter')docentIn()"><div class="voet"><button class="knop vol" onclick="docentIn()">Inloggen</button></div>`:
   `<p class="zacht">Alleen op dit apparaat: er is nog geen server ingesteld. Je ziet alleen de leerling op dit apparaat.</p><div class="voet"><button class="knop vol" onclick="docentLokaal()">Bekijk leerling op dit apparaat</button></div>
   <label class="label">Ontwikkelaarscode</label><input type="password" id="dCode" autocomplete="off" autocapitalize="off" onkeydown="if(event.key==='Enter')docentIn()"><div class="voet"><button class="knop zacht" onclick="docentIn()">Ontgrendel</button></div>`}
   <div class="voet" style="justify-content:flex-start"><button class="terug" onclick="go(S&&S.naam?'home':'inloggen')">← Terug</button></div></div></div>`;
};
async function docentIn(){
  let code=$('#dCode')?$('#dCode').value.trim():''; if(!code) return;
  if(/^demo$/i.test(code)) return docentDemo();
  // schoolpilot: docentcodes beginnen met de letters van de school (KU-D…); de beheerder logt in met KU:eigen-code
  const bh=code.match(/^([A-Za-z]{2}):(.+)$/); const p=pilotVan(code);
  if(bh&&p) code=bh[2].trim();
  if(p&&!p.url){ melding('De pilot van '+esc(p.school)+' is nog niet gekoppeld aan een server.'); return }
  if(!p&&await gsMasterIn(code)) return masterIn(gsMasterCode(),false);
  const srv=p?p.url:'';
  // de oude Google-server is uit: alleen docentcodes van het scholenplatform (met de letters van de school, zoals KU-) werken nog
  if(!srv&&!DATA_ENDPOINT_URL){ melding('Deze docentcode kennen we niet. Een docentcode van school begint met de letters van je school, zoals KU-.'); return }
  try{ DOC.srv=srv; const j=await api('overzicht',{docentcode:code}); DOC.code=code; DOC.data=j; DOC.klas=''; DOC.dossier=null; go('docent'); laadDossier() }catch(e){ DOC.srv=''; melding(esc(e.message)) }
}
// ---------- demo voor een presentatie: verzonnen leerlingen, niets naar een server ----------
function docentDemo(){
  let z=11; const rnd=()=>(z=(z*9301+49297)%233280)/233280; const kl=SCHOOL?['groep 3','groep 4','groep 5','groep 6','groep 7','groep 8']:['groep 5','groep 6']; const L=[];
  const t=PILOT_TEKENS_DEMO, kc=()=>Array.from({length:4},()=>t[Math.floor(rnd()*t.length)]).join('');
  kl.forEach(k=>{ const g=+k.split(' ')[1]; for(let i=1;i<=26;i++){ const nr=String(i).padStart(2,'0'), niv=Math.max(1,Math.min(8,g-2+Math.round((rnd()-.45)*3))), pc=()=>Math.round(25+rnd()*72);
    const sig=rnd()<.12?[{tijd:Date.now()-36e5,tekst:'vastgelopen · Niveau '+niv+' · 30% goed'}]:[];
    L.push({'Leerling-ID':`G${g}-${nr}`,'Naam':`Groep ${g} nr ${nr}`,'Klas':k,'Herstelcode':`${SCHOOL||'KU'}-${kc()}-${kc()}`,'Laatst gezien':Date.now()-Math.floor(rnd()*6)*864e5-Math.floor(rnd()*8)*36e5,'Huidig niveau':niv,'Hoogst ontgrendeld':niv,
      'Oefentijd totaal (min)':Math.round(60+rnd()*400),'Oefentijd deze week (min)':Math.round(rnd()*75),'Opgaven gemaakt':Math.round(40+rnd()*700),'Getallen %':pc(),'Verhoudingen %':pc(),'Meten en meetkunde %':pc(),'Verbanden %':pc(),
      'Open fouten':Math.round(rnd()*12),'Zeker én fout (open)':Math.round(rnd()*4),'Toetsen geslaagd':Math.round(rnd()*2),Signalen:sig}); const l=L[L.length-1], ie=demoIep(l); if(ie.length) l.IEP=ie[ie.length-1] } });
  // Verzonnen dossier voor de demo: Rekenen volgt het niveau hierboven, Taal en Begrijpend lezen liggen er een beetje omheen.
  const vakDemo=(n0)=>({n:Math.max(1,Math.min(8,n0)),p:Math.round(rnd()*95),od:Math.round(3+rnd()*30)});
  DOC.dossier={klassen:kl,leerlingen:L.map(l=>{ const g=+l.Klas.split(' ')[1], niv=l['Huidig niveau'], v={rekenen:vakDemo(niv),taal:vakDemo(niv+Math.round((rnd()-.5)*2)),lezen:vakDemo(g-2+Math.round((rnd()-.6)*2))};
    if(g>=5&&rnd()<.6) v.engels=vakDemo(g-4+Math.round(rnd())); if(rnd()<.5) v.topo=vakDemo(g-2); return {nummer:+l['Leerling-ID'].slice(-2),klas:l.Klas,vakken:v} })}; demoHist(DOC.dossier);
  // verzonnen denkfouten voor de demo: een paar leerlingen per groep per denkfout
  DOC.data_topmisc=MISCONCEPTIES.slice(0,5).map((m,i)=>{ const wie=L.filter(()=>rnd()<.12-.015*i).map(l=>({id:l['Leerling-ID'],naam:l.Naam,keer:1+Math.floor(rnd()*4)}));
    return {naam:m.naam,keer:wie.reduce((a,w)=>a+w.keer,0),zeker:Math.floor(wie.length/3),leerlingen:wie.length,wie,leerdoelen:LDS.filter(l=>l.niv>=3&&l.niv<=5&&l.dom===(i<2?'V':'G')).slice(i,i+2).map(l=>l.id)} }).filter(t=>t.wie.length);
  DOC.code='DEMO'; DOC.srv=''; DOC.klas=''; DOC.data={klassen:kl,leerlingen:L,topfouten:[],klasinst:{},lokaal:true,demo:true,iep:true,beheerder:true,pilot:{prefix:SCHOOL||'KU',school:SCHOOL&&PILOTS[SCHOOL]?PILOTS[SCHOOL].school:'Demoschool',eind:''}}; DOC.data.topmisc=DOC.data_topmisc; delete DOC.data_topmisc; DOC.data.topmiscWeken={week:rNuWeek(),vorige:DOC.data.topmisc,deze:DOC.data.topmisc.map(t=>Object.assign({},t,{wie:t.wie.filter(()=>rnd()<.35)}))}; go('docent');
}
const PILOT_TEKENS_DEMO='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function demoCodes(){ return {codes:DOC.data.leerlingen.map(l=>({code:l.Herstelcode,groep:+l.Klas.split(' ')[1],nr:+l['Leerling-ID'].slice(-2),status:'in gebruik',id:l['Leerling-ID']})),pilot:DOC.data.pilot} }
// ---------- schoolpilot: codekaartjes, code vervangen, gegevens wissen ----------
async function docCodes(){ try{ const j=DOC.data.demo?demoCodes():await api('codes',{docentcode:DOC.code}); DOC.codes=j.codes; DOC.codesOpPapier=!!j.opPapier; DOC.codesPilot=j.pilot||DOC.data.pilot; if(!DOC.kaartGroep||!j.codes.some(c=>c.groep===DOC.kaartGroep)) DOC.kaartGroep=(j.codes[0]||{}).groep; go('codekaarten') }catch(e){ melding(esc(e.message)) } }
async function docExtraCode(){ const g=DOC.kaartGroep; if(DOC.data.demo){ melding('In de demo kun je geen codes maken.'); return }
  if(!confirm('Een extra code maken voor groep '+g+'?')) return;
  try{ const j=await api('extracode',{docentcode:DOC.code,groep:g}); melding('Nieuwe code voor groep '+g+', nummer '+j.nr+': <b>'+esc(j.code)+'</b>',12000); docCodes() }catch(e){ melding(esc(e.message)) } }
async function docVervang(id){ if(DOC.data.demo) return melding('In de demo kan dit niet.');
  if(!confirm('Een nieuwe code maken voor '+id+'? De oude code werkt dan niet meer. De voortgang blijft bewaard.')) return;
  try{ const j=await api('vervangcode',{docentcode:DOC.code,id}); melding('Nieuwe code: <b>'+esc(j.code)+'</b>. Schrijf hem op een nieuw kaartje.',15000); docentLeerling(id) }catch(e){ melding(esc(e.message)) } }
async function docWis(id){ if(DOC.data.demo) return melding('In de demo kan dit niet.');
  if(!confirm('Alle gegevens van '+id+' definitief wissen? Dit kan niet ongedaan worden gemaakt. De code werkt daarna niet meer.')) return;
  try{ await api('wis',{docentcode:DOC.code,id}); melding('De gegevens zijn gewist.'); docentVernieuw() }catch(e){ melding(esc(e.message)) } }
function pilotLink(prefix){ const p=PILOTS[prefix]; const basis=location.origin+location.pathname.replace(/index\.html$/,'').replace(/[^/]+\/$/,m=>p&&m===p.pad+'/'?'':m); return p&&p.pad?basis+p.pad+'/':basis+'?school='+prefix }
SCHERMEN.codekaarten=function(){
  const c=DOC.codes||[], pl=DOC.codesPilot||{}, groepen=[...new Set(c.map(x=>x.groep))].sort((a,b)=>a-b), g=DOC.kaartGroep;
  const lijst=c.filter(x=>x.groep===g&&(x.status==='vrij'||x.status==='in gebruik')).sort((a,b)=>a.nr-b.nr), link=pilotLink(pl.prefix||'KU');
  return `<div class="wrap geenprint"><div class="top"><button class="terug" onclick="go('docent')">← Klassenoverzicht</button><h1>Codekaartjes</h1></div>
   <div class="nivkeuze klassen">${groepen.map(x=>`<button class="${x===g?'aan':''}" onclick="DOC.kaartGroep=${x};go('codekaarten')">Groep ${x}</button>`).join('')}</div>
   <div class="kaart" style="margin:14px 0"><p style="margin-top:0">Print de kaartjes, knip ze los en schrijf op elk kaartje de naam van de leerling. Houd ook zelf een lijst bij van naam en nummer. <b>Die lijst blijft op school</b>: de app kent alleen de nummers. Geef een kaartje pas als het toestemmingsstrookje van de ouders binnen is.</p>
   <div class="voet" style="justify-content:flex-start;margin-top:0"><button class="knop" onclick="window.print()">Afdrukken</button><button class="knop zacht" onclick="docExtraCode()">Extra code voor groep ${g}</button></div></div></div>
   ${DOC.codesOpPapier?`<div class="kaart geenprint"><p style="margin-top:0"><b>De kaartjes van uw groep zitten in de envelop.</b> De codes zelf staan niet op de server, alleen een onherkenbare versie ervan. Daarom kunt u ze hier niet opnieuw afdrukken.</p><p>Kaartje kwijt? Open de leerling in het klassenoverzicht en kies <b>Nieuwe code</b>. Nieuwe leerling? Kies <b>Extra code</b>.</p><p class="zacht klein" style="margin-bottom:0">Nummers in gebruik: ${lijst.filter(x=>x.status==='in gebruik').map(x=>x.nr).join(', ')||'nog geen'}.</p></div>`:''}
   <div class="kaartjes">${DOC.codesOpPapier?'':lijst.map(x=>`<div class="codekaartje"><div class="ck-kop">${SCHOOLTHEMAS[pl.prefix]?`<img class="ck-logo" src="${SCHOOLTHEMAS[pl.prefix].logo}" alt="">`:''}<b>Rekenen op <span>Niveau</span></b><small>${esc(pl.school||'')}</small></div>
    <div class="ck-nr">Groep ${x.groep} · nummer ${x.nr}</div><div class="ck-code">${esc(x.code)}</div>
    <div class="ck-naam">Naam: </div>
    <div class="ck-uitleg">Ga naar <b>${esc(link.replace(/^https?:\/\//,''))}</b> en vul deze code in. Tip: zet de app op je beginscherm. Bewaar dit kaartje goed en laat niemand anders je code gebruiken.</div></div>`).join('')}</div>`;
};
// master-ontwikkelaarscode (master.js): ontwikkelaarsmodus aan en, als de server de code kent, het docentendashboard
// auto = vanzelf ingelogd met de opgeslagen code: dan de ontwikkelaarsmodus niet opnieuw aanzetten
async function masterIn(code,auto){
  if(!DEV&&!auto){ if(!devZetAan()){ melding('Opslaan lukt niet op dit apparaat.'); return } location.hash=serverModus()?'#docent':''; location.reload(); return }
  if(!serverModus()) return go(DEV?'dev':'docentLogin');
  if(!DATA_ENDPOINT_URL){ go(DEV?'dev':'docentLogin'); if(!auto) melding('Log in met de docentcode van een school (zoals KU-…).'); return }   // het masteroverzicht van de oude Google-server bestaat niet meer
  try{ const j=await api('overzicht',{docentcode:code}); DOC.code=code; DOC.data=j; DOC.dossier=null; go('docent'); laadDossier() }
  catch(e){ go(DEV?'dev':'docentLogin'); melding((DEV?'Ontwikkelaarsmodus staat aan. ':'')+'Docentendashboard: '+esc(e.message)+' (zet MASTER_CODE in de scripteigenschappen van de server).') }
}
// kleine samenvatting van deze leerling, alleen getallen (scholenplatform: klassenoverzicht en kwaliteitsdashboard)
// directie of intern begeleider (kwaliteitscode): door naar het kwaliteitsdashboard; de code gaat mee voor dit tabblad
function naarKwaliteit(){ try{ sessionStorage.setItem('opn-kwaliteitscode',DOC.code) }catch(e){} location.href='/kwaliteit/' }
// ---------- demoklas: een schoolleider ziet de proefleerlingen van de eigen democode terug ----------
// Link: rekenenopniveau.nl/?demoklas=CODE. De server geeft per proefleerling alleen een nummer en de oefenstand (geen namen).
// De rijen rekenen we hier uit met dezelfde samenvatting die een pilotleerling naar school stuurt.
async function docentDemoKlas(code){
  DOC.demoklasCode=GEZIN_SCHOON(code); try{ history.replaceState(null,'',location.pathname) }catch(e){}
  try{
    const j=await api('demoklas',{democode:DOC.demoklasCode},gezinUrl()); serverVersie=0;
    const oud=S; const L=[]; DOC.demoStaten={};
    (j.leerlingen||[]).forEach(r=>{ try{
      S=Object.assign({ld:{},fb:{},week:{},diplomas:{},tijd:0,aantal:0},r.staat||{});
      DOC.demoStaten['DEMO-'+r.nr]=S;
      L.push(Object.assign({'Leerling-ID':'DEMO-'+r.nr,'Naam':'Proefleerling '+r.nr,'Klas':'Demoklas','Laatst gezien':S.upd||''},samenvattingRij()));
    }catch(e){} });
    S=oud;
    DOC.code=''; DOC.srv=''; DOC.klas=''; DOC.dossier=null; DOC.apps=[]; DOC.rol=''; DOC.examencode=null; DOC.kd=null;
    DOC.data={klassen:['Demoklas'],leerlingen:L,topfouten:[],klasinst:{},lokaal:true,demoklas:true,demoTot:j.tot||0};
    go('docent');
  }catch(e){ go('docentLogin'); melding(esc(e.message)) }
}
// Oefentijd telt alle apparaten op (tijdOpDag/secTussen in core.js); staat van vóór 23-12 valt terug op S.dag en S.tijd.
function oefenMinuten(){
  const terug=n=>{ const d=new Date(); d.setDate(d.getDate()-n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0') };
  const nu=Date.now(), vandaagIso=terug(0), dagVanWeek=(new Date().getDay()+6)%7;   // week = maandag t/m vandaag
  const tot=typeof secTussen==='function'?Math.max(secTussen('0000-01-01',vandaagIso),S.tijd||0):(S.tijd||0);
  const week=typeof secTussen==='function'?secTussen(terug(dagVanWeek),vandaagIso):((S.week||{})[weekId()]||0);
  const vier=typeof secTussen==='function'?secTussen(terug(dagVanWeek+21),vandaagIso):[0,1,2,3].reduce((s,i)=>s+((S.week||{})[weekId(new Date(nu-i*7*864e5))]||0),0);
  return {tot:Math.round(tot/60),week:Math.round(week/60),vier:Math.round(vier/60)};
}
// Docentsignalen (zelfde kolomnamen in alle vakken): vastgelopen = noodrem ging af in de laatste 14 dagen (aantal niveaus),
// herhalen te laat = leerdoelen waarvan het herhaalmoment meer dan 7 dagen voorbij is (foutenbank en gespreide herhaling).
function docentSignalen(){
  const nu=Date.now(), week=7*864e5;
  const vast=Object.values(S.vast||{}).filter(t=>nu-t<14*864e5).length;
  const laatFb=fbOpen().filter(([k,f])=>f.dueT&&nu-f.dueT>week).length;
  const laatOnd=typeof onderhoudDue==='function'?onderhoudDue().filter(([k,x])=>nu-x.hd>week).length:0;
  return {'Vastgelopen':vast,'Herhalen te laat':laatFb+laatOnd};
}
function samenvattingRij(){
  const m=oefenMinuten();
  return Object.assign({'Huidig niveau':S.niv||'','Startniveau':S.plaatsing?S.plaatsing.niv:'','Hoogst ontgrendeld':S.max||'','Oefentijd totaal (min)':m.tot,
    'Oefentijd deze week (min)':m.week,'Oefentijd 4 weken (min)':m.vier,'Opgaven gemaakt':S.aantal||0,
    'Getallen %':S.niv?domB(S.niv,'G'):'','Verhoudingen %':S.niv?domB(S.niv,'V'):'','Meten en meetkunde %':S.niv?domB(S.niv,'M'):'','Verbanden %':S.niv?domB(S.niv,'B'):'',
    'Open fouten':fbOpen().length,'Zeker én fout (open)':fbOpen().filter(([k,f])=>f.zf).length,'Toetsen geslaagd':Object.keys(S.diplomas||{}).length},docentSignalen());
}
function docentLokaal(){
  if(!S||!S.naam){ melding('Er staat geen leerling op dit apparaat.'); return }
  const r=Object.assign({'Leerling-ID':S.id,'Naam':S.naam,'Klas':S.klas,'Herstelcode':S.code,'Laatst gezien':S.upd},samenvattingRij());
  DOC.data={klassen:KLASSEN,leerlingen:[r],topfouten:[],klasinst:{},lokaal:true}; DOC.dossier=null; go('docent');
}
async function docentVernieuw(){ if(DOC.data&&DOC.data.demoklas) return docentDemoKlas(DOC.demoklasCode); if(DOC.data&&DOC.data.lokaal) return docentLokaal(); try{ DOC.data=await api('overzicht',{docentcode:DOC.code}); go('docent'); laadDossier() }catch(e){ melding(esc(e.message)) } }

const KOLOM=['Getallen %','Verhoudingen %','Meten en meetkunde %','Verbanden %'];
SCHERMEN.docent=function(){
  if(!DOC.data) return SCHERMEN.docentLogin();
  const d=DOC.data; const ll=d.leerlingen.filter(l=>!DOC.klas||l.Klas===DOC.klas).sort((a,b)=>String(a.Klas).localeCompare(String(b.Klas))||String(a.Naam).localeCompare(String(b.Naam)));
  const pc=v=>v===''||v==null?'<td class="zacht">–</td>':`<td><span class="pctcel ${v>=80?'hoog':v<50?'laag':''}">${v}%</span></td>`;
  const perNiv={}; ll.forEach(l=>{ const n=l['Huidig niveau']||0; perNiv[n]=(perNiv[n]||0)+1 });
  const inst=DOC.klas&&d.klasinst?d.klasinst[DOC.klas]:null;
  const pb=d.pilot?`<div class="kaart pilotbalk" style="margin:-4px 0 16px"><b>${SCHOOLTHEMAS[SCHOOL]&&SCHOOLTHEMAS[SCHOOL].voorbeeld?'':'Pilot '}${esc(d.pilot.school||'')}</b>${d.pilot.eind?' · tot en met '+esc(d.pilot.eind):''}${d.demo?' · <b>demo met verzonnen leerlingen</b>':''} · Namen staan niet in de app, alleen nummers. ${d.rol==='kwaliteit'?`<button class="knop klein" onclick="naarKwaliteit()">Kwaliteitsdashboard</button>`:`<button class="knop klein" onclick="docCodes()">Codekaartjes</button>`}</div>`:''
  const wd=d.pilot&&d.pilot.wissen_op&&!d.demo?Math.ceil((new Date(d.pilot.wissen_op+'T00:00:00')-Date.now())/864e5):null;
  const wis=wd!==null&&wd<=30?`<div class="kaart pilotbalk" role="status" style="margin:-8px 0 16px;border-left:4px solid #B4570F"><b>Let op: op ${esc(new Date(d.pilot.wissen_op+'T12:00:00').toLocaleDateString('nl-NL',{day:'numeric',month:'long'}))} worden alle gegevens van de school gewist</b>, zoals afgesproken. Wilt u iets bewaren? Download het vóór die datum (per leerling of via de schoolleiding).</div>`:'';
  return `<div class="wrap"><div class="top"><h1>Docentendashboard</h1><button class="knop zacht klein" onclick="docentVernieuw()">↻ Vernieuwen</button><button class="knop klein" onclick="docWerkbladen()">Werkbladen</button>${d.lokaal&&!d.demo?'':'<button class="knop zacht klein" onclick="docIep()">Toetsresultaten</button>'}${d.demoklas?'':'<button class="knop zacht klein" onclick="docAnalyse()">Analyse van de vragen</button><button class="knop zacht klein" onclick="docEffect()">Groei meten</button><button class="knop zacht klein" onclick="docStem()">Voorleesstem</button>'}<button class="knop zacht klein" onclick="exportCsv()">CSV</button><button class="knop zacht klein" onclick="exportJson()">JSON</button>${d.lokaal?'':(DEV?'<button class="knop zacht klein" onclick="go(\'dev\')">🛠 Ontwikkelaar</button>':'<button class="knop zacht klein" onclick="devAan()">🛠 Ontwikkelaarsmodus</button>')}</div>
   ${pb}${wis}${d.demoklas?`<div class="kaart pilotbalk" role="status" style="margin:-4px 0 16px"><b>Demoklas</b> Dit zijn de proefleerlingen die met uw democode hebben geoefend, genummerd op volgorde. ${d.leerlingen.length?'':'Er heeft nog niemand geoefend. Open een vak met de democode, maak een paar opgaven en tik op Vernieuwen.'} Namen staan nooit op de server.</div>`:''}
   <div class="nivkeuze klassen"><button class="${!DOC.klas?'aan':''}" onclick="DOC.klas='';go('docent')">Alle klassen</button>${d.klassen.map(k=>`<button class="${DOC.klas===k?'aan':''}" onclick="DOC.klas='${esc(k)}';go('docent')">${esc(k)}</button>`).join('')}</div>
   <div class="statstrook" style="margin:16px 0 22px"><div><small>Leerlingen</small><span class="getal">${ll.length}</span></div><div><small>Gemiddeld niveau</small><span class="getal">${ll.length?nl(ll.reduce((s,l)=>s+(+l['Huidig niveau']||0),0)/ll.length,1):'–'}</span></div><div><small>Opgaven deze selectie</small><span class="getal">${ll.reduce((s,l)=>s+(+l['Opgaven gemaakt']||0),0)}</span></div><div><small>Verdeling niveaus</small><span class="klein">${Object.keys(perNiv).sort().map(n=>`N${n}: ${perNiv[n]}`).join(' · ')||'–'}</span></div></div>
   ${inst?`<div class="kaart" style="margin-bottom:18px"><b>Instellingen ${esc(DOC.klas)}</b> <label style="margin-left:16px"><input type="checkbox" ${inst.toetsVrij?'checked':''} onchange="klasInst('${esc(DOC.klas)}',this.checked)"> Rekentoets mag automatisch open</label>${d.pilot?`<label style="margin-left:16px"><input type="checkbox" ${inst.nameting?'checked':''} onchange="klasInstZet('${esc(DOC.klas)}','nameting',this.checked)"> Eindmeting open</label>`:''}${opdrachtDocentHtml(DOC.klas,inst)}</div>`:''}
   ${serverMeldingHtml()}
   ${terugblikHtml(d)}
   ${signaalSamenvatting(ll)}
   <div class="kaart tabelwrap"><table><thead><tr><th>Naam</th><th>Klas</th><th>Niveau</th><th>Toets (LVS)</th>${KOLOM.map(k=>`<th>${k.replace(' %','').replace('Meten en meetkunde','Meten')}</th>`).join('')}<th>Open fouten</th><th>Zeker&nbsp;én&nbsp;fout</th><th>Toetsen</th><th>Min. week</th><th>Laatst</th><th>Signalen</th><th>ID / code</th></tr></thead><tbody>
   ${ll.map(l=>`<tr class="klik" onclick="docentLeerling('${esc(l['Leerling-ID'])}')"><td><b>${esc(l.Naam)}</b></td><td>${esc(l.Klas)}</td><td><b>${l['Huidig niveau']||'–'}</b>${l['Huidig niveau']?`<br><span class="zacht klein">${leerjaarTekst(l['Huidig niveau'],l.Klas)}</span>`:''}</td><td class="klein">${iepTekst(l.IEP)} ${iepVergelijk(+l['Huidig niveau'],l.IEP)}</td>${KOLOM.map(k=>pc(l[k])).join('')}<td>${l['Open fouten']||0}</td><td>${l['Zeker én fout (open)']?`<b style="color:var(--fout)">${l['Zeker én fout (open)']}</b>`:0}</td><td>${l['Toetsen geslaagd']||0}</td><td>${l['Oefentijd deze week (min)']||0}</td><td>${datumKort(l['Laatst gezien'])}</td><td class="klein">${signalenHtml(l)}</td><td class="zacht klein">${esc(l['Leerling-ID'])}<br>${esc(l.Herstelcode||'')}</td></tr>`).join('')||'<tr><td colspan="14" class="zacht">Nog geen leerlingen.</td></tr>'}
   </tbody></table></div>
   ${dossierHtml()}
   ${d.topmisc&&d.topmisc.length?`<h2 class="sectie">Denkfouten${DOC.klas?' in '+esc(DOC.klas):''}</h2><p class="zacht klein">Fouten gegroepeerd per misconceptie, over alle leerdoelen heen. Begin bij de bovenste: die komt bij de meeste leerlingen voor.</p><div class="kaart tabelwrap"><table><thead><tr><th>Denkfout</th><th>Leerlingen</th><th>Keer</th><th>Waarvan zeker</th><th>Komt voor bij</th><th>Tip voor een mini-instructie</th></tr></thead><tbody>${d.topmisc.map(t=>`<tr><td><b>${esc(t.naam)}</b></td><td>${t.leerlingen}</td><td>${t.keer}</td><td>${t.zeker}</td><td class="klein">${t.leerdoelen.map(x=>esc(LD[x]?LD[x].naam:x)).join('<br>')}</td><td class="klein">${esc(misTip(t.naam))}</td></tr>`).join('')}</tbody></table></div>`:''}
   ${instructieGroepjesHtml(d)}
   ${d.topfouten&&d.topfouten.length?`<h2 class="sectie">Hardnekkigste fouten${DOC.klas?' in '+esc(DOC.klas):''}</h2><div class="kaart tabelwrap"><table><thead><tr><th>Leerdoel</th><th>Niveau</th><th>Domein</th><th>Keer fout</th><th>Waarvan zeker</th><th>Leerlingen</th></tr></thead><tbody>${d.topfouten.map(t=>`<tr><td>${esc(LD[t.leerdoel]?LD[t.leerdoel].naam:t.leerdoel)}</td><td>${t.niveau}</td><td>${esc(t.domein)}</td><td>${t.keer}</td><td>${t.zeker}</td><td>${t.leerlingen}</td></tr>`).join('')}</tbody></table></div>`:''}
   </div>`;
};
// ---------- leerlingdossier: alle vakken van Op Niveau per leerlingnummer ----------
// Elk vak stuurt bij het opslaan een kleine samenvatting mee (alleen getallen). Hier staan die naast elkaar, zodat de
// leerkracht in één tabel ziet hoe een leerling er in alle vakken voor staat. Geen namen: die staan niet op de server.
const DOSSIER_VAKKEN=[['rekenen','Rekenen'],['taal','Taal'],['lezen','Begrijpend lezen'],['engels','Engels'],['topo','Topo'],['typen','Typen'],['geschiedenis','Geschiedenis'],['natuur','Natuur & Techniek'],['verkeer','Verkeer'],['burgerschap','Burgerschap'],['digitaal','Digitaal']];
// vak-eigen kolommen (vak.x, alleen getallen): welke sleutels een vak stuurt en hoe ze heten. Ook in het ouderportaal (portaal.js).
const DOSSIER_X={
  lezen:[['lg','gelezen teksten']],
  engels:[['lt','luistertoets %'],['kt','kijktoets %'],['gs','gesprekken'],['sc','schrijfopdrachten'],['ex','examenteksten'],['ld','leesdossier']],
  natuur:[['lg','gelezen teksten'],['pj','proefjes gedaan']],
  geschiedenis:[['niv','niveau in de app (1-12)']],
  verkeer:[['niv','niveau in de app (1-6)'],['ex','proefexamens gehaald']]
};
function dossierXHtml(ll,vk){
  const kol=[]; vk.forEach(([id,naam])=>(DOSSIER_X[id]||[]).forEach(([k,t])=>{ if(ll.some(l=>l.vakken[id]&&l.vakken[id].x&&l.vakken[id].x[k]!=null)) kol.push([id,k,naam,t]) }));
  if(!kol.length) return '';
  return `<h2 class="sectie">Meer per vak</h2><p class="zacht klein">Wat een leerling in een vak gedaan heeft naast het oefenen, zoals gelezen teksten en proefjes, en het niveau binnen de app zelf. Alleen getallen.</p>
    <div class="kaart tabelwrap"><table><thead><tr><th>Leerling</th><th>Groep</th>${kol.map(([,,n,t])=>`<th>${esc(n)}<br><span class="zacht klein">${esc(t)}</span></th>`).join('')}</tr></thead><tbody>
    ${ll.map(l=>`<tr><td><b>Nr ${esc(l.nummer)}</b></td><td>${esc(l.klas)}</td>${kol.map(([id,k])=>{ const x=l.vakken[id]&&l.vakken[id].x; return x&&x[k]!=null?`<td>${+x[k]}</td>`:'<td class="zacht">–</td>' }).join('')}</tr>`).join('')}
    </tbody></table></div>`;
}
async function laadDossier(){
  if(!DOC.code||!DOC.data||DOC.data.lokaal||DOC.data.demo||!serverModus()) return;
  try{ const ik=await api('ik',{docentcode:DOC.code}); DOC.apps=ik.apps||[]; DOC.rol=ik.rol||'' }catch(e){ DOC.apps=[]; DOC.rol='' }
  try{ DOC.dossier=await api('dossier',{docentcode:DOC.code,weken:rapportWeken()}) }catch(e){}
  try{ DOC.kd=await api('kerndoelkaart',{docentcode:DOC.code}) }catch(e){ DOC.kd=null }
  const el=document.getElementById('dossierKaart'); if(el) el.outerHTML=dossierHtml();
}
// ---------- Typediploma in de klas: de leerkracht maakt in de klas een examencode (6 tekens, 2 uur geldig, eigen groep) ----------
// Typen heeft geen eigen docentenscherm; met dezelfde docentcode vraagt dit dashboard de code op bij de functie school?app=typen.
const typenUrl=()=>String(DOC.srv||'').replace(/([?&]app=)[a-z]+/,'$1typen');
function typenExamenHtml(){
  if(!DOC.srv||!(DOC.apps||[]).includes('typen')||DOC.rol!=='docent') return '';
  const c=DOC.examencode, tot=c?new Date(c.verloopt):null, nog=tot&&tot>new Date();
  return `<div class="kaart" id="typenExamen" style="margin:0 0 18px"><h2 class="sectie" style="margin-top:0">Typediploma in de klas</h2>
    <p class="zacht klein">Laat leerlingen het typediploma in de klas doen. Maak een examencode en zet die op het bord. De code werkt 2 uur, alleen voor uw groep.</p>
    ${nog?`<p style="font-size:3rem;font-weight:800;letter-spacing:.15em;margin:8px 0" aria-label="Examencode ${esc(c.examencode.split('').join(' '))}">${esc(c.examencode)}</p><p>Geldig tot <b>${String(tot.getHours()).padStart(2,'0')}:${String(tot.getMinutes()).padStart(2,'0')}</b>. Leerlingen typen deze code in bij Typen op Niveau, bij het diploma.</p>`:''}
    <button class="knop${nog?' zacht':''}" onclick="typenExamencode()">${nog?'Nieuwe code maken':'Examencode maken'}</button></div>`;
}
async function typenExamencode(){
  try{ DOC.examencode=await api('examencode',{docentcode:DOC.code},typenUrl()); const el=document.getElementById('typenExamen'); if(el) el.outerHTML=typenExamenHtml() }catch(e){ melding(esc(e.message)) }
}
function dossierHtml(){
  const d=DOC.dossier; if(!d||!Array.isArray(d.leerlingen)) return `<div id="dossierKaart">${typenExamenHtml()}</div>`;
  const ll=d.leerlingen.filter(l=>!DOC.klas||l.klas===DOC.klas).sort((a,b)=>String(a.klas).localeCompare(String(b.klas))||a.nummer-b.nummer);
  const vk=DOSSIER_VAKKEN.filter(([id])=>ll.some(l=>l.vakken&&l.vakken[id]));
  if(!vk.length) return `<div id="dossierKaart">${typenExamenHtml()}${signalenPerVakHtml(ll)}${typeof kdKaartHtml==='function'?kdKaartHtml(DOC.kd):''}</div>`;
  const cel=v=>v&&v.n?`<td><b>${v.n}</b> <span class="zacht klein">${v.n<12?(v.p||0)+'%':''}</span></td>`:'<td class="zacht">–</td>';
  return `<div id="dossierKaart">${typenExamenHtml()}${groepsoverzichtHtml(ll)}${rapportenKaartHtml()}<h2 class="sectie">Alle vakken${DOC.klas?' in '+esc(DOC.klas):''}</h2>
    <p class="zacht klein">Per leerling het niveau in elk vak van Op Niveau en hoe ver de leerling op weg is naar het volgende niveau. Een streepje: in dat vak nog niet geoefend.</p>
    <div class="kaart tabelwrap"><table><thead><tr><th>Leerling</th><th>Groep</th>${vk.map(([,n])=>`<th>${esc(n)}</th>`).join('')}<th>Oefendagen</th></tr></thead><tbody>
    ${ll.map(l=>`<tr><td><b>Nr ${esc(l.nummer)}</b></td><td>${esc(l.klas)}</td>${vk.map(([id])=>cel(l.vakken[id])).join('')}<td>${Math.max(0,...Object.values(l.vakken||{}).map(v=>v.od||0))||'–'}</td></tr>`).join('')}
    </tbody></table></div>${signalenPerVakHtml(ll)}${typeof kdKaartHtml==='function'?kdKaartHtml(DOC.kd):''}${dossierXHtml(ll,vk)}</div>`;
}
// ---------- signalen per vak: de vaste drie (vastgelopen, zeker-fout, herhalen te laat) uit elk vak, alleen getallen ----------
// v = noodrem ging af (laatste 14 dagen), z = open zeker-fouten, t = Verkeer: terugval (kende een vraag en had hem daarna fout),
// h = leerdoelen meer dan 7 dagen te laat met herhalen, e = Verkeer: kent 70% of meer van de examenvragen (0/1), d = Typen: typediploma in de klas gehaald (1). Een hulpmiddel voor de leerkracht, geen oordeel: het programma oefent, het toetst niet.
const SIGNAAL_SOORT=[['v','Vastgelopen','zit vast op het eigen niveau: even naast het kind zitten of een stap terug'],['z','Zeker-fout','was zeker van een fout antwoord: wijst vaak op een denkfout'],['t','Terugval','kende een vraag eerst en had hem later fout (Verkeer)'],['h','Herhalen te laat','herhaalt al meer dan een week niet: even aansporen']];
function signalenPerVakHtml(ll){
  const vk=DOSSIER_VAKKEN.filter(([id])=>ll.some(l=>l.signalen&&l.signalen[id]));
  if(!vk.length) return '';
  const tel=(l,id,k)=>(l.signalen&&l.signalen[id]&&+l.signalen[id][k])||0;
  const met=ll.filter(l=>vk.some(([id])=>SIGNAAL_SOORT.some(([k])=>tel(l,id,k)>0)));
  const tot=SIGNAAL_SOORT.map(([k,n])=>[n,ll.filter(l=>vk.some(([id])=>tel(l,id,k)>0)).length]).filter(([,n])=>n);
  const ex=ll.filter(l=>l.signalen&&l.signalen.verkeer&&l.signalen.verkeer.e!=null), exJa=ex.filter(l=>+l.signalen.verkeer.e>0).length;
  const dipl=ll.filter(l=>l.signalen&&l.signalen.typen&&+l.signalen.typen.d>0).length;
  const cel=(l,id)=>{ const c=SIGNAAL_SOORT.filter(([k])=>tel(l,id,k)>0).map(([k,n])=>`<span class="chip rood" title="${esc(n)}">${esc(n)}${tel(l,id,k)>1?' '+tel(l,id,k):''}</span>`); return c.length?`<td>${c.join(' ')}</td>`:'<td class="zacht">–</td>' };
  return `<h2 class="sectie">Signalen per vak</h2>
    <p class="zacht klein">Hier kijkt u elke week naar. ${SIGNAAL_SOORT.map(([,n,u])=>`<b>${esc(n)}</b>: ${esc(u)}.`).join(' ')} Alleen leerlingen met een signaal staan in de tabel.</p>
    <div class="kaart melden" style="margin-bottom:12px">${tot.length?tot.map(([n,a])=>`${a} leerling(en) ${esc(n.toLowerCase())}`).join(' · '):'Geen signalen.'}${ex.length?` · Verkeer: ${exJa} van ${ex.length} kent 70% of meer van de examenvragen`:''}${dipl?` · Typen: ${dipl} leerling(en) haalde het typediploma in de klas`:''}</div>
    ${met.length?`<div class="kaart tabelwrap"><table><thead><tr><th>Leerling</th><th>Groep</th>${vk.map(([,n])=>`<th>${esc(n)}</th>`).join('')}</tr></thead><tbody>
    ${met.map(l=>`<tr><td><b>Nr ${esc(l.nummer)}</b></td><td>${esc(l.klas)}</td>${vk.map(([id])=>cel(l,id)).join('')}</tr>`).join('')}</tbody></table></div>`:''}`;
}
// ---------- groepsoverzicht: grafieken per groep voor Algemeen, Rekenen, Taal en Begrijpend lezen ----------
// Waarde van een leerling in een vak = niveau + deel op weg naar het volgende niveau (niveau 4, 50% = 4,5).
// Algemeen = gemiddelde van Rekenen, Taal en Begrijpend lezen (alleen de vakken waarin de leerling oefent).
// Groep 3 hoort bij niveau 1, groep 8 bij niveau 6: dat is het streepje in de grafieken.
const GR_VAKKEN=[['alg','Algemeen'],['rekenen','Rekenen'],['taal','Taal'],['lezen','Begrijpend lezen']];
const grGroep=k=>{ const m=String(k||'').match(/\d+/); return m?+m[0]:0 };
const grVerwacht=k=>{ const g=grGroep(k); return g>=3&&g<=8?g-2:null };
const grWaarde=v=>v&&v.n?Math.min(12,v.n+(v.n<12?Math.max(0,Math.min(99,+v.p||0))/100:0)):null;
function grLeerling(l,id){ const vk=l.vakken||{};
  if(id!=='alg') return grWaarde(vk[id]);
  const w=['rekenen','taal','lezen'].map(v=>grWaarde(vk[v])).filter(x=>x!=null); return w.length?w.reduce((a,b)=>a+b,0)/w.length:null }
const grGem=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
function grBalk(x,y,w,h){ if(w<=0) return ''; const r=Math.min(4,w,h/2); return `<path d="M${x} ${y}h${w-r}a${r} ${r} 0 0 1 ${r} ${r}v${h-2*r}a${r} ${r} 0 0 1 -${r} ${r}h-${w-r}z" fill="var(--knop)"/>` }
// Liggende balken: per groep het gemiddelde niveau, streepje = niveau van de groep.
function grPerGroepSvg(rijen,max){
  const L=64,R=36,W=320,bh=14,rh=28,top=6,H=top+rijen.length*rh+22, sx=v=>L+(W-L-R)*v/max;
  let g=''; for(let n=0;n<=max;n++){ g+=`<line x1="${sx(n)}" x2="${sx(n)}" y1="${top}" y2="${H-20}" stroke="var(--lijn)" stroke-width="1"/>`+(n%1===0&&(max<=8||n%2===0)?`<text x="${sx(n)}" y="${H-6}" text-anchor="middle" font-size="11" fill="var(--zacht)">${n}</text>`:'') }
  rijen.forEach((r,i)=>{ const y=top+i*rh+(rh-bh)/2;
    g+=`<text x="${L-8}" y="${y+bh-3}" text-anchor="end" font-size="12" fill="var(--ink)">${esc(r.naam)}</text>`;
    if(r.gem!=null){ g+=grBalk(sx(0),y,sx(r.gem)-sx(0),bh)+`<text x="${sx(r.gem)+5}" y="${y+bh-3}" font-size="12" font-weight="700" fill="var(--ink)">${nl(r.gem,1)}</text>` }
    else g+=`<text x="${sx(0)+4}" y="${y+bh-3}" font-size="11" fill="var(--zacht)">nog geen gegevens</text>`;
    if(r.verw!=null) g+=`<line x1="${sx(r.verw)}" x2="${sx(r.verw)}" y1="${y-4}" y2="${y+bh+4}" stroke="var(--ink)" stroke-width="2"/>`;
    g+=`<rect x="0" y="${top+i*rh}" width="${W}" height="${rh}" fill="transparent"><title>${esc(r.naam)}: ${r.gem!=null?'gemiddeld niveau '+nl(r.gem,1)+' ('+r.n+' leerlingen)':'nog geen gegevens'}${r.verw!=null?' · hoort bij niveau '+r.verw:''}${r.op!=null?' · '+r.op+'% op of boven het niveau van de groep':''}</title></rect>` });
  return `<svg class="grafiek" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gemiddeld niveau per groep">${g}</svg>` }
// Staafjes: hoeveel leerlingen op elk niveau zitten, met een merkteken bij het niveau van de groep.
function grVerdelingSvg(tel,max,verw){
  const L=8,W=320,top=16,H=150,bodem=H-24,bw=Math.min(24,(W-2*L)/max-6), sx=n=>L+(W-2*L)*(n-.5)/max, hoogste=Math.max(1,...tel);
  let g=`<line x1="${L}" x2="${W-L}" y1="${bodem}" y2="${bodem}" stroke="var(--lijn)" stroke-width="1"/>`;
  for(let n=1;n<=max;n++){ const c=tel[n-1]||0, h=(bodem-top)*c/hoogste, x=sx(n)-bw/2, r=Math.min(4,h/2,bw/2);
    if(c) g+=`<path d="M${x} ${bodem}v-${h-r}a${r} ${r} 0 0 1 ${r} -${r}h${bw-2*r}a${r} ${r} 0 0 1 ${r} ${r}v${h-r}z" fill="var(--knop)"/><text x="${sx(n)}" y="${bodem-h-4}" text-anchor="middle" font-size="11" fill="var(--ink)">${c}</text>`;
    g+=`<text x="${sx(n)}" y="${H-8}" text-anchor="middle" font-size="11" ${n===verw?'font-weight="800" fill="var(--ink)"':'fill="var(--zacht)"'}>${n}</text>`;
    g+=`<rect x="${sx(n)-(W-2*L)/max/2}" y="0" width="${(W-2*L)/max}" height="${H}" fill="transparent"><title>Niveau ${n}: ${c} ${c===1?'leerling':'leerlingen'}${n===verw?' · niveau van de groep':''}</title></rect>` }
  if(verw) g+=`<line x1="${sx(verw)-12}" x2="${sx(verw)+12}" y1="${H-1}" y2="${H-1}" stroke="var(--ink)" stroke-width="2"/>`;
  return `<svg class="grafiek" viewBox="0 0 ${W} ${H}" role="img" aria-label="Leerlingen per niveau">${g}</svg>` }
function groepsoverzichtHtml(ll){
  const vk=GR_VAKKEN.filter(([id])=>ll.some(l=>grLeerling(l,id)!=null)); if(!vk.length) return '';
  const klassen=[...new Set(ll.map(l=>l.klas))].sort((a,b)=>grGroep(a)-grGroep(b)||String(a).localeCompare(String(b)));
  const opNiv=(rij,id)=>{ const m=rij.filter(l=>grVerwacht(l.klas)!=null&&grLeerling(l,id)!=null); return m.length?Math.round(100*m.filter(l=>grLeerling(l,id)>=grVerwacht(l.klas)).length/m.length):null };
  const tegels=vk.map(([id,naam])=>{ const w=ll.map(l=>grLeerling(l,id)).filter(x=>x!=null), op=opNiv(ll,id);
    return `<div><small>${esc(naam)}</small><span class="getal">${nl(grGem(w),1)}</span><span class="klein zacht">${op!=null?op+'% op of boven groepsniveau':w.length+' leerlingen'}</span></div>` }).join('');
  const max=Math.max(6,...ll.flatMap(l=>vk.map(([id])=>Math.ceil(grLeerling(l,id)||0))),...klassen.map(k=>(grVerwacht(k)||0)+1));
  let panelen;
  if(klassen.length>1){
    panelen=vk.map(([id,naam])=>{ const rijen=klassen.map(k=>{ const m=ll.filter(l=>l.klas===k), w=m.map(l=>grLeerling(l,id)).filter(x=>x!=null); return {naam:k,gem:grGem(w),n:w.length,verw:grVerwacht(k),op:opNiv(m,id)} });
      return `<div class="kaart grpaneel"><h3>${esc(naam)}</h3>${grPerGroepSvg(rijen,max)}</div>` }).join('');
  } else {
    const verw=grVerwacht(klassen[0]);
    panelen=vk.map(([id,naam])=>{ const tel=Array(max).fill(0); ll.forEach(l=>{ const w=grLeerling(l,id); if(w!=null) tel[Math.min(max,Math.max(1,Math.floor(w)))-1]++ });
      return `<div class="kaart grpaneel"><h3>${esc(naam)}</h3>${grVerdelingSvg(tel,max,verw)}</div>` }).join('');
  }
  const uitleg=klassen.length>1?'Per groep het gemiddelde niveau. Het zwarte streepje is het niveau dat bij de groep hoort (groep 3 = niveau 1, groep 8 = niveau 6). Ga met de muis over een balk voor de details.':'Hoeveel leerlingen op elk niveau zitten. Het onderstreepte niveau hoort bij de groep (groep 3 = niveau 1, groep 8 = niveau 6). Ga met de muis over een staaf voor de details.';
  return `<div id="grOverzicht"><h2 class="sectie">Groepsoverzicht${DOC.klas?' '+esc(DOC.klas):''}</h2>
    <div class="statstrook grtegels">${tegels}</div>
    <p class="zacht klein">${uitleg} Algemeen is het gemiddelde van Rekenen, Taal en Begrijpend lezen. Een niveau met een deel erachter (4,5) betekent: niveau 4 en halverwege op weg naar niveau 5.</p>
    <div class="grpanelen">${panelen}</div>${klassen.length===1&&typeof rActieHtml==='function'&&ll.some(l=>l.hist)?rActieHtml(klassen[0],ll,rPlus(rNuWeek(),-1),rNuWeek())+rKerndoelenHtml(klassen[0],ll,rNuWeek()):''}</div>` }
// ---------- signalen: wie oefent niet, wie zit vast, wie klikt zonder te lezen ----------
function signalenVan(l){ const s=[]; const laatst=+l['Laatst gezien']||0;
  if(laatst&&Date.now()-laatst>7*DAG) s.push({k:'stil',t:`${Math.floor((Date.now()-laatst)/DAG)} dagen niet geoefend`});
  (l.Signalen||[]).forEach(x=>{ const t=String(x.tekst||''); s.push({k:/^vastgelopen/.test(t)?'vast':/^snel/.test(t)?'snel':'overig',t:(/^vastgelopen/.test(t)?'Vastgelopen':/^snel/.test(t)?'Klikt snel zonder te lezen':t.split(' · ')[0])+' ('+datumKort(x.tijd)+')'}) });
  return s }
function signalenHtml(l){ const s=signalenVan(l); return s.length?s.map(x=>`<span class="chip ${x.k==='stil'?'zacht':'rood'}" title="${esc(x.t)}">${esc(x.t)}</span>`).join(' '):'' }
function signaalSamenvatting(ll){ const tel=k=>ll.filter(l=>signalenVan(l).some(x=>x.k===k)).length; const a=tel('stil'),b=tel('vast'),c=tel('snel'); if(!a&&!b&&!c) return '';
  return `<div class="kaart melden" style="margin-bottom:18px"><b>Signalen:</b> ${[b?`${b} leerling(en) vastgelopen (minder dan 40% goed in de laatste 10 opgaven)`:'',c?`${c} leerling(en) klikken snel zonder te lezen`:'',a?`${a} leerling(en) al een week niet geoefend`:''].filter(x=>x).join(' · ')}. Zie de kolom Signalen.</div>` }

// ---------- opdracht klaarzetten voor een klas ----------
function opdrachtDocentHtml(klas,inst){ const o=inst.opdracht; const nivs=NIVEAUS.map(x=>`<option value="${x.n}">Niveau ${x.n} · ${esc(x.ref)}</option>`).join('');
  return `<div style="margin-top:12px"><b>Opdracht voor de klas</b> ${o?`<span class="chip">${esc(o.titel)}${o.tot?' · tot '+esc(o.tot):''}</span> <button class="knop zacht klein" onclick="opdrachtOpslaan('${esc(klas)}',null)">Opdracht weghalen</button>`:'<span class="zacht klein">geen</span>'}
   <div class="opdrachtform" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><select id="oNiv" onchange="opdrachtLeerdoelen()" aria-label="Niveau">${nivs}</select><select id="oDom" onchange="opdrachtLeerdoelen()" aria-label="Domein"><option value="">Alle domeinen</option>${DOMEINEN.map(d=>`<option value="${d.id}">${d.naam}</option>`).join('')}</select><select id="oLd" aria-label="Leerdoel"><option value="">Alle leerdoelen</option></select><input type="number" id="oN" value="10" min="5" max="40" style="width:80px" aria-label="Aantal opgaven"><input type="date" id="oTot" aria-label="Tot en met"><button class="knop klein" onclick="opdrachtOpslaan('${esc(klas)}')">Klaarzetten</button></div>
   <p class="zacht klein">Leerlingen zien de opdracht bovenaan hun dashboard tot en met de datum. Tip: zet een opdracht klaar bij het blok dat de klas nu in de methode heeft.</p></div>` }
function opdrachtLeerdoelen(){ const n=+$('#oNiv').value, d=$('#oDom').value; $('#oLd').innerHTML='<option value="">Alle leerdoelen</option>'+LDS.filter(l=>l.niv===n&&(!d||l.dom===d)).map(l=>`<option value="${l.id}">${esc(l.naam)}</option>`).join('') }
async function opdrachtOpslaan(klas,leeg){
  let opdracht=null;
  if(leeg!==null){ const niv=+$('#oNiv').value, dom=$('#oDom').value, ld=$('#oLd').value; const titel=ld?LD[ld].naam:dom?`${DOM[dom].naam} · Niveau ${niv}`:`Niveau ${niv} gemengd`;
    opdracht={titel,niv,dom:ld?LD[ld].dom:dom||undefined,ld:ld||undefined,n:+$('#oN').value||10,tot:$('#oTot').value||undefined} }
  try{ const j=await api('klasinstelling',{docentcode:DOC.code,klas,opdracht}); DOC.data.klasinst[klas]=j.klasinst; melding(opdracht?'Opdracht klaargezet.':'Opdracht weggehaald.'); go('docent') }catch(e){ melding(esc(e.message)) }
}
async function klasInstZet(klas,veld,waarde){ try{ const j=await api('klasinstelling',{docentcode:DOC.code,klas,[veld]:waarde}); DOC.data.klasinst[klas]=j.klasinst; melding(veld==='nameting'?(waarde?'De eindmeting staat open: leerlingen krijgen hem bij de volgende keer inloggen.':'De eindmeting staat weer dicht.'):'Opgeslagen') }catch(e){ melding(esc(e.message)) } }
async function klasInst(klas,vrij){ try{ const j=await api('klasinstelling',{docentcode:DOC.code,klas,toetsVrij:vrij}); DOC.data.klasinst[klas]=j.klasinst; melding('Opgeslagen') }catch(e){ melding(esc(e.message)) } }
async function docentLeerling(id){
  let j;
  if(DOC.data.demo){ const l=DOC.data.leerlingen.find(x=>x['Leerling-ID']===id); if(l){ DOC.detail={leerling:{id,naam:l.Naam,klas:l.Klas,code:l.Herstelcode},staat:demoStaat(l),fouten:[],toetsen:[],iep:demoIep(l)}; return go('docentLeerling') } }
  if(DOC.data.demoklas){ const st=DOC.demoStaten[id], l=DOC.data.leerlingen.find(x=>x['Leerling-ID']===id); if(!st||!l) return;
    DOC.detail={leerling:{id,naam:l.Naam,klas:l.Klas,code:''},staat:st,fouten:[],iep:[],toetsen:(st.toetsen||[]).map(t=>({'Datum/tijd':t.tijd,'Niveau':t.niveau,'Poging':t.poging,'Totaal %':t.totaal,'Geslaagd':t.geslaagd?'ja':'nee','Terug naar domeinen':(t.terug||[]).map(d=>DOM[d].naam).join(', ')}))}; return go('docentLeerling') }
  if(DOC.data.lokaal) j={leerling:{id:S.id,naam:S.naam,klas:S.klas,code:S.code},staat:S,fouten:[],iep:[],toetsen:S.toetsen.map(t=>({'Datum/tijd':t.tijd,'Niveau':t.niveau,'Poging':t.poging,'Totaal %':t.totaal,'Geslaagd':t.geslaagd?'ja':'nee','Terug naar domeinen':(t.terug||[]).map(d=>DOM[d].naam).join(', ')}))};
  else try{ j=await api('leerling',{docentcode:DOC.code,id}) }catch(e){ melding(esc(e.message)); return }
  DOC.detail=j; go('docentLeerling');
}
SCHERMEN.docentLeerling=function(){
  const j=DOC.detail; const st=j.staat||{};
  return metStaat(st,()=>{
    const n=S.niv||1; const open=fbOpen().sort((a,b)=>(b[1].zf-a[1].zf)||(b[1].keer-a[1].keer));
    return `<div class="wrap"><div class="top"><button class="terug" onclick="go('docent')">← Klassenoverzicht</button><h1>${esc(j.leerling.naam)}</h1><span class="chip">${esc(j.leerling.klas)}</span><span class="chip">Niveau ${S.niv||'–'}</span><button class="knop klein" onclick="docWerkbladLeerling()">Werkblad</button><button class="knop zacht klein" onclick="exportLeerling()">JSON</button>${DOC.data&&DOC.data.pilot&&!DOC.data.demo?`<button class="knop zacht klein" onclick="docVervang('${esc(j.leerling.id)}')">Nieuwe code (kaartje kwijt)</button><button class="knop zacht klein" style="color:var(--fout)" onclick="docWis('${esc(j.leerling.id)}')">Gegevens wissen</button>`:''}</div>
    <p class="zacht">ID ${esc(j.leerling.id)}${j.leerling.code?' · herstelcode '+esc(j.leerling.code):''} · ${S.aantal||0} opgaven · ${Math.round((S.tijd||0)/60)} minuten · instaptoets: ${S.plaatsing?`Niveau ${S.plaatsing.niv} (${datumKort(S.plaatsing.tijd)})${S.plaatsing.profiel?' · per domein: '+DOMEINEN.map(d=>d.kort+' '+S.plaatsing.profiel[d.id]).join(', '):''}`:'nog niet gemaakt'}</p>
    ${docentExtraHtml()}
    ${voortgangKaartHtml(j)}
    <div class="gotdash docent"><aside class="kaart totaal"><h3 class="kaartkop">Niveau ${n}</h3>${ringenSvg(DOMEINEN.map(d=>({b:domB(n,d.id),k:d.k})),nivB(n)+'%')}
      <div class="legenda">${DOMEINEN.map(d=>`<span><i style="background:${d.k}"></i>${d.kort} ${domB(n,d.id)}%</span>`).join('')}</div></aside>
     <div class="kaart"><h3 class="kaartkop">Voortgang per niveau</h3><div class="tabelwrap"><table><thead><tr><th>Niveau</th>${DOMEINEN.map(d=>`<th>${d.kort}</th>`).join('')}<th>Toets</th></tr></thead><tbody>${NIVEAUS.filter(x=>x.n<=Math.max(n,S.max||0)).map(x=>`<tr><td><b>${x.n}</b> <small class="zacht">${x.ref}</small></td>${DOMEINEN.map(d=>`<td>${domB(x.n,d.id)}%</td>`).join('')}<td>${S.diplomas[x.n]?'🎓 '+S.diplomas[x.n].score+'%':''}</td></tr>`).join('')}</tbody></table></div>
      <h3 class="kaartkop" style="margin-top:18px">Onderdelen op Niveau ${n}</h3>${DOMEINEN.map(d=>`<p class="klein" style="margin:4px 0"><b style="color:${d.k}">${d.kort}:</b> ${SUBDOMEINEN[d.id].map(s=>{const b=subB(n,d.id,s.id);return b===null?'':`${esc(s.naam)} ${b}%`}).filter(x=>x).join(' · ')}</p>`).join('')}</div></div>
    <h2 class="sectie">Foutenbank (open)</h2><div class="kaart tabelwrap"><table><thead><tr><th></th><th>Leerdoel</th><th>Niveau</th><th>Domein</th><th>Keer fout</th><th>Laatste antwoord</th><th>Goed</th><th>Herhaald goed</th></tr></thead><tbody>${open.map(([k,f])=>`<tr><td>${f.zf?'<b style="color:var(--fout)" title="Zeker én fout">!</b>':''}</td><td>${esc(LD[k].naam)}</td><td>${LD[k].niv}</td><td>${DOM[LD[k].dom].kort}</td><td>${f.keer||1}</td><td>${esc(f.kz||gegevenTekst(f.gegeven)||'')}</td><td>${esc(f.juist||'')}</td><td>${f.rij||0}/${f.nodig}</td></tr>`).join('')||'<tr><td colspan="8" class="zacht">Geen open fouten.</td></tr>'}</tbody></table></div>
    <h2 class="sectie">Toetsen</h2><div class="kaart tabelwrap"><table><thead><tr><th>Datum</th><th>Soort</th><th>Niveau</th><th>Poging</th><th>Totaal</th><th>Geslaagd</th><th>Terug naar</th></tr></thead><tbody>${(j.toetsen||[]).slice().reverse().map(t=>`<tr><td>${datumKort(t['Datum/tijd'])}</td><td>${esc(t.Soort||'Rekentoets')}</td><td>${t.Niveau}</td><td>${t.Poging||''}</td><td>${t['Totaal %']}%</td><td>${t.Geslaagd}</td><td>${esc(t['Terug naar domeinen']||'')}</td></tr>`).join('')||'<tr><td colspan="7" class="zacht">Nog geen toetsen.</td></tr>'}</tbody></table></div>
    ${(j.fouten||[]).length?`<h2 class="sectie">Laatste fouten</h2><div class="kaart tabelwrap"><table><thead><tr><th>Datum</th><th>Niveau</th><th>Leerdoel</th><th>Vraagtype</th><th>Antwoord</th><th>Goed</th><th>Zeker/twijfel</th><th>Fouttype</th></tr></thead><tbody>${j.fouten.slice(-40).reverse().map(f=>`<tr><td>${datumKort(f['Datum/tijd'])}</td><td>${f.Niveau}</td><td>${esc(LD[f.Leerdoel]?LD[f.Leerdoel].naam:f.Leerdoel)}</td><td>${esc(f.Vraagtype)}</td><td>${esc(f['Gekozen optie']||gegevenTekst(f['Gegeven antwoord']))}</td><td>${esc(f['Juiste antwoord'])}</td><td>${esc(String(f['Zeker/gok']||'').replace(/^Gok/,'Twijfel'))}</td><td>${esc(f.Fouttype)}</td></tr>`).join('')}</tbody></table></div>`:''}
    </div>`;
  });
};
function download(naam,tekst,type){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([tekst],{type})); a.download=naam; document.body.appendChild(a); a.click(); setTimeout(()=>a.remove(),100) }
function exportCsv(){
  const ll=DOC.data.leerlingen.filter(l=>!DOC.klas||l.Klas===DOC.klas); if(!ll.length) return;
  const kop=Object.keys(ll[0]); const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  download('rekentrainer-'+(DOC.klas||'alle')+'-'+vandaag()+'.csv','﻿'+[kop.map(q).join(';')].concat(ll.map(l=>kop.map(k=>q(l[k])).join(';'))).join('\n'),'text/csv');
}
function exportJson(){ download('rekentrainer-'+vandaag()+'.json',JSON.stringify(DOC.data,null,1),'application/json') }
function exportLeerling(){ download('rekentrainer-'+DOC.detail.leerling.id+'.json',JSON.stringify(DOC.detail,null,1),'application/json') }

// ---------- itemanalyse: welke leerdoelen zijn te makkelijk of te moeilijk? ----------
async function docAnalyse(){
  let items;
  if(DOC.data.lokaal){ items=Object.keys(S.ld).filter(k=>S.ld[k].p3).map(k=>({ld:k,pogingen:S.ld[k].p3,goed:S.ld[k].g3||0,zekerFout:S.ld[k].zf3||0,leerlingen:1})) }
  else try{ items=(await api('analyse',{docentcode:DOC.code,klas:DOC.klas})).items }catch(e){ melding(esc(e.message)); return }
  DOC.sj=null; if(!DOC.data.lokaal) try{ const j=await api('itemanalyse',{docentcode:DOC.code}); DOC.sj=j.sjablonen||[]; DOC.sjMin=j.min||30 }catch(e){ DOC.sj=null }
  DOC.analyse=items.filter(x=>LD[x.ld]).map(x=>Object.assign(x,{p:Math.round(100*x.goed/x.pogingen),zf:Math.round(100*x.zekerFout/x.pogingen)})); go('docentAnalyse');
}
const signaal = x => x.pogingen<10?['te weinig data','zacht']:x.p>=90?['erg makkelijk: eerder overslaan of naar een lager niveau','groen']:x.p<40?['erg moeilijk: extra instructie of later aanbieden','rood']:x.zf>=25?['veel zeker-fout: hardnekkige misconceptie','rood']:['passend','groen'];
SCHERMEN.docentAnalyse=function(){
  const a=(DOC.analyse||[]).slice().sort((x,y)=>LD[x.ld].niv-LD[y.ld].niv||x.p-y.p);
  return `<div class="wrap"><div class="top"><button class="terug" onclick="go('docent')">← Dashboard</button><h1>Analyse van de vragen${DOC.klas?' · '+esc(DOC.klas):''}</h1><button class="knop zacht klein" onclick="analyseCsv()">CSV</button></div>
   <p class="zacht">Per leerdoel: het percentage goed bij de <b>eerste zelfstandige poging</b> (p-waarde). Tussen 40% en 90% is een opgave goed op niveau. Gebruik dit om instructie te plannen en om de indeling van leerdoelen over niveaus bij te stellen.</p>
   ${a.length?`<div class="kaart tabelwrap"><table><thead><tr><th>Leerdoel</th><th>Niveau</th><th>Pogingen</th><th>Leerlingen</th><th>% goed</th><th>% zeker-fout</th><th>Signaal</th></tr></thead><tbody>${a.map(x=>{ const [t,k]=signaal(x); return `<tr><td>${esc(LD[x.ld].naam)}</td><td>${LD[x.ld].niv}</td><td>${x.pogingen}</td><td>${x.leerlingen}</td><td>${balk(x.p)} ${x.p}%</td><td>${x.zf}%</td><td><span class="chip ${k}">${t}</span></td></tr>` }).join('')}</tbody></table></div>`:'<div class="kaart"><p>Nog geen gegevens. Zodra leerlingen oefenen, verschijnt hier per leerdoel hoe moeilijk het is.</p></div>'}${sjabloonHtml()}</div>${VOET()}`;
};
function analyseCsv(){ download('itemanalyse-'+vandaag()+'.csv',['leerdoel;niveau;domein;pogingen;leerlingen;% goed;% zeker-fout'].concat((DOC.analyse||[]).map(x=>[x.ld,LD[x.ld].niv,LD[x.ld].dom,x.pogingen,x.leerlingen,x.p,x.zf].join(';'))).join('\n'),'text/csv') }

// ---------- automatische kwaliteitscontrole per opgavesjabloon (leerdoel + vraagvorm) ----------
const VORMNAAM={open:'Zelf doen',mc:'Meerkeuze',sab:'Saboteur',tabel:'Verhoudingstabel',volgorde:'Volgorde',koppel:'Koppel',v3:'Drie antwoorden',faded1:'Voorbeeld (fase 1)',faded2:'Invulsom (fase 2)'};
function sjabloonHtml(){
  if(DOC.data&&DOC.data.lokaal) return '<div class="kaart"><p class="zacht">De automatische kwaliteitscontrole werkt met de gegevens van alle leerlingen in de Sheet. In de lokale test is die niet beschikbaar.</p></div>';
  if(!DOC.sj) return '<div class="kaart"><p class="zacht">De kwaliteitscontrole kon niet worden geladen. Probeer het later opnieuw of meld het via info@op-niveau.nl.</p></div>';
  const rang={Verdacht:0,Geblokkeerd:1,'Werkt goed':3,Actief:2,'Te weinig gegevens':4};
  const l=DOC.sj.filter(x=>x.Sjabloon).sort((a,b)=>(rang[a.Status]??4)-(rang[b.Status]??4)||(b.Pogingen||0)-(a.Pogingen||0));
  const tel=st=>l.filter(x=>x.Status===st).length;
  const knop=x=>{ const sj=esc(x.Sjabloon); return x.Docent?`<button class="knop zacht klein" onclick="zetSjabloon('${sj}','')">Automatisch</button>`:x.Status==='Geblokkeerd'?`<button class="knop klein" onclick="zetSjabloon('${sj}','vrijgegeven')">Herstel</button>`:`<button class="knop zacht klein" onclick="zetSjabloon('${sj}','geblokkeerd')">Blokkeer</button>` };
  const chip={Verdacht:'rood',Geblokkeerd:'rood','Werkt goed':'groen',Actief:'groen','Te weinig gegevens':'zacht'};
  return `<h2 style="margin-top:28px">Automatische kwaliteitscontrole</h2>
   <p class="zacht">Per opgavesjabloon (leerdoel + vraagvorm) houdt het systeem bij hoe vaak hij goed gaat, hoe lang het duurt, hoe vaak leerlingen afhaken, en of <b>sterke leerlingen</b> hem vaker goed hebben dan zwakke (discriminatie). Vanaf ${DOC.sjMin} pogingen krijgt een sjabloon dat slecht lijkt te werken de status <b>verdacht</b>. Hij wordt dan nog wel aangeboden: bekijk hem zelf (of laat een vakgenoot kijken) en kies <b>Blokkeer</b> als hij echt niet deugt. Automatisch blokkeren staat uit, omdat de aantallen in een pilot klein zijn. Sjablonen die goed onderscheiden krijgen vaker een beurt. Met <b>Herstel</b> zet je een sjabloon terug.</p>
   <div class="hteller" style="max-width:520px"><div><b>${tel('Verdacht')}</b><small>verdacht</small></div><div><b>${tel('Geblokkeerd')}</b><small>geblokkeerd</small></div><div><b>${tel('Werkt goed')}</b><small>werkt goed</small></div><div><b>${tel('Te weinig gegevens')}</b><small>te weinig gegevens</small></div></div>
   ${l.length?`<div class="kaart tabelwrap"><table><thead><tr><th>Leerdoel</th><th>Vorm</th><th>Pogingen</th><th>% goed</th><th>Discr.</th><th>Afgehaakt</th><th>Tijd</th><th>Status</th><th></th></tr></thead><tbody>${l.map(x=>{ const ld=LD[x.Leerdoel]; const n=+x.Pogingen||0, sk=+x.Overgeslagen||0;
     return `<tr><td>${esc(ld?ld.naam:x.Leerdoel)}<br><small class="zacht">Niveau ${ld?ld.niv:x.Niveau} · ${esc(x.Leerdoel)}</small></td><td>${esc(VORMNAAM[x.Vorm]||x.Vorm)}</td><td>${n}</td><td>${n?Math.round(100*(+x.Goed||0)/n)+'%':'–'}</td><td>${x.Discriminatie===''||x.Discriminatie==null?'–':nl(+x.Discriminatie,2)}</td><td>${n+sk?Math.round(100*sk/(n+sk))+'%':'–'}</td><td>${x['Gem. tijd (s)']?x['Gem. tijd (s)']+' s':'–'}</td><td><span class="chip ${chip[x.Status]||'zacht'}">${esc(x.Status||'')}</span>${x.Reden?`<br><small class="zacht">${esc(x.Reden)}</small>`:''}</td><td>${knop(x)}</td></tr>` }).join('')}</tbody></table></div>`:'<div class="kaart"><p class="zacht">Nog geen gegevens. Na elke gemaakte opgave komt er een regel bij in het tabblad Sjablonen van de Sheet.</p></div>'}`;
}
async function zetSjabloon(sj,status){
  try{ await api('sjabloonstatus',{docentcode:DOC.code,sj,status}); const j=await api('itemanalyse',{docentcode:DOC.code}); DOC.sj=j.sjablonen||[]; SJ.t=0; melding(status==='vrijgegeven'?'Sjabloon hersteld: hij wordt weer aangeboden.':status==='geblokkeerd'?'Sjabloon geblokkeerd.':'Sjabloon staat weer op automatisch.'); go('docentAnalyse') }catch(e){ melding(esc(e.message)) }
}

// Instructiegroepjes: leerlingen met dezelfde denkfout samen, plus per leerling de eigen denkfouten.
function instructieGroepjesHtml(d){
  const m=(d.topmisc||[]).filter(t=>t.wie&&t.wie.length);
  if(!m.length) return d.topmisc&&d.topmisc.length?'<p class="zacht klein">Instructiegroepjes verschijnen zodra de server is bijgewerkt.</p>':'';
  const groepen=m.filter(t=>t.wie.length>=2).slice(0,6);
  const perLl={}; m.forEach(t=>t.wie.forEach(w=>{ (perLl[w.id]=perLl[w.id]||{naam:w.naam,mis:[]}).mis.push({naam:t.naam,keer:w.keer}) }));
  const ll=Object.values(perLl).sort((a,b)=>String(a.naam).localeCompare(String(b.naam)));
  return `<h2 class="sectie">Voorstel instructiegroepjes${DOC.klas?' in '+esc(DOC.klas):''}</h2><p class="zacht klein">Leerlingen met dezelfde denkfout bij elkaar. Een groepje van 3 tot 6 leerlingen, tien minuten aan de instructietafel, werkt het best. Leerlingen kunnen in meer groepjes staan: begin bij de bovenste.</p>
   <div class="groepjes">${groepen.length?groepen.map((t,i)=>`<div class="kaart"><span class="eyebrow" style="color:var(--knop)">Groepje ${i+1} · ${t.wie.length} leerlingen</span><h3 style="margin:6px 0">${esc(t.naam)}</h3><p class="klein">${t.wie.slice(0,8).map(w=>esc(w.naam)+` <span class="zacht">(${w.keer}×)</span>`).join(', ')}${t.wie.length>8?` en nog ${t.wie.length-8}`:''}</p><p class="zacht klein">${esc(misTip(t.naam))}</p></div>`).join(''):'<p class="zacht">Nog geen denkfout die bij twee of meer leerlingen voorkomt.</p>'}</div>
   <details style="margin-top:10px"><summary><b>Denkfouten per leerling</b></summary><div class="kaart tabelwrap"><table><thead><tr><th>Leerling</th><th>Denkfouten (meest voorkomend eerst)</th></tr></thead><tbody>${ll.map(l=>`<tr><td>${esc(l.naam)}</td><td class="klein">${l.mis.sort((a,b)=>b.keer-a.keer).slice(0,4).map(x=>esc(x.naam)+` (${x.keer}×)`).join(' · ')}</td></tr>`).join('')}</tbody></table></div></details>`;
}

// ---------- terugblik van vandaag: de drie meest gemaakte denkfouten, met een uitlegopgave voor op het bord ----------
function serverMeldingHtml(){
  if(!serverModus()||!serverVersie||serverVersie>=SERVER_MIN) return '';
  return `<div class="kaart servermelding"><b>De server is ouder dan de app.</b> Sommige onderdelen werken pas na een update van de server. Meld het via info@op-niveau.nl. <span class="zacht">(server ${serverVersie}, app vraagt ${SERVER_MIN})</span></div>`;
}
function terugblikHtml(d){
  if(!d.topmiscVandaag) return '';   // oude server
  const t=d.topmiscVandaag.slice(0,3); const waar=DOC.klas?' in '+esc(DOC.klas):'';
  if(!t.length) return `<div class="kaart" style="margin-bottom:18px"><h3 class="kaartkop">Terugblik van vandaag</h3><p class="klein zacht" style="margin:0">Vandaag nog geen denkfouten${waar}. Vernieuw aan het eind van de les.</p></div>`;
  DOC.terug=t;
  return `<div class="kaart" style="margin-bottom:18px"><h3 class="kaartkop">Terugblik van vandaag${waar}</h3>
    <p class="klein zacht" style="margin:0 0 8px">De denkfouten die vandaag het vaakst voorkwamen. Bespreek de bovenste klassikaal: zet een uitlegopgave op het bord, laat leerlingen eerst zelf rekenen en toon dan de uitwerking met de denkfout ernaast.</p>
    ${t.map((x,i)=>{ const ld=(x.leerdoelen||[]).find(k=>LD[k]);
      return `<div class="rij" style="align-items:flex-start;gap:12px"><div style="flex:1"><b>${i+1}. ${esc(x.naam)}</b> <span class="zacht klein">· ${x.leerlingen} leerling${x.leerlingen===1?'':'en'}, ${x.keer} keer${x.zeker?`, ${x.zeker} keer zeker`:''}${ld?` · vooral bij ${esc(LD[ld].naam)}`:''}</span><div class="klein">${esc(misTip(x.naam))}</div></div>${ld?`<button class="knop klein" onclick="bordOpgave('${ld}',${i})">Op het bord</button>`:''}</div>` }).join('')}</div>`;
}
function bordOpgave(ldId,i){
  const ld=LD[ldId]; if(!ld) return;
  const it=maakItem(ldId,{trede:3,vorm:ld.opties?'mc':(ld.antw?'open':null),bron:'bord'});
  const juist=it.vorm==='mc'?((it.opties||[]).find(o=>o.goed)||{}).t:(ld.antw?antwTekst(ld,it.v):'');
  const naam=DOC.terug&&DOC.terug[i]?DOC.terug[i].naam:'';
  const oud=$('#bord'); if(oud) oud.remove();
  const el=document.createElement('div'); el.id='bord'; el.className='bord';
  el.innerHTML=`<div class="wrap"><span class="eyebrow">${esc(naam||'Uitlegopgave')} · Niveau ${ld.niv} · ${esc(ld.naam)}</span>
    <div class="vraag" style="margin-top:12px">${it.vraag}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}
    ${it.vorm==='mc'?`<ol type="${rekenLabels([it.vraag,it.fig,it.tekst].join(' '),it.opties)[0]==='1'?'1':'A'}"${rekenLabels([it.vraag,it.fig,it.tekst].join(' '),it.opties)[0]==='P'?' start="16"':''} class="vraag" style="font-size:clamp(18px,2vw,26px)">${it.opties.map(o=>`<li>${o.t}</li>`).join('')}</ol>`:''}
    <div id="bordUit" hidden style="margin-top:18px"><div class="fb goed"><b>Antwoord: ${juist||'zie de uitwerking'}</b></div>${uitwerkingHtml(it)}${contrastHtml(it)}</div>
    <div class="bordvoet"><button class="knop" onclick="const u=$('#bordUit');u.hidden=!u.hidden;this.textContent=u.hidden?'Toon de uitwerking':'Verberg de uitwerking'">Toon de uitwerking</button><button class="knop zacht" onclick="bordOpgave('${ldId}',${i})">Andere getallen</button><button class="knop zacht" onclick="$('#bord').remove()">Sluiten</button></div></div>`;
  document.body.appendChild(el); try{ toegankelijk(el) }catch(e){}
}
