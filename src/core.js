// Rekentrainer © 2026 Op Niveau. Alle rechten voorbehouden. Zie LICENSE.
// ===== Rekenen op Niveau · kern: instellingen, hulpfuncties, staat, opslag en synchronisatie =====
// De oude Google Apps Script-server (naam + inschrijfcode, Google Sheet) is uit: anoniem door ontwerp.
// Leerlingen gaan via het schoolkaartje (scholenplatform) of het ouderaccount (gezin); beide staan in S.srv.
const DATA_ENDPOINT_URL = (typeof window!=="undefined"&&typeof window.RON_GS_TEST==="string")?window.RON_GS_TEST:"";   // alleen tests (gs-mock) zetten RON_GS_TEST
// Online = de echte app met servers (scholenplatform, ouderomgeving). Tests zetten window.TON_ENDPOINT='' voor testmodus.
const OPN_ONLINE = !(typeof window!=="undefined"&&window.TON_ENDPOINT==="");
const BOUW = '/*BOUW*/';
// Schoolpilots. De code op het kaartje begint met de twee letters van de school (KU-ABCDE-FGHJK). De app praat dan met het
// scholenplatform van Op Niveau (Supabase in de EU, functie `school`): alleen codes en nummers, geen namen, geen e-mailadressen.
// url leeg = pilot nog niet gestart.
const SCHOLENPLATFORM = 'https://pgdnappzbdlukhtjpkhk.supabase.co/functions/v1/school?app=rekenen';
const PILOTS = { KU: { school:'Kindcentrum De Kerkuil', pad:'dekerkuil', url:SCHOLENPLATFORM }, VB: { school:'Uw school', pad:'uwschool', url:'' } };   // VB = voorbeeldschool voor folders, alleen demo   // pad = eigen adres: …/dekerkuil/
function pilotVan(code){ const m=String(code||'').toUpperCase().replace(/[^A-Z0-9:]/g,'').match(/^([A-Z]{2})/); return m&&PILOTS[m[1]]?Object.assign({prefix:m[1]},PILOTS[m[1]]):null }
// school uit de link (?school=KU) of eerder op dit apparaat onthouden: dan toont de app alleen het inloggen met een kaartje.
// Een koppellink van een ouder (?koppel=…) is thuisgebruik: dan vergeten we een eerder onthouden school (bijvoorbeeld van een demo).
// Dat geldt ook voor de gratis instaptoets en de koppelcode vanaf het startscherm van Op Niveau (?test=1, ?koppelen=1) en voor de
// Op Niveau-app uit de winkel: wie daar binnenkomt, hoort nooit in de huisstijl van een school terecht te komen.
const SCHOOL = (()=>{ try{ const z=new URLSearchParams(location.search), q=(z.get('school')||'').toUpperCase();
  const thuis=z.get('koppel')||z.get('test')==='1'||z.get('koppelen')==='1'||/OpNiveauApp/.test(navigator.userAgent||'');
  if(q==='GEEN'||(!q&&thuis)){ localStorage.removeItem('ron-school'); return '' } if(PILOTS[q]){ localStorage.setItem('ron-school',q); return q } const o=localStorage.getItem('ron-school'); return PILOTS[o]?o:'' }catch(e){ return '' } })();
// Installeren vanaf de schoolpagina: de app op het beginscherm moet weer bij het inloggen met een kaartje openen.
// Op de iPad heeft die app een eigen geheugen (dus geen onthouden school): daarom een eigen manifest met ?school=KU.
if(SCHOOL){ try{ const l=document.querySelector('link[rel="manifest"]'); if(l) l.href='manifest-'+SCHOOL.toLowerCase()+'.webmanifest' }catch(e){} }
// Groepen en klassen. Vanaf klas 1 met schooltype: dat bepaalt start van de instaptoets en het doelniveau.
const GROEPEN = ['groep 3','groep 4','groep 5','groep 6','groep 7','groep 8'];
const SCHOOLTYPEN = [{id:'vmbo',jaren:4,start:4,doel:8},{id:'havo',jaren:5,start:5,doel:11},{id:'vwo',jaren:6,start:6,doel:12}];
const KLASSEN = GROEPEN.concat(...SCHOOLTYPEN.map(t=>Array.from({length:t.jaren},(_,i)=>`klas ${i+1} ${t.id}`)));
const VER = 2;                            // versie van de opgeslagen staat (2 = 12 niveaus)
// Ontwikkelaarsmodus (ontgrendeld met de docentcode): eigen opslag, niets naar de server, telt niet mee in statistieken.
// Testlink voor Sander: alleen op raw.githack.com of lokaal, nooit op de echte site. ?proef=3 (of 4, 5 ...): de ontwikkelaarsmodus
// gaat aan met een nieuw profiel in die groep, en het ontwikkelaarsscherm opent (instaptoets starten, alle vragen per niveau).
// In de ontwikkelaarsmodus gaat er niets naar de server.
(()=>{ try{ const m=location.search.match(/[?&]proef=(\d+)/); if(!m||!/^(raw\.githack\.com|127\.0\.0\.1|localhost)$/.test(location.hostname)) return;
  localStorage.setItem('rekenkracht-dev','1'); sessionStorage.setItem('proef-groep',m[1]) }catch(e){} })();
const DEV_VLAG='rekenkracht-dev', DEV = (()=>{ try{ const v=localStorage.getItem(DEV_VLAG); return gsMaster()&&v!=='0' }catch(e){ return false } })();   // master-inlog (master.js): standaard aan
const KEY = DEV ? 'rekenkracht-dev-staat' : 'rekenvel-v1';
const OUTBOX = 'rekenvel-outbox';
const IDLE_MS = 90*1000;

// ref = waar het niveau ongeveer op aansluit. Voor groep 3–6 bestaan geen referentieniveaus (1F is het fundamentele
// niveau voor eind groep 8), daarom staat daar de groep. De niveaus zijn nog niet statistisch geijkt: de app zegt
// "oefent op 2F-niveau", niet "heeft 2F".
const NIVEAUS = [
  {n:1,ref:'Groep 3',titel:'Tellen en rekenen tot 20',  sub:'Getallen tot 20 en 100, plus en min, geld en klok, patronen'},
  {n:2,ref:'Groep 4',titel:'Tafels en getallen tot 1000',sub:'Tafels, eerlijk verdelen, meten en tijd, eenvoudige tabellen'},
  {n:3,ref:'Groep 5',titel:'Cijferen en eerste breuken', sub:'Onder elkaar rekenen, delen, breuken, omtrek en staafgrafieken'},
  {n:4,ref:'Groep 6',titel:'Op weg naar 1F',          sub:'Grote getallen, kommagetallen, verhoudingstabel, schaal en eenheden'},
  {n:5,ref:'1F',titel:'Basis op orde',       sub:'Hele getallen, eenvoudige breuken en procenten, maten en tabellen'},
  {n:6,ref:'1S',titel:'Stevige basis',       sub:'Kommagetallen, verhoudingstabellen, oppervlakte en grafieken'},
  {n:7,ref:'1S → 2F',titel:'Op weg naar 2F', sub:'Procenten, schaal, eenheden omrekenen en formules in woorden'},
  {n:8,ref:'2F',titel:'Niveau 2F',           sub:'Alle onderdelen van het 2F-niveau door elkaar'},
  {n:9,ref:'2F → 3F',titel:'Op weg naar 3F', sub:'Procentuele verandering, snelheid, inhoud en negatieve getallen'},
  {n:10,ref:'3F',titel:'3F in aanloop',      sub:'Groeifactoren, Pythagoras, machten en formules'},
  {n:11,ref:'3F',titel:'3F basis',           sub:'Rente, indexcijfers, gelijkvormigheid en statistiek'},
  {n:12,ref:'3F',titel:'3F eindniveau',      sub:'Gemengde, complexe contexten op het hoogste rekenniveau'}
];
// subdomeinen (onderdelen): het wiel op de domeinpagina heeft per onderdeel een ring per niveau
const SUBDOMEINEN = {
  G:[{id:'getalbegrip',naam:'Getalbegrip'},{id:'bewerkingen',naam:'Bewerkingen'},{id:'breuken',naam:'Breuken'},{id:'komma',naam:'Kommagetallen'},{id:'negatief',naam:'Negatief en machten'}],
  V:[{id:'vtabel',naam:'Verhoudingstabel'},{id:'schaal',naam:'Schaal en snelheid'},{id:'procent',naam:'Procenten'},{id:'pverandering',naam:'Procentuele verandering'},{id:'groei',naam:'Groei en rente'}],
  M:[{id:'eenheden',naam:'Eenheden omrekenen'},{id:'tijd',naam:'Tijd en geld'},{id:'oppervlak',naam:'Omtrek en oppervlakte'},{id:'inhoud',naam:'Inhoud'},{id:'meetkunde',naam:'Meetkunde'}],
  B:[{id:'tabellen',naam:'Tabellen'},{id:'grafieken',naam:'Grafieken'},{id:'formules',naam:'Formules'},{id:'statistiek',naam:'Statistiek'}]
};
// Startniveau van de instaptoets: groep 3 = Niveau 1 … groep 8 = Niveau 6; vwo klas 1 = Niveau 7 … klas 6 = Niveau 12.
// havo start één niveau lager, vmbo twee. Het doelniveau (eindniveau) verschilt per schooltype.
function startNiveau(klas){ const k=String(klas||''); const g=k.match(/^groep (\d)/); if(g) return +g[1]-2;
  const m=k.match(/^klas (\d) (\w+)/); if(m){ const t=SCHOOLTYPEN.find(x=>x.id===m[2])||SCHOOLTYPEN[2]; return Math.min(t.doel,t.start+ +m[1]) } return 5 }
function doelNiveau(klas){ const m=String(klas||'').match(/^klas \d (\w+)/); return m?(SCHOOLTYPEN.find(x=>x.id===m[1])||{doel:12}).doel:12 }
const STARTNIVEAU_KLAS = Object.fromEntries(KLASSEN.map(k=>[k,startNiveau(k)]));
// oude staat (8 niveaus, klassen '1e klas', 'Thuis') omzetten naar 12 niveaus: Niveau n wordt n+4
const KLAS_OUD = {'1e klas':'klas 1 vwo','2e klas':'klas 2 vwo','3e klas':'klas 3 vwo','4e klas':'klas 4 vwo','5e klas':'klas 5 vwo','6e klas':'klas 6 vwo','Thuis':'groep 6'};
function migreer(st){
  if(!st||typeof st!=='object'||(st.ver||1)>=VER) return st;
  const p=x=>typeof x==='number'&&x>0?x+4:x;
  st.niv=p(st.niv); st.max=p(st.max); st.recNiv=p(st.recNiv); if(st.plaatsing&&st.plaatsing.niv) st.plaatsing=Object.assign({},st.plaatsing,{niv:p(st.plaatsing.niv)});
  st.dom=Object.fromEntries(Object.entries(st.dom||{}).map(([k,v])=>{ const [n,d]=k.split('.'); return [(+n+4)+'.'+d,v] }));
  st.diplomas=Object.fromEntries(Object.entries(st.diplomas||{}).map(([k,v])=>[String(+k+4),v]));
  Object.values(st.fb||{}).forEach(f=>{ if(f&&f.niv) f.niv=p(f.niv) });
  (st.toetsen||[]).forEach(t=>{ if(t){ if(t.niveau) t.niveau=p(t.niveau); if(t.niv) t.niv=p(t.niv) } });
  if(KLAS_OUD[st.klas]) st.klas=KLAS_OUD[st.klas];
  st.ver=VER; return st;
}
const DOMEINEN = [
  {id:'G',naam:'Getallen',kort:'Getallen',k:'#C8651A',ic:'🔢'},
  {id:'V',naam:'Verhoudingen',kort:'Verhoudingen',k:'#1F6FA8',ic:'⚖️'},
  {id:'M',naam:'Meten en meetkunde',kort:'Meten',k:'#2E7D4F',ic:'📐'},
  {id:'B',naam:'Verbanden',kort:'Verbanden',k:'#6544B8',ic:'📈'}
];
const DOM = Object.fromEntries(DOMEINEN.map(d=>[d.id,d]));
const FOCUS_G8 = {sub:['procent','pverandering','breuken']};   // zwakke plekken groep 8: procenten en breuken (referentiesets CvTE, Slimme Start groep 7-8, 1-1-2027)
const DREMPEL = 80;                       // beheersing waarbij een domein "Klaar voor de toets" is
const MEDAILLES = [{n:'brons',e:'🥉',min:50},{n:'zilver',e:'🥈',min:80},{n:'goud',e:'🥇',min:95}];

// ---------- hulpfuncties ----------
const $ = (s,el=document)=>el.querySelector(s);
const $$ = (s,el=document)=>[...el.querySelectorAll(s)];
// Maakt alle teksten in een serverantwoord onschadelijk: tekens waarmee HTML of script te maken is, worden gelijkende leestekens.
// Zo kan een leerling via zijn naam, antwoord of opgeslagen voortgang nooit code laten draaien in het docentenscherm.
const ONTSMET={'<':'‹','>':'›','"':'”',"'":'’','`':'ˋ','&':'＆','\\':'∖'};
const ontsmet = x => typeof x==='string'?x.replace(/[<>"'`&\\]/g,c=>ONTSMET[c]):Array.isArray(x)?x.map(ontsmet)
  :x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[ontsmet(k),ontsmet(v)])):x;
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rondaf = (x,d=2)=>{ const f=Math.pow(10,d); const y=Number((x*f).toPrecision(15)); const z=Math.sign(y)*Math.round(Math.abs(y))/f; return z===0?0:z }; // toPrecision: 38,325 is in de computer 38,32499… en moet 38,33 worden (checkronde 17-12)
const duiz = s => s.replace(/\B(?=(\d{3})+(?!\d))/g,'.');
// getal in Nederlandse notatie: max d decimalen, geen overbodige nullen; duizendtallen met punt (vanaf 10.000)
function nl(x,d=4){
  if(typeof x!=='number'||!isFinite(x)) return String(x);
  const neg=x<0; let s=String(rondaf(Math.abs(x),d));
  if(/e/.test(s)) s=Math.abs(x).toFixed(d).replace(/0+$/,'').replace(/\.$/,'');
  let [h,dd]=s.split('.'); if(h.length>4) h=duiz(h);
  return (neg?'−':'')+h+(dd?','+dd:'');
}
const eur = (x,altijdCent=false) => { const c=Math.abs(rondaf(x,2)%1)>1e-9||altijdCent; const [h,d]=Math.abs(rondaf(x,2)).toFixed(2).split('.'); return '€\u00a0'+(x<0?'−':'')+(h.length>3?duiz(h):h)+(c?','+d:',-') };
const pct = x => nl(x,2)+'%';
function parseGetal(s){
  if(s==null) return NaN;
  s=String(s).trim().replace(/[−–](?=\s*\d)/g,'-');
  // schrijfwijzen die kinderen ook gebruiken (keuring 25-12): ½-teken, "1 en 1/2", "€ 35,-", 58°, 22 °C, 50 m2
  s=s.replace(/(\d)\s*([½¼¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])/g,'$1 $2').replace(/[½¼¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g,c=>({'½':'1/2','¼':'1/4','¾':'3/4','⅓':'1/3','⅔':'2/3','⅕':'1/5','⅖':'2/5','⅗':'3/5','⅘':'4/5','⅙':'1/6','⅚':'5/6','⅛':'1/8','⅜':'3/8','⅝':'5/8','⅞':'7/8'})[c]);
  { const h=s.replace(/^€\s*/,'').match(/^(-?)(\d+)\s*en\s+(?:een\s+)?(halve|half|kwartier|kwart|drie\s*kwart|twee\s*derde|derde)(?![a-zA-Z])\s*[a-zA-Z]*$/i); if(h){ const w=h[3].toLowerCase().replace(/\s+/g,''); return (h[1]?-1:1)*(Number(h[2])+({half:.5,halve:.5,kwartier:.25,kwart:.25,driekwart:.75,tweederde:2/3,derde:1/3})[w]) }
    if(/^(€\s*)?-?\d+\s*en\s+[a-zA-Z]/.test(s)) return NaN }   /* '4 en iets' dat we niet kennen: melding i.p.v. stil 4 (keuring 27-12) */   // 4 en een half uur (ronde 27-12)
  s=s.replace(/^(-?\d+)\s+en\s+(\d+\s*\/\s*\d+)/,'$1 $2').replace(/,\s*[-–—]{1,2}$/,'').replace(/\s*°\s*C?$/i,'').replace(/(\d)\s*((?:[kdcm]?m|m))\s*[23²³]$/,'$1 $2').replace(/^(-?\d+)\s+op\s+(\d+)$/,'$1/$2').trim();   // 50 m2 = 50; '1 op 3' = 1/3; '12 of 3' blijft geen getal
  const gem=s.replace(/[€%]/g,'').trim().match(/^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)\s*[a-zA-Z]*$/); // gemengd getal: 1 1/6
  if(gem) return (gem[1]?-1:1)*(Number(gem[2])+Number(gem[3])/Number(gem[4]));
  s=s.replace(/[€%\s]/g,'').replace(/[a-zA-Z²³\/]+$/,'');
  if(/^-?[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(s)) s=s.replace(/\./g,'');
  s=s.replace(',','.');
  if(/^-?\d+\/\d+$/.test(s)){ const [a,b]=s.split('/'); return Number(a)/Number(b) }
  return s===''||!/^-?(\d+\.?\d*|\.\d+)$/.test(s)?NaN:Number(s);
}
const vandaag = ()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function weekId(d=new Date()){const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const dn=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-dn);const y=new Date(Date.UTC(t.getUTCFullYear(),0,1));return t.getUTCFullYear()+'-W'+String(Math.ceil(((t-y)/864e5+1)/7)).padStart(2,'0')}
const datumKort = t => t?new Date(t).toLocaleDateString('nl-NL',{day:'numeric',month:'short'}):'–';
const eid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function shuffle(a,r=Math.random){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

// ---------- seeded random (spiegelvragen = zelfde generator, andere seed) ----------
function RNG(seed){
  let a=seed>>>0||1;
  const f=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const r={ f,
    int:(lo,hi)=>lo+Math.floor(f()*(hi-lo+1)),
    pick:arr=>arr[Math.floor(f()*arr.length)],
    stap:(lo,hi,s)=>lo+s*Math.floor(f()*(Math.floor((hi-lo)/s)+1)),
    shuffle:arr=>shuffle(arr,f),
    naam:()=>r.pick(NAMEN), naam2:()=>{const a=r.pick(NAMEN);let b;do{b=r.pick(NAMEN)}while(b===a);return [a,b]},
    ja:(p=.5)=>f()<p
  };
  return r;
}
const NAMEN=['Sem','Noor','Daan','Aya','Milan','Sara','Mohammed','Lotte','Finn','Yara','Luuk','Emma','Bram','Fenna','Jayden','Zoë','Ravi','Lina','Thijs','Iris','Ilias','Julia','Mees','Nora','Jesse','Hanna','Ayoub','Sophie','Tim','Elif'];
const nieuweSeed = () => (Math.random()*2**31)>>>0;

// ---------- staat ----------
function nieuweStaat(){
  return { id:'', code:'', naam:'', klas:'', upd:0, aangemaakt:Date.now(),
    niv:0, max:0, plaatsing:null,            // niv 0 = nog geen instaptoets gemaakt
    ld:{}, dom:{}, fb:{}, toetsen:[], diplomas:{}, rec:[], recNiv:0,
    tijd:0, week:{}, dag:{}, gr:{}, aantal:0, goed:0, badges:[], th:'', ver:VER };
}
let S = null;

function laad(){
  const lees=k=>{ const r=localStorage.getItem(k); if(!r) return null; const o=JSON.parse(r); if(!o.ver) o.ver=1; return Object.assign(nieuweStaat(),o) };
  // een demo-profiel geldt maar een uur; daarna (en oude demo's zonder einddatum) is het weg
  const verlopen=o=>o&&o.demo&&!(o.demoTot>Date.now());
  try{ S=lees(KEY) }catch(e){ S=null }
  if(verlopen(S)){ S=null; try{ localStorage.removeItem(KEY) }catch(e){} }
  if(!S){ try{ S=lees(KEY+'-reserve') }catch(e){} }
  if(verlopen(S)){ S=null; try{ localStorage.removeItem(KEY+'-reserve') }catch(e){} }
  if(S&&(S.ver||1)<VER){ try{ localStorage.setItem(KEY+'-v1-kopie',JSON.stringify(S)) }catch(e){} S=migreer(S); bewaar(false) }
  if(S&&(S.gv||0)<3){ try{ gegevenOpschonen(S); bewaar(false); localStorage.setItem(KEY+'-reserve',JSON.stringify(S)); const vk=lees(KEY+'-v1-kopie'); if(vk){ gegevenDiep(vk,0); localStorage.setItem(KEY+'-v1-kopie',JSON.stringify(vk)) } }catch(e){} }   // getypte tekst volgens de witte lijst van 24-12 (privacy), ook de reservekopieën
}
function bewaar(sync=true){
  if(!S) return; S.upd=Date.now();
  try{ const oud=localStorage.getItem(KEY); if(oud) localStorage.setItem(KEY+'-reserve',oud); localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){}
  if(sync) planSync();
}

// ---------- samenvoegen (zelfde regels als server/Code.gs) ----------
const MAX_VELDEN = new Set(['tijd','aantal','goed','max','instapVrij']);   // instapVrij: de nieuwste toestemming van de ouder wint (Economie 28-12)
function merge(a,b,pad=''){
  if(a===undefined||a===null) return b; if(b===undefined||b===null) return a;
  if(Array.isArray(a)&&Array.isArray(b)){
    const ab=a.concat(b);
    if(ab.length&&ab.every(x=>x&&typeof x==='object'&&x.eid)){ const s=new Set(),u=[]; ab.forEach(x=>{if(!s.has(x.eid)){s.add(x.eid);u.push(x)}}); return u.sort((x,y)=>(x.tijd||0)-(y.tijd||0)) }
    if(ab.length&&ab.every(x=>typeof x==='string')){ const u=a.slice(); b.forEach(x=>{if(!u.includes(x))u.push(x)}); return u }
    return b;
  }
  if(typeof a==='object'&&typeof b==='object'){
    if('u' in a||'u' in b) return (a.u||0)>(b.u||0)?a:b;
    const o={}; for(const k of Object.keys(a).concat(Object.keys(b))) if(!(k in o)) o[k]=merge(a[k],b[k],pad+'.'+k); return o;
  }
  if(typeof a==='number'&&typeof b==='number'){ const v=pad.split('.').pop(); if(MAX_VELDEN.has(v)||pad.startsWith('.week.')||pad.startsWith('.dag.')||pad.startsWith('.tpa.')) return Math.max(a,b) }
  return b;
}
function mergeStaat(p,q){ const [o,n]=(p.upd||0)<=(q.upd||0)?[p,q]:[q,p]; const m=merge(o,n); m.upd=Math.max(o.upd||0,n.upd||0); return m }

// ---------- events (fouten, toetsen) voor de Sheet ----------
function outbox(){ try{ return JSON.parse(localStorage.getItem(OUTBOX)||'[]') }catch(e){ return [] } }
function zetOutbox(l){ try{ localStorage.setItem(OUTBOX,JSON.stringify(l.slice(-800))) }catch(e){} }
function event(ev){ if(!S||demoModus||S.demo) return; ev.eid=ev.eid||eid(); ev.tijd=ev.tijd||Date.now(); const l=outbox(); l.push(ev); zetOutbox(l); planSync(4000,ev.t==='toets') }

// ---------- server ----------
const serverModus = ()=>OPN_ONLINE||!!DATA_ENDPOINT_URL||!!(S&&S.srv);
// heeft dit account (of deze docent) een server om naar op te slaan? Een oud account van de Google-server niet meer: dat blijft op dit apparaat.
const heeftServer = data => !!serverUrl(data);
// welke server: docentacties naar de server van de docentcode, leerlingacties naar die van de leerling (pilot) of de gewone
function serverUrl(data){ if(data&&data.docentcode!==undefined) return (typeof DOC!=='undefined'&&DOC.srv)||DATA_ENDPOINT_URL; return (S&&S.srv)||DATA_ENDPOINT_URL }
let syncStatus='lokaal', syncTimer=null, bezig=false, syncTijd=0, syncFout='', demoModus=DEV, syncPoging=0, syncMislukt=0, serverVersie=0;
// De app vraagt om deze versie van server/Code.gs. Is de server ouder, dan ziet de docent een melding in het docentenscherm.
const SERVER_MIN = 3;
async function api(actie,data,url){
  const doel=url||serverUrl(data); if(!doel) throw new Error('Dit account staat alleen op dit apparaat. Op school log je in met het kaartje van je leerkracht.');
  let r; try{ r=await fetch(doel,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({actie},data))}) }
  catch(e){ throw new Error('Geen verbinding met de server ('+(e.message||e)+')') }
  const t=await r.text(); let j;
  try{ j=JSON.parse(t) }catch(e){ throw new Error('De server gaf geen geldig antwoord (HTTP '+r.status+'). Probeer het later opnieuw: '+t.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,140)) }
  serverVersie=j.sv||1; if(!j.ok){ const f=new Error(j.fout||'Serverfout'); f.status=r.status; throw f }
  // docentenscherm: gegevens die (deels) door leerlingen zijn ingevuld, kunnen nooit HTML of script worden
  return data&&data.docentcode!==undefined?ontsmet(j):j;
}
// Opslaan naar de server: hooguit eens per 45 seconden tijdens het oefenen (een hele klas tegelijk blijft zo binnen wat de
// server aankan), direct bij een toets, aan het eind van een ronde, als de app naar de achtergrond gaat of weer online komt.
// Een kleine willekeurige wachttijd voorkomt dat 30 iPads op exact hetzelfde moment versturen.
const SYNC_MIN_MS = 45000;
const SYNC_KEY = KEY+'-sync';
let syncGepland=0, syncNietVoor=0;
let syncNaSamen=false;
function planSync(ms=4000,dringend=false){
  if(!serverModus()||!heeftServer()||!S||!S.id||demoModus||S.demo) return;
  const nu=Date.now(); let wacht=ms; if(!dringend) wacht=Math.max(ms,SYNC_MIN_MS-(nu-syncPoging));
  wacht=Math.max(wacht,syncNietVoor-nu)+Math.floor(Math.random()*(dringend?800:3000));   // na een fout: eerst even wachten
  if(syncTimer&&syncGepland>nu&&syncGepland<=nu+wacht) return;                           // er staat al een eerdere opslag gepland
  clearTimeout(syncTimer); syncGepland=nu+wacht; syncTimer=setTimeout(()=>{ syncTimer=null; sync() },wacht);
}
function laatstVerstuurd(){ try{ return +localStorage.getItem(SYNC_KEY)||0 }catch(e){ return 0 } }
async function sync(){
  if(!serverModus()||!heeftServer()||!S||!S.id||bezig||demoModus||S.demo) return;
  if(typeof navigator!=='undefined'&&navigator.onLine===false){ syncStatus='offline'; toonSync(); return }
  bezig=true; syncStatus='bezig'; syncPoging=Date.now(); toonSync();
  const alle=outbox(), evs=alle.slice(0,300); evs.forEach(e=>{ e.n=(e.n||0)+1 }); zetOutbox(alle);   // n > 1: al eens verstuurd
  const upd=S.upd, metStaat=upd!==laatstVerstuurd();
  try{
    // pilot: de voornaam blijft op dit apparaat en gaat nooit mee naar de server
    // gezin: naam en groep beheert de ouder in het portaal; de stand van het abonnement hoort niet in de staat
    const uit=()=>S.pilot||S.gezin?Object.assign({},S,{naam:'',toegang:undefined}):S;
    // school (scholenplatform): een kleine samenvatting met alleen getallen voor het klassenoverzicht en het kwaliteitsdashboard
    const sam=S.pilot&&typeof samenvattingRij==='function'?{samenvatting:samenvattingRij()}:{};
    let j=await api('sync2',Object.assign({id:S.id,code:S.code,events:evs},metStaat?{staat:uit()}:{},sam,typeof opnDossierVak==='function'&&opnDossierVak()?{vak:opnDossierVak()}:{}));
    if(j.vraagStaat) j=await api('sync2',{id:S.id,code:S.code,staat:uit(),events:[]});
    if(j.staat){ const bew={code:S.code,naam:S.naam,srv:S.srv,pilot:S.pilot,pilotNr:S.pilotNr,pilotSchool:S.pilotSchool,gezin:S.gezin,toegang:S.toegang}; S=tpaNaSync(gegevenOpschonen(mergeStaat(S,migreer(j.staat)))); S.code=bew.code; if(bew.pilot||bew.gezin) Object.assign(S,bew) }
    if(j.toegang&&typeof gezinStand==='function') gezinStand(j.toegang);
    if(j.steun&&S&&S.gezin&&typeof steunVanServer==='function') steunVanServer(j.steun);
    const nietBewaard=j.toegang&&j.toegang.ok===false;   // gezin zonder lopend abonnement: de server bewaarde niets
    if(j.klasinst) S.klasinst=j.klasinst;
    // na samenvoegen met de server: meteen nog één keer sturen, zodat de klassamenvatting de samengevoegde stand heeft
    if(j.staat&&S.pilot&&!syncNaSamen){ syncNaSamen=true; setTimeout(()=>planSync(1000,true),0) } else if(!j.staat) syncNaSamen=false;
    const klaar=new Set(j.verwerkt||[]); zetOutbox(outbox().filter(e=>!klaar.has(e.eid)));
    // onthouden welke versie van de staat de server heeft; dan hoeft die de volgende keer niet opnieuw mee
    try{ localStorage.setItem(KEY,JSON.stringify(S)); if(!j.staat&&!nietBewaard&&S.upd===upd) localStorage.setItem(SYNC_KEY,String(upd)) }catch(e){}
    syncStatus='ok'; syncTijd=Date.now(); syncFout=''; syncMislukt=0; syncNietVoor=0;
    if(evs.length>=300&&outbox().length) setTimeout(()=>planSync(2000,true),0);   // er staat nog meer klaar
  }catch(e){
    // gezin: de server kent dit apparaat niet meer (ouder ontkoppelde het of verwijderde het account): dan stopt het oefenen hier
    if(e.status===401&&S&&S.gezin&&typeof gezinOntkoppeld==='function'){ bezig=false; gezinOntkoppeld(); toonSync(); return }
    syncStatus=navigator.onLine===false?'offline':'fout'; syncFout=String(e.message||e); syncMislukt++;
    const terug=Math.min(300000,30000*Math.pow(2,Math.min(4,syncMislukt-1)));   // 30 s, 1, 2, 4, 5 minuten
    syncNietVoor=Date.now()+terug; setTimeout(()=>planSync(terug,true),0);
  }
  bezig=false; toonSync();
}
function toonSync(){ const el=$('#syncStatus'); if(el) el.innerHTML=syncLabel() }
// oudste antwoord dat nog niet verstuurd is (voor de waarschuwing na een dag)
function oudsteNietVerstuurd(){ const l=outbox(); return l.length?Math.min(...l.map(e=>e.tijd||Date.now())):0 }
function syncLabel(){
  if(!serverModus()) return '<span class="sync">Testmodus: alleen op dit apparaat</span>';
  if(!heeftServer()) return '<span class="sync">Alleen op dit apparaat</span>';
  const n=outbox().length, oud=oudsteNietVerstuurd(), dag=oud&&Date.now()-oud>864e5;
  if(dag) return `<span class="sync fout" title="Maak verbinding met internet zodat je docent je werk ziet.">⚠ Werk sinds ${datumKort(oud)} nog niet verstuurd</span>`;
  if(syncStatus==='offline'||(typeof navigator!=='undefined'&&navigator.onLine===false)) return `<span class="sync offline" title="Alles wordt op deze iPad bewaard en verstuurd zodra er weer internet is.">Offline · je werk is veilig${n?` (${n} wacht)`:''}</span>`;
  if(syncStatus==='ok'&&!syncTijd) return '<span class="sync ok">✓ Bewaard op dit apparaat</span>';
  if(syncStatus==='ok') return `<span class="sync ok">✓ Opgeslagen ${new Date(syncTijd).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})}</span>`;
  if(syncStatus==='fout') return `<span class="sync fout" title="${esc(syncFout)}">Niet verstuurd, probeert het straks opnieuw</span>`;
  if(syncStatus==='bezig') return '<span class="sync">Opslaan…</span>';
  return '<span class="sync">Op dit apparaat opgeslagen</span>';
}
window.addEventListener('offline',()=>{ syncStatus='offline'; toonSync(); try{ melding('Je bent offline. Je kunt gewoon doorwerken: alles wordt bewaard en later verstuurd.',5000) }catch(e){} });
window.addEventListener('online',()=>{ syncStatus='lokaal'; syncNietVoor=0; toonSync(); planSync(500,true) });
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden'&&S&&S.id){ bewaar(false); clearTimeout(syncTimer); sync() } });

// ---------- oefentijd ----------
// Oefentijd per apparaat per dag (23-12-2026). S.dag neemt bij samenvoegen het hoogste getal van twee apparaten; hier
// telt elk apparaat zijn eigen seconden, zodat school + thuis op dezelfde dag samen optellen (server en ouderportaal).
// Het apparaatnummer is willekeurig en blijft op dit apparaat; het zegt niets over wie er oefent.
// apparaatnummer per account (privacy, 26-12): op één apparaat krijgen een schoolaccount en een thuisaccount elk een eigen
// willekeurig nummer ('p' + 8 tekens), zodat de server ze niet via S.tpa aan elkaar kan koppelen. De sleutel op het apparaat
// bevat alleen een hash van het account. Het oude gedeelde nummer van vóór 26-12 schrijft de app niet meer bij; de server zet
// het per account om naar 'o' + 8 tekens (hash van nummer en account), zonder tijd weg te gooien (keuring 16 r3: oefentijd mag
// niet zakken). Na een sync met zo'n omgezet nummer haalt de app de oude nummers weg (tpaNaSync), want die staan dan op de server.
function apparaatNr(){ try{ const acc=(S&&S.id)?((S.pilot||S.school?'s':S.gezin?'g':'a')+':'+S.id):'los'; let h=2166136261; for(const c of acc){ h^=c.charCodeAt(0); h=Math.imul(h,16777619)>>>0 } const k='opn-apparaat:'+h.toString(16).padStart(8,'0'); let a=localStorage.getItem(k);
  if(!a){ a='p'+(Math.random().toString(36)+'00000000').slice(2,10); localStorage.setItem(k,a) } return a }catch(e){ return 'x' } }
const TPA_NR=/^(p[a-z0-9]{8}|o[0-9a-f]{8}|x)$/;   /* p: nummer per account, o: oud nummer door de server omgezet, x: zonder localStorage */
function tpaNaSync(st){ const t=st&&st.tpa; if(!t||typeof t!=='object') return st; const ks=Object.keys(t); if(ks.some(k=>/^o[0-9a-f]{8}$/.test(k))) ks.forEach(k=>{ if(!TPA_NR.test(k)) delete t[k] }); return st }
function tijdPerApparaat(d,sec){
  S.tpa=S.tpa||{}; const a=apparaatNr(), t=S.tpa[a]=S.tpa[a]||{}; t[d]=(t[d]||0)+sec;
  try{ localStorage.removeItem('opn-apparaat') }catch(e){}   /* oud gedeeld nummer: niet meer bijschrijven; de server zet de tijd ervan om */   /* oud gedeeld nummer omzetten (max: zo telt niets dubbel als de server het nog eens terugstuurt) */
  // niet langer bewaren dan 62 dagen (afspraak privacy 23-12-2026): oudere datums en lege apparaten gaan eruit
  const g=new Date(); g.setDate(g.getDate()-62); const grens=g.getFullYear()+'-'+String(g.getMonth()+1).padStart(2,'0')+'-'+String(g.getDate()).padStart(2,'0');
  for(const [x,m] of Object.entries(S.tpa)){ for(const k of Object.keys(m||{})) if(k<grens) delete m[k]; if(!m||!Object.keys(m).length) delete S.tpa[x] }
  if(!S.tpa[a]) S.tpa[a]=t;
  const as=Object.keys(S.tpa); if(as.length>8) as.sort((x,y)=>Math.max(0,...Object.keys(S.tpa[x]).map(Date.parse))-Math.max(0,...Object.keys(S.tpa[y]).map(Date.parse))).slice(0,as.length-8).forEach(k=>delete S.tpa[k]);
}
// Oefenseconden op één dag ('JJJJ-MM-DD'): de som over de apparaten, of S.dag als dat meer is (staat van vóór 23-12-2026).
function tijdOpDag(d){ let som=0; for(const t of Object.values((S&&S.tpa)||{})) som+=(t&&t[d])||0; return Math.max(som,((S&&S.dag)||{})[d]||0) }
// Oefenseconden van dag van t/m dag tot (beide 'JJJJ-MM-DD', tot telt mee). Voor het docentdashboard en het ouderdeel.
function secTussen(van,tot){
  const dagen=new Set(Object.keys((S&&S.dag)||{})); for(const t of Object.values((S&&S.tpa)||{})) Object.keys(t||{}).forEach(d=>dagen.add(d));
  let s=0; for(const d of dagen) if(d>=van&&d<=tot) s+=tijdOpDag(d); return s;
}
let laatsteTik=Date.now(), oefenActief=false;
['pointerdown','keydown'].forEach(e=>document.addEventListener(e,()=>{laatsteTik=Date.now()},{passive:true}));
setInterval(()=>{
  if(!S||!S.id||!oefenActief||document.visibilityState!=='visible'||Date.now()-laatsteTik>IDLE_MS) return;
  S.tijd=(S.tijd||0)+15; const w=weekId(); S.week[w]=(S.week[w]||0)+15; const d=vandaag(); S.dag[d]=(S.dag[d]||0)+15; tijdPerApparaat(d,15);
  // groeilijn voor de voortgangsgrafiek (docent, later ouders): eens per minuut het niveau met de beheersing erbij, per week
  if(S.niv&&S.tijd%60===0&&typeof groeiNu==='function'){ S.gr=S.gr||{}; S.gr[w]={y:groeiNu(),u:Date.now()} }
  if(S.tijd%120===0) bewaar(); else { try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){} }
},15000);

// ---------- Getallen in woorden (verzoek 25-12) ----------
// Bij een getalvraag telt "vijf", "de vijf" of "five" net zo goed als 5 (tot ver boven de 100), ook met dezelfde eenheid
// erachter ("vijf jaar" = "5 jaar"). Niet andersom: is het goede antwoord een woord (Engels five), dan telt 5 niet. Niet bij ld.streng en niet als de vraag om het getal in letters vraagt.
const GW_NL={nul:0,een:1,'één':1,twee:2,drie:3,vier:4,vijf:5,zes:6,zeven:7,acht:8,negen:9,tien:10,elf:11,twaalf:12,dertien:13,veertien:14,vijftien:15,zestien:16,zeventien:17,achttien:18,negentien:19};
const GW_NL10={twintig:20,dertig:30,veertig:40,vijftig:50,zestig:60,zeventig:70,tachtig:80,negentig:90};
const GW_EN={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
function getalNl(s){ if(s==='') return 0;
  let m=/^(.*?)duizend(.*)$/.exec(s); if(m){ const a=m[1]===''?1:getalNl(m[1]), b=getalNl(m[2]); return a==null||b==null||a<1?null:a*1000+b }
  m=/^(.*?)honderd(.*)$/.exec(s); if(m){ const a=m[1]===''?1:getalNl(m[1]), b=getalNl(m[2]); return a==null||b==null||a<1||a>99||b>99?null:a*100+b }   /* ook twaalfhonderd */
  if(s in GW_NL) return GW_NL[s]; if(s in GW_NL10) return GW_NL10[s];
  m=/^(een|één|twee|drie|vier|vijf|zes|zeven|acht|negen)(?:en|ën)(twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig)$/.exec(s);
  return m?GW_NL[m[1]]+GW_NL10[m[2]]:null }
function getalEn(w){ let tot=0, nu=0, ok=false;
  for(const x of w){ if(x==='and') continue; if(x==='a'&&!ok){ nu=1; ok=true; continue }
    if(x in GW_EN){ const v=GW_EN[x], l=nu%100; if(ok&&l!==0&&!(l>=20&&l%10===0&&v<10)) return null; nu+=v; ok=true }   /* twenty one wel, one one niet */ else if(x==='hundred'&&ok){ nu*=100 } else if(x==='thousand'&&ok){ tot+=nu*1000; nu=0 } else return null }
  return ok?tot+nu:null }
// de waarde van een getal in woorden (Nederlands of Engels), of null
function getalUitWoord(t){ const s=String(t||'').toLowerCase().normalize('NFC').replace(/[‐-]/g,'-').trim(); if(!s||/\d/.test(s)) return null;
  const nl=getalNl(s.replace(/[\s-]+/g,'')); if(nl!=null) return nl;
  return getalEn(s.split(/[\s-]+/).filter(Boolean)) }
const GETAL_IN_LETTERS=/\b(?:in letters|in woorden|in words|voluit|uitschrijven|uit in letters|spell|spelling|schrijf je het getal|hoe schrijf je|in cijfers|in digits)\b/i;
function getalGelijk(x,goed,ld,vraag){ if(ld&&ld.streng||GETAL_IN_LETTERS.test(String(vraag||'').replace(/<[^>]+>/g,' '))) return false;
  const kaal=t=>String(t==null?'':t).replace(/<[^>]+>/g,' ').toLowerCase().replace(/\s+/g,' ').trim().replace(/[.!?]+$/,'').replace(/^(?:de|het|the)\s+/,'');
  const delen=t=>{ const w=kaal(t).split(' ');   // [waarde, rest]: het langste begin dat een getal is (5, 5,5 of vijf / twenty one)
    for(let k=w.length;k>=1;k--){ const kop=w.slice(0,k).join(' '), rest=w.slice(k).join(' ');
      if(/^-?\d+(?:[.,]\d+)?$/.test(kop)) return [Number(kop.replace(',','.')),rest];
      const n=getalUitWoord(kop); if(n!=null) return [n,rest] } return null };
  const a=delen(x); if(!a) return false;
  // Kwaliteitscontrole 1-1-2027: "160 kilometer" bij "Hoeveel kilometer ...?" telt goed als het goede antwoord het kale getal is.
  // De eenheid loopt tot de spatie (niet tot een schuine streep), dus "50 km" bij km/h blijft fout; een andere eenheid ook.
  const eh=String(vraag||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').match(/\bhoeveel\s+([^\s?]+(?:\s+per\s+[^\s?]+)?)/i);
  if(eh&&a[1]===eh[1].toLowerCase()&&[].concat(goed).some(g=>{ const b=delen(g); return !!b&&b[0]===a[0]&&b[1]==='' })) return true;
  return [].concat(goed).some(g=>{ const b=delen(g); return !!b&&b[0]===a[0]&&b[1]===a[1]&&!/\d/.test(kaal(x).split(' ')[0])&&/\d/.test(kaal(g).split(' ')[0]) }) }   // alleen: goed antwoord is een getal, ingetypt in woorden
// ---------- Kringloop (verzoek 25-12) ----------
// volgorde met kring:true (waterkringloop, levenscyclus) zonder begin in de vraag: elke draaiing van de goede volgorde telt
const kringRotaties = n => Array.from({length:n},(_,k)=>Array.from({length:n},(_,i)=>(i+k)%n));
